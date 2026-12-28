// api.mjs — E3 (AC-3): 4 nguồn × 4 mặt của /v1/listings, và sổ hỏng thì đóng trước khi chạm DB.
import assert from "node:assert/strict";
import { cayHienTai, caySua, datQuyen, doTrong } from "./ban-sao.mjs";
import { cay, cayNganHan, maTin, noi, PH } from "./cay.mjs";
import { KHONG_AP_DUNG, MAT_API as MAT, NGUON_API as NGUON, NGUON_TIN } from "./o-do.mjs";

const c = await noi();
await cay(c, NGUON_TIN);
await cayNganHan(c);
await c.end();
const cayThat = cayHienTai();
const doApi = (t, ma) => doTrong(t, "data-api", "mat-api.mts", { BT11_PH: PH, BT11_MA: JSON.stringify(ma) });
const khoaNgan = doApi(cayThat, [])["thuê ngắn hạn"].map((x) => x.k); // khoá HMAC lấy từ chính route
assert.equal(khoaNgan.length, 3, "tin thuê ngắn hạn cấy không ra ở API");
const MA = [...maTin(NGUON_TIN), ...khoaNgan];
const goc = doApi(cayThat, MA);
const tap = (kq, m, s) => kq[m].filter((x) => x.s === s).map((x) => x.k).sort();
let so = 0;
for (const s of NGUON) {
  const kq = doApi(caySua(`api-${s}`, (q) => datQuyen(q, s, "listings", s === "S01" ? ["portal"] : ["calibration"])), MA);
  for (const m of MAT) {
    const vi = KHONG_AP_DUNG.get(`${s} · ${m}`);
    so++;
    if (vi) { assert.deepEqual(tap(goc, m, s), [], `${s} · ${m} khai không áp dụng mà có tin`); console.log(`E3 ${s} · ${m}: không áp dụng, vì ${vi}`); continue; }
    const truoc = tap(goc, m, s);
    assert.ok(truoc.length > 0, `${s} · ${m}: trước khi tắt đã 0 tin — phép đo rỗng`);
    assert.deepEqual(tap(kq, m, s), [], `${s} · ${m}: tắt quyền mà vẫn còn tin`);
    for (const k of NGUON) if (k !== s) assert.deepEqual(tap(kq, m, k), tap(goc, m, k), `${s} · ${m}: tắt ${s} làm đổi tập ${k}`);
    console.log(`E3 ${s} · ${m}: ${truoc.length} → 0; nguồn khác giữ nguyên`);
  }
}
assert.ok(KHONG_AP_DUNG.size <= 5);
if (so !== 16) { console.error(`E3 thiếu ô: ${so}/16`); process.exit(3); }
// Tắt hết quyền ở API: câu vẫn chạy và trả 0 tin.
const rong = doApi(caySua("api-rong", (q) => { for (const s of NGUON) datQuyen(q, s, "listings", ["portal"]); }), MA);
for (const m of MAT) assert.deepEqual(rong[m], [], `không nguồn nào được phép mà ${m} còn tin`);
console.log("E3 không nguồn nào được phép: bốn mặt trả 0 tin, không lỗi");
const hong = doTrong(cayThat, "data-api", "mat-api.mts", { BT11_PH: PH, BT11_MA: "[]", BT11_SO_HONG: "1" });
for (const [ten, r] of Object.entries(hong)) {
  if (ten === "lành") { assert.equal(r.status, 200); assert.ok(r.cauTin > 0, "bộ ghi SQL không thấy câu đọc tin"); }
  else assert.deepEqual(r, { status: 503, ma: "HIDDEN_SOURCES_NOT_CONFIGURED", cauTin: 0 }, `sổ ${ten}`);
  console.log(`E3 sổ ${ten}: ${r.status} ${r.ma ?? ""} · ${r.cauTin} câu đọc bảng tin`);
}
assert.equal(Object.keys(hong).length, 5);
console.log("E3 đủ 16 ô, 5 trạng thái sổ");
