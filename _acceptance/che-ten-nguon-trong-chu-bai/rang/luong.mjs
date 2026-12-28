// luong.mjs: thân của luong.sh. Dựng các cây từ chính cây đang chấm, nạp dữ liệu thử vào ba DB của cụm dùng một lần (chính, cloud, tốc độ), mở trang
// bằng trình duyệt, gom mọi chữ trình duyệt nhận rồi giao luat-do.mjs kết luận. Chỉ in tên ô, tên cột, số đếm; tên giả cũng không in.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureAccount } from "../../../scripts/dev-ops-account.mjs";
import { loginState } from "../../../scripts/ui-capture-login.mjs";
import { ketLuanChe, ketLuanCloud, ketLuanLuu, ketLuanTocDo } from "./luat-do.mjs";
import { ANH, LAT_NHAP, LUOT, LUOT_CLOUD, LUOT_SO_RONG, NGAY, NHAP_KHAC, TRANG } from "./luot.mjs";
import { doiSoTen, nap, napLon, napNha, thanhCloud } from "./nap.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const co = process.argv.slice(2), GIU = co.includes("--giu-chay"), CHUP = co.includes("--chup"), SO_RONG = co.includes("--so-rong");
const LAN_TAI = 15;
const url = process.env.DATABASE_URL ?? "";
const dung = (chu) => { throw Object.assign(new Error(chu), { ma: 2 }); };
if (!process.env.DB_THU_CONTAINER || !/@127\.0\.0\.1:(?!5433\/)\d+\/oneinvest_suite_ht95$/.test(url)) { console.error("luong: chỉ chạy qua luong.sh, trên cụm dùng một lần"); process.exit(2); }
const dbUrl = (ten) => url.replace(/[^/]+$/, ten);
const DB = { chinh: "oneinvest_suite_ht95", cloud: "oneinvest_suite_ht95_cloud", tocDo: "oneinvest_suite_ht95_toc_do" };

const RA = path.join(GOC, ".acceptance-runs/che-ten-nguon-trong-chu-bai");
mkdirSync(RA, { recursive: true });
const tam = mkdtempSync(path.join(tmpdir(), "ht95-"));
chmodSync(tam, 0o700);
const phien = `ht95-${process.pid}`, con = [], T0 = Date.now();
const bao = (chu) => console.log(`luong [${((Date.now() - T0) / 1000).toFixed(0)}s]: ${chu}`);
const cli = (a, timeout = 180_000) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout, maxBuffer: 1 << 28 });
const sh = (lenh) => execFileSync("bash", ["-c", `set -euo pipefail; ${lenh}`], { cwd: GOC, stdio: ["ignore", "ignore", "pipe"], maxBuffer: 1 << 28 });

// ---- các cây ----
/** next build kiểm kiểu cả tệp test của app, mà test gọi sang các thư mục này. */
const THU_MUC = "app pipeline scripts agent db _acceptance/do-mot-can-nha/rang _acceptance/thuoc-tinh-nguon-s06/probes";
const HAM_CHE = ["app/src/lib/che-chu-bai.ts", "return maskSourceNames(chu, so)"];
const DOI = {
  sau: [],
  truoc: [[...HAM_CHE, "void so\n  return chu ?? null"]],
  // Bản lỗi cho chiều đỏ của E2 và E3: bỏ điều kiện nơi chạy ở Căn giá tốt; mỗi đợt che chậm thêm 200 ms (Thu thập đọc song song nên nuốt mất chừng 60 ms).
  do: [["app/src/lib/deals.ts", "if (!mayThu || rows.length === 0) return { rows, mayThu };", "if (rows.length === 0) return { rows, mayThu };"],
    [HAM_CHE[0], "/** Hàm che duy nhất", "let lanCuoi = 0\n/** Hàm che duy nhất"],
    [...HAM_CHE, "if (Date.now() - lanCuoi > 20) for (const t = Date.now(); Date.now() - t < 200; );\n  lanCuoi = Date.now()\n  return maskSourceNames(chu, so)"]],
};
const cayCua = (ban) => path.join(tam, ban), nhatKy = (ban) => path.join(RA, `${ban}.log`);
function dungCay(ban) {
  mkdirSync(cayCua(ban));
  sh(`git ls-files -z -co --exclude-standard ${THU_MUC} | tar --null -T - -cf - | tar -x -C '${cayCua(ban)}'`);
  // Ở M5 app/node_modules là liên kết tới bản cài chung: chép từ đường thật.
  sh(`N=$(cd app/node_modules && pwd -P); cp -cR "$N" '${cayCua(ban)}/app/node_modules' 2>/dev/null || cp -R "$N" '${cayCua(ban)}/app/node_modules'`);
  for (const [tep, tu, thanh] of DOI[ban]) {
    const f = path.join(cayCua(ban), tep), s = readFileSync(f, "utf8");
    if (s.split(tu).length !== 2) dung(`không đổi được ${tep} cho cây ${ban}`);
    writeFileSync(f, s.replace(tu, () => thanh));
  }
  writeFileSync(nhatKy(ban), "");
}

