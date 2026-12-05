// Test thuần cho luật đối chiếu của probe E6 (doi-chieu.mjs): hai dạng lệch giả do tập đổi giữa lượt (vòng M5 01/12) phải được
// nhận ra, còn lỗi thật (tab vẫn lệch với số đọc lại) vẫn đỏ. Chạy: node --test _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doi-chieu.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { xetCan } from "./doi-chieu.mjs";

const dong = (n) => Array.from({ length: n }, (_, i) => i);
/** Tab trả lần lượt các kết quả cho trước (lần mở thứ nhất, thứ hai). */
const tab = (...lan) => { let i = 0; return async () => lan[Math.min(i++, lan.length - 1)]; };

test("CG22-E6 dạng (a): tin cùng tiêu chí rời tập giữa lượt — số trên dòng 3, tab 2, đọc lại 2 → doi-tap", async () => {
  const kq = await xetCan(3, tab({ tong: 2, rows: dong(2) }), async () => 2);
  assert.deepEqual(kq, { ket: "doi-tap", chi: "số trên dòng 3→2" });
});

test("CG22-E6 dạng (b): chính căn rời tập — số trên dòng 145, tab tong 0, 0 dòng, căn không còn trong danh sách → roi-tap", async () => {
  assert.equal((await xetCan(145, tab({ tong: 0, rows: [] }), async () => null)).ket, "roi-tap");
  assert.equal((await xetCan(1, tab({ tong: 0, rows: [] }), async () => null)).ket, "roi-tap");
});

test("CG22-E6 khớp ngay và trần 20 không đọc lại", async () => {
  let goi = 0;
  const lai = async () => { goi++; return 0; };
  assert.equal((await xetCan(3, tab({ tong: 3, rows: dong(3) }), lai)).ket, "khop");
  assert.equal((await xetCan(48, tab({ tong: 48, rows: dong(20) }), lai)).ket, "khop");
  assert.equal(goi, 0, "khớp thì không đọc lại số trên dòng");
});

test("CG22-E6 đối chứng đỏ: lỗi thật vẫn lệch sau khi đọc lại", async () => {
  // Tập không đổi (đọc lại vẫn 3) mà tab hụt 1 dòng — đúng lỗi CG22 sửa; không được thành doi-tap.
  assert.deepEqual(await xetCan(3, tab({ tong: 3, rows: dong(2) }), async () => 3), { ket: "lech", chi: "số 3, tab tong 3, dòng 2" });
  // Căn đông: 20 dòng như nhau, chỉ tong lộ tab hụt căn suy ra (finding AC-6 vòng 2) — không được «khop».
  assert.deepEqual(await xetCan(48, tab({ tong: 47, rows: dong(20) }), async () => 48), { ket: "lech", chi: "số 48, tab tong 47, dòng 20" });
  // Số đổi mà tab vẫn không khớp số mới.
  assert.equal((await xetCan(4, tab({ tong: 3, rows: dong(2) }), async () => 3)).ket, "lech");
  // Căn rời tập mà tab còn dòng.
  assert.equal((await xetCan(3, tab({ tong: 2, rows: dong(2) }), async () => null)).ket, "lech");
});
