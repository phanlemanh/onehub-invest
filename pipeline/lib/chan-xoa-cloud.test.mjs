// HT85-AC-11, phần thuần: luật chặn xoá quá nửa.
import assert from "node:assert/strict";
import { test } from "node:test";
import { demXoaTheoSo, dongChan, moHopLe, xetChan } from "./chan-xoa-cloud.mjs";

const NOW = "2026-12-24T05:00:00Z";
const luc = (gio) => new Date(Date.parse(NOW) - gio * 3600_000).toISOString();
const b = (o) => ({ ten: "a", soSo: 6, xoa: 0, cloud: 6, local: 6, mien: false, ...o });
const xet = (bang, mo = {}) => xetChan({ bang, mo: new Map(Object.entries(mo)), now: NOW });

test("HT85-AC-11/nua: đúng nửa thì qua, hơn nửa một khoá thì chặn, dù tổng dòng không tụt", () => {
  assert.deepEqual(xet([b({ xoa: 3 })]).chan, []);
  assert.deepEqual(xet([b({ xoa: 4 })]).chan, [{ ten: "a", xoa: 4, tren: 6 }]);
  assert.deepEqual(xet([b({ local: 3, xoa: 3 })]).chan, []);
  assert.deepEqual(xet([b({ local: 2, xoa: 4 })]).chan, [{ ten: "a", xoa: 4, tren: 6 }]);
  // Sổ chưa có dòng nào của bảng: chỉ còn tổng dòng để dựa.
  assert.deepEqual(xet([b({ soSo: 0, local: 2 })]).chan, [{ ten: "a", xoa: 4, tren: 6 }]);
  assert.deepEqual(xet([b({ soSo: 0, cloud: 0, local: 0 })]).chan, [], "bảng rỗng hai phía không phải mất dòng");
  assert.deepEqual(xet([b({ xoa: 4, mien: true })]), { chan: [], quaNhoMo: [], mien: [{ ten: "a", xoa: 4, tren: 6 }] });
});

test("HT85-AC-11/mo: mở đủ số trong 24 giờ thì qua; thiếu một, quá hạn, sai bảng, giờ hỏng thì vẫn chặn; hai bảng mới mở một thì nêu bảng còn lại", () => {
  const mat = [b({ xoa: 4 })];
  assert.deepEqual(xet(mat, { a: { xoa: 4, luc: luc(1) } }), { chan: [], quaNhoMo: ["a"], mien: [] });
  assert.deepEqual(xet(mat, { a: { xoa: 4, luc: luc(24) } }).chan, []);
  for (const m of [{ a: { xoa: 3, luc: luc(1) } }, { a: { xoa: 4, luc: luc(24.01) } }, { b: { xoa: 4, luc: luc(1) } }, { a: { xoa: 4, luc: "?" } },
    { a: { xoa: "4", luc: luc(1) } }, { a: { luc: luc(1) } }, { a: { xoa: 9, luc: luc(-2) } }]) assert.equal(xet(mat, m).chan.length, 1, JSON.stringify(m));
  assert.equal(moHopLe(undefined, 1, NOW), false);
  const hai = xet([b({ xoa: 4 }), b({ ten: "c", xoa: 5 })], { a: { xoa: 4, luc: luc(1) } });
  assert.deepEqual([hai.quaNhoMo, hai.chan.map((x) => x.ten)], [["a"], ["c"]]);
});

test("HT85-AC-11/dong: dòng chặn nêu bảng, số khoá, trên bao nhiêu và lệnh mở điền sẵn", () => {
  assert.equal(dongChan({ ten: "sale_offers", xoa: 4, tren: 6 }),
    '  CHẶN XOÁ sale_offers: 4 khoá trên 6; mở: node scripts/cloud-sync-kieu.mjs mo-chan --bang sale_offers --xoa 4 --ly-do "<vì sao>"');
});

test("HT85-AC-11/dem: đếm khoá sổ mà máy thu không còn, theo khúc, chỉ bảng của lượt; câu lỗi thì đóng giao dịch", async () => {
  const khuc = [[{ tbl: "a", pk: "1" }, { tbl: "a", pk: "2" }], [{ tbl: "a", pk: "3" }, { tbl: "z", pk: "1" }], []];
  const cau = [];
  const c = { query: async (q) => (cau.push(q), { rows: q.startsWith("FETCH") ? khuc.shift() : [] }) };
  const r = await demXoaTheoSo(c, new Map([["a", { moi: new Map([["2", "h"]]) }], ["b", { moi: new Map() }]]));
  assert.deepEqual([...r], [["a", 2], ["b", 0]]);
  assert.equal(cau.at(-1), "COMMIT");
  const hong = [];
  await assert.rejects(demXoaTheoSo({ query: async (q) => { hong.push(q); if (q.startsWith("DECLARE")) throw new Error("đứt"); return { rows: [] }; } }, new Map()), /đứt/);
  assert.equal(hong.at(-1), "ROLLBACK");
});
