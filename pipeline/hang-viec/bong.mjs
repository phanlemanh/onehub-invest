#!/usr/bin/env node
// bong.mjs — BT7 hang-viec-chay-bong-s06: hàng việc chạy bóng của S06. Quyết «đợt snapshot này sẽ chạy bước nào» rồi so với việc lệnh cũ đã làm.
//   node pipeline/hang-viec/bong.mjs [--thu | --bao-cao | --dat-moc "<lý do>" | --phat-lai] [--snap <thư mục>] [--log <tệp>] [--luc <ISO>]
// Không đối số: một nhịp. Nhịp đầu chỉ ghi mốc đo; từ đó so các quyết định cũ trước, quyết đợt mới sau, nên không nhịp nào so quyết định của chính nó.
// KHÔNG khởi tiến trình nào, không nạp, không chế biến: chỉ đọc đĩa, đọc DB và ghi work_batches, work_items (migration 185).
// `--thu` làm trọn một nhịp rồi ROLLBACK. `--phat-lai` không cần DB: chạy lại luật trên snapshot và log cũ ở ba pha nhịp, in số đếm.
// `--luc` đặt đồng hồ, chỉ nhận trên DB thử.
// Mã thoát: 0 bình thường, kể cả chưa áp 185 hay nhịp khác đang chạy · 1 lỗi · 2 `--bao-cao`, `--dat-moc` khi chưa áp 185.
//   `--bao-cao`: 0 đủ và khớp · 1 có lượt không khớp · 3 lỗi · 4 chưa đủ.
// Câu in chỉ có mã nguồn, tên vùng, giờ và số đếm: tên snapshot, tên bước, đường log mang tên nguồn.
import { readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import pg from "pg";

import { lyDoTuChoi } from "../lib/db-thu-chot.mjs";
import { isRunnable } from "../lib/vong-doi.mjs";
import { docLog } from "../so-luot-chay/doc.mjs";
import { docLich, logCua } from "../so-luot-chay/lich.mjs";
import { baoCao } from "./bao-cao.mjs";
import { CHUOI } from "./chuoi.mjs";
import { NAP, doiChieu, ganChan, tachDoan } from "./doi-chieu.mjs";
import { docSnap, gomDot, vungGanDay } from "./dot.mjs";
import { phatLai } from "./phat-lai.mjs";
import { quyetDot, quyetHong } from "./quyet.mjs";

const TEP_NAY = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP_NAY), "../..");
const PHA = [3.8, 8.8, 13.8];

/** Lỗi biết trước: câu in không mang đường dẫn hay chuỗi kết nối. */
class LoiBiet extends Error {
  constructor(cau, ma = 1) {
    super(cau);
    this.ma = ma;
  }
}

const gio = (d) => `${d.toISOString().slice(0, 16)}Z`;
const vungCua = (id) => id.split("__")[0];
const LY_DO = { "khong-phai-luot-hang-ngay": "không phải lượt hằng ngày", "manifest-hong": "manifest hỏng" };
function chuQuyet(q) {
  if (q.decision === "wait") return "còn chờ vùng";
  if (q.decision === "skip") return `bỏ qua, ${LY_DO[q.reason]}`;
  const thieu = q.missing.length > 0 ? `; thiếu vùng ${q.missing.join(", ")}` : "";
  return `chạy: nạp ${q.snap.map(vungCua).join(", ")} rồi ${q.steps.filter((s) => s.step !== NAP).length} bước chế biến${thieu}`;
}

function docBufLog(log) {
  try {
    return readFileSync(log);
  } catch (e) {
    throw new LoiBiet(`log của lệnh hằng ngày không đọc được (${e.code ?? e.name})`);
  }
}

// ---- Đọc DB ----

/** Danh sách vùng đang chạy: cùng câu và cùng luật với tệp bọc của lệnh hằng ngày. `vungBiet`: mọi vùng, ở bất kỳ trạng thái nào. */
async function docVung(client) {
  const nguon = (await client.query("SELECT code, status FROM source_registry WHERE code = $1", [CHUOI.source])).rows[0] ?? null;
  const { rows } = await client.query("SELECT group_key, status FROM source_groups WHERE source_code = $1 ORDER BY id", [CHUOI.source]);
  return { dsVung: rows.filter((r) => isRunnable(nguon, { status: r.status }).run).map((r) => r.group_key), vungBiet: new Set(rows.map((r) => r.group_key)) };
}

