// luong.mjs <phat-trien|san-xuat>: thân của luong.sh. Dựng hai cây (trước vòng, đang có), nạp dữ liệu thử, chạy next ở hai cổng, mở 19 lượt ở cả
// hai bản, gom MỌI thứ trình duyệt nhận rồi giao luat-do.mjs kết luận. Chỉ in tên lượt, nơi nhận và số đếm.
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureAccount } from "../../../scripts/dev-ops-account.mjs";
import { loginState } from "../../../scripts/ui-capture-login.mjs";
import { ketLuanPhatTrien, ketLuanSanXuat, noiLot, phanTinh, soChu } from "./luat-do.mjs";
import { LUOT } from "./luot.mjs";
import { lamChamSoNguon, nap, napNhatKy } from "./nap.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TRUOC = "dd32358ba", CHE_DO = process.argv[2], LA_DEV = CHE_DO === "phat-trien";
// Bản phát triển chạy từng bản một ở 3466; bản sản xuất mở hai máy chủ cùng lúc để đo thời gian tải xen kẽ.
const CONG = { truoc: 3466, sau: LA_DEV ? 3466 : 3467 }, LAN_TAI = 15;
const url = process.env.DATABASE_URL ?? "";
const dung = (chu) => { throw Object.assign(new Error(chu), { ma: 2 }); };
if (!process.env.DB_THU_CONTAINER || !/@127\.0\.0\.1:(?!5433\/)\d+\/oneinvest_suite_ht94$/.test(url)) { console.error("luong: chỉ chạy qua luong.sh, trên cụm dùng một lần"); process.exit(2); }

const RA = path.join(GOC, ".acceptance-runs/giau-ten-tho-khi-chay-dev");
mkdirSync(RA, { recursive: true });
const tam = mkdtempSync(path.join(tmpdir(), "ht94-"));
chmodSync(tam, 0o700);
const phien = `ht94-${process.pid}`;
const con = [];
const cli = (a, timeout = 180_000) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout, maxBuffer: 1 << 28 });
const sh = (lenh) => execFileSync("bash", ["-c", `set -euo pipefail; ${lenh}`], { cwd: GOC, stdio: ["ignore", "ignore", "pipe"] });
const cayCua = (ban) => path.join(tam, ban);
const nhatKy = (ban) => path.join(RA, `${CHE_DO}-${ban}.log`);

/** next build kiểm kiểu cả tệp test của app, mà test gọi sang các thư mục này. */
const THU_MUC = "app pipeline scripts agent db _acceptance/do-mot-can-nha/rang _acceptance/thuoc-tinh-nguon-s06/probes";
function dungCay() {
  try { sh(`git diff --quiet ${TRUOC} -- app/package-lock.json`); } catch { dung(`app/package-lock.json đã khác ${TRUOC}: mã trước vòng cần bộ thư viện của nó`); }
  for (const ban of ["truoc", "sau"]) mkdirSync(cayCua(ban));
  sh(`git archive ${TRUOC} ${THU_MUC} | tar -x -C '${cayCua("truoc")}'`);
  sh(`git ls-files -z -co --exclude-standard ${THU_MUC} | tar --null -T - -cf - | tar -x -C '${cayCua("sau")}'`);
  for (const ban of ["truoc", "sau"]) { // -c: bản sao dùng chung khối đĩa trên APFS; nơi khác thì chép thường
    sh(`cp -cR app/node_modules '${cayCua(ban)}/app/node_modules' 2>/dev/null || cp -R app/node_modules '${cayCua(ban)}/app/node_modules'`);
    napNhatKy(cayCua(ban));
  }
}

