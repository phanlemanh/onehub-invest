#!/usr/bin/env node
// ho-so-ap.mjs — BT7 E12 (AC-9). Gọi từ ho-so-ap.sh. Lệnh trong hồ sơ gọi `docker exec … one-invest-db … -d oneinvest`: ở đây một `docker` thay đứng đầu PATH
// đổi đúng tên container sang cụm dùng một lần, trong cụm ấy có DB tên `oneinvest`. HOME và gốc kho là thư mục tạm. Không lệnh nào tới DB máy thu.
// Khối chạy không có `set -e`, như khi dán vào cửa sổ lệnh.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BC, DS, LOAI, NAM, chuLuot, ghiLuot, idCua } from "../../../pipeline/scripts/hang-viec-bong-mau.mjs";
import { MUC_THAT, chuPlist } from "../../../pipeline/scripts/so-luot-chay-tep-boc.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const CT = process.env.DB_THU_CONTAINER;
const KHOI = ["SAO-LUU", "AP", "BAT", "KIEM", "LUI"];
const doi = (dung, cau) => {
  if (!dung) throw new Error(cau);
};
doi(/^one-invest-db-thu-[a-z0-9-]*\d+$/.test(CT ?? ""), "chỉ chạy dưới db/db-thu.sh --chay-trong");

/** Rút từng khối lệnh giữa hai mốc. Thiếu khối nào thì đỏ gọi tên khối ấy. */
function rut(chu) {
  return Object.fromEntries(KHOI.map((k) => {
    const m = new RegExp(`<!-- <<<${k} -->\\n\`\`\`bash\\n([\\s\\S]*?)\\n\`\`\`\\n<!-- ${k}>>> -->`).exec(chu);
    doi(m, `HVB-AC-9 hồ sơ áp thiếu khối ${k}`);
    doi(!/DATABASE_URL|5433/.test(m[1]), `khối ${k} tự đặt địa chỉ DB: không chạy thử được`);
    doi(!m[1].includes("#"), `khối ${k} có chú thích «#»: dán vào zsh tương tác sẽ hỏng`);
    return [k, m[1]];
  }));
}

const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const TMP = mkdtempSync(path.join(tmpdir(), "hvb-ap-"));
const [NHA, CAY] = [path.join(TMP, "nha"), path.join(TMP, "cay")];
const url = new URL(process.env.DATABASE_URL);
const quanTri = new Client({ connectionString: url.href });
url.pathname = "/oneinvest";
const client = new Client({ connectionString: url.href });
const che = (chu) => [LOAI, ...BC].reduce((c, x) => c.replaceAll(x, "<che>"), chu);

function dungMay() {
  for (const t of ["db/migrations", "pipeline/hang-viec", "pipeline/so-luot-chay", "pipeline/lib", "scripts/lib"]) cpSync(path.join(KHO, t), path.join(CAY, t), { recursive: true });
  symlinkSync(path.join(KHO, "pipeline/node_modules"), path.join(CAY, "pipeline/node_modules"));
  const snap = path.join(CAY, "collector/snapshots");
  mkdirSync(snap, { recursive: true });
  ghiLuot(snap, NAM, { bat: 0 });
  const lich = path.join(NHA, "Library/LaunchAgents");
  mkdirSync(lich, { recursive: true });
  for (const m of MUC_THAT) {
    const log = path.join(NHA, `${m.schedule}.log`);
    writeFileSync(path.join(lich, `${m.label}.plist`), chuPlist(m.label, log));
    writeFileSync(log, m.schedule === "s06-ngay" ? chuLuot({ snap: NAM.map(([v, x]) => idCua(v, x)) }) : "");
  }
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
  const env = { PATH: `${bin}:${process.env.PATH}`, HOME: NHA, DATABASE_URL: url.href, DOCKER_HOST: process.env.DOCKER_HOST ?? "", DOCKER_CONFIG: process.env.DOCKER_CONFIG ?? path.join(process.env.HOME, ".docker") };
  if (!env.DOCKER_HOST) delete env.DOCKER_HOST;
  const thay = execFileSync("bash", ["--noprofile", "--norc", "-c", "command -v docker"], { encoding: "utf8", env }).trim();
  doi(thay === path.join(bin, "docker"), "docker thay không đứng đầu PATH: dừng trước khi chạy lệnh nào");
  return env;
}
function chay(ten, lenh, env) {
  const kq = spawnSync("bash", ["--noprofile", "--norc", "-c", lenh], { cwd: CAY, env, encoding: "utf8" });
  const ra = che(kq.stdout + kq.stderr);
  if (kq.status !== 0) throw new Error(`HVB-AC-9 khối ${ten} thoát ${kq.status}:\n${ra.slice(-1500)}`);
  return ra;
}
const LUOC_DO = `SELECT string_agg(x, E'\\n' ORDER BY x) AS x FROM (
  SELECT table_name || '.' || column_name || ' ' || data_type AS x FROM information_schema.columns WHERE table_schema = 'public'
  UNION ALL SELECT 'ham ' || p.oid::regprocedure::text FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace
  UNION ALL SELECT 'trigger ' || tgname FROM pg_trigger WHERE NOT tgisinternal
  UNION ALL SELECT 'index ' || indexname FROM pg_indexes WHERE schemaname = 'public') t`;
