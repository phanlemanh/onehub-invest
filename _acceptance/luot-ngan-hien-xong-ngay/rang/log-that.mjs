#!/usr/bin/env node
// log-that.mjs — BT33 E4 (AC-4), trên bản chép nhật ký đã che của BT6 (~/.local/share/onehub/log-bt6, 23/12). Bản chép có bảy mục; lịch khai sau
// ngày chép không đo ở đây. Dòng dấu của Đồng bộ máy chủ đã bị che, nên lượt bốn bước đo ở E2. Chỉ in tên ngắn và số đếm.
//   soat               bản chép đủ thì 0, thiếu thì 3
//   nap goc|cay <ra>   trong một cụm dùng một lần: nạp bằng bộ nạp của commit gốc với view 182, hay của cây với view 186; ghi mọi mã lượt và trạng thái
//   so <goc> <cay>     so hai bản ghi ấy
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { SHA_GOC as SHA } from "../../../pipeline/scripts/so-luot-chay-cloud-sync-gia.mjs";
import { bam, khopTen } from "../../../pipeline/so-luot-chay/lich.mjs";

const DAY = import.meta.dirname;
const KHO = path.resolve(DAY, "../../..");
const GOC_LOG = process.env.BT33_LOG_THAT ?? path.join(homedir(), ".local/share/onehub/log-bt6");
const BAY = ["s06-ngay", "cloud-sync", "s03-nap-15phut", "s03-nap-dem", "s03-nap-dem/doc-gop", "nap-s05", "so-luot-chay"];
const TRAN_LAI = 5_000;
const tenNgan = (m) => m.ten ?? m.schedule;
const doi = (dung, cau) => {
  if (!dung) throw new Error(cau);
};

function banChep() {
  const thieu = (cau) => Object.assign(new Error(`thiếu bản chép nhật ký: ${cau}`), { ma: 3 });
  if (!existsSync(GOC_LOG)) throw thieu("không có thư mục bản chép");
  const lich = readdirSync(GOC_LOG).filter((f) => f.endsWith(".plist")).map((f) => {
    const chu = readFileSync(path.join(GOC_LOG, f), "utf8");
    const o = (k) => new RegExp(`<key>${k}</key>\\s*<string>([^<]*)`).exec(chu)?.[1] ?? "";
    return { nhan: o("Label"), log: o("StandardOutPath") };
  });
  return BAY.map((ngan) => {
    const m = MUC.find((x) => tenNgan(x) === ngan);
    if (!m) throw new Error(`bản khai không còn mục ${ngan}`);
    const l = lich.find((x) => khopTen(x.nhan, m.label));
    const log = l && path.join(GOC_LOG, path.basename(l.log));
    if (!log || !existsSync(log) || statSync(log).size === 0) throw thieu(`mục ${ngan}`);
    return { ...m, ngan, log };
  });
}

/** Bản chép bộ nạp ở thư mục tạm: `goc` lấy mọi tệp ở commit gốc; `pha` sửa đúng một chỗ của gom.mjs. */
async function boNap(tam, ten, { goc = false, pha = null } = {}) {
  const d = path.join(tam, ten);
  mkdirSync(d);
  symlinkSync(path.join(KHO, "pipeline/node_modules"), path.join(d, "node_modules"));
  cpSync(path.join(KHO, "pipeline/so-luot-chay"), path.join(d, "so-luot-chay"), { recursive: true });
  if (goc) for (const t of readdirSync(path.join(d, "so-luot-chay")).filter((f) => f.endsWith(".mjs"))) {
    writeFileSync(path.join(d, "so-luot-chay", t), execFileSync("git", ["-C", KHO, "show", `${SHA}:pipeline/so-luot-chay/${t}`]));
  }
  if (pha) {
    const f = path.join(d, "so-luot-chay/gom.mjs");
    const chu = readFileSync(f, "utf8");
    doi(chu.split(pha[0]).length === 2, "bản phá: không thấy đúng một chỗ");
    writeFileSync(f, chu.replace(pha[0], () => pha[1]));
  }
  const nhap = (t) => import(pathToFileURL(path.join(d, "so-luot-chay", t)));
  const [{ napJob }, { MUC: muc }] = await Promise.all(["nap.mjs", "job-theo-lich.mjs"].map(nhap));
  return { napJob, khai: (ngan) => muc.find((x) => tenNgan(x) === ngan) };
}

