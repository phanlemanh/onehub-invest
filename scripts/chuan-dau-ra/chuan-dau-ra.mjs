#!/usr/bin/env node
// chuan-dau-ra.mjs — BT21 lệnh kiểm chuẩn đầu ra từng nguồn: mỗi nguồn đang thu có đạt bốn chuẩn không, CHỈ ĐỌC.
//
//   node scripts/chuan-dau-ra/chuan-dau-ra.mjs            chữ, mỗi nguồn một dòng bốn ô, dưới là số đo và mức của từng ô
//   node scripts/chuan-dau-ra/chuan-dau-ra.mjs --json     máy đọc
//   --now <ISO>          giờ mốc (mặc định bây giờ) · --muc-chuan <tệp> tệp mức chuẩn khác
//   --goc <thư mục>      gốc kho giữ bản thu và nhật ký (mặc định kho chứa tệp này; ở worktree phải chỉ về checkout chính)
//   --goc-so <thư mục>   kho số người bán của S06
//   --so-thu             (cùng --json) thêm số lượt, mục, bản của ngày VN trọn gần nhất theo từng kênh; bước lưu hằng ngày moi-dem.mjs dùng
//
// Bốn ô: đúng khuôn (bộ kiểm BT3) · tươi (hạn ở sổ nguồn, scripts/lib/freshness.mjs) · đủ (câu 470) · nhịp và trần (bản thu trên đĩa, nhật
// ký bộ canh S03). Mức «đủ», nhịp và trần đã duyệt ở muc-chuan.json cạnh tệp này: đổi mức là một PR sửa tệp ấy, cần lời Mạnh.
// Thoát 0 mọi ô đạt · 1 có ô không đạt hoặc tệp mức chuẩn có mục sai · 2 không đọc được sổ nguồn, tệp mức chuẩn hay kho bản thu.
// Dòng cuối: «được phán» = nguồn đủ bốn ô có số và có mức; «đạt cả bốn chuẩn» = bốn ô đều đạt. Thước mốc MSD1 đọc số thứ hai.
// Đầu ra chỉ mang mã S0x: mọi chữ, kể cả lỗi, qua bộ che đọc từ sổ nguồn; chưa có sổ thì chỉ in câu viết sẵn và mã lỗi.
// Người gõ tay trong một đợt điều phối thì chạy dưới khoá s4; bước hằng ngày không xin khoá ấy. Hồ sơ: _acceptance/chuan-dau-ra-cua-nguon/.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { maskSourceNames } from "../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs";
import { readFreshness } from "../lib/freshness.mjs";
import { NGAY_MS, chonBanKiem, docBoCanh, docNhip, docSoThu, kiemKhuon, lietKe, ngayVn, xetLuotDut } from "./ban-thu.mjs";
import { KET_LUAN, NHAN, NHAN_TRANG_THAI, O, kiemMucChuan, xetDu, xetKhuon, xetNhip, xetTuoi } from "./xet.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(DAY, "../..");
const SQL_470 = path.join(REPO, "pipeline/sql/470_chuan_dau_ra.sql");

/** Không đọc được đầu vào: thoát 2. `chu` là câu viết sẵn, không mang chữ của lỗi gốc. */
class LoiDauVao extends Error {}
const ma = (e) => (e?.code ? ` (${e.code})` : "");

/** Che mọi chuỗi trong một giá trị. Che từng chuỗi trước khi thành JSON: che sau thì ký tự thoát làm lọt tên. */
function cheSau(x, ten) {
  if (typeof x === "string") return maskSourceNames(x, ten);
  if (Array.isArray(x)) return x.map((y) => cheSau(y, ten));
  if (x !== null && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [cheSau(k, ten), cheSau(v, ten)]));
  return x;
}

function docThamSo(argv) {
  let v;
  try {
    ({ values: v } = parseArgs({ args: argv, options: {
      json: { type: "boolean", default: false }, "so-thu": { type: "boolean", default: false }, now: { type: "string" }, goc: { type: "string", default: REPO },
      "goc-so": { type: "string", default: path.join(homedir(), ".oneinvest/thu-so-s06/seller-v5") },
      "muc-chuan": { type: "string", default: path.join(DAY, "muc-chuan.json") },
    } }));
  } catch { throw new LoiDauVao("tham số không hợp lệ, xem đầu tệp lệnh"); }
  const now = v.now === undefined ? Date.now() : Date.parse(v.now);
  if (Number.isNaN(now)) throw new LoiDauVao("--now không phải giờ ISO");
  return { json: v.json, soThu: v["so-thu"], now, goc: v.goc, gocSo: v["goc-so"], tepMuc: v["muc-chuan"] };
}

function docTepMuc(tep) {
  let j;
  try { j = JSON.parse(readFileSync(tep, "utf8")); } catch (e) { throw new LoiDauVao(`không đọc được tệp mức chuẩn${ma(e) || " (không phải JSON)"}`); }
  if (j === null || typeof j !== "object" || Array.isArray(j)) throw new LoiDauVao("tệp mức chuẩn phải là một đối tượng theo mã nguồn");
  return j;
}

