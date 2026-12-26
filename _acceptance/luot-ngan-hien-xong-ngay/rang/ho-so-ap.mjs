#!/usr/bin/env node
// ho-so-ap.mjs — BT33 E6 (AC-5), khuôn của BT6 E11. Gọi từ chay.sh migration. Lệnh trong hồ sơ gọi `docker exec … one-invest-db … -d oneinvest`: ở đây một `docker` thay
// (Khối chạy không có `set -e`, như khi dán vào cửa sổ lệnh: mã thoát chỉ đúng nếu các bước tự nối bằng «&&».)
// đứng đầu PATH đổi đúng tên container sang cụm dùng một lần, trong cụm ấy có DB tên `oneinvest`. HOME là thư mục tạm. Không lệnh nào tới DB máy thu.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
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
    doi(m, `BT33-AC-5 hồ sơ áp thiếu khối ${k}`);
    doi(!/DATABASE_URL|5433/.test(m[1]), `khối ${k} tự đặt địa chỉ DB: không chạy thử được`);
    doi(!m[1].includes("#"), `khối ${k} có chú thích «#»: dán vào zsh tương tác sẽ hỏng`);
    return [k, m[1]];
  }));
}

const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const TMP = mkdtempSync(path.join(tmpdir(), "bt33-ap-"));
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
    throw new Error(`BT33-AC-5 khối ${ten} thoát ${kq.status}:\n${che.slice(-1500)}`);
  }
  return kq.stdout;
}
const cot = async () => (await client.query("SELECT table_name || '.' || column_name AS c FROM information_schema.columns WHERE table_name IN ('job_step_runs', 'job_step_rejects', 'job_runs') ORDER BY table_name, ordinal_position")).rows.map((r) => r.c);
const dem = async () => (await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n;
const viewDef = async () => (await client.query("SELECT pg_get_viewdef('job_runs'::regclass) AS d")).rows[0].d;
const cuoi = async () => (await client.query("SELECT status, steps_seen FROM job_runs WHERE schedule = 'cloud-sync' ORDER BY started_at DESC LIMIT 1")).rows[0];

try {
  const chu = readFileSync(path.join(DAY, "../ap-may-thu.md"), "utf8");
  const khoi = rut(chu);
  await quanTri.connect();
  await quanTri.query("CREATE DATABASE oneinvest");
  await client.connect();
  for (const f of ["178_so_luot_chay", "182_so_luot_chay_theo_lich"]) await client.query(readFileSync(path.join(KHO, `db/migrations/${f}.sql`), "utf8"));
  const env = dungMay();
  // Lượt mới nhất của Đồng bộ máy chủ là lượt một bước vừa kết, đúng thứ hồ sơ hứa đổi trên màn.
  const cs = MUC_THAT.find((m) => m.schedule === "cloud-sync");
  appendFileSync(path.join(TMP, "cloud-sync.log"), `JOB STEP [${cs.job}] bước ${cs.shortForms[0][0]} mã 0 giây 1 nhanh 0 luc ${new Date().toISOString().replace(/\.\d+Z$/, "Z")}\n`);
  const [cot182, view182] = [await cot(), await viewDef()];
  const NAP = "node pipeline/so-luot-chay/nap.mjs";
  chay("nạp trước khi áp", NAP, env);
  const n = await dem();
  doi((await cuoi()).status === "open", "trước khi áp lượt một bước phải còn «đang chạy»");

  chay("SAO-LUU", khoi["SAO-LUU"], env);
  const kho = path.join(TMP, "onehub-backups/db");
  const luu = readdirSync(kho).find((f) => /^truoc-bt33-.*\.sql$/.test(f));
  doi(luu && readFileSync(path.join(kho, luu), "utf8").includes("COPY public.job_step_runs"), "tệp sao lưu trống hoặc thiếu dòng của job_step_runs");

  chay("AP", khoi.AP, env);
  doi((await viewDef()) !== view182 && JSON.stringify(await cot()) === JSON.stringify(cot182), "sau khối AP phải đổi định nghĩa view và giữ nguyên cột");
  const sau = await cuoi();
  doi(sau.status === "ok" && sau.steps_seen === 1 && (await dem()) === n, `sau khối AP lượt một bước ra ${sau.status}, sổ ${await dem()} dòng`);
  const kiem = chay("KIEM", khoi.KIEM, env);
  doi(/lệch 0 · đang chạy thành xong 1 · dấu kết không có căn cứ 0/.test(kiem), `khối KIEM không in đủ ba số: ${kiem.slice(-300)}`);

  const phaiHong = async (ten, lam, tra, cau) => {
    await lam();
    let loi = "";
    try {
      chay(ten, khoi[ten], env);
    } catch (e) {
      loi = e.message;
    }
    await tra();
    doi(loi.includes(cau), `chiều đỏ lọt ở khối ${ten}: đáng lẽ «${cau}»`);
  };
  // Một lượt cũ đổi trạng thái thì khối KIEM phải đỏ.
  const id = (await client.query("SELECT id FROM job_step_runs WHERE schedule = 's06-ngay' ORDER BY id LIMIT 1")).rows[0].id;
  const dat = (ma) => () => client.query("UPDATE job_step_runs SET exit_code = $1 WHERE id = $2", [ma, id]);
  await phaiHong("KIEM", dat(9), dat(0), "BT33 lệch trạng thái: s06-ngay: ok → failed");
  // Bộ nạp hỏng thì view không được đổi.
  await client.query(readFileSync(path.join(KHO, "db/migrations/lui/lui-186.sql"), "utf8"));
  const lich = path.join(TMP, "Library/LaunchAgents");
  await phaiHong("AP", () => renameSync(lich, `${lich}.giu`), () => renameSync(`${lich}.giu`, lich), "khối AP thoát");
  doi((await viewDef()) === view182, "khối AP vẫn áp view sau khi bộ nạp hỏng");
  chay("AP", khoi.AP, env);

  // Lùi mã gỡ tệp lùi khỏi kho: khối LUI chỉ được đọc bản chép ở thư mục sao lưu.
  doi(!khoi.LUI.includes("db/migrations"), "khối LUI đọc tệp trong kho, mà lùi mã sẽ gỡ tệp ấy");
  chay("LUI", khoi.LUI, env);
  doi((await viewDef()) === view182 && (await dem()) === n, "sau khối LUI view không về 182 hoặc mất dòng");

  for (const k of KHOI) {
    let cau = "";
    try {
      rut(chu.replace(`<!-- <<<${k} -->`, ""));
    } catch (e) {
      cau = e.message;
    }
    doi(cau === `BT33-AC-5 hồ sơ áp thiếu khối ${k}`, `chiều đỏ lọt: bỏ khối ${k} mà không bị gọi tên`);
  }
  console.log(`BT33-AC-5 hồ sơ áp đạt: khối SAO-LUU, AP, KIEM, LUI chạy nguyên văn · lượt một bước «đang chạy» → «xong» · ${n} dòng còn đủ · view về đúng 182 sau khi lùi · bộ nạp hỏng thì không áp view · lượt cũ đổi trạng thái thì khối KIEM đỏ · bỏ khối nào cũng bị gọi tên`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
  await quanTri.end().catch(() => {});
  rmSync(TMP, { recursive: true, force: true });
}