const chup = async (db) => ({
  dong: Object.fromEntries((await db.query("SELECT schedule, md5(job) AS j, line_hash || '#' || repeat_no AS k, run_key FROM job_step_runs")).rows.map((r) => [`${r.schedule}|${r.j}|${r.k}`, r.run_key])),
  luot: (await db.query(`SELECT r.schedule, r.job, r.run_key, r.status, r.steps_seen, r.steps_expected, m.id = max(m.id) OVER (PARTITION BY r.schedule, r.job) AS cuoi
    FROM job_runs r JOIN (SELECT schedule, job, run_key, max(id) AS id FROM job_step_runs GROUP BY 1, 2, 3) m USING (schedule, job, run_key)`)).rows
    .map(({ job, ...r }) => ({ ...r, j: bam(job) })),
});

function soHai(a, b) {
  const khoa = Object.keys(a.dong);
  doi(khoa.length > 0 && khoa.length === Object.keys(b.dong).length, `BT33 khác số dòng: ${khoa.length} và ${Object.keys(b.dong).length}`);
  const lech = khoa.filter((k) => a.dong[k] !== b.dong[k]);
  doi(lech.length === 0, `BT33 khác mã lượt: ${lech.length} dòng`);
  const kb = (r) => `${r.schedule}|${r.j}|${r.run_key}`;
  const sau = new Map(b.luot.map((r) => [kb(r), r]));
  const khac = a.luot.filter((r) => sau.get(kb(r))?.status !== r.status);
  const ngoai = khac.filter((r) => !(r.cuoi && r.steps_seen < r.steps_expected));
  doi(ngoai.length === 0, `BT33 khác trạng thái: ${ngoai.length} lượt ngoài lượt mới nhất ngắn`);
  return { dong: khoa.length, luot: a.luot.length, moiNhat: khac.length };
}