// Trang Thu thập đọc nhật ký cổng ở thư mục nhà: trỏ homedir() vào nhà thử. Không đổi HOME, Turbopack cần nó để tải phông chữ.
const nha = path.join(tam, "nha"), tepNha = path.join(tam, "nha.cjs");
napNha(nha);
writeFileSync(tepNha, `require("node:os").homedir = () => ${JSON.stringify(nha)}; require("node:module").syncBuiltinESMExports();`);
const moi = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_OPTIONS: `--require ${tepNha}` };
for (const k of ["CI", "VERCEL", "TEST_DATABASE_URL_ADMIN"]) delete moi[k];
function next(ban, a, them = {}) {
  const ra = openSync(nhatKy(ban), "a");
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...a], { cwd: path.join(cayCua(ban), "app"), env: { ...moi, ...them }, stdio: ["ignore", ra, ra], detached: true });
  con.push(p);
  return p;
}
async function dungBan(ban) {
  dungCay(ban);
  const p = next(ban, ["build"]);
  if (await new Promise((r) => p.on("exit", r)) !== 0) dung(`next build ở cây ${ban} hỏng, xem ${nhatKy(ban)}`);
  bao(`dựng xong cây ${ban}`);
}
const congTrong = () => new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function chay(ban, db, them = {}) {
  const cong = await congTrong();
  const p = next(ban, ["start", "-H", "127.0.0.1", "-p", String(cong)], { DATABASE_URL: dbUrl(db), ...them });
  const goc = `http://localhost:${cong}`;
  for (let i = 0; i < 90; i++) {
    if (p.exitCode !== null) dung(`next ở cây ${ban} dừng, xem ${nhatKy(ban)}`);
    if (await fetch(`${goc}/login`).then((r) => r.ok, () => false)) return { p, goc };
    await new Promise((r) => setTimeout(r, 1000));
  }
  return dung(`next ở cây ${ban} không trả lời`);
}
const tat = (...ms) => { for (const { p } of ms) try { process.kill(-p.pid, "SIGTERM"); } catch { /* đã dừng */ } };

