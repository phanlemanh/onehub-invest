#!/bin/bash
# chup.sh <thư mục bản chạy> [thư mục ảnh] — năm bước của E10 trên bản chạy đang mở (ban-chay.mjs), chụp bằng ego-browser.
# Thư mục bản chạy là thư mục ban-chay.mjs in ra lúc mở. Ảnh mặc định vào evidence/ của hồ sơ. In giây đổi nhãn từng bước, thứ
# tự phím Tab và bề rộng trang ở 375 px. Bước 5 dời đồng hồ của app 31 phút (quá hạn cả ban ngày lẫn ban đêm): muốn chạy lại thì mở bản chạy mới.
set -euo pipefail
CONG="${VH6_CONG:-3471}"
[ "$CONG" != 3456 ] || { echo "chup: cổng 3456 là máy chủ của người dùng, nút đăng nhập ở đó gọi openclaw thật — không chụp" >&2; exit 2; }
RANG="$(cd "$(dirname "$0")" && pwd)"
TAM="${1:?thiếu thư mục bản chạy}"; ANH="${2:-$RANG/../evidence}"
mkdir -p "$ANH"; ANH="$(cd "$ANH" && pwd)"
sed -e "s#__TAM__#$TAM#g; s#__B__#$RANG/ban-chay.mjs#g; s#__ANH__#$ANH#g; s#__NODE__#$(command -v node)#g; s#__CONG__#$CONG#g" <<'JS' | ego-browser nodejs
const { readFileSync } = await import("node:fs");
const { execFileSync } = await import("node:child_process");
const TAM = "__TAM__", B = "__B__", ANH = "__ANH__", U = "http://vh6.localhost:__CONG__";
const co = (...a) => execFileSync("__NODE__", [B, "--co", TAM, ...a]);
const TEN = "vh6 chup man";
const task = (await listTaskSpaces()).some((s) => s.name === TEN) ? await useTaskSpace(TEN) : await createTaskSpace(TEN);
const page = task.page("p1");
const kho = (w, h, mobile = false) => page.cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
const chu = (s) => page.waitForFunction((x) => document.body.innerText.includes(x), s, { timeout: 15000 });
// Kho công khai: trước mỗi ảnh, hàng tài khoản cuối nằm sát đáy khung, để khối nhóm của nguồn khác ở phía dưới không vào ảnh.
const satDay = () => page.evaluate(() => [...document.querySelectorAll("[data-slot=item]")].filter((e) => e.querySelector("[translate=no]")).at(-1).scrollIntoView({ block: "end", behavior: "instant" }));
const chup = async (t) => { await satDay(); await page.waitForTimeout(150); await page.screenshot({ path: `${ANH}/${t}.png` }); };
const doi = async (ten, s) => { const t = Date.now(); await chu(s); console.log(ten, `«${s}» sau ${((Date.now() - t) / 1000).toFixed(1)} giây`); };
await kho(1280, 900);
await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
await page.goto(`${U}/ops/sources`, { timeout: 90000 });
await page.waitForFunction(() => document.body.innerText.includes("tk-mau") || location.pathname === "/login", undefined, { timeout: 60000 });
if ((await page.url()).includes("/login")) { const tk = JSON.parse(readFileSync(`${TAM}/tai-khoan.json`, "utf8")); await page.fill("input[name=email]", tk.email); await page.fill("input[name=password]", tk.password); await page.keyboard.press("Enter"); await page.waitForFunction(() => !location.pathname.startsWith("/login"), undefined, { timeout: 90000 }); await page.goto(`${U}/ops/sources`, { timeout: 90000 }); }
await chu("tk-mau");
const bamHang = (id, nut) => page.evaluate(([id, nut]) => { const h = [...document.querySelectorAll("[data-slot=item]")].find((e) => e.querySelector("[translate=no]")?.textContent === id); const b = [...h.querySelectorAll("button")].find((x) => x.textContent.trim() === nut); b.scrollIntoView({ block: "center" }); b.click(); }, [id, nut]);
await bamHang("tk-mau", "Đăng nhập QR");
await doi("bước 1", "Đang xin mã QR"); await page.waitForTimeout(700); await chup("E10-step1-xin");
await doi("bước 1", "Đang chờ quét"); await page.waitForSelector("[role=dialog] img"); await chup("E10-step1");
co("thoat-0", "tk-mau"); await doi("bước 2", "Chờ bài đầu tiên"); await chup("E10-step2");
co("them-bai", "tk-mau"); await doi("bước 3", "Bài mới đầu tiên lúc"); await chup("E10-step3");
await page.click('role:button[name="Xong"]'); await page.waitForSelector("[role=dialog]", { state: "hidden" });
await bamHang("tk-phu", "Xem nhóm"); await page.goto(`${U}/ops/sources`); await doi("bước 4", "Bài mới đầu tiên lúc"); await page.evaluate(() => [...document.querySelectorAll("[data-slot=item]")].at(-1).scrollIntoView({ block: "center" })); await chup("E10-step4");
// bước 5: quá hạn, 375 px, nền tối
await bamHang("tk-phu", "Đăng nhập QR"); await chu("Đang chờ quét"); co("thoat-0", "tk-phu"); await chu("Chờ bài đầu tiên");
await kho(375, 812, true); await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
co("gio", "31"); await doi("bước 5", "Chưa có bài sau"); await chup("E10-step5");
const tab = []; for (let i = 0; i < 7; i++) { await page.keyboard.press("Tab"); tab.push(await page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 30) || document.activeElement?.getAttribute("aria-label"))); }
console.log("Tab:", JSON.stringify(tab));
console.log("rộng (hộp mở):", JSON.stringify(await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth, toi: document.documentElement.className }))));
await page.click('role:button[name="Xong"]'); await page.waitForSelector("[role=dialog]", { state: "hidden" });
await page.evaluate(() => [...document.querySelectorAll("[data-slot=item]")].at(-1).scrollIntoView({ block: "center" })); await chup("E10-step5-hang");
console.log("rộng (trang):", JSON.stringify(await page.evaluate(() => { let e = document.querySelector("[data-slot=item]"); const o = []; while (e) { if (e.scrollWidth > e.clientWidth + 1) o.push([e.tagName, e.getAttribute("data-slot"), e.scrollWidth, e.clientWidth]); e = e.parentElement; } return { s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth, tran: o }; })));
await task.finish({ keep: [] });
JS
