// nap-truoc.mjs — nạp bằng node --import trước khi bộ thu S06 chạy trong phép đo. Chỉ đổi bốn thứ, mã bộ thu không bị chạm: địa chỉ nguồn trỏ
// máy chủ giả; quãng nghỉ giữa hai tin còn 0,25 giây; các lần chờ trên trang ngắn lại; hết giờ tải trang còn 1,5 giây.
import { appendFileSync } from "node:fs";
import tp from "node:timers/promises";
import { createRequire, syncBuiltinESMExports } from "node:module";

if (process.env.ZC40_WEB) {
  process.env.S06_WEB_BASE = process.env.ZC40_WEB;
  const nghi = tp.setTimeout;
  tp.setTimeout = (ms, ...conLai) => {
    if (!(ms >= 8000 && ms <= 15000)) return nghi(ms, ...conLai);
    appendFileSync(process.env.ZC40_NGHI, "."); // mỗi quãng nghỉ đúng khoảng 8 tới 15 giây để lại một dấu chấm
    return nghi(250, ...conLai);
  };
  syncBuiltinESMExports();
  const { chromium } = createRequire(process.env.ZC40_COLLECTOR)("playwright-core");
  const noi = chromium.connectOverCDP.bind(chromium);
  chromium.connectOverCDP = async (...a) => {
    const b = await noi(...a);
    const trang = b.contexts()[0].pages()[0] ?? (await b.contexts()[0].newPage());
    const m = Object.getPrototypeOf(trang);
    if (!m.zc40) {
      m.zc40 = true;
      const { goto, waitForSelector, waitForTimeout } = m;
      m.goto = function (u, o) { return goto.call(this, u, { ...o, timeout: 1500 }); };
      m.waitForSelector = function (s, o) { return waitForSelector.call(this, s, { ...o, timeout: 1000 }); };
      m.waitForTimeout = function () { return waitForTimeout.call(this, 30); };
    }
    return b;
  };
}
