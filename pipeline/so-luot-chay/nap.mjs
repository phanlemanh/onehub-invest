#!/usr/bin/env node
// nap.mjs — nạp dòng `JOB STEP` của các mục khai ở job.mjs, job-theo-lich.mjs vào sổ lượt chạy (BT5 so-luot-chay-s06, BT6
// so-luot-chay-moi-job; bảng của migration 178, 182).
//   node pipeline/so-luot-chay/nap.mjs [--thu | --kiem | --phu] [--log <tệp> | --lich <thư mục>]
// Log của từng mục lấy từ tệp lịch đang cài (`--lich`, mặc định ~/Library/LaunchAgents). `--log` chỉ chạy mục của job.mjs trên tệp ấy.
// `--phu` không cần DB: nói sổ phủ bao nhiêu lịch, gọi tên lịch chưa đo; thoát 1 khi có lịch lạ hay lịch khai mà không cài.
// Chỉ mở log để đọc. Đọc trọn tệp mỗi lượt và lọc dòng đã có theo nội dung, nên chết giữa chừng hay log bị cắt thì lượt sau vẫn đúng.
// `--thu` chạy trọn rồi ROLLBACK; `--kiem` không nạp, chỉ so sổ với log (kiem.mjs).
// Mã thoát: 0 bình thường · 1 lỗi khác, gồm DB không nối được, `--kiem` thấy thiếu dòng · 2 log vắng, lịch vắng hoặc chưa áp 178, 182 · 3 có
// dòng không đọc được hay bước lạ MỚI (mỗi dòng chỉ báo ở lượt thấy lần đầu, vì job chạy 15 phút một lần), hoặc log chỉ có tên tác vụ lạ.
// Mục khai bằng băm thì mọi dòng báo chỉ có tên ngắn, số dòng và băm: chữ gốc mang tên nguồn.
// Cần DATABASE_URL: thiếu thì dừng, không rơi về DB máy thu (chay.sh đặt giá trị mặc định cho launchd).
import { readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import pg from "pg";

import { docLog } from "./doc.mjs";
import { coDauKet, ganLuot, hetDay } from "./gom.mjs";
import { CHUA_IN, MUC } from "./job-theo-lich.mjs";
import { JOBS } from "./job.mjs";
import { kiem, phanTram } from "./kiem.mjs";
import { bamNgan, docLich, giaiTen, khopTen, logCua, tenCuoi, tenThat, tenTrongLog } from "./lich.mjs";
import { doPhu, dongPhu } from "./phu.mjs";

const TEP_NAY = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP_NAY), "../..");
const khoaDong = (r) => `${r.lineHash}#${r.repeatNo}`;
const laBam = (chu) => chu.startsWith("sha256:");
const mangTenNguon = (khai) => [khai.job, ...khai.steps].some(laBam);
const tenMuc = (khai) => khai.ten ?? khai.job;
/** Mục không khai lịch thì lấy tên tác vụ làm lịch. */
const lichCua = (khai) => khai.schedule ?? khai.job;

const CHEN_BUOC = `INSERT INTO job_step_runs
  (job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at, ended_at, run_key, log_file, log_offset, line_hash, repeat_no, schedule, ends_run)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) ON CONFLICT DO NOTHING`;
const CHEN_LOI = `INSERT INTO job_step_rejects (job, log_file, line_head, line_hash, repeat_no, schedule) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`;
// Lấy dòng cuối TRƯỚC rồi mới gom bước của lượt ấy: gom cho mọi dòng rồi mới xếp thì log 17 nghìn dòng mất hơn nửa phút.
const LUOT_CUOI = `SELECT c.id, c.run_key, c.step, c.ended_at, c.ends_run, c.line_hash, c.repeat_no, x.step_no, x.steps
  FROM (SELECT * FROM job_step_runs WHERE schedule = $1 AND job = $2 ORDER BY id DESC LIMIT 1) c
  CROSS JOIN LATERAL (SELECT max(step_no) AS step_no, array_agg(step ORDER BY id) AS steps FROM job_step_runs
    WHERE schedule = c.schedule AND job = c.job AND run_key = c.run_key) x`;