/** Sổ nguồn, độ tươi, số đo «đủ», danh sách tên để che: một giao dịch chỉ đọc. */
async function docDb(now) {
  const { Client } = createRequire(path.join(REPO, "app/package.json"))("pg");
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const c = new Client({ connectionString: url, connectionTimeoutMillis: 10e3, statement_timeout: 60e3 });
  c.on("error", () => {}); // đứt giữa chừng: câu đang chạy đã ném
  if (!["localhost", "127.0.0.1", "::1"].includes(c.host)) throw new LoiDauVao("DATABASE_URL phải trỏ máy này: lệnh chỉ đọc DB máy thu");
  try { await c.connect(); } catch (e) { throw new LoiDauVao(`không nối được DB${ma(e)}`); }
  try {
    await c.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const ten = await docSourceNameEntries(c);
    const { rows: nguon } = await c.query("SELECT code, status, reason, source_ids, slo_hours FROM source_registry ORDER BY code");
    const tuoi = await readFreshness(c, { now: new Date(now) });
    const { rows: soDo } = await c.query(readFileSync(SQL_470, "utf8"), [new Date(now)]);
    await c.query("ROLLBACK");
    return { ten, nguon, tuoi, soDo };
  } catch (e) {
    throw new LoiDauVao(`không đọc được sổ nguồn hay số đo trong DB${ma(e)}`);
  } finally { await c.end().catch(() => {}); }
}

/** Bản thu của ba kho, gắn mã nguồn. Thư mục không thuộc mã nào trong sổ: đếm riêng. */
function docKho({ goc, gocSo, now }, nguon) {
  const theoTen = new Map(nguon.flatMap((n) => (n.source_ids ?? []).map((t) => [t, n.code])));
  const coS06 = nguon.some((n) => n.code === "S06" && n.status === "active");
  const cuaMa = (t) => theoTen.get(t) ?? (/^s\d\d-/.test(t) ? t.slice(0, 3).toUpperCase() : null);
  const kho = [];
  for (const [channel, nhan, dir] of [["scan", "quét đủ", path.join(goc, "collector/snapshots")],
    ["tail", "đuôi S06", path.join(goc, "state/thu-duoi-s06/snapshots")], ["seller", "số người bán S06", gocSo]]) {
    if (channel !== "scan" && !coS06 && !existsSync(dir)) continue;
    let ds;
    try { ds = lietKe(dir, { now }); } catch (e) { throw new LoiDauVao(`không đọc được kho bản thu ${nhan}${ma(e)}`); }
    kho.push({ channel, ban: ds.map((b) => ({ ...b, code: cuaMa(b.source) })) });
  }
  return kho;
}

/** Số thu ngày trước của một nguồn. Chỉ S06 có ba kênh; mọi nguồn khác chỉ có kho quét. */
function soThu(code, kho, ts) {
  const channels = kho.filter((k) => k.channel === "scan" || code === "S06").map((k) => {
    const { day, ...so } = docSoThu(k.ban.filter((b) => b.code === code), ts);
    return { day, channel: k.channel, ...so };
  });
  return { day: channels[0].day, channels: channels.map(({ day, ...c }) => c) };
}