// Vài trang Ops đọc nhật ký và cấu hình thật của máy ở thư mục nhà; phép đo không được đọc chúng nên homedir() của máy chủ trỏ vào chỗ trống.
// Không đổi HOME: Turbopack cần nó để tải phông chữ.
const nha = path.join(tam, "nha"), tepNha = path.join(tam, "nha.cjs");
mkdirSync(nha);
writeFileSync(tepNha, `require("node:os").homedir = () => ${JSON.stringify(nha)}; require("node:module").syncBuiltinESMExports();`);
const moi = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_OPTIONS: `--require ${tepNha}` };
for (const k of ["CI", "VERCEL", "TEST_DATABASE_URL_ADMIN"]) delete moi[k];
const next = (ban, a) => {
  const ra = openSync(nhatKy(ban), "a");
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...a], { cwd: path.join(cayCua(ban), "app"), env: moi, stdio: ["ignore", ra, ra], detached: true });
  con.push(p);
  return p;
};
async function dung_(ban) {
  const p = next(ban, ["build"]);
  if (await new Promise((r) => p.on("exit", r)) !== 0) dung(`next build ở bản ${ban} hỏng, xem ${nhatKy(ban)}`);
}
/** Tắt cả nhóm tiến trình của một máy chủ rồi chờ cổng nhả. */
async function tat(p, cong) {
  try { process.kill(-p.pid, "SIGTERM"); } catch { return; }
  for (let i = 0; i < 40 && await fetch(`http://localhost:${cong}/login`).then(() => true, () => false); i++) await new Promise((r) => setTimeout(r, 250));
}
async function chay(ban) {
  const p = next(ban, [LA_DEV ? "dev" : "start", "-H", "127.0.0.1", "-p", String(CONG[ban])]);
  for (let i = 0; i < 120; i++) {
    if (p.exitCode !== null) dung(`next ở bản ${ban} dừng, xem ${nhatKy(ban)}`);
    if (await fetch(`http://localhost:${CONG[ban]}/login`).then((r) => r.ok, () => false)) return p;
    await new Promise((r) => setTimeout(r, 1000));
  }
  dung(`next ở bản ${ban} không trả lời ở cổng ${CONG[ban]}`);
}

/** Mở một lượt ở một bản, trên một thẻ trình duyệt mới; trả bản gom. */
function mo(l, ban) {
  const f = path.join(tam, `gom-${l.ten}-${ban}.json`);
  const goc = `http://localhost:${CONG[ban]}`;
  cli(["run-code", `async (goc0) => {
    const l = ${JSON.stringify(l)}, goc = ${JSON.stringify(goc)};
    const page = await goc0.context().newPage();
    const g = { mo: false, vi: "", man: "", html: "", dap: [], tinh: [], khung: [], console: [], loi: [], hut: 0, ms: [], sauBam: null };
    const nhan = (k, c) => { g[k].push(c); if (g.sauBam) g.sauBam[k].push(c); };
    const chuCua = () => l.vung ? page.locator(l.vung).last().innerText({ timeout: 45000 }) : page.evaluate(() => document.body.innerText);
    const cho = [];
    const chu = (p) => typeof p === "string" ? p : Buffer.from(p).toString("utf8");
    page.on("websocket", (ws) => ws.on("framereceived", (e) => nhan("khung", chu(e.payload))));
    page.on("console", (m) => { nhan("console", m.text()); if (m.type() === "error") g.loi.push(m.text()); });
    page.on("pageerror", (e) => { nhan("console", String(e)); g.loi.push(String(e)); });
    page.on("response", (r) => {
      const tinh = /\\/_next\\/static\\//.test(r.url());
      if (!r.url().startsWith(goc) || (tinh && !/\\.js(\\?|$)/.test(r.url()))) return;
      cho.push(r.text().then((t) => nhan(tinh ? "tinh" : "dap", t), () => { if (r.status() < 300) g.hut += 1; }));
    });
    try {
      const dap = await page.goto(goc + l.duong, { waitUntil: "load", timeout: 120000 });
      if (!dap || dap.status() !== 200) throw new Error("mã " + (dap && dap.status()));
      if (new URL(page.url()).pathname === "/login") throw new Error("bị đẩy về trang đăng nhập");
      if (l.bam) {
        const nut = page.locator(l.bam).first();
        await nut.waitFor({ timeout: 60000 });
        await page.waitForTimeout(1500); // chờ gắn sự kiện
        const post = l.post ? page.waitForResponse((r) => r.request().method() === "POST" && r.url().startsWith(goc) && r.status() === 200, { timeout: 60000 }) : null;
        await Promise.all(cho);
        g.manTruocBam = await chuCua();
        g.sauBam = { html: "", dap: [], tinh: [], khung: [], console: [] };
        await nut.click();
        if (post) await post;
        if (l.doiUrl) await page.waitForURL(goc + l.doiUrl, { timeout: 60000 });
      }
      g.mo = true;
      await (l.vung ? page.locator(l.vung).last() : page).getByText(l.dau).first().waitFor({ state: "visible", timeout: 45000 }).catch(() => {});
      await page.waitForTimeout(2500);
      await Promise.all(cho);
      g.man = await page.evaluate(() => document.body.innerText);
      if (l.bam) g.manSauBam = await chuCua();
      g.html = await page.content();
    } catch (e) { g.mo = false; g.vi = String(e).split("\\n")[0].slice(0, 200); }
    await page.close();
    const d = await goc0.context().newPage();
    const [tai] = await Promise.all([d.waitForEvent("download"), d.evaluate((s) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s])); a.download = "l.json"; a.click(); }, JSON.stringify(g))]);
    await tai.saveAs(${JSON.stringify(f)});
    await d.close();
  }`], 420_000);
  return JSON.parse(readFileSync(f, "utf8"));
}

