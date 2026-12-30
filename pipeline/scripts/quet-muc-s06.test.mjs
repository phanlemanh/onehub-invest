// quet-muc-s06.test.mjs — ZC43: một tin hỏng ở phía nguồn (404 cả trang) không làm mất phần còn lại của mục. Hàm thuần, không DB, không mạng.
import test from "node:test";
import assert from "node:assert/strict";
import { CO_TRANG, HONG_LIEN_TOI_DA, quetMuc } from "../lib/quet-muc-s06.mjs";

/** Nguồn giả: `tong` tin, vị trí trong `hong` làm mọi lời gọi chạm nó thành 404 trangHong — đúng hành vi đo 30/12. */
function nguon({ tong, hong = [], no = {}, thieu = [] }) {
  const goi = [];
  return {
    goi,
    ham: async (o, limit) => {
      goi.push([o, limit]);
      if (no[o]) throw no[o];
      if (hong.some((v) => v >= o && v < Math.min(o + limit, tong))) throw Object.assign(new Error(`o ${o}: HTTP 404`), { trangHong: true });
      return Array.from({ length: Math.max(0, Math.min(limit, tong - o)) - (thieu.includes(o) ? 1 : 0) }, (_, i) => ({ list_id: o + i }));
    },
  };
}
async function chay(n, { toiDaTrang = 210, con = 60 } = {}) {
  const ids = []; let nghi = 0;
  const nganSach = { con };
  const kq = await quetMuc({ goi: n.ham, nghi: async () => { nghi++; }, nhan: (ads) => ids.push(...ads.map((a) => a.list_id)), toiDaTrang, nganSach });
  return { kq, ids, nghi, nganSach };
}
const day = (a, b, bo = []) => Array.from({ length: b - a }, (_, i) => a + i).filter((x) => !bo.includes(x));

test("không trang hỏng: gọi mỗi trang một lần, dừng ở trang rỗng, mục trọn", async () => {
  const n = nguon({ tong: 230 });
  const { kq, ids } = await chay(n);
  assert.deepEqual(n.goi, [[50, 50], [100, 50], [150, 50], [200, 50], [250, 50]]);
  assert.deepEqual(ids, day(50, 230));
  assert.deepEqual(kq, { so: 180, boTin: [], lyDo: null });
});

test("một tin hỏng giữa mục: chỉ mất đúng tin ấy, các trang sau vẫn thu, mục trọn", async () => {
  const n = nguon({ tong: 400, hong: [137] });
  const { kq, ids, nganSach } = await chay(n);
  assert.deepEqual(ids.sort((a, b) => a - b), day(50, 400, [137]));
  assert.deepEqual(kq, { so: 349, boTin: [137], lyDo: null });
  assert.equal(60 - nganSach.con, 12, "chia 50 → 25 → 5 → 1 tốn 12 lời gọi thêm");
  assert.ok(n.goi.every(([o, l]) => o % l === 0), "vị trí luôn chia hết cho cỡ trang (tham số page là số nguyên)");
});

test("tin hỏng ở trang cuối thiếu tin, hai tin hỏng cùng trang, nhiều trang hỏng một mục: vẫn chỉ mất đúng các tin ấy", async () => {
  assert.deepEqual((await chay(nguon({ tong: 210, hong: [209] }))).kq, { so: 159, boTin: [209], lyDo: null });
  assert.deepEqual((await chay(nguon({ tong: 300, hong: [101, 148] }))).kq, { so: 248, boTin: [101, 148], lyDo: null });
  const nhieuTrang = await chay(nguon({ tong: 1000, hong: [60, 333, 334, 701] }));
  assert.deepEqual(nhieuTrang.ids.sort((x, y) => x - y), day(50, 1000, [60, 333, 334, 701]));
  assert.deepEqual([nhieuTrang.kq.boTin, nhieuTrang.kq.lyDo, nhieuTrang.nganSach.con], [[60, 333, 334, 701], null, 24], "ba trang hỏng tốn 36 lời gọi thêm");
});