const DOC_DOT = `SELECT id, batch_key AS key, started_at AS "startedAt", snapshots, regions, decision, reason, eligible_at AS "eligibleAt", decided_at AS "decidedAt",
    result, mismatch_reason AS "mismatchReason" FROM work_batches WHERE chain = $1 ORDER BY id`;
/** Mọi dòng đã ghi của chuỗi: mốc đo và quyết định. */
async function docDaGhi(client) {
  const { rows } = await client.query(DOC_DOT, [CHUOI.chain]);
  return {
    moc: rows.filter((r) => r.decision === "marker").map((r) => ({ at: r.startedAt, reason: r.reason })),
    batches: rows.filter((r) => r.decision !== "marker"),
  };
}

/** Băm dòng bước → bước trong sổ lượt chạy; dòng sổ không đọc được thì `step` là null. */
async function docSo(client) {
  const { rows } = await client.query(`SELECT line_hash, step, exit_code, ended_at FROM job_step_runs WHERE schedule = $1
    UNION ALL SELECT line_hash, NULL, NULL, NULL FROM job_step_rejects WHERE schedule = $1`, [CHUOI.chain]);
  return new Map(rows.map((r) => [r.line_hash, { step: r.step, exitCode: r.exit_code, endedAt: r.ended_at }]));
}

// ---- Một nhịp ----

const GHI_DOT = `INSERT INTO work_batches (chain, source_code, batch_key, started_at, snapshots, regions, missing_regions, decision, reason, rule_version, eligible_at, decided_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`;
async function ghiDot(client, { key, startedAt = null, snapshots = [], q, now }) {
  const { rows } = await client.query(GHI_DOT, [CHUOI.chain, CHUOI.source, key, startedAt, snapshots, q.regions ?? [], q.missing ?? [], q.decision, q.reason ?? null,
    CHUOI.ruleVersion, q.eligibleAt ?? null, now]);
  if (!q.steps) return;
  await client.query("INSERT INTO work_items (batch_id, step_no, step, snapshot_id) SELECT $1, * FROM unnest($2::int[], $3::text[], $4::text[])",
    [rows[0].id, q.steps.map((_, i) => i + 1), q.steps.map((s) => s.step), q.steps.map((s) => s.snapshotId)]);
}
const ghiMoc = (client, lyDo, now) => ghiDot(client, { key: `mốc ${now.toISOString()}`, startedAt: now, q: { decision: "marker", reason: lyDo }, now });

/** So các quyết định cũ với log và sổ, điền kết quả của lượt đã đóng. Trả câu in của từng đợt đã so và số đợt còn chờ. */
async function soCu(client, { batches, dot, tho, vung, log, now }) {
  const cho = batches.filter((b) => b.decision === "run" && b.result === null);
  if (cho.length === 0) return { ra: [], conCho: 0 };
  const doan = tachDoan(docBufLog(log), CHUOI);
  // Đợt đã chốt «ngoài lịch» không phải lượt nào của lệnh cũ, nên không giữ chỗ của lượt bị chặn tới sau.
  const ngoaiLich = new Set(batches.filter((b) => b.mismatchReason === "ngoai-lich").map((b) => b.key));
  const biChan = ganChan(dot.filter((d) => !ngoaiLich.has(d.key)), doan);
  const so = await docSo(client);
  const gioXong = new Map(tho.snap.map((s) => [s.id, s.finishedAt]));
  const buoc = Map.groupBy((await client.query("SELECT batch_id, step, snapshot_id FROM work_items WHERE batch_id = ANY($1) ORDER BY batch_id, step_no", [cho.map((b) => b.id)])).rows, (r) => r.batch_id);
  const ra = [];
  for (const b of cho) {
    const d = dot.find((x) => x.key === b.key);
    const kq = d && doiChieu({ ...b, steps: buoc.get(b.id).map((r) => ({ step: r.step, snapshotId: r.snapshot_id })) }, { dot: d, doan, biChan, so, gioXong, ganDay: vungGanDay(dot, d.startedAt, { ...vung, dsVung: b.regions }), now });
    if (!kq) continue;
    await client.query("UPDATE work_batches SET result = $2, mismatch_reason = $3, trace = $4, compared_at = $5 WHERE id = $1", [b.id, kq.result, kq.reason, JSON.stringify(kq.trace), now]);
    ra.push(`đợt ${gio(b.startedAt)}: ${kq.result === "match" ? "khớp lệnh cũ" : `lệch, ${kq.reason}`}`);
  }
  return { ra, conCho: cho.length - ra.length };
}

