// chup-man.mjs — E10 (AC-9): dựng app trên DB của riêng lượt đã áp 183, chụp /ops/ai-calls ở 1280, 390 và 1920 (đủ rộng để thấy cột Chi phí), in hai số tính thẳng từ ai_spend để so
// với ảnh; rồi xoá bảng giá và chụp lại (chiều đỏ: «chưa có giá»). Ảnh ra .acceptance-runs/tran-chung-tien-model/anh/. Chạy một mình, qua
// rang/chay.sh chup: app/node_modules tạm thành thư mục thật (Turbopack không theo liên kết ra ngoài cây), xong thì trả lại liên kết.
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdtempSync, readlinkSync, renameSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { apNeuThieu183 } from "../../../pipeline/lib/ap-183-neu-thieu.mjs";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const CONG = process.env.CHUP_CONG ?? "3471";
const URL_TRANG = `http://localhost:${CONG}/ops/ai-calls`;
const DB = process.env.DATABASE_URL ?? "";
if (!/^\/oneinvest_suite_/.test(new URL(DB).pathname)) throw new Error("chup-man: chỉ chạy trên DB của riêng lượt");
await apNeuThieu183(DB);
console.log(`commit ${spawnSync("git", ["rev-parse", "HEAD"], { cwd: GOC, encoding: "utf8" }).stdout.trim()} · chụp lúc ${new Date().toISOString()}`); // người chấm E10 so ảnh với bản đang chấm
const suaDo = spawnSync("git", ["status", "--porcelain", "--", "app/src", "agent", "pipeline", "db", "scripts"], { cwd: GOC, encoding: "utf8" }).stdout.trim();
console.log(`tệp sửa dở: ${suaDo ? suaDo.split("\n").length : 0}`);
const c = new pg.Client({ connectionString: DB });
await c.connect();
// Bản chép dừng ở lượt đẩy trước nên hôm nay chưa có lời nào: thêm ba dòng để số «Hôm nay» khác 0.
await c.query(`INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh, chot_luc)
  SELECT now(), 'doc-gop-s03', 'doc_lan_mot', 'anthropic:claude-haiku-5-5', 'chot', 2, v, 'token', now() FROM unnest(ARRAY[1.25, 2.5, 0.375]) v`);
const NM = join(GOC, "app/node_modules"), ENV_D = join(GOC, "app/next-env.d.ts"), HUONG_DAN = join(GOC, "app/AGENTS.md");
const giu = mkdtempSync(join(tmpdir(), "ht87-chup-"));
const lienKet = lstatSync(NM).isSymbolicLink() ? readlinkSync(NM) : null;
const coHuongDan = existsSync(HUONG_DAN);
if (existsSync(ENV_D)) copyFileSync(ENV_D, join(giu, "next-env.d.ts"));
if (lienKet) {
  const r = spawnSync("cp", ["-cR", lienKet, `${NM}.ht87`], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`chup-man: nhân node_modules lỗi: ${r.stderr.slice(0, 300)}`);
  unlinkSync(NM);
  renameSync(`${NM}.ht87`, NM);
}
/** next dev tự ghi hai tệp; bản nhân node_modules do chính lượt này tạo. */
function traLai() {
  if (lienKet) { rmSync(NM, { recursive: true, force: true }); symlinkSync(lienKet, NM); }
  if (existsSync(join(giu, "next-env.d.ts"))) copyFileSync(join(giu, "next-env.d.ts"), ENV_D);
  if (!coHuongDan) rmSync(HUONG_DAN, { force: true });
  rmSync(giu, { recursive: true, force: true });
}
const app = spawn("npx", ["next", "dev", "-p", CONG], { cwd: `${GOC}app`, env: { ...process.env, DATABASE_URL: DB }, stdio: ["ignore", "ignore", "inherit"], detached: true });
const chup = (ten, co) => {
  const r = spawnSync("bash", ["scripts/ui-capture.sh", URL_TRANG, `.acceptance-runs/tran-chung-tien-model/anh/${ten}.png`], { cwd: GOC, encoding: "utf8", env: { ...process.env, UI_CAPTURE_SIZE: co } });
  console.log(`${ten} ${co}: mã ${r.status} ${r.stdout.trim()} ${r.stderr.trim()}`);
  if (r.status !== 0) process.exitCode = 1;
};
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`http://localhost:${CONG}/login`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  const { rows: [t] } = await c.query(`SELECT round(sum(coalesce(chi_usd, giu_usd)) FILTER (WHERE ngay = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date), 2) AS ngay,
    round(sum(coalesce(chi_usd, giu_usd)), 2) AS thang FROM ai_spend WHERE ngay >= date_trunc('month', now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`);
  console.log(`từ ai_spend: hôm nay ${t.ngay} USD, tháng này ${t.thang} USD`);
  chup("E10-step1", "1280x900");
  chup("E10-step2", "390x844");
  chup("E10-step4-chi-phi", "1920x900");
  await c.query("DELETE FROM ai_model_prices");
  chup("E10-step3-chieu-do", "1920x900");
} finally {
  const het = new Promise((r) => app.once("exit", r));
  process.kill(-app.pid, "SIGTERM");
  await Promise.race([het, new Promise((r) => setTimeout(r, 5000))]);
  traLai();
  await c.end();
}
