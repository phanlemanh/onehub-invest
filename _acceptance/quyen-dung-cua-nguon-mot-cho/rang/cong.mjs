// cong.mjs — E2 (AC-2): 3 nguồn × 5 mặt của cổng Invest. Đổi listings của từng nguồn thành calibration ở bản sao: nguồn ấy về 0, hai nguồn kia giữ đúng tập.
import assert from "node:assert/strict";
import { cayHienTai, caySua, datQuyen, doTrong } from "./ban-sao.mjs";
import { cay, cua, maTin, noi, TT } from "./cay.mjs";
import { MAT_CONG as MAT, NGUON_TIN } from "./o-do.mjs";

const c = await noi();
const nut = await cay(c, NGUON_TIN);
await c.end();
const env = { BT11_TT: TT, BT11_NUT: nut, BT11_MA: JSON.stringify(maTin(NGUON_TIN)) };
const doCong = (t) => doTrong(t, "app", "mat-cong.mts", env);
const goc = doCong(cayHienTai());
let so = 0;
for (const s of NGUON_TIN) {
  const kq = doCong(caySua(`cong-${s}`, (q) => datQuyen(q, s, "listings", ["calibration"])));
  for (const m of MAT) {
    const truoc = cua(goc[m], s);
    assert.ok(truoc.length > 0, `${s} · ${m}: trước khi tắt đã 0 tin — phép đo rỗng`);
    assert.deepEqual(cua(kq[m], s), [], `${s} · ${m}: tắt quyền mà vẫn còn tin`);
    for (const k of NGUON_TIN) if (k !== s) assert.deepEqual(cua(kq[m], k), cua(goc[m], k), `${s} · ${m}: tắt ${s} làm đổi tập ${k}`);
    console.log(`E2 ${s} · ${m}: ${truoc.length} → 0; nguồn khác giữ nguyên`);
    so++;
  }
}
if (so !== 15) { console.error(`E2 thiếu ô: ${so}/15`); process.exit(3); }
console.log("E2 đủ 15 ô");