/** Quyết mọi đợt sau mốc chưa có dòng, theo thứ tự giờ thu. */
async function quyetMoi(client, { batches, moc, dot, hong, vung, now }) {
  const daCo = new Set(batches.map((b) => b.key));
  const ra = [];
  let conCho = 0;
  for (const d of dot) {
    if (d.startedAt <= moc.at || daCo.has(d.key)) continue;
    const q = quyetDot(d, { ...vung, ganDay: vungGanDay(dot, d.startedAt, vung), now });
    if (q.decision === "wait") {
      conCho += 1;
      continue;
    }
    await ghiDot(client, { key: d.key, startedAt: d.startedAt, snapshots: q.snap ?? d.snap.map((s) => s.id), q, now });
    ra.push(`đợt ${gio(d.startedAt)}: ${chuQuyet(q)}`);
  }
  for (const h of hong) {
    if (h.at <= moc.at || daCo.has(h.id)) continue;
    const q = quyetHong(h);
    await ghiDot(client, { key: h.id, snapshots: [h.id], q, now });
    ra.push(`một snapshot lúc ${gio(h.at)}: ${chuQuyet(q)}`);
  }
  return { ra, conCho };
}

async function motNhip(client, { snap, log, now, thu }) {
  const { moc, batches } = await docDaGhi(client);
  if (moc.length === 0 && !thu) {
    await ghiMoc(client, "bật lần đầu", now);
    return [`đặt mốc đo ${gio(now)}, từ nhịp sau mới quyết`];
  }
  const tho = docSnap(snap, CHUOI);
  const { dot, hong } = gomDot(tho, now);
  const vung = await docVung(client);
  if (moc.length === 0) {
    const d = dot.at(-1);
    return ["chưa có mốc đo", d ? `đợt gần nhất ${gio(d.startedAt)}, dự kiến: ${chuQuyet(quyetDot(d, { ...vung, ganDay: vungGanDay(dot, d.startedAt, vung), now }))}` : "không thấy snapshot nào"];
  }
  // Log vắng thì vẫn quyết: quyết định không cần log. Báo lỗi sau khi đã ghi.
  let loiLog = null;
  const cu = await soCu(client, { batches, dot, tho, vung, log, now }).catch((e) => {
    if (!(e instanceof LoiBiet)) throw e;
    loiLog = e;
    return { ra: [], conCho: 0 };
  });
  const moi = await quyetMoi(client, { batches, moc: moc.at(-1), dot, hong, vung, now });
  return Object.assign([...cu.ra, ...moi.ra, `so ${cu.ra.length}, còn chờ so ${cu.conCho} · quyết ${moi.ra.length}, còn chờ vùng ${moi.conCho}`], { loiLog });
}

/** Báo cáo từ mốc: lượt nào của lệnh cũ có dòng, lượt nào không. Chỉ đọc. */
async function lapBaoCao(client, { snap, log, dongHo }) {
  const { moc, batches } = await docDaGhi(client);
  // Log trước, đĩa sau, đồng hồ sau cùng: snapshot vừa xong giữa chừng thì đĩa và giờ đều đã thấy, không thành «không đọc được».
  const doan = tachDoan(docBufLog(log), CHUOI);
  const tho = docSnap(snap, CHUOI);
  const now = dongHo();
  const { dot } = gomDot(tho, now);
  const vung = await docVung(client);
  const gioDu = new Map();
  for (const d of moc.length > 0 ? dot.filter((x) => x.startedAt > moc[0].at) : []) {
    const q = quyetDot(d, { ...vung, ganDay: vungGanDay(dot, d.startedAt, vung), now });
    if (q.decision !== "wait") gioDu.set(d.key, q.eligibleAt);
  }
  return baoCao({ moc, dot, batches, doan, so: await docSo(client), gioDu, now });
}

// ---- Lệnh ----

function lapPhatLai({ snap, log }) {
  const tho = docSnap(snap, CHUOI);
  const buf = docBufLog(log);
  const so = new Map(docLog(buf, CHUOI.job).rows.map((r) => [r.lineHash, r]));
  for (const pha of PHA) console.log(JSON.stringify({ phase: pha, ...phatLai({ tho, buf, so, chuoi: CHUOI, pha }) }));
  return 0;
}

