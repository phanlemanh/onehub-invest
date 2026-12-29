// chup-e10.mjs <thư mục ảnh> <tiền tố> — ảnh của E10 (bốn ảnh đầu trang, hai ảnh khối «Bằng chứng» ở cuối hồ sơ), chạy trong chup-e10.sh (DB của lượt, next dev VERCEL=1). Che email, số điện thoại và mã
// tài khoản toàn chữ số trước mỗi ảnh; còn số điện thoại, email hay tên tầng A trên trang thì không chụp. Không in tên, số hay mật khẩu.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evalResult, loginState, PAGE_TEXT_FN, tierALeaks } from "../../../scripts/ui-capture-login.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const [ra, tien] = process.argv.slice(2);
const BASE = process.env.E10_BASE, URL_DB = process.env.DATABASE_URL ?? "";
if (!ra || !tien || !BASE || !/\/oneinvest_[a-z0-9_]+$/.test(URL_DB)) { console.error("chup-e10: thiếu tham số hoặc DATABASE_URL không phải DB thử"); process.exit(2); }
mkdirSync(ra, { recursive: true });
const pg = createRequire(path.join(GOC, "app/package.json"))("pg");
const db = new pg.Client({ connectionString: URL_DB });
await db.connect();
const tam = mkdtempSync(path.join(tmpdir(), "e10-")); chmodSync(tam, 0o700);
let phien;
const pw = (...a) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const ev = (fn) => evalResult(pw("eval", fn));
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL = String.raw`[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}`, SO = String.raw`(?<![A-Za-z0-9_])(?:(?:\+?84|0)\d(?:[ .]?\d){7,9}|\d{7,})(?![A-Za-z0-9])`;
const CHE = `() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0;
  while (w.nextNode()) { const t = w.currentNode; if (/SCRIPT|STYLE/.test(t.parentElement?.tagName ?? "")) continue;
    const m = t.nodeValue.replace(/${EMAIL}/gi, "•••").replace(/${SO}/g, "••• ••• •••"); if (m !== t.nodeValue) { t.nodeValue = m; n++; } }
  document.querySelectorAll("nextjs-portal").forEach((x) => x.remove());
  return n; }`;