test("mỗi lời gọi thêm đều nghỉ trước, như giữa hai trang", async () => {
  const n = nguon({ tong: 200, hong: [120] });
  const { nghi } = await chay(n);
  assert.ok(nghi >= n.goi.length - 1, `${n.goi.length} lời gọi mà chỉ nghỉ ${nghi} lần`);
});

test("hết ngân sách lời gọi thêm: vẫn đi tiếp trang sau nhưng mục ghi dở, nêu số tin chưa đọc", async () => {
  const n = nguon({ tong: 300, hong: [60, 110, 160] });
  const { kq, ids, nganSach } = await chay(n, { con: 14 });
  assert.equal(nganSach.con, 0);
  assert.match(kq.lyDo, /hết ngân sách .* chưa đọc tối đa 95 vị trí/);
  assert.deepEqual(ids.sort((a, b) => a - b), day(50, 300, [60, ...day(105, 200)]), "chỉ thiếu đúng 95 vị trí đã khai; trang cuối vẫn được thu");
});

test("trang hỏng xen trang lành thì không tính là 3 trang liền: vẫn quét tới hết mục", async () => {
  const { kq, ids } = await chay(nguon({ tong: 500, hong: [60, 160, 260, 360] }), { con: 0 });
  assert.match(kq.lyDo, /hết ngân sách .* chưa đọc tối đa 200 vị trí/);
  assert.equal(ids.at(-1), 499);
});

test("nguồn trả thiếu một tin ở lời gọi thêm: vẫn đọc nốt phần còn lại của trang, chỉ dừng khi hết tin", async () => {
  const { kq, ids } = await chay(nguon({ tong: 400, hong: [145], thieu: [100] }));
  assert.deepEqual(ids.sort((a, b) => a - b), day(50, 400, [124, 145]));
  assert.deepEqual(kq.boTin, [145]);
});

test(`${HONG_LIEN_TOI_DA} trang liền không đọc được tin nào: dừng mục, ghi dở — nguồn đổi hẳn thì không gọi mãi`, async () => {
  const n = nguon({ tong: 5000, hong: day(0, 5000) });
  const { kq } = await chay(n);
  assert.match(kq.lyDo, /3 trang liền/);
  assert.equal(kq.so, 0);
  assert.ok(n.goi.length <= 60 + HONG_LIEN_TOI_DA, `gọi ${n.goi.length} lần`);
});

test("lỗi khác (mạng, 5xx, 404 không phải thân của trang hỏng): dừng mục, ghi dở kèm lời lỗi, giữ phần đã thu", async () => {
  const n = nguon({ tong: 500, no: { 150: new Error("page 3: HTTP 500 (đã thử 3 lần)") } });
  const { kq, ids } = await chay(n);
  assert.equal(kq.lyDo, "page 3: HTTP 500 (đã thử 3 lần)");
  assert.deepEqual(ids, day(50, 150));
});

test("403/429 ném qua, kể cả khi gặp trong lúc chia nhỏ: không chia tiếp, không gọi thêm", async () => {
  const chan = Object.assign(new Error("HTTP 429"), { dungLuot: true });
  const n1 = nguon({ tong: 500, no: { 100: chan } });
  await assert.rejects(chay(n1), (e) => e === chan);
  assert.equal(n1.goi.length, 2);
  const n2 = nguon({ tong: 500, hong: [101], no: { 125: chan } });
  await assert.rejects(chay(n2), (e) => e === chan);
  assert.deepEqual(n2.goi.at(-1), [125, 25]);
});

test("lỗi khác trong lúc chia nhỏ: phần đã đọc của trang ấy vẫn giữ, mục ghi dở", async () => {
  const n = nguon({ tong: 500, hong: [130], no: { 125: new Error("ECONNRESET") } });
  const { kq, ids } = await chay(n);
  assert.match(kq.lyDo, /ECONNRESET/);
  assert.deepEqual(ids, day(50, 125));
});

test("trần trang: dừng ở trần không phải là dở (luật cũ của trần 210)", async () => {
  const { kq } = await chay(nguon({ tong: 1000 }), { toiDaTrang: 3 });
  assert.deepEqual(kq, { so: 150, boTin: [], lyDo: null });
  assert.equal(CO_TRANG[0], 50);
});
