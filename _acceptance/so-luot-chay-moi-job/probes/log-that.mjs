#!/usr/bin/env node
// log-that.mjs — BT6 E6 (AC-6). Gọi từ log-that.sh; `--soat` chỉ kiểm bản chép log đã đủ (3 khi thiếu), không cần DB.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { khopTen } from "../../../pipeline/so-luot-chay/lich.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const NAP = path.join(KHO, "pipeline/so-luot-chay/nap.mjs");
const TRAN = { dau: 60_000, lai: 5_000 };
const tenNgan = (m) => m.ten ?? m.schedule;
const GOC_LOG = process.env.SLM_LOG_THAT;

/** Bản chép: mỗi lịch một tệp plist và một log cùng tên với StandardOutPath. Ném `ma: 3` khi thiếu. */
function docBanChep(dir) {
  const thieu = (cau) => Object.assign(new Error(`thiếu bản chép log thật: ${cau}`), { ma: 3 });
  if (!dir || !existsSync(dir)) throw thieu("không có thư mục bản chép");
  const lich = readdirSync(dir).filter((f) => f.endsWith(".plist")).map((f) => {
    const chu = readFileSync(path.join(dir, f), "utf8");
    const o = (k) => new RegExp(`<key>${k}</key>\\s*<string>([^<]*)`).exec(chu)?.[1] ?? "";
    return { nhan: o("Label"), chu, log: o("StandardOutPath") };
  });
  return MUC.map((m) => {
    const l = lich.find((x) => khopTen(x.nhan, m.label));
    if (!l) throw thieu(`lịch ${m.schedule}`);
    const log = path.join(dir, path.basename(l.log));
    if (!existsSync(log) || statSync(log).size === 0) throw thieu(`log của ${m.schedule}`);
    return { ...m, ngan: tenNgan(m), nhan: l.nhan, plist: l.chu, logGoc: l.log, nguon: log };
  });
}

let muc;
try {
  muc = docBanChep(GOC_LOG);
} catch (e) {
  if (!e.ma) throw e;
  console.error(e.message);
  process.exit(e.ma);
}
if (process.argv[2] === "--soat") process.exit(0);

const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const TMP = mkdtempSync(path.join(tmpdir(), "slm-log-"));
const LICH = path.join(TMP, "lich");
mkdirSync(LICH);
for (const m of muc) {
  m.log = path.join(TMP, path.basename(m.nguon));
  copyFileSync(m.nguon, m.log);
  writeFileSync(path.join(LICH, `${m.nhan}.plist`), m.plist.replaceAll(m.logGoc, m.log));
}
const client = new Client({ connectionString: process.env.DATABASE_URL });
const mot = async (cau, ts) => (await client.query(cau, ts)).rows[0];
const doi = (dung, cau) => {
  if (!dung) throw new Error(cau);
};

/** Chạy bộ nạp như lịch chạy. Không in đầu ra của nó: dòng của mục S06 mang tên thật. */
function nap(...co) {
  const t0 = performance.now();
  const kq = spawnSync(process.execPath, [NAP, "--lich", LICH, ...co], { encoding: "utf8", env: { ...process.env } });
  return { ma: kq.status, ms: Math.round(performance.now() - t0), ra: kq.stdout + kq.stderr };
}
const themCua = (ra) => [...ra.matchAll(/: thêm (\d+) dòng bước$/gm)].map((x) => Number(x[1]));
const kiemTran = (ms, tran, ten) => doi(ms <= tran, `SLM-AC-6 vượt trần: ${ten} ${ms} mili giây, trần ${tran}`);