// ---- trình duyệt ----
async function dangNhap(goc, tk) {
  const st = path.join(tam, "state.json"), s = await loginState({ base: goc, email: tk.email, password: tk.password });
  writeFileSync(st, JSON.stringify(s), { mode: 0o600 });
  cli(["state-load", st]);
  rmSync(st);
  return `${s.cookies[0].name}=${s.cookies[0].value}`;
}
/** Mở một lượt trên một thẻ mới, đi hết các bước. `anh`: bước → đường tệp ảnh. `luu`: bấm Lưu của biểu mẫu rồi chờ sang lượt hai. */
function mo(l, goc, { anh = {}, luu = false } = {}) {
  const f = path.join(tam, "gom.json");
  cli(["run-code", `async (goc0) => {
    const l = ${JSON.stringify(l)}, goc = ${JSON.stringify(goc)}, anh = ${JSON.stringify(anh)};
    const page = await goc0.context().newPage();
    await page.setViewportSize({ width: 1440, height: 1200 });
    const g = { mo: false, vi: "", buoc: {}, duLieu: [], loi: [] }, cho = [];
    let dang = "mở trang";
    page.on("console", (m) => { if (m.type() === "error") g.loi.push(m.text()); });
    page.on("pageerror", (e) => g.loi.push(String(e)));
    page.on("response", (r) => { if (r.url().startsWith(goc) && !/\\/_next\\/static\\//.test(r.url())) cho.push(r.text().then((t) => g.duLieu.push(t), () => {})); });
    try {
      const dap = await page.goto(goc + l.duong, { waitUntil: "load", timeout: 90000 });
      if (!dap || dap.status() !== 200) throw new Error("mã " + (dap && dap.status()));
      if (new URL(page.url()).pathname === "/login") throw new Error("bị đẩy về trang đăng nhập");
      if (l.goi) { const r = await page.evaluate(async (u) => { const x = await fetch(u); await x.text(); return x.status; }, l.goi); if (r !== 200) throw new Error("API trả " + r); }
      await page.waitForTimeout(1200); // chờ gắn sự kiện
      for (const b of l.buoc) {
        dang = b.ten;
        for (const x of b.bam || []) {
          if (x.startsWith("phim:")) await page.keyboard.press(x.slice(5)); else await page.locator(x).first().click({ timeout: 20000 });
          await page.waitForTimeout(600);
        }
        const v = page.locator(b.vung).last();
        await v.waitFor({ state: "attached", timeout: 30000 });
        if (b.cho) await v.getByText(b.cho).first().waitFor({ timeout: 30000 });
        await page.waitForTimeout(300);
        g.buoc[b.ten] = await v.innerText();
        if (b.oNhap) g.buoc[b.ten] += "\\n" + (await v.evaluate((e) => [...e.querySelectorAll("input[id^=nhan-]")].map((i) => i.id.slice(5) + "=" + i.value).join("\\n")));
        if (anh[b.ten]) {
          await (b.nhin ? page.locator(b.nhin).last() : v).scrollIntoViewIfNeeded();
          await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/@local\\.test/.test(w.currentNode.data)) w.currentNode.data = "tài khoản thử"; });
          await page.screenshot({ path: anh[b.ten] });
        }
      }
      if (${luu}) {
        dang = "bấm Lưu";
        const o = page.locator('[data-o="project"]');
        if (!(await o.locator("input").first().inputValue())) await o.getByRole("checkbox").click();
        await page.getByRole("button", { name: "Lưu và xem máy đọc" }).click();
        await page.waitForURL(/xem=/, { timeout: 30000 });
      }
      await Promise.all(cho);
      g.duLieu.push(await page.content());
      g.mo = true;
    } catch (e) { g.vi = dang + ": " + String(e).split("\\n")[0].slice(0, 160); }
    await page.close();
    const d = await goc0.context().newPage();
    const [tai] = await Promise.all([d.waitForEvent("download"), d.evaluate((s) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s])); a.download = "l.json"; a.click(); }, JSON.stringify(g))]);
    await tai.saveAs(${JSON.stringify(f)});
    await d.close();
  }`], 300_000);
  return JSON.parse(readFileSync(f, "utf8"));
}
const moHet = (ds, goc) => Object.fromEntries(ds.map((l) => [l.ten, mo(l, goc)]));

// ---- DB ----
const pg = createRequire(path.join(GOC, "app/package.json"))("pg");
async function voi(ten, viec) {
  const c = new pg.Client({ connectionString: dbUrl(ten) });
  await c.connect();
  try { return await viec(c); } finally { await c.end(); }
}
// Tiến trình nền của cụm (pg_cron) luôn nối vào DB chính, mà TEMPLATE đòi DB nguồn không ai nối: ngắt nó rồi nhân ngay.
const chepDb = (tu, sang) => voi("postgres", async (c) => {
  for (let i = 0; ; i++) {
    await c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1", [tu]);
    try { return await c.query(`CREATE DATABASE ${sang} TEMPLATE ${tu}`); } catch (e) { if (e.code !== "55006" || i === 4) throw e; }
  }
});
const pipeline = (ten, a, them = {}) => execFileSync(process.execPath, a, { cwd: path.join(GOC, "pipeline"), env: { ...moi, DATABASE_URL: dbUrl(ten), ...them }, stdio: ["ignore", "pipe", "pipe"], timeout: 180_000 });
const lamTuoi = (ten) => pipeline(ten, ["refresh-data-flow.mjs", "sql/600_data_flow.sql"]);
const nhanDaLuu = (item) => voi(DB.chinh, async (c) => { const { rows } = await c.query("SELECT field, value FROM eval_labels WHERE item_id = $1", [item]); return rows.length ? Object.fromEntries(rows.map((r) => [r.field, r.value])) : null; });