/**
 * Dòng cuối của sổ đã kết lượt chưa, tính lại theo log đang có và ghi lại khi khác: dòng dấu có thể tới sau lần nạp đã ghi bước ấy, và bản mã
 * trước BT33 bật ô này không cần dấu. Dòng không còn trong log, ô trống, hay bước chưa khai thì không có gì để tính lại. Lượt trọn chuỗi cũ đã ghi
 * là kết (`daKet`) thì giữ: khai báo đổi không làm nó dở lại (BT35).
 */
async function ketCuoi(client, cuoi, rows, { dauKet, ...dang }) {
  const dong = rows.find((r) => khoaDong(r) === `${cuoi.line_hash}#${cuoi.repeat_no}`);
  if (!dong || cuoi.ends_run === null || !dang.steps.includes(cuoi.step)) return Boolean(cuoi.ends_run);
  const ket = hetDay({ day: cuoi.steps.filter((s) => dang.steps.includes(s)), daKet: cuoi.ends_run }, dang, coDauKet(dong, dauKet));
  if (ket !== cuoi.ends_run) await client.query("UPDATE job_step_runs SET ends_run = $2 WHERE id = $1", [cuoi.id, ket]);
  return ket;
}

/** Tên thật của tác vụ khai bằng băm khi log không còn dòng nào của nó: log vừa bị cắt thì lượt cuối trong sổ vẫn phải được cho kết. */
async function tenTrongSo(client, schedule, khai) {
  const { rows } = await client.query("SELECT DISTINCT job FROM job_step_runs WHERE schedule = $1", [schedule]);
  return rows.find((r) => khopTen(r.job, khai))?.job;
}

/** Lỗi biết trước, in đúng câu và thoát đúng mã, không kèm vết lỗi. */
class LoiBiet extends Error {
  constructor(cau, ma) {
    super(cau);
    this.ma = ma;
  }
}

async function doiDaAp(client) {
  const { rows } = await client.query(`SELECT to_regclass('job_step_runs') IS NOT NULL AS co,
    EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('job_step_runs') AND attname = 'schedule' AND NOT attisdropped) AS co_lich`);
  if (!rows[0].co) throw new LoiBiet("chưa áp 178 (db/migrations/178_so_luot_chay.sql)", 2);
  if (!rows[0].co_lich) throw new LoiBiet("chưa áp 182 (db/migrations/182_so_luot_chay_theo_lich.sql)", 2);
}

/**
 * Nạp một mục trong một giao dịch. `loiMoi`, `buocLa` chỉ gồm dòng vào sổ ở chính lượt này. `tenLa`: log có dòng ghim mà không dòng nào của
 * các tác vụ khai trên log ấy (`cungLog`); khi `soCuoi`, cả lúc dòng ghim CUỐI mang tên không khai: log nối thêm nên sau khi tệp bọc đổi tên, dòng
 * tên cũ vẫn còn đầy trong log. `ma` là 3 khi một trong ba có thật. `luc`: giờ nạp, chỉ ca thử mới đặt khác.
 */
