// man-luong.mjs <gốc URL> <thư mục ảnh> — E7, E9: đi lượt thật trên màn đang chạy (man.sh gọi), chụp ảnh, ghi ban-chay.json.
// Khổ × nền: 1440 và 375, sáng và tối. Lượt chuột: danh sách → bấm dòng «3 tin · 2 người rao» → sheet → bấm tin khác → trang riêng của đúng tin ấy;
// rồi căn S06 hai tin. Lượt bàn phím (1440): Tab tới nút của dòng, Enter mở sheet, Tab tới tin khác, Enter mở tin. Không khớp thì thoát 1.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loginState } from "../../../scripts/ui-capture-login.mjs";

const [goc, thuMuc] = process.argv.slice(2);
if (!goc || !thuMuc) { console.error("dùng: man-luong.mjs <gốc URL> <thư mục ảnh>"); process.exit(2); }
const sh = (c, ...a) => execFileSync(c, a, { encoding: "utf8" }).trim();
rmSync(thuMuc, { recursive: true, force: true });
mkdirSync(thuMuc, { recursive: true });
const phien = `gt19-${process.pid}`, tam = mkdtempSync(path.join(tmpdir(), "gt19-man-"));
const cli = (...a) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 400_000, maxBuffer: 1 << 26 });

/** Chạy trong trình duyệt; mọi điều thấy được trả về, kết luận nằm ở `soat` dưới. */
const LUOT = `async (p0) => {
  const goc = __GOC__, dir = __DIR__, rong = __RONG__, nen = __NEN__, phim = __PHIM__;
  const page = await p0.context().newPage();
  const g = { rong, nen, phim, loi: [] };
  page.on("pageerror", (e) => g.loi.push(String(e).slice(0, 200)));
  await page.emulateMedia({ colorScheme: nen });
  await page.setViewportSize({ width: rong, height: rong === 375 ? 812 : 1000 });
  const anh = async (ten) => {
    await page.addStyleTag({ content: "nextjs-portal{display:none}" }); // nút của bản dev, không phải của trang
    await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/@local\\.test/.test(w.currentNode.data)) w.currentNode.data = "tài khoản thử"; });
    await page.screenshot({ path: dir + "/" + ten + "-" + rong + "-" + (nen === "dark" ? "toi" : "sang") + ".png" });
  };
  const docSheet = async () => {
    const s = page.locator('[data-cung-can="co"]').last();
    await s.waitFor({ timeout: 60000 });
    await s.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    return s.evaluate((e) => ({ chu: e.innerText, tin: [...e.querySelectorAll("[data-tin-cung-can]")].map((t) => ({ id: t.dataset.tinCungCan, dangXem: !!t.querySelector('[aria-current="true"]'), chu: t.innerText.replace(/\\s+/g, " ") })) }));
  };
  const toi = async (chon) => {
    for (let i = 1; i <= 250; i++) { await page.keyboard.press("Tab"); if (await page.evaluate((c) => !!document.activeElement && document.activeElement.matches(c), chon)) return i; }
    throw new Error("Tab 250 lần không tới " + chon);
  };
  let dang = "danh sách";
  try {
    await page.goto(goc + "/ops/deals", { waitUntil: "load", timeout: 120000 });
    const dong = page.locator("tr", { has: page.locator("[data-so-tin]", { hasText: "3 tin · 2 người rao" }) });
    await dong.first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    g.soDong3 = await dong.count();
    g.soTin = await page.locator("[data-so-tin]").allInnerTexts();
    g.soHang = await page.locator("tbody tr").count();
    await dong.first().scrollIntoViewIfNeeded();
    if (!phim) await anh("danh-sach");
    dang = "mở sheet nhóm ba tin";
    if (phim) { await dong.first().locator("button").first().evaluate((e) => e.setAttribute("data-dich", "1")); g.tabToiDong = await toi('[data-dich="1"]'); await page.keyboard.press("Enter"); }
    else await dong.first().locator("button").first().click();
    g.nhom = await docSheet();
    if (!phim) await anh("nhom-ba-tin");
    dang = "mở tin khác trong mục";
    const khac = g.nhom.tin.find((t) => !t.dangXem).id;
    g.mo = khac;
    if (phim) { g.tabToiTin = await toi('[data-tin-cung-can="' + khac + '"] a'); await page.waitForTimeout(600); await anh("ban-phim"); await page.keyboard.press("Enter"); }
    else await page.locator('[data-tin-cung-can="' + khac + '"] a').last().click();
    await page.waitForURL((u) => u.pathname === "/ops/deals/" + khac, { timeout: 120000 });
    // Chữ bài thử của mỗi tin mang mã của chính nó (man-nap.mjs): trang đúng tin thì có mã ấy và không có mã của hai tin kia.
    await page.getByText(khac + "tu0").first().waitFor({ timeout: 60000 });
    g.sauMo = await page.evaluate(() => ["g1", "g2", "g3"].filter((x) => document.querySelector("main, body").innerText.includes(x + "tu0")));
    if (!phim) {
      await anh("mo-tin-khac");
      dang = "căn S06";
      await page.goto(goc + "/ops/deals", { waitUntil: "load", timeout: 120000 });
      const s06 = page.locator("tr", { has: page.locator("[data-so-tin]", { hasText: /^2 tin/ }) });
      await s06.first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(1500);
      await s06.first().locator("button").first().click();
      g.s06 = await docSheet();
      await anh("can-s06");
    }
    g.xong = true;
  } catch (e) { g.vi = dang + ": " + String(e).split("\\n")[0].slice(0, 200); await page.screenshot({ path: dir + "/HONG-" + rong + "-" + nen + (phim ? "-phim" : "") + ".png" }).catch(() => {}); }
  await page.close();
  return "GT19<" + encodeURIComponent(JSON.stringify(g)) + ">";
}`;
const chay = (rong, nen, phim) => {
  const ma = LUOT.replace("__GOC__", JSON.stringify(goc)).replace("__DIR__", JSON.stringify(thuMuc)).replace("__RONG__", rong).replace("__NEN__", JSON.stringify(nen)).replace("__PHIM__", phim);
  const ra = cli("run-code", ma), m = ra.match(/GT19<([^>$]+)>/);
  if (!m) throw new Error(`lượt ${rong} ${nen} không trả kết quả: ${ra.slice(0, 300)}`);
  return JSON.parse(decodeURIComponent(m[1]));
};
function soat(g) {
  const sai = [], cho = (dk, chu) => { if (!dk) sai.push(chu); };
  if (!g.xong) return [g.vi ?? "không xong"];
  const dem = (k) => k.tin.filter((t) => t.dangXem).length, ids = (k) => k.tin.map((t) => t.id).sort().join();
  cho(g.soDong3 === 1, `${g.soDong3} dòng «3 tin · 2 người rao», phải đúng 1`);
  cho(g.soTin.length === 2 && g.soHang > 2, `${g.soTin.length} dòng ghi số tin trên ${g.soHang} hàng, phải là 2 (căn một tin không có chữ này)`);
  cho(ids(g.nhom) === "g1,g2,g3" && dem(g.nhom) === 1, "mục Tin cùng căn không đủ ba tin hay không đúng một tin đang xem");
  cho(/Máy gom theo mã/.test(g.nhom.chu), "nhóm máy gom thiếu câu nói rõ máy gom");
  cho(g.sauMo.join() === g.mo && g.mo !== "g2", `bấm tin ${g.mo} mà trang mở ra là của ${g.sauMo.join() || "không tin nào"}`);
  if (!g.phim) cho(ids(g.s06) === "s06a,s06b" && dem(g.s06) === 1 && !/Máy gom/.test(g.s06.chu), "căn S06 không đủ hai tin hay có câu «Máy gom»");
  cho(g.loi.length === 0, `trang ném ${g.loi.length} lỗi: ${g.loi[0]}`);
  return sai;
}
let ma = 0;
try {
  const tk = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../../.claude/ops-test-account.json"), "utf8")), st = path.join(tam, "state.json");
  writeFileSync(st, JSON.stringify(await loginState({ base: goc, email: tk.email, password: tk.password })), { mode: 0o600 });
  cli("open"); cli("state-load", st); rmSync(st);
  const luot = [];
  for (const [rong, nen, phim] of [[1440, "light", false], [375, "light", false], [1440, "dark", false], [375, "dark", false], [1440, "light", true]]) {
    const g = chay(rong, nen, phim), sai = soat(g);
    if (sai.length) ma = 1;
    luot.push({ ...g, sai });
    console.log(`man-luong: ${rong} ${nen === "dark" ? "tối" : "sáng"}${phim ? " bàn phím" : ""}: ${sai.length ? `ĐỎ — ${sai.join(" · ")}` : "đạt"}`);
  }
  const anh = Object.fromEntries(readdirSync(thuMuc).filter((f) => f.endsWith(".png")).sort().map((f) => [f, createHash("sha256").update(readFileSync(path.join(thuMuc, f))).digest("hex")]));
  writeFileSync(path.join(thuMuc, "ban-chay.json"), `${JSON.stringify({ sha: sh("git", "rev-parse", "HEAD"), cay_sach: sh("git", "status", "--porcelain", "--", "app", "pipeline", "_acceptance") === "", luc: new Date().toISOString(), url: goc, dat: ma === 0, luot, anh }, null, 1)}\n`);
} catch (e) {
  console.error(`man-luong: KHÔNG ĐO ĐƯỢC — ${String(e.stderr || e.message).split("\n").slice(0, 3).join(" | ").slice(0, 400)}`);
  ma = 2;
} finally { try { cli("close"); } catch { /* đã đóng */ } rmSync(tam, { recursive: true, force: true }); }
process.exit(ma);
