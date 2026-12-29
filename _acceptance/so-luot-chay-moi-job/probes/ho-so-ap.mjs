#!/usr/bin/env node
// ho-so-ap.mjs — BT6 E11 (AC-8). Gọi từ ho-so-ap.sh. Lệnh trong hồ sơ gọi `docker exec … one-invest-db … -d oneinvest`: ở đây một `docker` thay
// (Khối chạy không có `set -e`, như khi dán vào cửa sổ lệnh: mã thoát chỉ đúng nếu các bước tự nối bằng «&&».)
// đứng đầu PATH đổi đúng tên container sang cụm dùng một lần, trong cụm ấy có DB tên `oneinvest`. HOME là thư mục tạm. Không lệnh nào tới DB máy thu.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { MUC_THAT, chuPlist } from "../../../pipeline/scripts/so-luot-chay-tep-boc.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const CT = process.env.DB_THU_CONTAINER;
const KHOI = ["SAO-LUU", "AP", "KIEM", "LUI"];
const doi = (dung, cau) => {
  if (!dung) throw new Error(cau);
};
doi(/^one-invest-db-thu-[a-z0-9-]*\d+$/.test(CT ?? ""), "chỉ chạy dưới db/db-thu.sh --chay-trong");

/** Rút từng khối lệnh giữa hai mốc. Thiếu khối nào thì đỏ gọi tên khối ấy. */
function rut(chu) {
  return Object.fromEntries(KHOI.map((k) => {
    const m = new RegExp(`<!-- <<<${k} -->\\n\`\`\`bash\\n([\\s\\S]*?)\\n\`\`\`\\n<!-- ${k}>>> -->`).exec(chu);
    doi(m, `SLM-AC-8 hồ sơ áp thiếu khối ${k}`);
    doi(!/DATABASE_URL|5433/.test(m[1]), `khối ${k} tự đặt địa chỉ DB: không chạy thử được`);
    doi(!m[1].includes("#"), `khối ${k} có chú thích «#»: dán vào zsh tương tác sẽ hỏng`);
    return [k, m[1]];
  }));
}

const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const TMP = mkdtempSync(path.join(tmpdir(), "slm-ap-"));
const url = new URL(process.env.DATABASE_URL);
const quanTri = new Client({ connectionString: url.href });
url.pathname = "/oneinvest";
const client = new Client({ connectionString: url.href });