const luocDo = async () => (await client.query(LUOC_DO)).rows[0].x;
const soDong = async () => (await client.query("SELECT count(*)::int AS n FROM work_batches")).rows[0].n;

try {
  const chu = readFileSync(path.join(DAY, "../ap-may-thu.md"), "utf8");
  const khoi = rut(chu);
  await quanTri.connect();
  await quanTri.query("CREATE DATABASE oneinvest");
  await client.connect();
  for (const m of ["178_so_luot_chay.sql", "182_so_luot_chay_theo_lich.sql"]) await client.query(readFileSync(path.join(KHO, "db/migrations", m), "utf8"));
  await client.query(`CREATE TABLE source_registry (code text PRIMARY KEY, status text NOT NULL);
    CREATE TABLE source_groups (id serial PRIMARY KEY, source_code text NOT NULL, group_key text NOT NULL, status text NOT NULL);
    INSERT INTO source_registry VALUES ('S06', 'active');
    INSERT INTO source_groups (source_code, group_key, status) VALUES ${DS.map((v) => `('S06', '${v}', 'active')`).join(", ")}`);
  const env = dungMay();
  const truoc = await luocDo();
  const LICH = "bash pipeline/so-luot-chay/chay.sh";
  doi(chay("lịch, trước khi áp", LICH, env).includes("hàng việc bóng: đang tắt"), "chưa bật mà bóng đã chạy");

  chay("SAO-LUU", khoi["SAO-LUU"], env);
  const kho = path.join(NHA, "onehub-backups/db");
  const luu = readdirSync(kho).find((f) => f.startsWith("truoc-bt7-"));
  doi(luu && readFileSync(path.join(kho, luu), "utf8").includes("CREATE TABLE public.job_step_runs") && statSync(path.join(kho, "lui-185.sql")).size > 0, "bản sao lưu trống");

  const ap = chay("AP", khoi.AP, env);
  doi(/chạy thử, không ghi — đợt gần nhất \S+, dự kiến: chạy: nạp v1, v2, v3, v4, v5 rồi 5 bước chế biến/.test(ap), `khối AP không in quyết định dự kiến:\n${ap}`);
  doi((await soDong()) === 0, "khối AP có ghi quyết định");
  doi(chay("lịch, áp rồi mà chưa bật", LICH, env).includes("hàng việc bóng: đang tắt") && (await soDong()) === 0, "áp xong mà bóng tự chạy");

  chay("BAT", khoi.BAT, env);
  doi(/hàng việc bóng S06: đặt mốc đo/.test(chay("lịch, sau khi bật", LICH, env)) && (await soDong()) === 1, "bật rồi mà nhịp đầu không đặt mốc");

  const kiem = chay("KIEM", khoi.KIEM, env);
  doi(/^marker\|1\|0$/m.test(kiem) && /chưa đủ/.test(kiem) && /^truoc\|1\|300$/m.test(kiem), `khối KIEM in khác mong đợi:\n${kiem}`);

  // Lùi mã đã gỡ tệp lùi khỏi kho: khối LUI chỉ được đọc bản chép ở thư mục sao lưu.
  doi(!khoi.LUI.includes("db/migrations"), "khối LUI đọc tệp trong kho, mà lùi mã đã gỡ tệp ấy");
  chay("LUI", khoi.LUI, env);
  doi((await luocDo()) === truoc, "sau khối LUI lược đồ không về như trước khi áp");
  doi(!existsSync(path.join(NHA, ".config/onehub/hang-viec-bong.on")), "khối LUI không tắt công tắc");
  doi(chay("bóng sau khi lùi", "node pipeline/hang-viec/bong.mjs", env).includes("chưa áp 185"), "lùi xong mà bóng không nói «chưa áp 185»");
  doi((await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n === 5, "sổ lượt chạy mất dòng");

  for (const k of KHOI) {
    let cau = "";
    try {
      rut(chu.replace(`<!-- <<<${k} -->`, ""));
    } catch (e) {
      cau = e.message;
    }
    doi(cau === `HVB-AC-9 hồ sơ áp thiếu khối ${k}`, `chiều đỏ lọt: bỏ khối ${k} mà không bị gọi tên`);
  }
  console.log("HVB-AC-9 đạt: khối SAO-LUU, AP, BAT, KIEM, LUI chạy nguyên văn · --thu in quyết định dự kiến, không ghi · chưa bật thì bóng không chạy · lùi xong lược đồ như trước, bóng in «chưa áp 185», thoát 0 · bỏ khối nào cũng bị gọi tên");
} catch (e) {
  console.error(che(e.message));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
  await quanTri.end().catch(() => {});
  rmSync(TMP, { recursive: true, force: true });
}
