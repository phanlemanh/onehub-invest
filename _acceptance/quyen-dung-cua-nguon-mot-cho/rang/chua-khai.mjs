// chua-khai.mjs — E4 (AC-4): nguồn S99 chưa khai trong sổ. Mã trước vòng để lọt ở cả cổng lẫn API (chiều đỏ), mã sau vòng chặn; S03 vẫn ra.
import assert from "node:assert/strict";
import { cayHienTai, cayTruoc, doTrong } from "./ban-sao.mjs";
import { cay, cua, maTin, noi, PH, TT } from "./cay.mjs";

const NGUON = ["S03", "S99"];
const c = await noi();
const nut = await cay(c, NGUON);
await c.end();
const env = { BT11_TT: TT, BT11_PH: PH, BT11_NUT: nut, BT11_MA: JSON.stringify(maTin(NGUON)) };
const doCay = (t) => {
  const api = doTrong(t, "data-api", "mat-api.mts", env);
  delete api["thuê ngắn hạn"];
  return { ...Object.fromEntries(Object.entries(doTrong(t, "app", "mat-cong.mts", env)).map(([m, ds]) => [`cổng · ${m}`, ds])),
    ...Object.fromEntries(Object.entries(api).map(([m, ds]) => [`API · ${m}`, ds.map((x) => x.k)])) };
};
const truoc = doCay(cayTruoc()), sau = doCay(cayHienTai());
assert.equal(Object.keys(sau).length, 8);
for (const m of Object.keys(sau)) {
  if (!cua(truoc[m], "S99").length) { console.error(`E4 ${m}: mã trước vòng không trả S99 — phép đo rỗng`); process.exit(3); }
  assert.deepEqual(cua(sau[m], "S99"), [], `${m}: nguồn chưa khai vẫn ra`);
  assert.ok(cua(sau[m], "S03").length > 0, `${m}: S03 cùng lượt mất`);
  assert.deepEqual(cua(sau[m], "S03"), cua(truoc[m], "S03"), `${m}: tập S03 đổi`);
  console.log(`E4 ${m}: S99 ${cua(truoc[m], "S99").length} → 0 · S03 giữ ${cua(sau[m], "S03").length}`);
}
