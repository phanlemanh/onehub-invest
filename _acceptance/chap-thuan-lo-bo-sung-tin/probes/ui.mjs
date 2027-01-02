// ui.mjs <thư mục ảnh> — chạy trong ui.sh. Đi đường E11 trên màn thật, so số trên màn với DB của lượt, chụp mỗi trạng thái ở 1280 và 375, sáng và tối. Che email
// trước khi chụp. Thẻ cài lỗi lấy từ DB: màn không được nói. Cuối lượt đối chiếu ảnh với bảng trạng thái của đặc tả, thiếu một ảnh là đỏ. In «đạt»/«ĐỎ» từng phép so; thoát 1 khi có dòng đỏ.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evalResult, loginState } from "../../../scripts/ui-capture-login.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ra = process.argv[2], BASE = process.env.UI_BASE, URL_DB = process.env.DATABASE_URL ?? "";
if (!ra || !BASE || !/\/oneinvest_dbv_nb5_ui$/.test(URL_DB)) { console.error("ui.mjs: thiếu tham số hoặc DATABASE_URL không phải DB của lượt"); process.exit(2); }
const pg = createRequire(path.join(GOC, "app/package.json"))("pg");
const db = new pg.Client({ connectionString: URL_DB });
await db.connect();
const hoi = async (sql, v = []) => (await db.query(sql, v)).rows;
const S = `nb5-${process.pid}`;
const pw = (...a) => execFileSync("playwright-cli", [`-s=${S}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const ev = (fn) => evalResult(pw("eval", fn));
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
let loi = 0;
const dat = (ok, chu) => { console.log(`${ok ? "đạt" : "ĐỎ"}  ${chu}`); if (!ok) loi++; return ok; };
const co = (sel) => ev(`() => Boolean(document.querySelector(${JSON.stringify(sel)}))`);
const chu = (sel) => ev(`() => document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);
async function cho(sel, ten = sel) { for (let i = 0; i < 80; i++) { if (co(sel)) return true; await ngu(250); } dat(false, `chờ không thấy ${ten}`); throw new Error(`không thấy ${ten}`); }
/** Bấm thật bằng chuột ở giữa phần tử, như người. */
const bam = async (sel) => { await cho(sel); pw("click", sel); };
/** Gắn tên cho phần tử thứ i để bấm bằng bộ chọn CSS thường. */
const danhDau = (sel, i, ten) => ev(`() => { document.querySelectorAll("[data-thu]").forEach((x) => x.removeAttribute("data-thu")); document.querySelectorAll(${JSON.stringify(sel)})[${i}]?.setAttribute("data-thu", "${ten}"); return true; }`);
const phim = (k) => pw("press", k);
/** Chỉ dùng bàn phím: Tab tới khi đứng đúng phần tử. Không tới được thì người không dùng chuột cũng không tới được. */
async function tabToi(sel) {
  await cho(sel);
  const i = evalResult(pw("run-code", `async (page) => { for (let i = 0; i < 250; i++) { if (await page.evaluate((s) => Boolean(document.activeElement?.matches(s)), ${JSON.stringify(sel)})) return i; await page.keyboard.press("Tab"); } return -1; }`));
  if (!(i >= 0)) { dat(false, `bàn phím: Tab không tới được ${sel}`); throw new Error(`Tab không tới được ${sel}`); }
}
/** Bấm một nút: bằng chuột, hoặc Tab tới rồi Enter. */
const nhan = async (sel, banPhim) => { if (!banPhim) return bam(sel); await tabToi(sel); phim("Enter"); };
async function mo(q) { pw("goto", `${BASE}/ops/review?${q}`); }
/** Chụp một trạng thái; `xem` là phần phải nằm trong ảnh. */
async function chup(ten, xem = null) {
  await ngu(350);
  if (xem) ev(`() => { const x = document.querySelector(${JSON.stringify(xem)}); if (!x) return false; x.style.scrollMarginTop = "96px"; x.scrollIntoView({ block: "start" }); return true; }`);
  for (const nen of ["sang", "toi"]) {
    ev(`() => { document.documentElement.classList.toggle("dark", ${nen === "toi"}); document.querySelectorAll("nextjs-portal").forEach((x) => x.remove());
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode; if (/SCRIPT|STYLE/.test(t.parentElement?.tagName ?? "")) continue;
        const m = t.nodeValue.replace(/[^\\s@]+@[a-z0-9.-]+\\.[a-z]{2,}/gi, "•••"); if (m !== t.nodeValue) t.nodeValue = m; } return true; }`);
    const r = ev(`() => ({ ngang: document.documentElement.scrollWidth > innerWidth, email: /[^\\s@]+@[a-z0-9.-]+\\.[a-z]{2,}/i.test(document.body.innerText),
      nut: [...document.querySelectorAll("[data-lo-sai]")].every((b) => { const x = b.getBoundingClientRect(); return x.left >= 0 && x.right <= innerWidth; }) })`);
    dat(!r.ngang && !r.email && r.nut, `${ten} ${rong} ${nen}: không cuộn ngang, không còn email, nút Sai trong khung`);
    await ngu(200);
    pw("screenshot", "--filename", path.join(ra, `${ten}--${rong}--${nen}.png`));
  }
  ev(`() => { document.documentElement.classList.remove("dark"); return true; }`);
}
const loCua = async (ban) => (await hoi("SELECT * FROM enrichment_batches WHERE prompt_version = $1 ORDER BY opened_at DESC LIMIT 1", [ban]))[0];
const dongCua = (id) => hoi("SELECT n, is_seeded AS cai FROM enrichment_batch_rows WHERE batch_id = $1 AND round IS NOT NULL ORDER BY n", [id]);
/** Mở lô của một phiên bản đọc từ bảng «Các lô»; trả mã lô. */
async function moLo(ban, banPhim = false) {
  await mo("category=fill&view=batches"); await cho("[data-lo-ds]");
  dat(ev(`() => { const r = [...document.querySelectorAll("[data-lo-ds] tbody tr")].find((x) => x.textContent.includes("bản đọc ${ban}")); const b = r?.querySelector("button"); b?.setAttribute("data-thu", "mo"); return Boolean(b); }`), `thấy lô ${ban} trên bảng`);
  await nhan("[data-thu=mo]", banPhim); await cho("[data-lo-soat]");
  return chu("[data-lo-soat]") && ev(`() => document.querySelector("[data-lo-soat]").dataset.loSoat`);
}
/** Soát hết các trang, đánh Sai các dòng trong `danh`, rồi Chốt soát. Trả số lần chụp được trang đầu. */
async function soat(id, danh, { banPhim = false, anh = null } = {}) {
  const [{ n: soDong }] = await hoi("SELECT count(*)::int AS n FROM enrichment_batch_rows WHERE batch_id = $1 AND n IS NOT NULL AND round IS NOT NULL", [id]);
  let thay = 0;
  for (let i = 0; i < 9 && !co("[data-lo-chot]"); i++) {
    const ns = ev(`() => [...document.querySelectorAll("[data-lo-dong]")].map((x) => Number(x.dataset.loDong))`);
    thay += ns.length;
    if (banPhim) {
      for (const n of ns) { phim("j"); if (danh.has(n)) phim("s"); }
      if (i === 0) dat(ev(`() => Number(document.activeElement?.dataset?.loDong)`) === ns.at(-1), "bàn phím: J đi hết trang, đứng ở dòng cuối");
      phim("Enter");
    } else {
      for (const n of ns) if (danh.has(n)) pw("click", `[data-lo-sai="${n}"]`);
      if (i === 0 && anh) await chup(anh);
      pw("click", "[data-lo-xong-trang]");
    }
    for (let k = 0; k < 40 && !co("[data-lo-chot]") && co(`[data-lo-dong="${ns[0]}"]`); k++) await ngu(150);
  }
  dat(thay === soDong, `màn hiện đủ ${soDong} dòng (thấy ${thay})`);
  await nhan("[data-lo-chot]", banPhim); await cho("[data-lo-kq]:not([data-lo-kq=mo])", "kết quả");
}
const caiCua = async (id) => { const d = await dongCua(id); return { cai: d.filter((x) => x.cai).map((x) => x.n), that: d.filter((x) => !x.cai).map((x) => x.n) }; };

let rong = 1280;
const kho = (w, h) => { rong = w; pw("resize", String(w), String(h)); };
/** Trọn đường: soát, đạt, chấp thuận, rút. Mỗi khổ một lô. */
async function tronDuong(ban, { banPhim = false, hinh = true } = {}) {
  const id = await moLo(ban, banPhim), { cai, that } = await caiCua(id);
  await soat(id, new Set([...cai, that[0]]), { banPhim, anh: hinh ? "soat-mo" : null });
  dat(co("[data-lo-kq=dat]") && chu("[data-lo-kq]").includes(`Bắt được ${cai.length}/${cai.length}`), `${ban}: đạt, bắt đủ ${cai.length} thẻ cài`);
  if (hinh) await chup("soat-dat", "[data-lo-kq]");
  await nhan("[data-lo-chap-thuan]", banPhim); await cho("[role=alertdialog]");
  if (hinh) await chup("hoi-chap-thuan");
  await nhan("[data-lo-ghi]", banPhim); await cho("[data-lo-quyet=approved]");
  const lo = await loCua(ban), [{ n }] = await hoi("SELECT count(*)::int AS n FROM sale_offer_records WHERE offer_id LIKE $1 AND bedrooms = 3", [`${ban}-%`]);
  dat(lo.status === "approved" && chu("[data-lo-quyet=approved]").includes(`ghi ${n} giá trị`) && n === 99, `${ban}: màn nói ghi ${n} giá trị, DB có ${n} tin`);
  if (hinh) await chup("lo-daduyet", "[data-lo-quyet=approved]");
  await nhan("[data-lo-quyet=approved] button", banPhim); await cho("[data-lo-rut]");
  if (banPhim) { await tabToi("[data-lo-rut] [role=radio]"); phim("ArrowDown"); await tabToi("#rut-note"); }
  else { danhDau("[data-lo-rut] [role=radio]", 1, "ly-do"); await bam("[data-thu=ly-do]"); pw("click", "#rut-note"); }
  pw("type", "thử rút ở vòng chấm");
  if (hinh) await chup("hoi-rut");
  danhDau("[data-lo-rut] [data-slot=alert-dialog-footer] button", 1, "rut"); await nhan("[data-thu=rut]", banPhim); await cho("[data-lo-quyet=withdrawn]");
  const [{ n: con }] = await hoi("SELECT count(*)::int AS n FROM sale_offer_records WHERE offer_id LIKE $1 AND bedrooms IS NOT NULL", [`${ban}-%`]);
  const rut = await loCua(ban);
  dat(rut.status === "withdrawn" && rut.withdraw_reason_kind === "other" && con === 0, `${ban}: rút xong${banPhim ? " bằng bàn phím" : ""}, còn ${con} tin mang số của lô`);
  if (hinh) await chup("lo-rut", "[data-lo-quyet=withdrawn]");
}
try {
  const tam = mkdtempSync(path.join(tmpdir(), "nb5-"));
  const cred = JSON.parse(readFileSync(path.join(GOC, ".claude/ops-role-test-account.json"), "utf8")), f = path.join(tam, "s.json");
  writeFileSync(f, JSON.stringify(await loginState({ base: BASE, email: cred.email, password: cred.password })), { mode: 0o600 });
  pw("open"); kho(1280, 900); pw("state-load", f); rmSync(tam, { recursive: true });

  await mo("category=fill"); await cho("[role=tab]"); dat(chu("[role=tab][aria-selected=true]") === "Từng thẻ", "mặc định ở tab Từng thẻ"); await chup("tung-the", "[role=tablist]");
  await mo("category=fill&view=batches"); await cho("[data-lo-ds]"); await chup("cac-lo", "[data-lo-ds]");
  const cauMo = ev(`() => [...document.querySelectorAll("[data-slot=frame-panel-description]")].map((x) => x.textContent).find((x) => x.includes("nằm trong lô")) ?? ""`), [{ n: cho1 }] = await hoi("SELECT count(*)::int AS n FROM enrichment_proposals WHERE status = 'queued'");
  dat(cauMo.startsWith(`${cho1} đề xuất, 509 nằm trong lô`), `đầu khung «${cauMo}», DB có ${cho1} đề xuất chờ`);
  await tronDuong("u1");
  kho(375, 812); await mo("category=fill&view=batches"); await cho("[data-lo-ds]"); await chup("cac-lo", "[data-lo-ds]"); await tronDuong("u2"); await mo("category=fill"); await cho("[role=tab]"); await chup("tung-the", "[role=tablist]");
  kho(1280, 900); await tronDuong("u3", { banPhim: true, hinh: false });
  // Bốn dòng thật sai: lô bị trả. Lô không đánh dòng nào: phải soát lại.
  for (const w of [1280, 375]) {
    kho(w, w === 375 ? 812 : 900);
    if (w === 1280) { const id = await moLo("u4"), { cai, that } = await caiCua(id); await soat(id, new Set([...cai, ...that.slice(0, 4)])); dat((await loCua("u4")).status === "returned", "u4: bốn dòng sai thì lô bị trả"); }
    else { const { batch_id } = await loCua("u4"); await mo(`category=fill&view=batches&batch=${batch_id}`); await cho("[data-lo-kq=tra]"); }
    await chup("soat-tra", "[data-lo-kq]");
  }
  kho(1280, 900); { const id = await moLo("u5"); await soat(id, new Set()); dat(co("[data-lo-kq=lai]") && !co("[data-lo-dong]"), "u5: không bắt được thẻ cài nào thì phải soát lại, màn không chỉ dòng nào sót"); await chup("soat-lai", "[data-lo-kq]"); kho(375, 812); await chup("soat-lai", "[data-lo-kq]"); }
  // Lô tám dòng mà dòng nào cũng sai: không có gì để ghi nhưng vẫn đóng được, không thì nó chặn lô kế của ô ấy.
  kho(1280, 900); {
    const id = await moLo("u6"), { cai, that } = await caiCua(id); await soat(id, new Set([...cai, ...that]));
    dat(chu("[data-lo-chap-thuan]") === "Đóng lô" && that.length === 8, "u6: tám dòng đều sai thì nút là «Đóng lô»"); await bam("[data-lo-chap-thuan]"); await cho("[role=alertdialog]");
    await chup("hoi-dong-lo"); kho(375, 812); await chup("hoi-dong-lo"); await bam("[data-lo-ghi]"); await cho("[data-lo-ds]");
    const [{ n }] = await hoi("SELECT count(*)::int AS n FROM sale_offer_records WHERE offer_id LIKE 'u6-%' AND bedrooms IS NOT NULL");
    dat((await loCua("u6")).status === "approved" && n === 0, `u6: lô đóng xong, ${n} tin mang số của lô`);
  }
  // Lô một dòng, không có dòng nào để cài lỗi: không mở được, màn nói lý do. Rồi khung chờ: giữ đường tải không cho trả lời.
  for (const [w, h] of [[1280, 900], [375, 812]]) {
    kho(w, h); await mo("category=fill&view=batches"); await cho("[data-lo-ds]");
    ev(`() => { [...document.querySelectorAll("[data-lo-ds] tbody tr")].find((x) => x.textContent.includes("bản đọc u7"))?.querySelector("button")?.setAttribute("data-thu", "mo"); return true; }`);
    await bam("[data-thu=mo]"); await cho("[data-lo-loi-mo]");
    dat(chu("[data-lo-loi-mo]").includes("Chưa đủ dòng để trộn thẻ cài lỗi") && !(await loCua("u7")), "u7: thiếu nguồn thẻ cài thì không mở lô, màn nói lý do"); await chup("khong-nguon", "[data-lo-loi-mo]");
    pw("run-code", `async (page) => { await page.route("**/api/v1/ops/review/batches", () => new Promise(() => {})); }`);
    await mo("category=fill&view=batches"); await cho("[data-lo-cho]"); await chup("lo-loading", "[data-lo-cho]"); dat(co("[data-lo-cho]"), "khung chờ còn đó lúc chụp");
    pw("run-code", `async (page) => { await page.unrouteAll({ behavior: "ignoreErrors" }); }`);
  }
  // Hỏng đường tải, rồi thử lại. Trống: mọi đề xuất phòng ngủ hết đủ điều kiện và chưa có lô nào.
  for (const [w, h] of [[1280, 900], [375, 812]]) {
    kho(w, h); pw("route", "**/api/v1/ops/review/batches", "--status=500", '--body={"error":"Không đọc được các lô."}');
    await mo("category=fill&view=batches"); await cho("[data-lo-loi]"); await chup("lo-error", "[data-lo-loi]");
    pw("unroute"); await bam("[data-lo-loi] button"); dat(await cho("[data-lo-ds]"), "Thử lại thì danh sách hiện");
  }
  await hoi("UPDATE enrichment_shadow_reads SET outcome = 'bo_trong'"); await hoi("DELETE FROM enrichment_batch_rows"); await hoi("DELETE FROM enrichment_batches");
  for (const [w, h] of [[1280, 900], [375, 812]]) { kho(w, h); await mo("category=fill&view=batches"); await cho("[data-lo-trong]"); await chup("lo-empty", "[data-lo-trong]"); }
  // Đặc tả liệt trạng thái nào thì phải có đủ bốn ảnh của trạng thái ấy.
  const st = [...readFileSync(path.join(GOC, "docs/superpowers/specs/2026-12-30-chap-thuan-lo-bo-sung-tin-design.md"), "utf8").matchAll(/^\| ST-([a-z-]+) \|/gm)].map((m) => m[1]);
  const thieu = st.flatMap((t) => ["1280--sang", "1280--toi", "375--sang", "375--toi"].map((k) => `${t}--${k}.png`)).filter((f) => !existsSync(path.join(ra, f)));
  dat(st.length === 9 && !thieu.length, `đủ ảnh cho ${st.length} trạng thái của đặc tả${thieu.length ? `, thiếu ${thieu.join(" ")}` : ""}`);
} catch (e) {
  console.log(`ĐỎ  dừng giữa chừng: ${String(e?.stderr || e?.message || e).split("\n").slice(0, 3).join(" ").slice(0, 300)}`); loi++;
  try { pw("screenshot", "--filename", path.join(ra, "luc-do.png")); } catch { /* không chụp được */ }
} finally {
  try { pw("close"); } catch { /* đã đóng */ }
  await db.end();
}
console.log(`ui: ${loi ? `${loi} ĐỎ` : "đạt hết"} · ${new Date().toISOString()}`);
process.exit(loi ? 1 : 0);