function dungMay() {
  const lich = path.join(TMP, "Library/LaunchAgents");
  mkdirSync(lich, { recursive: true });
  const chu = {};
  for (const m of MUC_THAT) {
    const nay = Date.now();
    chu[m.schedule] = (chu[m.schedule] ?? "") + m.steps.map((b, i) =>
      `JOB STEP [${m.job}] bước ${b} mã 0 giây 2 nhanh 0 luc ${new Date(nay - (m.steps.length - i) * 3000).toISOString().replace(/\.\d+Z$/, "Z")}\n`).join("");
    writeFileSync(path.join(lich, `${m.label}.plist`), chuPlist(m.label, path.join(TMP, `${m.schedule}.log`)));
  }
  for (const [s, c] of Object.entries(chu)) writeFileSync(path.join(TMP, `${s}.log`), c);
  const bin = path.join(TMP, "bin");
  mkdirSync(bin);
  const that = execFileSync("bash", ["-c", "command -v docker"], { encoding: "utf8" }).trim();
  writeFileSync(path.join(bin, "docker"), `#!/usr/bin/env bash
co=0; a=()
for x in "$@"; do if [ "$x" = one-invest-db ]; then a+=("${CT}"); co=1; else a+=("$x"); fi; done
[ "$1" = exec ] && [ "$co" = 1 ] || { echo "docker thay: lệnh ngoài khuôn"; exit 90; }
exec "${that}" "\${a[@]}"
`);
  chmodSync(path.join(bin, "docker"), 0o755);
  const env = { PATH: `${bin}:${process.env.PATH}`, HOME: TMP, DATABASE_URL: url.href, DOCKER_HOST: process.env.DOCKER_HOST ?? "", DOCKER_CONFIG: process.env.DOCKER_CONFIG ?? path.join(process.env.HOME, ".docker") };
  if (!env.DOCKER_HOST) delete env.DOCKER_HOST;
  const thay = execFileSync("bash", ["--noprofile", "--norc", "-c", "command -v docker"], { encoding: "utf8", env }).trim();
  doi(thay === path.join(bin, "docker"), "docker thay không đứng đầu PATH: dừng trước khi chạy lệnh nào");
  return env;
}
function chay(ten, lenh, env) {
  const kq = spawnSync("bash", ["--noprofile", "--norc", "-c", lenh], { cwd: KHO, env, encoding: "utf8" });
  if (kq.status !== 0) {
    const che = MUC_THAT.reduce((c, m) => c.replaceAll(m.job, m.schedule), kq.stdout + kq.stderr);
    throw new Error(`SLM-AC-8 khối ${ten} thoát ${kq.status}:\n${che.slice(-1500)}`);
  }
  return kq.stdout;
}
const cot = async () => (await client.query("SELECT table_name || '.' || column_name AS c FROM information_schema.columns WHERE table_name IN ('job_step_runs', 'job_step_rejects', 'job_runs') ORDER BY table_name, ordinal_position")).rows.map((r) => r.c);
const dem = async () => (await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n;

try {
  const chu = readFileSync(path.join(DAY, "../ap-may-thu.md"), "utf8");
  const khoi = rut(chu);
  await quanTri.connect();
  await quanTri.query("CREATE DATABASE oneinvest");
  await client.connect();
  await client.query(readFileSync(path.join(KHO, "db/migrations/178_so_luot_chay.sql"), "utf8"));
  const s06 = MUC_THAT.find((m) => m.schedule === "s06-ngay");
  await client.query(`INSERT INTO job_step_runs (job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, run_key, log_file, log_offset, line_hash, repeat_no)
    VALUES ($1, 'S06', $2, 1, 5, 0, 1, false, 'cu', 'x.log', 0, 'cu', 1)`, [s06.job, s06.steps[0]]);
  const env = dungMay();
  const cot178 = await cot();

  chay("SAO-LUU", khoi["SAO-LUU"], env);
  const kho = path.join(TMP, "onehub-backups/db");
  const luu = readdirSync(kho).find((f) => f.startsWith("truoc-bt6-"));
  doi(luu && statSync(path.join(kho, luu)).size > 0 && readFileSync(path.join(kho, luu), "utf8").includes("COPY public.job_step_runs"), "tệp sao lưu trống hoặc thiếu dòng của job_step_runs");

  chay("AP", khoi.AP, env);
  const them = cot178.length + 4;
  const cot182 = await cot();
  doi(cot182.length === them && ["job_step_runs.schedule", "job_step_runs.ends_run", "job_step_rejects.schedule", "job_runs.schedule"].every((c) => cot182.includes(c)), "sau khối AP lược đồ không phải 182");
  const n = await dem();
  doi(n === 1 + MUC_THAT.reduce((t, m) => t + m.steps.length, 0), `sau khối AP sổ có ${n} dòng`);

  chay("KIEM", khoi.KIEM, env);

  // Bước thử hỏng thì bước nạp không được chạy: cấy một dòng lệch khuôn, dòng mới của lượt kế không được vào sổ.
  const nhat = path.join(TMP, "so-luot-chay.log");
  const sach = readFileSync(nhat, "utf8");
  writeFileSync(nhat, `${sach}${sach.replace(/giây \d+/, "giây 9")}JOB STEP [so-luot-chay] bước cụt\n`);
  let dung = false;
  try {
    chay("AP", khoi.AP, env);
  } catch {
    dung = true;
  }
  doi(dung && (await dem()) === n, "khối AP vẫn nạp sau khi bước thử báo hỏng");
  writeFileSync(nhat, sach);

  // Lùi mã đã gỡ tệp lùi khỏi kho: khối LUI chỉ được đọc bản chép ở thư mục sao lưu.
  doi(!khoi.LUI.includes("db/migrations"), "khối LUI đọc tệp trong kho, mà lùi mã đã gỡ tệp ấy");
  chay("LUI", khoi.LUI, env);
  doi(JSON.stringify(await cot()) === JSON.stringify(cot178), "sau khối LUI lược đồ không về 178");
  doi((await dem()) === n, "khối LUI làm mất dòng");

  for (const k of KHOI) {
    let cau = "";
    try {
      rut(chu.replace(`<!-- <<<${k} -->`, ""));
    } catch (e) {
      cau = e.message;
    }
    doi(cau === `SLM-AC-8 hồ sơ áp thiếu khối ${k}`, `chiều đỏ lọt: bỏ khối ${k} mà không bị gọi tên`);
  }
  console.log(`SLM-AC-8 đạt: khối SAO-LUU, AP, KIEM, LUI chạy nguyên văn · bước thử hỏng thì không nạp, thoát 0 · lược đồ 178 → 182 → 178 · ${n} dòng còn đủ sau khi lùi · bỏ khối nào cũng bị gọi tên`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
  await quanTri.end().catch(() => {});
  rmSync(TMP, { recursive: true, force: true });
}