const TEN_THAT = new Map();
async function trangThai() {
  const ra = {};
  for (const m of muc) {
    const { rows } = await client.query("SELECT job, status, count(*)::int AS n FROM job_runs WHERE schedule = $1 GROUP BY 1, 2", [m.schedule]);
    const cua = rows.filter((r) => khopTen(r.job, m.job));
    if (cua[0]) TEN_THAT.set(m.ngan, cua[0].job);
    const dong = await mot("SELECT count(*)::int AS n FROM job_step_runs WHERE schedule = $1 AND job = $2", [m.schedule, TEN_THAT.get(m.ngan)]);
    ra[m.ngan] = { dong: dong.n, ok: 0, failed: 0, incomplete: 0, open: 0, ...Object.fromEntries(cua.map((r) => [r.status, r.n])) };
  }
  return ra;
}
function demRieng(luc) {
  const tep = path.join(TMP, "muc.json");
  writeFileSync(tep, JSON.stringify(muc.map((m) => ({ ten: m.ngan, job: m.job, steps: m.steps, oldSteps: m.oldSteps, shortForms: m.shortForms, log: m.log }))));
  return JSON.parse(execFileSync("python3", ["-I", path.join(DAY, "dem-rieng.py"), tep, String(luc)], { encoding: "utf8" }));
}
function soLuot(so, rieng) {
  const lech = muc.map((m) => m.ngan).filter((t) => JSON.stringify(so[t]) !== JSON.stringify(rieng[t]));
  doi(lech.length === 0, `SLM-AC-6 lệch số lượt: ${lech.map((t) => `${t} sổ ${JSON.stringify(so[t])} đếm riêng ${JSON.stringify(rieng[t])}`).join(" · ")}`);
}
const phaiDo = async (ham, cau) => {
  try {
    await ham();
  } catch (e) {
    if (e.message.includes(cau)) return;
    throw e;
  }
  throw new Error(`chiều đỏ lọt: đáng lẽ «${cau}»`);
};
const bamSo = async (den) => (await mot("SELECT md5(string_agg(t::text, E'\\n' ORDER BY id)) AS b FROM job_step_runs t WHERE id <= $1", [den])).b;

/** Lượt mới của một mục, khuôn của scripts/lib/job-step.sh, kết thúc lần lượt trước `xong` 10 giây một bước. */
const luotMoi = (m, xong) => {
  const ten = TEN_THAT.get(m.ngan);
  return m.buoc.map((b, i) => `JOB STEP [${ten}] bước ${b} mã 0 giây 7 nhanh 0 luc ${new Date(xong - (m.buoc.length - 1 - i) * 10_000).toISOString().replace(/\.\d+Z$/, "Z")}\n`);
};
const trangThaiCuoi = async (m) => mot(`SELECT r.status, r.steps_seen FROM job_runs r JOIN job_step_runs s USING (schedule, job, run_key)
  WHERE r.schedule = $1 AND r.job = $2 ORDER BY s.id DESC LIMIT 1`, [m.schedule, TEN_THAT.get(m.ngan)]);