let loi = 0;
const dat = (ok, chu) => { console.log(`${ok ? "đạt" : "ĐỎ"}  ${chu}`); if (!ok) loi++; return ok; };
async function vao(vai) {
  phien = `e10-${process.pid}-${vai}`;
  execFileSync("node", [path.join(GOC, "scripts/dev-ops-account.mjs"), "--vai", vai], { cwd: GOC, stdio: "ignore" });
  const cred = JSON.parse(readFileSync(path.join(GOC, `.claude/${vai === "ops" ? "ops-role-test" : "viewer-test"}-account.json`), "utf8"));
  const { rows: [u] } = await db.query("SELECT role FROM users WHERE email = $1", [cred.email]);
  dat(u?.role === vai, `đăng nhập vai ${vai}, vai đọc từ DB: ${u?.role}`);
  const f = path.join(tam, "s.json");
  writeFileSync(f, JSON.stringify(await loginState({ base: BASE, email: cred.email, password: cred.password })), { mode: 0o600 });
  pw("open"); pw("resize", "1280", "900"); pw("state-load", f); rmSync(f);
}
async function mo(duong, cho) {
  pw("goto", `${BASE}${duong}`);
  for (let i = 0; i < 40; i++) { const t = ev(PAGE_TEXT_FN)?.text ?? ""; if (t.includes(cho)) return t; await ngu(1500); }
  return ev(PAGE_TEXT_FN)?.text ?? "";
}
/** Cuộn tới khối «Bằng chứng» (tệp HT94 đổi) trước khi chụp; không thấy khối thì đỏ. */
async function toiBangChung() {
  for (let i = 0; i < 20; i++) {
    const co = ev(`() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.nodeValue.trim() === "Bằng chứng") { w.currentNode.parentElement.scrollIntoView({ block: "start" }); return true; } return false; }`);
    if (co) return dat(true, "khối «Bằng chứng» có trên hồ sơ");
    await ngu(1000);
  }
  dat(false, "không thấy khối «Bằng chứng»");
}
/** Che rồi soát trang đang mở: số chỗ đã che, số điện thoại hay email còn lại, tên nguồn còn lại. */
function cheVaSoat() {
  const n = ev(CHE); const trang = ev(PAGE_TEXT_FN);
  return { n, con: (trang.text.match(new RegExp(`${EMAIL}|${SO}`, "gi")) ?? []).length, lo: tierALeaks(tenA, { text: trang.text, attrs: [] }).leaked, sinh: /ngày sinh|giới tính/i.test(trang.text) };
}
async function chup(ten) {
  await ngu(1500);
  const { n, con, lo, sinh } = cheVaSoat();
  dat(con === 0 && lo === 0 && !sinh, `ảnh ${ten}: đã che ${n} chỗ, còn ${con} số hay email, ${lo} tên nguồn, không ngày sinh hay giới tính`);
  if (con || lo || sinh) return;
  const f = path.join(path.resolve(ra), `${tien}-${ten}.png`);
  pw("screenshot", "--filename", f);
  console.log(`băm ${tien}-${ten}.png ${createHash("sha256").update(readFileSync(f)).digest("hex")} ${new Date().toISOString()}`);
}
/** Đối chứng đỏ, chỉ ở lượt giả: cấy tên nguồn bịa rồi một số điện thoại vào trang, phép soát phải thấy. Không chụp. */
function doiChung() {
  const bia = tenA.find((x) => x.startsWith("Nguồn Bịa "));
  if (!dat(Boolean(bia), "danh sách soát có tên nguồn bịa")) return;
  const cay = (s) => ev(`() => { document.querySelector("h1").append(${JSON.stringify(` ${s}`)}); return true; }`);
  dat(cheVaSoat().lo === 0, "đối chứng: trước khi cấy, 0 tên nguồn");
  cay(bia); dat(cheVaSoat().lo === 1, "đối chứng: cấy tên nguồn bịa thì phép soát đỏ");
  cay("0900 000 009"); const s = ev(PAGE_TEXT_FN).text.match(new RegExp(SO, "g"))?.length ?? 0;
  dat(s === 1 && cheVaSoat().con === 0, "đối chứng: cấy số điện thoại thì phép soát thấy, che xong thì hết");
}
let tenA = [];
try {
  const f = path.join(tam, "ten.json");
  execFileSync("node", [path.join(GOC, "scripts/ui-standards/tier-a-names.mjs"), "--out", f], { cwd: GOC, stdio: "ignore" });
  tenA = JSON.parse(readFileSync(f, "utf8")); rmSync(f);

  await vao("ops");
  const ds = await mo("/ops/people", "người đang dùng");
  const man = Number((ds.match(/([\d.]+) người đang dùng/)?.[1] ?? "").replace(/\./g, ""));
  const { rows: [{ n }] } = await db.query("SELECT count(*)::int AS n FROM parties WHERE status = 'active'");
  dat(man === n && n > 0, `số người trên màn ${man}, đếm trên cùng DB ${n}`);
  dat(!ds.includes("Chỉ ở máy thu"), "danh sách ở chế độ cloud không có «Chỉ ở máy thu»");
  await chup("step1");
  const ma = ds.match(/pty_[0-9A-HJKMNP-TV-Z]{26}/)?.[0];
  dat(Boolean(ma), "có mã người ở hàng đầu");
  const hs = await mo(`/ops/people/${ma}`, "Liên hệ");
  dat(hs.includes("Hồ sơ người") && hs.includes("Liên hệ"), "hồ sơ người mở được ở vai ops");
  dat(!/Ẩn với vai Người xem/.test(hs), "vai ops thấy tên và số");
  await chup("step2");
  await toiBangChung();
  await chup("step2b");
  pw("close");

  await vao("viewer");
  const dv = await mo("/ops/people", "người đang dùng");
  dat(dv.includes("Ẩn với vai Người xem") && /pty_[0-9A-HJKMNP-TV-Z]{26}/.test(dv), "vai Người xem: mã người hiện, tên và số ẩn");
  await chup("step3");
  const hv = await mo(`/ops/people/${ma}`, "Liên hệ");
  dat(hv.includes("Ẩn với vai Người xem"), "hồ sơ ở vai Người xem ẩn tên và số");
  await chup("step4");
  await toiBangChung();
  await chup("step4b");
  if (tien.endsWith("gia")) doiChung();
  pw("close");
} catch (e) {
  console.log(`ĐỎ  dừng giữa chừng: ${String(e?.message ?? e).split("\n")[0].replace(new RegExp(`${EMAIL}|${SO}`, "gi"), "•••").slice(0, 160)}`); loi++;
} finally {
  try { pw("close"); } catch { /* đã đóng */ }
  await db.end(); rmSync(tam, { recursive: true, force: true });
}
console.log(`tên trong danh sách soát: ${tenA.length}`);
console.log(`chup-e10: ${loi ? `${loi} ĐỎ` : "đạt hết"} · ${new Date().toISOString()}`);
process.exit(loi ? 1 : 0);