async function dungDb(du) {
  const tk = await voi(DB.chinh, async (c) => ({ ops: await ensureAccount(c, { email: "ops-role-test@local.test", role: "ops" }), viewer: await ensureAccount(c, { email: "viewer-test@local.test", role: "viewer" }) }));
  if (du) { await chepDb(DB.chinh, DB.tocDo); await voi(DB.tocDo, napLon); lamTuoi(DB.tocDo); }
  const d = await voi(DB.chinh, (c) => nap(c, tk.ops.userId, du));
  lamTuoi(DB.chinh);
  if (du) {
    await chepDb(DB.chinh, DB.cloud);
    await voi(DB.cloud, doiSoTen);
    const tep = path.join(tam, "ban-tin.json"), goc = path.join(tam, "goc-may-thu");
    mkdirSync(path.join(goc, "pipeline/logs"), { recursive: true });
    mkdirSync(path.join(goc, "pipeline/cron"), { recursive: true });
    pipeline(DB.cloud, ["push-ops-facts.mjs", "--kho", "--ra", tep], { ONEINVEST_ROOT: goc, OPENCLAW_LOG_DIR: goc, LAUNCHCTL: "/usr/bin/true" });
    await voi(DB.cloud, (c) => thanhCloud(c, readFileSync(tep, "utf8")));
  }
  bao(`DB xong; cấy tên vào ${Object.keys(d.cot.cot).length} cột chữ khác, ${d.cot.bo.length} cột không nhận chữ tự do (${d.cot.bo.join(", ")})`);
  return { ...d, tk };
}

async function giuChay() {
  const d = await dungDb(false);
  if (SO_RONG) await voi(DB.chinh, (c) => c.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}'"));
  await dungBan("sau");
  const m = await chay("sau", DB.chinh);
  cli(["open"]);
  const st = path.join(tam, "dang-nhap.json");
  writeFileSync(st, JSON.stringify(await loginState({ base: m.goc, email: d.tk.ops.email, password: d.tk.ops.password })), { mode: 0o600 });
  bao(`đang chạy ở ${m.goc}, pid ${m.p.pid}, thư mục ${cayCua("sau")}/app, sha ${sh_("git rev-parse HEAD")}; phiên đăng nhập (vai Vận hành) ở ${st}; bài có nháp: /ops/labels?lat=${LAT_NHAP}&nhom=${NGAY.nhin}; lượt hai: xem=${d.xem}`);
  await new Promise(() => setInterval(() => {}, 60_000));
}
const sh_ = (lenh) => execFileSync("bash", ["-c", lenh], { cwd: GOC, encoding: "utf8" }).trim();

async function chup() {
  const d = await dungDb(false), thuMuc = path.join(RA, "anh");
  rmSync(thuMuc, { recursive: true, force: true });
  mkdirSync(thuMuc, { recursive: true });
  await dungBan("sau");
  const m = await chay("sau", DB.chinh);
  cli(["open"]);
  await dangNhap(m.goc, d.tk.ops);
  const loi = [];
  const chupLuot = (l, ten) => { const g = mo(l, m.goc, { anh: Object.fromEntries(l.buoc.filter((b) => ten(b)).map((b) => [b.ten, path.join(thuMuc, `${ten(b)}.png`)])) }); if (!g.mo) loi.push(`${l.ten}: ${g.vi}`); };
  for (const l of LUOT(d.xem, d.nhom)) if (l.buoc.some((b) => ANH[`${l.ten}/${b.ten}`])) chupLuot(l, (b) => ANH[`${l.ten}/${b.ten}`]);
  await voi(DB.chinh, (c) => c.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}'"));
  for (const l of LUOT_SO_RONG) chupLuot(l, () => l.ten);
  // Người chấm đọc ảnh ở máy khác: tệp này nói ảnh của bản nào, và ảnh có bị đổi sau khi chụp không.
  const anh = Object.fromEntries(readdirSync(thuMuc).filter((f) => f.endsWith(".png")).sort().map((f) => [f, createHash("sha256").update(readFileSync(path.join(thuMuc, f))).digest("hex")]));
  writeFileSync(path.join(thuMuc, "ban-chay.json"), JSON.stringify({ sha: sh_("git rev-parse HEAD"), cay_sach: sh_("git status --porcelain -- app") === "", luc: new Date().toISOString(), url: m.goc, pid: m.p.pid, vai: "ops", kho: "1440 sáng", anh }, null, 1));
  bao(`chụp ở ${m.goc}, pid ${m.p.pid}, sha ${sh_("git rev-parse HEAD")}, ảnh ở ${path.relative(GOC, thuMuc)}${loi.length ? `; HỎNG: ${loi.join("; ")}` : ""}`);
  return loi.length ? 2 : 0;
}