export async function napJob(client, khai, { log, thu = false, cungLog = [khai.job], soCuoi = false, luc = Date.now() }) {
  const { source } = khai;
  const schedule = lichCua(khai);
  await client.query("BEGIN");
  try {
    // Khoá trước, đọc log sau: đọc log trước thì lượt chờ khoá có thể cầm bản log cũ hơn sổ và gom sai lượt.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('so-luot-chay'))");
    const job = (laBam(khai.job) ? tenThat(readFileSync(log), khai.job) ?? await tenTrongSo(client, schedule, khai.job) : null) ?? khai.job;
    const { rows, rejects } = docLog(readFileSync(log), job);
    const daKhai = (t) => cungLog.some((j) => khopTen(t, j));
    const ten0 = rows.length + rejects.length === 0 ? tenTrongLog(readFileSync(log)) : [];
    const cuoiLog = soCuoi ? tenCuoi(readFileSync(log)) : null;
    const tenLa = (ten0.length > 0 && !ten0.some(daKhai)) || (cuoiLog !== null && !daKhai(cuoiLog));
    const daCo = (await client.query('SELECT line_hash AS "lineHash", repeat_no AS "repeatNo", run_key, step FROM job_step_runs WHERE schedule = $1 AND job = $2', [schedule, job])).rows;
    const buocThay = [...new Set([...daCo, ...rows].map((r) => r.step))];
    const giai = (ds) => ds && giaiTen(ds, buocThay);
    const steps = giai(khai.steps);
    const oldSteps = giai(khai.oldSteps);
    const daNap = new Set(daCo.map(khoaDong));
    const [cuoi] = (await client.query(LUOT_CUOI, [schedule, job])).rows;
    const dang = { steps, oldSteps, shortForms: khai.shortForms?.map(giai), dauKet: khai.dauKet };
    const daCoBuocMoi = Boolean(oldSteps) && daCo.some((r) => steps.includes(r.step) && !oldSteps.includes(r.step));
    const ket = cuoi && await ketCuoi(client, cuoi, rows, { ...dang, conChuoiCu: Boolean(oldSteps) && !daCoBuocMoi });
    const luotCuoi = cuoi ? { runKey: cuoi.run_key, stepNo: cuoi.step_no, endedAt: cuoi.ended_at, steps: cuoi.steps, ket } : null;
    const moi = ganLuot(rows.filter((r) => !daNap.has(khoaDong(r))), {
      ...dang,
      cuoi: luotCuoi,
      daCo: new Set(daCo.map((r) => r.run_key)),
      daCoBuocMoi,
      luc: new Date(luc),
    });
    // ganLuot cho lượt đã nằm trong sổ kết: nó trọn chuỗi cũ, và lượt sau đã mở hay đã hết mức chờ bước mới.
    if (luotCuoi?.ket && !ket) await client.query("UPDATE job_step_runs SET ends_run = true WHERE id = $1", [cuoi.id]);
    const ten = path.basename(log);
    const buocLa = new Set();
    const loiMoi = [];
    let them = 0;
    for (const r of moi) {
      const kq = await client.query(CHEN_BUOC, [job, source, r.step, r.stepNo, r.stepsExpected, r.exitCode, r.seconds, r.fastRun,
        r.startedAt, r.endedAt, r.runKey, ten, r.offset, r.lineHash, r.repeatNo, schedule, r.endsRun]);
      them += kq.rowCount;
      if (r.stepNo === null) buocLa.add(r.step);
    }
    for (const l of rejects) {
      if ((await client.query(CHEN_LOI, [job, ten, l.head, l.lineHash, l.repeatNo, schedule])).rowCount) loiMoi.push(l);
    }
    await client.query(thu ? "ROLLBACK" : "COMMIT");
    return { them, buocLa: [...buocLa], loiMoi, tenLa, ma: loiMoi.length || buocLa.size || tenLa ? 3 : 0 };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

async function motJob(client, khai, { kiemSo, log, thu, cungLog, soCuoi }) {
  const ten = tenMuc(khai);
  const che = mangTenNguon(khai);
  if (kiemSo) {
    const k = await kiem(client, { ...khai, schedule: lichCua(khai) }, { log });
    if (k.trongLog === 0) console.error(`${ten}: không có dòng JOB STEP nào để so`);
    else {
      console.log(`${ten}: trong log ${k.trongLog} · trong sổ ${k.trongSo} (${phanTram(k.trongSo, k.trongLog)}) · không đọc được ${k.khongDocDuoc}`
        + ` · chờ nạp ${k.choNap} · lượt 7 ngày ${k.luot7Ngay} · không rõ ngày ${k.khongRoNgay}`);
    }
    for (const d of k.thieu) console.error(`${ten}: ${d}`);
    return k.ma;
  }
  const { them, buocLa, loiMoi, tenLa, ma } = await napJob(client, khai, { log, thu, cungLog, soCuoi });
  console.log(`${thu ? "chạy thử, không ghi — " : ""}${ten}: thêm ${them} dòng bước`);
  for (const l of loiMoi) console.error(`${ten}: dòng ${l.lineNo} không đọc được${che ? "" : `: ${l.head}`}`);
  for (const b of buocLa) console.error(`${ten}: bước lạ: ${che ? bamNgan(b) : b}`);
  if (tenLa) console.error(`${ten}: tên tác vụ lạ: dòng JOB STEP mới nhất của log không khớp khai báo nào`);
  return ma;
}

/** Hai đường trỏ cùng một tệp (symlink) phải ra cùng khoá; tệp chưa có thì so theo đường. */
function duongThat(log) {
  try {
    return realpathSync(log);
  } catch {
    return path.resolve(log);
  }
}

/** Các mục phải chạy kèm log, và lỗi biết trước khi mở log: lịch không cài, hai tệp lịch cùng nhãn, hay hai lịch cùng tác vụ trỏ một log. */
function sapMuc({ log, lich }) {
  const cai = log ? [] : docLich(lich);
  const muc = (log ? JOBS : MUC).map((khai) => ({ khai, log: log ?? logCua(khai, cai, GOC) }));
  const thay = new Map();
  for (const m of muc) {
    if (!m.log) {
      m.loi = `lịch vắng: ${tenMuc(m.khai)}`;
      continue;
    }
    if (m.khai.label && cai.filter((l) => l.label && khopTen(l.label, m.khai.label)).length > 1) {
      m.loi = `lịch trùng nhãn: ${tenMuc(m.khai)}`;
      continue;
    }
    const that = duongThat(m.log);
    m.soCuoi = cai.some((l) => l.label && m.khai.label && khopTen(l.label, m.khai.label));
    m.cungLog = muc.filter((x) => x.log && duongThat(x.log) === that).map((x) => x.khai.job);
    const khoa = `${that}\n${m.khai.job}`;
    if (thay.has(khoa)) m.loi = `hai lịch cùng log: ${thay.get(khoa)}, ${tenMuc(m.khai)}`;
    else thay.set(khoa, tenMuc(m.khai));
  }
  return muc;
}

async function main() {
  const { values } = parseArgs({ options: {
    thu: { type: "boolean", default: false }, kiem: { type: "boolean", default: false }, phu: { type: "boolean", default: false },
    log: { type: "string" }, lich: { type: "string", default: path.join(os.homedir(), "Library/LaunchAgents") },
  } });
  if (values.phu) {
    const kq = doPhu(docLich(values.lich), { MUC, CHUA_IN });
    const { ra, loi } = dongPhu(kq);
    for (const d of ra) console.log(d);
    for (const d of loi) console.error(d);
    return kq.ma;
  }
  if (!process.env.DATABASE_URL) throw new LoiBiet("thiếu DATABASE_URL", 1);
  let client;
  try {
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  } catch (e) {
    // Chỉ in mã lỗi: thông điệp gốc có thể mang chuỗi kết nối.
    throw new LoiBiet(`không nối được DB (${e.code ?? e.name})`, 1);
  }
  try {
    await doiDaAp(client);
    let ma = 0;
    for (const { khai, log, cungLog, soCuoi, loi } of sapMuc(values)) {
      if (loi) {
        console.error(`so-luot-chay: ${loi}`);
        ma ||= 2;
        continue;
      }
      // Job này hỏng thì job sau vẫn chạy; giữ mã khác 0 đầu tiên, như job_run của scripts/lib/job-step.sh.
      let maJob;
      try {
        maJob = await motJob(client, khai, { kiemSo: values.kiem, log, thu: values.thu, cungLog, soCuoi });
      } catch (e) {
        if (e.path !== log) throw e;
        console.error(`so-luot-chay: log vắng: ${khai.ten ?? path.basename(log)} (${e.code})`);
        maJob = 2;
      }
      ma ||= maJob;
    }
    return ma;
  } finally {
    await client.end();
  }
}

// launchd gọi qua symlink ~/dev/one-invest: so chuỗi thô thì main không chạy và lượt thoát 0 im lặng.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(TEP_NAY)) {
  try {
    process.exitCode = await main();
  } catch (e) {
    console.error(`so-luot-chay: ${e.message}`);
    process.exitCode = e.ma ?? 1;
  }
}