/**
 * Kênh gỡ lỗi không gửi đủ ở mỗi lần mở (trang dựng xong trước khi React kịp gửi thì phần còn lại bị bỏ), nên một lần mở sạch chưa nói gì.
 * Mã trước vòng: mở lại tới khi lọt, tối đa 5 lần. Mã sau vòng: ít nhất 2 lần và không ít hơn số lần của mã trước vòng. Chữ và lỗi lấy ở lần đầu.
 */
const soLan = {};
function moNhieuLan(l, ban) {
  const g = mo(l, ban);
  let n = 1;
  const du = () => (ban === "truoc" ? n >= (l.mien ? 2 : 5) || (!l.mien && noiLot(phanTinh(l, g)).length > 0) : n >= Math.max(2, soLan[l.ten] ?? 2));
  while (LA_DEV && g.mo && !du()) {
    const them = mo(l, ban);
    n += 1;
    if (!them.mo) return them;
    for (const k of ["dap", "khung", "console"]) { g[k].push(...them[k]); g.sauBam?.[k].push(...them.sauBam[k]); }
    g.tinh = [...new Set([...g.tinh, ...them.tinh])];
    g.html += them.html;
    g.hut += them.hut;
  }
  if (ban === "truoc") soLan[l.ten] = n;
  return g;
}

/** Thời gian tải trang đầu của một lượt, xen kẽ hai bản. */
function tai(l) {
  const f = path.join(tam, `tai-${l.ten}.json`);
  cli(["run-code", `async (goc0) => {
    const ms = { truoc: [], sau: [] }, cong = ${JSON.stringify(CONG)};
    const page = await goc0.context().newPage();
    for (let i = 0; i <= ${LAN_TAI}; i++) for (const ban of i % 2 ? ["sau", "truoc"] : ["truoc", "sau"]) {
      const t = Date.now();
      await page.goto("http://localhost:" + cong[ban] + ${JSON.stringify(l.duong)}, { waitUntil: "load", timeout: 60000 });
      if (i) ms[ban].push(Date.now() - t); // lần đầu mỗi bản là làm nóng
    }
    const [tai] = await Promise.all([page.waitForEvent("download"), page.evaluate((s) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s])); a.download = "t.json"; a.click(); }, JSON.stringify(ms))]);
    await tai.saveAs(${JSON.stringify(f)});
    await page.close();
  }`], 300_000);
  return JSON.parse(readFileSync(f, "utf8"));
}