async function nap(ben, ra) {
  const muc = banChep();
  const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  const tam = mkdtempSync(path.join(tmpdir(), "bt33-log-"));
  try {
    await db.connect();
    doi((await db.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n === 0, "sổ của cụm dùng một lần phải trống lúc đầu");
    await db.query(readFileSync(path.join(KHO, ben === "goc" ? "db/migrations/lui/lui-186.sql" : "db/migrations/186_luot_ngan_hien_xong_ngay.sql"), "utf8"));
    const bo = await boNap(tam, ben, { goc: ben === "goc" });
    const mot = async (m) => (await bo.napJob(db, bo.khai(m.ngan), { log: m.log })).them;
    const t0 = performance.now();
    for (const m of muc) doi((await mot(m)) > 0, `${m.ngan}: không nạp dòng nào`);
    const t1 = performance.now();
    let lai = 0;
    for (const m of muc) lai += await mot(m);
    const kq = { ...(await chup(db)), dauMs: Math.round(t1 - t0), laiMs: Math.round(performance.now() - t1), lai, luc: Date.now() / 1000 };
    writeFileSync(ra, JSON.stringify(kq));
  } finally {
    await db.end().catch(() => {});
    rmSync(tam, { recursive: true, force: true });
  }
}

/** Cấy một bước chưa khai vào giữa một lượt đủ bước, liền kề trong giây: mã gốc và mã cây giữ nó ở lượt ấy, bản phá mở lượt mới. */
async function chieuDo() {
  const tam = mkdtempSync(path.join(tmpdir(), "bt33-do-"));
  try {
    const cs = MUC.find((m) => m.schedule === "cloud-sync");
    const tu = Date.now() - 3_600_000;
    const buoc = [...cs.steps.slice(0, 5), "buoc-cay", ...cs.steps.slice(5)];
    const { docLog } = await import("../../../pipeline/so-luot-chay/doc.mjs");
    const log = buoc.map((b, i) => `JOB STEP [${cs.job}] bước ${b} mã 0 giây 1 nhanh 0 luc ${new Date(tu + i * 1000).toISOString().replace(/\.\d+Z$/, "Z")}\n`).join("");
    const { rows } = docLog(Buffer.from(log), cs.job);
    doi(rows.length === 12, "nhật ký cấy phải có 12 dòng");
    await boNap(tam, "goc", { goc: true });
    await boNap(tam, "pha", { pha: ["return so[i] === null ? buocLaMoLuot(luot, i, nghi) : so[i] <= luot.stepNo;", "return so[i] === null || so[i] <= luot.stepNo;"] });
    const gom = async (f) => {
      const { ganLuot } = await import(pathToFileURL(f));
      const r = ganLuot(rows, { cuoi: null, daCo: new Set(), steps: cs.steps, oldSteps: cs.oldSteps, shortForms: cs.shortForms, dauKet: cs.dauKet });
      return { dong: Object.fromEntries(r.map((x) => [x.lineHash, x.runKey])), luot: [] };
    };
    const goc = await gom(path.join(tam, "goc/so-luot-chay/gom.mjs"));
    soHai(goc, await gom(path.join(KHO, "pipeline/so-luot-chay/gom.mjs")));
    let cau = "";
    try {
      soHai(goc, await gom(path.join(tam, "pha/so-luot-chay/gom.mjs")));
    } catch (e) {
      cau = e.message;
    }
    doi(cau.startsWith("BT33 khác mã lượt"), `chiều đỏ lọt: mọi bước lạ mở lượt mới mà ra «${cau}»`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

async function so(tepGoc, tepCay) {
  const muc = banChep();
  const [goc, cay] = [tepGoc, tepCay].map((t) => JSON.parse(readFileSync(t, "utf8")));
  const kq = soHai(goc, cay);
  doi(cay.lai === 0 && goc.lai === 0, `nạp lại thêm ${cay.lai} dòng`);
  doi(cay.laiMs < TRAN_LAI, `BT33 nạp lại ${cay.laiMs} mili giây, trần ${TRAN_LAI}`);
  const tam = mkdtempSync(path.join(tmpdir(), "bt33-dem-"));
  try {
    const tep = path.join(tam, "muc.json");
    writeFileSync(tep, JSON.stringify(muc.map((m) => ({ ten: m.ngan, job: m.job, steps: m.steps, oldSteps: m.oldSteps, shortForms: m.shortForms, dauKet: m.dauKet, log: m.log }))));
    const rieng = JSON.parse(execFileSync("python3", ["-I", path.join(DAY, "dem-rieng.py"), tep, String(cay.luc)], { encoding: "utf8" }));
    for (const m of muc) {
      const cua = cay.luot.filter((r) => r.schedule === m.schedule && (m.job.startsWith("sha256:") ? `sha256:${r.j}` === m.job : r.j === bam(m.job)));
      const { dong, ...dem } = rieng[m.ngan];
      const cuaSo = { ok: 0, failed: 0, incomplete: 0, open: 0 };
      for (const r of cua) cuaSo[r.status] += 1;
      doi(JSON.stringify(cuaSo) === JSON.stringify(dem), `BT33 lệch bộ đếm riêng ở ${m.ngan}: sổ ${JSON.stringify(cuaSo)}, đếm riêng ${JSON.stringify(dem)}`);
      console.log(`${m.ngan}: ${dong} dòng · ok ${dem.ok} · failed ${dem.failed} · incomplete ${dem.incomplete} · open ${dem.open}`);
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  await chieuDo();
  const trong = spawnSync(process.execPath, [import.meta.filename, "soat"], { env: { ...process.env, BT33_LOG_THAT: path.join(tmpdir(), "bt33-khong-co") }, encoding: "utf8" });
  doi(trong.status === 3, `thiếu bản chép phải thoát 3, đang thoát ${trong.status}`);
  console.log(`BT33-AC-4 đạt: ${kq.dong} dòng, 0 khác mã lượt · ${kq.luot} lượt, 0 khác trạng thái ngoài lượt mới nhất ngắn (${kq.moiNhat}) · bảy mục khớp bộ đếm riêng · lần đầu ${cay.dauMs} mili giây, nạp lại ${cay.laiMs} mili giây thêm 0 · chiều đỏ: bước lạ mở lượt mới bị gọi tên, thiếu bản chép thoát 3`);
}

try {
  const [lenh, a, b] = process.argv.slice(2);
  if (lenh === "soat") banChep();
  else if (lenh === "nap") await nap(a, b);
  else if (lenh === "so") await so(a, b);
  else throw new Error("dùng: log-that.mjs soat | nap goc|cay <ra> | so <goc> <cay>");
} catch (e) {
  console.error(e.message);
  process.exitCode = e.ma ?? 1;
}
