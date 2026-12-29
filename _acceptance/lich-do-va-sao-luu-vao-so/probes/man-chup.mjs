// man-chup.mjs — BT31 E9 (AC-4): dựng bản sản xuất của cây đang chấm trên cụm PostGIS dùng một lần rồi chụp bốn khung ở /ops/collections.
// Theo khuôn man-chup.mjs của ZC37. Chạy trọn trên một máy (M5): sổ do bên ghi thật nạp, trang do next start trả, ảnh do trình duyệt chụp.
// Chỉ chụp và ghi chữ đọc được trên trang; người chấm mới là người so với điều phải thấy. Không in mật khẩu, cookie hay email.
// Thoát 0 đủ bốn khung · 2 không dựng hay không chụp được.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VAI_THU, ensureAccount } from "../../../scripts/dev-ops-account.mjs";
import { loginState } from "../../../scripts/ui-capture-login.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."), S = "lich-do-va-sao-luu-vao-so";
const url = process.env.DATABASE_URL ?? "";
if (!process.env.DB_THU_CONTAINER || !/@127\.0\.0\.1:(?!5433\/)\d+\/oneinvest_suite_lco_man$/.test(url)) { console.error("man-chup: chỉ chạy qua man-chup.sh, trên cụm dùng một lần"); process.exit(2); }

const RA = path.join(GOC, ".acceptance-runs", S, "man"), ANH = path.join(RA, "anh");
rmSync(ANH, { recursive: true, force: true });
mkdirSync(ANH, { recursive: true });
const tam = mkdtempSync(path.join(tmpdir(), "bt31-"));
chmodSync(tam, 0o700);
const cay = path.join(tam, "cay"), app = path.join(cay, "app"), nhatKy = path.join(RA, "man-chup.log"), T0 = Date.now(), phien = `bt31-${process.pid}`;
const bao = (chu) => console.log(`man-chup [${((Date.now() - T0) / 1000).toFixed(0)}s]: ${chu}`);
const sh = (lenh) => execFileSync("bash", ["-c", `set -euo pipefail; ${lenh}`], { cwd: GOC, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 }).trim();
const cli = (a, timeout = 180_000) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout, maxBuffer: 1 << 28 });
const MAY = "localhost", moi = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
for (const k of ["CI", "VERCEL", "TEST_DATABASE_URL_ADMIN"]) delete moi[k];
let chu = null;
const next = (a) => {
  const ra = openSync(nhatKy, "a");
  return spawn(process.execPath, ["node_modules/next/dist/bin/next", ...a], { cwd: app, env: moi, stdio: ["ignore", ra, ra], detached: true });
};