const TU = Date.now();
async function do_() {
  const pg = createRequire(path.join(GOC, "app/package.json"))("pg");
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  let tk;
  try { await nap(db); if (LA_DEV) await lamChamSoNguon(db); tk = await ensureAccount(db); } finally { await db.end(); }
  dungCay();
  for (const ban of ["truoc", "sau"]) writeFileSync(nhatKy(ban), "");
  if (!LA_DEV) for (const ban of ["truoc", "sau"]) await dung_(ban);
  const chi = process.env.HT94_LUOT?.split(","); // chỉ để dò lỗi: kết quả thiếu lượt không bao giờ đạt
  const luot = chi ? LUOT.filter((l) => chi.includes(l.ten)) : LUOT;
  const g = { truoc: {}, sau: {} };
  cli(["open"]);
  cli(["resize", "1440", "1200"]);
  if (!LA_DEV) for (const ban of ["truoc", "sau"]) await chay(ban);
  for (const ban of ["truoc", "sau"]) {
    const p = LA_DEV ? await chay(ban) : null;
    // Cookie theo tên máy, không theo cổng; hai bản chung bảng phiên nên lần đăng nhập đầu dùng được cho cả hai.
    if (ban === "truoc") {
      const st = path.join(tam, "state.json");
      writeFileSync(st, JSON.stringify(await loginState({ base: `http://localhost:${CONG[ban]}`, email: tk.email, password: tk.password })), { mode: 0o600 });
      cli(["state-load", st]);
      rmSync(st);
    }
    for (const l of luot) {
      g[ban][l.ten] = moNhieuLan(l, ban);
      if (!g[ban][l.ten].mo) console.log(`  ${l.ten} (${ban}): ${g[ban][l.ten].vi}`);
    }
    if (p) await tat(p, CONG[ban]);
  }
  if (!LA_DEV) for (const l of luot) { const t = tai(l); for (const ban of ["truoc", "sau"]) g[ban][l.ten].ms = t[ban]; }
  // Bản gom để soi lại khi đỏ; bỏ gói mã vì chúng làm chuỗi vượt cỡ tối đa của Node.
  writeFileSync(path.join(RA, `${CHE_DO}.json`), JSON.stringify(g, (k, v) => (k === "tinh" ? `${v.length} gói` : v)));
  const chan = (readFileSync(nhatKy("sau"), "utf8").match(/đã chặn kênh gỡ lỗi của React/g) ?? []).length;
  const hut = Object.values(g).flatMap((b) => Object.entries(b)).filter(([, x]) => x.hut).map(([ten, x]) => `${ten} ${x.hut}`);
  if (hut.length) console.log(`luong: lời đáp không đọc được thân: ${hut.join(", ")}`);
  if (chi) console.log(`luong: chạy dò ${luot.length}/${LUOT.length} lượt, không tính là kết quả`);
  if (LA_DEV) console.log(`luong: số lần mở ở mã trước vòng: ${Object.entries(soLan).map(([t, n]) => `${t} ${n}`).join(", ")}; mã sau vòng ít nhất 2 và không ít hơn`);
  const vao = { luot, ...g, chan, tu: TU };
  const doi = (ten, sua) => ({ ...g.sau, [ten]: { ...g.sau[ten], ...sua(g.sau[ten]) } });
  const mau = luot[0].ten;
  const ket = [LA_DEV ? ketLuanPhatTrien(vao) : ketLuanSanXuat(vao)];
  if (LA_DEV) {
    ket.unshift(soChu(vao));
    // Chiều đỏ trên chính bản gom thật: sửa một chữ của một trang phải bị bắt.
    if (soChu({ ...vao, sau: doi(mau, (x) => ({ man: x.man.replace(luot[0].dau, "chữ đã sửa") })) }).ma !== 1) ket.push({ ma: 3, dong: [], cuoi: "luong: PHÉP ĐO RỖNG — phép so chữ không bắt được một chữ đã sửa" });
  } else if (!ketLuanSanXuat({ ...vao, sau: doi(mau, (x) => ({ html: `${x.html}<i>Zorvane</i>` })) }).cuoi.includes("bản sản xuất 1/")) ket.push({ ma: 3, dong: [], cuoi: "luong: PHÉP ĐO RỖNG — bộ đếm không bắt được tên giả cấy vào HTML" });
  for (const k of ket) for (const d of [...k.dong, k.cuoi]) console.log(d);
  return chi ? 2 : ket.find((k) => k.ma === 2)?.ma ?? ket.find((k) => k.ma === 3)?.ma ?? ket.find((k) => k.ma)?.ma ?? 0;
}

const don = () => {
  try { cli(["close"], 20_000); } catch { /* phiên chưa mở */ }
  for (const p of con) if (p.exitCode === null) { try { process.kill(-p.pid, "SIGTERM"); } catch { /* đã dừng */ } }
  rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
};
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { don(); process.exit(143); });
let ma = 2;
try { ma = await do_(); } catch (e) { console.log(`luong: KHÔNG ĐO ĐƯỢC — ${String(e.message).split("\n")[0].slice(0, 300)}`); ma = e.ma ?? 2; } finally { don(); }
process.exit(ma);