try {
  await client.connect();
  doi((await mot("SELECT count(*)::int AS n FROM job_step_runs")).n === 0, "sổ của cụm dùng một lần phải trống lúc đầu");

  const dau = nap();
  const luc = Date.now() / 1000;
  doi(dau.ma === 0, `lần nạp đầu thoát ${dau.ma}`);
  kiemTran(dau.ms, TRAN.dau, "lần đầu");
  const so = await trangThai();
  const rieng = demRieng(luc);
  soLuot(so, rieng);
  for (const [t, x] of Object.entries(so)) console.log(`${t}: ${x.dong} dòng · ok ${x.ok} · failed ${x.failed} · incomplete ${x.incomplete} · open ${x.open}`);

  const lai = nap();
  doi(lai.ma === 0 && themCua(lai.ra).length === muc.length && themCua(lai.ra).every((n) => n === 0), `nạp lại: mã ${lai.ma}, thêm ${themCua(lai.ra).join(",")}`);
  kiemTran(lai.ms, TRAN.lai, "nạp lại");
  const kiem = nap("--kiem");
  doi(kiem.ma === 0 && (kiem.ra.match(/\(100%\)/g) ?? []).length === muc.length, `--kiem thoát ${kiem.ma}`);

  await phaiDo(() => kiemTran(lai.ms, 1, "nạp lại"), "vượt trần");
  for (const m of muc) {
    await client.query("BEGIN");
    const id = (await mot("SELECT max(s.id) AS id FROM job_step_runs s JOIN job_runs r USING (schedule, job, run_key) WHERE r.status = 'ok' AND r.schedule = $1 AND r.job = $2", [m.schedule, TEN_THAT.get(m.ngan)])).id;
    await client.query("UPDATE job_step_runs SET exit_code = 99 WHERE id = $1", [id]);
    const hong = await trangThai();
    await client.query("ROLLBACK");
    await phaiDo(() => soLuot(hong, rieng), `lệch số lượt: ${m.ngan} `);
  }

  // Cắt đầu log giữa một lượt, rồi thay hẳn tệp log. Tên bước thật lấy từ sổ.
  for (const m of muc) {
    const thay = (await client.query("SELECT DISTINCT step FROM job_step_runs WHERE schedule = $1", [m.schedule])).rows.map((r) => r.step);
    m.buoc = m.steps.map((b) => thay.find((x) => khopTen(x, b)));
    doi(m.buoc.every(Boolean), `${m.ngan}: log thật chưa từng có đủ mọi bước`);
  }
  const chan = (await mot("SELECT max(id) AS id FROM job_step_runs")).id;
  const bamCu = await bamSo(chan);
  const tong = muc.reduce((n, m) => n + m.steps.length, 0);
  const demSo = async () => (await mot("SELECT count(*)::int AS n FROM job_step_runs")).n;
  const n0 = await demSo();
  const moi = new Map(muc.map((m) => [m.ngan, luotMoi(m, Date.now())]));
  for (const m of muc) if (m.steps.length > 1) appendFileSync(m.log, moi.get(m.ngan)[0]);
  doi(nap().ma === 0, "nạp bước đầu của lượt mới");
  for (const log of new Set(muc.map((m) => m.log))) {
    writeFileSync(log, muc.filter((m) => m.log === log).flatMap((m) => (m.steps.length > 1 ? moi.get(m.ngan).slice(1) : moi.get(m.ngan))).join(""));
  }
  const cat = nap();
  doi(cat.ma === 0 && (await demSo()) === n0 + tong, `cắt đầu log: mã ${cat.ma}, sổ thêm ${(await demSo()) - n0} dòng, đợi ${tong}`);
  for (const m of muc) {
    const t = await trangThaiCuoi(m);
    doi(t.status === "ok" && t.steps_seen === m.steps.length, `cắt đầu log: lượt bị cắt của ${m.ngan} ra ${t.status}, ${t.steps_seen} bước`);
  }
  for (const log of new Set(muc.map((m) => m.log))) {
    rmSync(log);
    writeFileSync(log, muc.filter((m) => m.log === log).flatMap((m) => luotMoi(m, Date.now() + 60 * 60_000)).join(""));
  }
  const thayTep = nap();
  doi(thayTep.ma === 0 && (await demSo()) === n0 + 2 * tong, `thay tệp log: mã ${thayTep.ma}, sổ thêm ${(await demSo()) - n0} dòng, đợi ${2 * tong}`);
  doi(nap("--kiem").ma === 0, "--kiem sau khi thay tệp log");
  doi((await bamSo(chan)) === bamCu, "cắt đầu hay thay tệp log làm đổi dòng cũ");
  doi((await mot("SELECT count(*) - count(DISTINCT (schedule, job, line_hash, repeat_no)) AS n FROM job_step_runs")).n === "0", "có dòng trùng");

  const trong = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--soat"], { env: { ...process.env, SLM_LOG_THAT: LICH }, encoding: "utf8" });
  doi(trong.status === 3 && trong.stderr.startsWith("thiếu bản chép log thật: "), `thiếu bản chép log phải thoát 3, đang thoát ${trong.status}`);
  console.log(`SLM-AC-6 đạt: lần đầu ${dau.ms} mili giây · nạp lại ${lai.ms} mili giây, thêm 0 · --kiem 100% ở ${muc.length} mục · cắt đầu và thay tệp giữ nguyên dòng cũ · chiều đỏ: trần, ${muc.length} mục lệch số, thiếu bản chép`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
  rmSync(TMP, { recursive: true, force: true });
}