async function dungSo() {
  for (const t of ["luot-chay-tren-ops/probes/man-nap.mjs", "lich-thu-trong-kho-in-gio-tung-buoc/probes/man-them.mjs", "lich-thu-ngoai-kho-vao-kho-va-so/probes/man-them.mjs", `${S}/probes/man-them.mjs`]) execFileSync(process.execPath, [`_acceptance/${t}`], { cwd: GOC, stdio: ["ignore", "inherit", "inherit"] });
  const pg = createRequire(path.join(GOC, "app/package.json"))("pg"), c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await ensureAccount(c, { email: VAI_THU.ops.email, role: "ops" }); } finally { await c.end(); }
}
async function dungBan() {
  mkdirSync(cay);
  // next build kiểm kiểu cả tệp test, mà test gọi sang các thư mục này. Ở M5 app/node_modules là liên kết tới bản cài chung: chép từ đường thật.
  sh(`git ls-files -z -co --exclude-standard app pipeline scripts agent db ':(glob)_acceptance/*/rang/**' ':(glob)_acceptance/*/probes/**' | tar --null -T - -cf - | tar -x -C '${cay}'`);
  sh(`N=$(cd app/node_modules && pwd -P); cp -cR "$N" '${app}/node_modules' 2>/dev/null || cp -R "$N" '${app}/node_modules'`);
  writeFileSync(nhatKy, "");
  chu = next(["build"]);
  if (await new Promise((r) => chu.on("exit", r)) !== 0) throw new Error(`next build hỏng: ${readFileSync(nhatKy, "utf8").trim().split("\n").slice(-6).join(" | ")}`);
  bao("dựng xong bản sản xuất");
  const cong = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
  chu = next(["start", "-H", "127.0.0.1", "-p", String(cong)]);
  for (let i = 0; i < 90 && chu.exitCode === null; i++) {
    if (await fetch(`http://${MAY}:${cong}/login`).then((r) => r.ok, () => false)) return `http://${MAY}:${cong}`;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("next start không trả lời");
}

/** Chạy một thân lệnh trên trang Thu thập ở một khổ; thân ghi chữ đọc được vào `g` và tự chụp. */
function chup(goc, { rong, cao, nen, than }) {
  const f = path.join(tam, "gom.json");
  cli(["run-code", `async (goc0) => {
    const page = await goc0.context().newPage(), g = { loi: [] }, loiMang = [];
    page.on("pageerror", (e) => g.loi.push(String(e).slice(0, 200)));
    page.on("response", (r) => { if (r.url().startsWith(${JSON.stringify(goc)}) && r.status() >= 400) loiMang.push(r.status() + " " + new URL(r.url()).pathname); });
    await page.emulateMedia({ colorScheme: ${JSON.stringify(nen)} });
    await page.setViewportSize({ width: ${rong}, height: ${cao} });
    const che = () => page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/@local\\.test/.test(w.currentNode.data)) w.currentNode.data = "tài khoản thử"; });
    const anh = async (ten) => { await che(); await page.waitForTimeout(400); await page.screenshot({ path: ${JSON.stringify(ANH)} + "/" + ten }); };
    try {
      const dap = await page.goto(${JSON.stringify(goc)} + "/ops/collections#luot-chay", { waitUntil: "load", timeout: 90000 });
      g.ma = dap && dap.status(); g.duong = new URL(page.url()).pathname;
      const vung = page.locator("#luot-chay").last(), tab = (ten) => vung.getByRole("tab", { name: ten }).or(vung.getByRole("button", { name: ten })).first();
      await tab(/^Chưa đo/).waitFor({ timeout: 30000 });
      await page.waitForTimeout(1200);
      g.toi = await page.evaluate(() => document.documentElement.classList.contains("dark"));
      g.rong = await page.evaluate(() => ({ clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
      await vung.evaluate((e) => e.scrollIntoView({ block: "start" }));
      ${than}
    } catch (e) { g.hong = String(e).split("\\n")[0].slice(0, 200); }
    g.loiMang = loiMang;
    await page.close();
    const d = await goc0.context().newPage();
    const [tai] = await Promise.all([d.waitForEvent("download"), d.evaluate((s) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s])); a.download = "g.json"; a.click(); }, JSON.stringify(g))]);
    await tai.saveAs(${JSON.stringify(f)});
    await d.close();
  }`], 200_000);
  const g = JSON.parse(readFileSync(f, "utf8"));
  if (g.hong || g.ma !== 200 || g.duong !== "/ops/collections") throw new Error(`khổ ${rong}: ${g.hong ?? `mã ${g.ma}, đường ${g.duong}`}`);
  return { kho: `${rong}x${cao}`, nen, ...g };
}
// Bảng chia mười hàng một trang; tác vụ của hệ thống đứng cuối, nên mở 25 hàng để thấy đủ.
const THAN_RONG = `
      const mo25 = async () => { const c = vung.getByRole("combobox").last(); if (!(await c.count())) return; await c.click(); await page.getByRole("option", { name: "25", exact: true }).click(); await page.waitForTimeout(700); };
      await tab(/^Có lượt hỏng/).click();
      await page.waitForTimeout(700);
      await vung.locator("tbody").getByRole("button", { name: "Sao lưu ổ ngoài", exact: true }).first().click();
      const n = page.getByRole("dialog").last();
      await n.waitFor({ timeout: 20000 });
      await page.waitForTimeout(900);
      g.ngan = await n.innerText(); await anh("E9-step1.png");
      await page.keyboard.press("Escape");
      await n.waitFor({ state: "hidden", timeout: 20000 });
      await tab(/^Không hỏng, không dừng/).click();
      await page.waitForTimeout(700); await mo25();
      g.on = await vung.innerText(); await anh("E9-step2.png");
      await tab(/^Chưa đo/).click();
      await page.waitForTimeout(900);
      g.chuaDo = await vung.innerText(); await anh("E9-step3.png");`;
const THAN_HEP = `g.bang = await vung.innerText(); await anh("E9-step4.png");`;

const don = () => {
  try { cli(["close"], 20_000); } catch { /* phiên chưa mở */ }
  if (chu && chu.exitCode === null) try { process.kill(-chu.pid, "SIGTERM"); } catch { /* đã dừng */ }
  rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
};
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { don(); process.exit(143); });
let ma = 2;
try {
  const tk = await dungSo(), goc = await dungBan(), st = path.join(tam, "phien.json");
  cli(["open"]);
  writeFileSync(st, JSON.stringify(await loginState({ base: goc, email: tk.email, password: tk.password })), { mode: 0o600 });
  cli(["state-load", st]);
  rmSync(st);
  const khung = [
    chup(goc, { rong: 1280, cao: 1500, nen: "light", than: THAN_RONG }),
    chup(goc, { rong: 375, cao: 1100, nen: "dark", than: THAN_HEP }),
  ];
  // Người chấm đọc ảnh ở máy khác: tệp này nói ảnh của bản nào, và ảnh có bị đổi sau khi chụp không.
  const anh = Object.fromEntries([1, 2, 3, 4].map((i) => { const t = `E9-step${i}.png`; return [t, createHash("sha256").update(readFileSync(path.join(ANH, t))).digest("hex")]; }));
  writeFileSync(path.join(RA, "ban-chay.json"), JSON.stringify({ sha: sh("git rev-parse HEAD"), cay_sach: sh("git status --porcelain -- app pipeline db scripts") === "", luc: new Date().toISOString(), may: sh("hostname"), url: goc, pid: chu.pid, vai: "ops", anh, khung }, null, 1));
  bao(`đủ bốn khung, sha ${sh("git rev-parse HEAD")}, ở ${path.relative(GOC, ANH)}`);
  ma = 0;
} catch (e) { console.log(`man-chup: KHÔNG CHỤP ĐƯỢC — ${String(e.stderr || e.message).trim().split("\n").slice(-4).join(" | ").slice(0, 700)}`); } finally { don(); }
process.exit(ma);