async function do_() {
  const d = await dungDb(true);
  await Promise.all([dungBan("truoc"), dungBan("sau")]);
  await dungBan("do");
  cli(["open"]);
  const ket = [], gom = {};

  // E1, E12 trên DB chính.
  let m = { truoc: await chay("truoc", DB.chinh), sau: await chay("sau", DB.chinh) };
  await dangNhap(m.sau.goc, d.tk.viewer);
  const nguoiXem = mo({ ten: "nguoi-xem", duong: "/ops/data-flow", buoc: LUOT(d.xem, d.nhom)[0].buoc.slice(0, 2) }, m.sau.goc);
  await dangNhap(m.truoc.goc, d.tk.ops); // cookie theo tên máy, hai bản chung bảng phiên
  gom.che = { truoc: moHet(LUOT(d.xem, d.nhom), m.truoc.goc), sau: moHet(LUOT(d.xem, d.nhom), m.sau.goc), cot: d.cot.cot, nguoiXem };
  ket.push(ketLuanChe(gom.che));
  const luot = (ngay) => ({ ten: "luu", duong: `/ops/labels?lat=${LAT_NHAP}&nhom=${ngay}`, buoc: [{ ten: "bieu-mau", vung: "[data-labels-form]", cho: "Nháp máy" }] });
  const luu = { truoc: mo(luot(NGAY.khongChe), m.truoc.goc, { luu: true }), sau: mo(luot(NGAY.che), m.sau.goc, { luu: true }) };
  for (const [k, g] of Object.entries(luu)) if (!g.mo) bao(`lưu ở cây ${k}: ${g.vi}`);
  gom.luu = { truoc: await nhanDaLuu(d.mucNhap.khongChe), sau: await nhanDaLuu(d.mucNhap.che), nhapKhac: NHAP_KHAC };
  const kLuu = ketLuanLuu(gom.luu);
  tat(m.truoc, m.sau);
  bao("xong phần che, lưu");

  // E2 ở chế độ cloud, trên DB không có sổ tên.
  const V = { VERCEL: "1" };
  m = { truoc: await chay("truoc", DB.cloud, V), sau: await chay("sau", DB.cloud, V), do: await chay("do", DB.cloud, V) };
  await dangNhap(m.truoc.goc, d.tk.ops);
  gom.cloud = Object.fromEntries(["truoc", "sau", "do"].map((k) => [k, moHet(LUOT_CLOUD, m[k].goc)]));
  ket.push(ketLuanCloud(gom.cloud));
  tat(m.truoc, m.sau, m.do);
  bao("xong phần cloud");

  // E3: tải trọn thân trang, xen kẽ ba bản, đổi thứ tự mỗi vòng.
  m = { truoc: await chay("truoc", DB.tocDo), sau: await chay("sau", DB.tocDo), do: await chay("do", DB.tocDo) };
  const cookie = await dangNhap(m.truoc.goc, d.tk.ops), ms = {};
  for (const t of TRANG) {
    ms[t] = { truoc: [], sau: [], do: [] };
    for (let i = 0; i <= LAN_TAI; i++) for (const ban of [["truoc", "sau", "do"], ["sau", "do", "truoc"], ["do", "truoc", "sau"]][i % 3]) {
      const t0 = performance.now(), r = await fetch(m[ban].goc + t, { headers: { cookie } });
      const than = await r.text();
      if (r.status !== 200 || than.length < 20_000) dung(`đo tốc độ: ${t} trả ${r.status}, ${than.length} ký tự`);
      if (i) ms[t][ban].push(performance.now() - t0); // lần đầu mỗi bản là làm nóng
    }
  }
  gom.tocDo = ms;
  ket.push(ketLuanTocDo(ms), kLuu);
  writeFileSync(path.join(RA, "gom.json"), JSON.stringify(gom));
  for (const k of ket) for (const x of [k.cuoi, ...k.dong]) console.log(x);
  return ket.find((k) => k.ma === 2)?.ma ?? ket.find((k) => k.ma === 3)?.ma ?? ket.find((k) => k.ma)?.ma ?? 0;
}

const don = () => {
  try { cli(["close"], 20_000); } catch { /* phiên chưa mở */ }
  tat(...con.filter((p) => p.exitCode === null).map((p) => ({ p })));
  rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
};
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { don(); process.exit(143); });
let ma = 2;
try { ma = await (GIU ? giuChay() : CHUP ? chup() : do_()); } catch (e) { console.log(`luong: KHÔNG ĐO ĐƯỢC — ${String(e.stderr || e.message).trim().split("\n").slice(-3).join(" | ").slice(0, 500)}`); ma = e.ma ?? 2; } finally { don(); }
process.exit(ma);