const DA_AP = "SELECT to_regclass('work_batches') IS NOT NULL AND to_regclass('work_items') IS NOT NULL AS co";
async function chayCoDb(client, { values, snap, log, now, dongHo }) {
  const [baoCaoThoi, lyDo] = [values["bao-cao"], values["dat-moc"]];
  await client.query(baoCaoThoi ? "BEGIN READ ONLY" : "BEGIN");
  if (!(await client.query(DA_AP)).rows[0].co) {
    console.log("hàng việc bóng: chưa áp 185 (db/migrations/185_hang_viec.sql)");
    return baoCaoThoi || lyDo !== undefined ? 2 : 0;
  }
  if (baoCaoThoi) {
    const kq = await lapBaoCao(client, { snap, log, dongHo });
    for (const d of kq.dong) console.log(d);
    return kq.ma;
  }
  // Khoá theo chính bảng work_batches: hai schema trong cùng một DB (bộ thử) không chặn nhau.
  if (!(await client.query("SELECT pg_try_advisory_xact_lock(hashtext('hang-viec-bong'), 'work_batches'::regclass::oid::int) AS co")).rows[0].co) {
    console.log("hàng việc bóng: nhịp khác đang chạy");
    return lyDo === undefined ? 0 : 1;
  }
  if (lyDo !== undefined) {
    await ghiMoc(client, lyDo.trim(), now);
    await client.query("COMMIT");
    console.log(`hàng việc bóng: đặt mốc đo ${gio(now)}`);
    return 0;
  }
  const ra = await motNhip(client, { snap, log, now, thu: values.thu });
  await client.query(values.thu ? "ROLLBACK" : "COMMIT");
  for (const d of ra) console.log(`hàng việc bóng ${CHUOI.source}: ${values.thu ? "chạy thử, không ghi — " : ""}${d}`);
  if (ra.loiLog) throw ra.loiLog;
  return 0;
}

function docDoiSo(argv) {
  const { values } = parseArgs({ args: argv, options: {
    thu: { type: "boolean", default: false }, "bao-cao": { type: "boolean", default: false }, "phat-lai": { type: "boolean", default: false }, "dat-moc": { type: "string" },
    snap: { type: "string", default: path.join(GOC, "collector/snapshots") }, log: { type: "string" }, luc: { type: "string" },
  } });
  if ([values.thu, values["bao-cao"], values["phat-lai"], values["dat-moc"] !== undefined].filter(Boolean).length > 1) throw new LoiBiet("chỉ nhận một chế độ");
  if (values["dat-moc"]?.trim() === "") throw new LoiBiet("--dat-moc cần lý do");
  const now = values.luc === undefined ? new Date() : new Date(values.luc);
  if (Number.isNaN(now.getTime())) throw new LoiBiet("--luc không đọc được giờ");
  if (values.luc !== undefined && lyDoTuChoi(process.env.DATABASE_URL) !== null) throw new LoiBiet("--luc chỉ nhận trên DB thử");
  return { values, now, dongHo: () => (values.luc === undefined ? new Date() : now), snap: values.snap, log: values.log ?? logCua(CHUOI, docLich(path.join(os.homedir(), "Library/LaunchAgents")), GOC) };
}

async function main(argv) {
  const vao = docDoiSo(argv);
  if (vao.values["phat-lai"]) return lapPhatLai(vao);
  if (!process.env.DATABASE_URL) throw new LoiBiet("thiếu DATABASE_URL");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5_000, statement_timeout: 10_000, lock_timeout: 2_000 });
  client.on("error", () => {}); // DB đứt giữa nhịp: câu đang chạy tự báo hỏng
  try {
    await client.connect();
  } catch (e) {
    // Chỉ in mã lỗi: thông điệp gốc có thể mang chuỗi kết nối.
    throw new LoiBiet(`không nối được DB (${e.code ?? e.name})`);
  }
  try {
    return await chayCoDb(client, vao);
  } finally {
    await client.end().catch(() => {}); // giao dịch dở thì DB tự ROLLBACK
  }
}

// launchd gọi qua symlink: so đường thật, như nap.mjs.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(TEP_NAY)) {
  const argv = process.argv.slice(2);
  try {
    process.exitCode = await main(argv);
  } catch (e) {
    // Lỗi đĩa mang đường dẫn trong câu, đường dẫn mang tên nguồn: chỉ in mã.
    console.error(`hàng việc bóng: ${e.path ? `lỗi đọc đĩa (${e.code})` : e.message}`);
    process.exitCode = argv.includes("--bao-cao") ? 3 : (e.ma ?? 1);
  }
}
