#!/usr/bin/env node
// e2e-khi-quet-du-song.mjs — E1 của thu-duoi-nhuong-luot-khong-dung-may-that (HT46). Chạy dưới
// `db/db-thu.sh oneinvest_suite_ht46 --chay-trong` (TEST_DATABASE_URL_ADMIN trỏ cụm dùng một lần).
// Dựng một tiến trình thật có dòng lệnh chứa scripts/chotot-daily.sh (giả lượt nạp ngày đang chạy), kiểm pgrep thật thấy nó,
// rồi chạy: (1) tệp e2e của cây → phải xanh trọn; (2) bản tệp ấy ghim ở 2beb7d6ba (trước HT46) trong cùng điều kiện → phải đỏ ở
// «snapshot C mới thật phải được nạp». Cả bản test cũ lẫn script thu cũ lấy ở 2beb7d6ba bằng git archive vào thư mục tạm (HT99,
// d-20261228T121914Z-10): trước đây test cũ chạy với script thu của hôm nay, mà khung của test cũ không có bước chuyển đổi script nay gọi.
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, symlinkSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = "pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs";
const GHIM = "2beb7d6ba";
let loi = 0;
if (!process.env.TEST_DATABASE_URL_ADMIN) { console.log("PROBE HONG: thiếu TEST_DATABASE_URL_ADMIN — chạy dưới db-thu.sh --chay-trong"); process.exit(1); }
const T = mkdtempSync(join(tmpdir(), "ht46-quet-du-"));
mkdirSync(join(T, "scripts"));
writeFileSync(join(T, "scripts/chotot-daily.sh"), "sleep 900\n");
const gia = spawn("bash", [join(T, "scripts/chotot-daily.sh")], { stdio: "ignore" });
const CAY_CU = join(T, "cay-cu"), banCu = join(CAY_CU, TEP);
const dem = (s, k) => Number((s.match(new RegExp(`ℹ ${k} (\\d+)`)) ?? [])[1] ?? -1);
try {
  await new Promise((r) => setTimeout(r, 500));
  const pg = spawnSync("pgrep", ["-f", "scripts/chotot-daily.sh"], { encoding: "utf8" });
  if (pg.stdout.split("\n").includes(String(gia.pid))) console.log(`tien trinh gia song: pgrep that thay pid ${gia.pid}`);
  else { console.log(`PGREP KHONG THAY tiến trình giả ${gia.pid}`); loi++; }
  const cay = spawnSync(process.execPath, ["--test", join(ROOT, TEP)], { encoding: "utf8", env: process.env, timeout: 600_000 });
  const p = dem(cay.stdout, "pass"), f = dem(cay.stdout, "fail"), s = dem(cay.stdout, "skipped");
  // đếm THEO TÊN CA (GS phán 29/11): hai ca của HT46 phải pass; hàng xếp chồng thêm ca vào cùng tệp không làm probe đỏ
  const CA = ["2611-27 đã hết khoảng nghỉ → xoá mốc, vòng chạy bình thường", "snapshot đuôi đã nạp bị lượt quét đủ đè hết snapshot_id"];
  const qua = CA.filter((c) => cay.stdout.split("\n").some((l) => l.startsWith("✔ ") && l.includes(c)));
  if (cay.status === 0 && qua.length === CA.length && f === 0 && s === 0) console.log(`ban cay: 2 ca HT46 pass · 0 fail · 0 skip (tổng ${p} pass)`);
  else if (s > 0) { console.log(`BAN CAY BO QUA: ${s} ca skip (DB?)`); loi++; }
  else { console.log(`BAN CAY DO: thoát ${cay.status} · pass ${p} · fail ${f}\n${cay.stdout.slice(-1200)}`); loi++; }
  mkdirSync(CAY_CU);
  execFileSync("tar", ["-xf", "-", "-C", CAY_CU], { input: execFileSync("git", ["-C", ROOT, "archive", "--format=tar", GHIM, "--", "scripts", "pipeline"], { maxBuffer: 1 << 29 }) });
  if (!existsSync(join(CAY_CU, "pipeline/node_modules"))) symlinkSync(join(ROOT, "pipeline/node_modules"), join(CAY_CU, "pipeline/node_modules"));
  const cu = spawnSync(process.execPath, ["--test", banCu], { encoding: "utf8", env: process.env, timeout: 600_000 });
  // đối chứng nguyên nhân: CÙNG bản cũ, PATH đầu có pgrep giả thoát 1 («không có lượt quét đủ») → phải xanh. Chỉ khi đối
  // chứng xanh thì chiều đỏ ở trên mới là do nhường lượt, không do wrapper/schema trôi sau 2beb7d6ba.
  const shim = join(T, "shim"); mkdirSync(shim);
  writeFileSync(join(shim, "pgrep"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  const dc = spawnSync(process.execPath, ["--test", banCu], { encoding: "utf8", timeout: 600_000,
    env: { ...process.env, PATH: `${shim}:${process.env.PATH}` } });
  const dcXanh = dc.status === 0 && dem(dc.stdout, "pass") === 2;
  if (dcXanh) console.log(`doi chung ${GHIM} + pgrep gia: 2 pass (nguyen nhan la nhuong luot)`);
  else { console.log(`DOI CHUNG KHONG XANH: thoát ${dc.status}\n${dc.stdout.slice(-800)}`); loi++; }
  if (dcXanh && cu.status !== 0 && /snapshot C mới thật phải được nạp/.test(cu.stdout)) console.log(`ban ${GHIM}: do o «snapshot C mới thật phải được nạp» (dung chieu do)`);
  else { console.log(`BAN CU KHONG DO: thoát ${cu.status}\n${cu.stdout.slice(-800)}`); loi++; }
} catch (e) { console.log(`PROBE HONG: ${e.message}`); loi++; }
finally {
  gia.kill("SIGKILL");
  rmSync(T, { recursive: true, force: true });
}
console.log(loi ? `E2E-CACH-LY DO (${loi})` : "E2E-CACH-LY OK");
process.exit(loi ? 1 : 0);