async function chay(ts) {
  const json = docTepMuc(ts.tepMuc);
  const db = await docDb(ts.now);
  if (!db.ten.length) throw new LoiDauVao("sổ nguồn rỗng");
  const dangThu = db.nguon.filter((n) => n.status === "active");
  if (!dangThu.length) throw new LoiDauVao("sổ nguồn không có nguồn nào đang thu");
  const { muc, loi } = kiemMucChuan(json, db.nguon.map((n) => n.code));
  const kho = docKho(ts, db.nguon);

  // Bộ kiểm khuôn tự nối DB để đọc sổ; ép phiên của nó chỉ đọc. ZK_SNAPSHOT_ROOT chỉ dùng để nó tìm gói pg.
  const env = { ...process.env, ZK_SNAPSHOT_ROOT: path.join(REPO, "collector/snapshots"),
    PGOPTIONS: `${process.env.PGOPTIONS ?? ""} -c default_transaction_read_only=on`.trim() };
  const viec = dangThu.map((n) => {
    // dấu lỗi phải sống lâu hơn hạn tươi, không thì có lúc cả ô khuôn lẫn ô tươi cùng xanh
    const han = Math.max(0, ...db.tuoi.filter((r) => r.code === n.code).map((r) => r.sloHours ?? 0));
    const chon = kho.map((k) => chonBanKiem(k.ban.filter((b) => b.code === n.code), { now: ts.now, hanMs: han ? han * 3600e3 + NGAY_MS : undefined }));
    return { code: n.code, dirs: chon.flatMap((c) => c.dirs), dut: chon.flatMap((c) => [...c.dut]), pending: chon.reduce((a, c) => a + c.pending, 0) };
  });
  const dirs = viec.flatMap((v) => v.dirs);
  const dut = new Map(viec.flatMap((v) => v.dut));
  const kq = (await kiemKhuon(dirs, { env })).map((r, i) => xetLuotDut(r, dut.get(dirs[i])));
  let tai = 0;
  const khuon = new Map(viec.map((v) => [v.code, { results: kq.slice(tai, (tai += v.dirs.length)), pending: v.pending }]));

  const logs = path.join(ts.goc, "pipeline/logs");
  const sources = db.nguon.map((n) => {
    if (n.status !== "active") {
      const cuoi = Math.max(-Infinity, ...kho.map((k) => k.ban.findLast((b) => b.code === n.code)?.at ?? -Infinity));
      return { code: n.code, status: n.status, statusLabel: NHAN_TRANG_THAI[n.status] ?? n.status, reason: n.reason ?? null,
        recentSnapshotDay: ts.now - cuoi <= 7 * NGAY_MS ? ngayVn(cuoi) : null };
    }
    const kenh = Object.fromEntries(kho.map((k) => [k.channel, docNhip(k.ban.filter((b) => b.code === n.code), ts)]));
    if (n.code === "S03") kenh.watchdog = docBoCanh({ log: path.join(logs, "zalo-watchdog.log"), alerts: path.join(logs, "zalo-watchdog-alerts.log") }, ts);
    return { code: n.code, status: n.status, statusLabel: "đang thu", cells: {
      shape: xetKhuon(khuon.get(n.code)),
      freshness: xetTuoi(db.tuoi.filter((r) => r.code === n.code), { hanQuay: n.slo_hours }),
      completeness: xetDu(muc[n.code], db.soDo.filter((r) => r.code === n.code), { now: ts.now, hanGio: db.tuoi.find((r) => r.code === n.code)?.sloHours }),
      pacing: xetNhip(n.code, muc[n.code], kenh),
    }, ...(ts.soThu ? { volume: soThu(n.code, kho, ts) } : {}) };
  });
  const cua = (s) => Object.keys(O).map((o) => s.cells[o].verdict);
  const thu = sources.filter((s) => s.cells);
  const passed = thu.filter((s) => cua(s).every((v) => v === KET_LUAN.DAT)).length;
  const kq2 = {
    now: new Date(ts.now).toISOString(), sources, configErrors: loi,
    unknownSnapshots7d: kho.flatMap((k) => k.ban).filter((b) => !db.nguon.some((n) => n.code === b.code) && ts.now - b.at <= 7 * NGAY_MS).length,
    summary: { judged: thu.filter((s) => cua(s).every((v) => v === KET_LUAN.DAT || v === KET_LUAN.LECH)).length, passed, total: thu.length },
  };
  return { ketQua: cheSau(kq2, db.ten), thoat: passed === thu.length && !loi.length ? 0 : 1 };
}

const ngayChu = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
function inChu(k) {
  const ra = [`Chuẩn đầu ra từng nguồn, giờ mốc ${k.now}`];
  for (const s of k.sources) {
    if (!s.cells) {
      ra.push(`${s.code}  ${s.statusLabel}${s.reason ? ` — ${s.reason}` : ""}${s.recentSnapshotDay ? ` · vẫn có bản thu ngày ${ngayChu(s.recentSnapshotDay)}` : ""}`);
      continue;
    }
    ra.push(`${s.code}  ${Object.entries(O).map(([o, ten]) => `${ten}: ${NHAN[s.cells[o].verdict]}`).join(" · ")}`);
    for (const [o, ten] of Object.entries(O)) {
      const c = s.cells[o];
      if (c.note) ra.push(`       ${ten}: ${c.note}`);
      for (const r of c.reasons) ra.push(`     ! ${ten}: ${r}`);
    }
  }
  for (const l of k.configErrors) ra.push(`! tệp mức chuẩn: ${l.code} ${l.field}: ${l.text}`);
  if (k.unknownSnapshots7d) ra.push(`! ${k.unknownSnapshots7d} bản thu trong bảy ngày không thuộc mã nào trong sổ nguồn`);
  const { judged, passed, total } = k.summary;
  ra.push(`được phán ${judged}/${total} · đạt cả bốn chuẩn ${passed}/${total}`);
  return ra.join("\n");
}

try {
  const ts = docThamSo(process.argv.slice(2));
  const { ketQua, thoat } = await chay(ts);
  process.exitCode = thoat; // không process.exit: ống dài bị cắt trên macOS
  process.stdout.write(`${ts.json ? JSON.stringify(ketQua, null, 2) : inChu(ketQua)}\n`);
} catch (e) {
  process.exitCode = 2;
  // Lỗi ngoài dự kiến có thể mang đường dẫn hay tên nguồn: chỉ in mã, không in chữ của nó.
  process.stderr.write(`chuan-dau-ra: ${e instanceof LoiDauVao ? e.message : `lỗi ngoài dự kiến${ma(e) || ` (${e?.name ?? "?"})`}`}\n`);
}
