// GT6 doi-gia-cung-can AC-4 (giá hiện hành, diện tích), AC-6 (tín hiệu), RF-2, RF-3: hàm dungGiaTin. Một assert mỗi trường.
// Bài mẫu đi qua bộ đọc thật của transform (docBaiS03 → giá/m²); chữ viết ngắn theo dạng bài thật.
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dungGiaTin } from "../lib/lich-su-gia.mjs";
import { docBaiS03, suyLoaiBaiS03 } from "../transform-zalo.mjs";

let n = 0;
const ngayIso = (ngay) => (ngay == null ? null : new Date(Date.UTC(2026, 10, ngay, 8)).toISOString());
/** Bài đọc thật; `ngay` null = bài không ngày đăng; `id` ép post_id (ca hoà giờ). */
function bai(text, ngay, id) {
  const { chu, pr } = docBaiS03(text);
  suyLoaiBaiS03(pr, chu, {});
  if (!pr.pricePerm2Vnd && pr.priceVnd && pr.areaM2) pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2);
  return { ...pr, post: { post_id: id ?? `p${String(++n).padStart(4, "0")}`, posted_at: ngayIso(ngay), text } };
}
const G = (ty) => `Bán căn Origami S1.06 2pn 69m2 giá ${ty} tỷ`;
const A = 3.2e9, B = 3.0e9;
const bat = (items, hasPhuong = true) => dungGiaTin(items, { doiGia: true, hasPhuong });
const bang = (ten, mong, thay) => assert.equal(thay, mong, `${ten}: mong ${mong}, thấy ${thay}`);

// ---- AC-4 giá hiện hành ----
test("GT6-AC-4 A→B: giá = B, giá/m² tính lại", () => {
  const r = bat([bai(G("3,2"), 1), bai(G("3,0"), 5)]);
  bang("A→B giá", B, r.priceVnd);
  bang("A→B giá/m²", Math.round(B / 69), r.pricePerm2);
});
test("GT6-AC-4 A→B→A: giá = A", () => bang("A→B→A giá", A, bat([bai(G("3,2"), 1), bai(G("3,0"), 3), bai(G("3,2"), 5)]).priceVnd));
test("GT6-AC-4 hoà giờ đăng: post_id lớn hơn thắng", () =>
  bang("hoà giờ giá", A, bat([bai(G("3,2"), 2, "p9002"), bai(G("3,0"), 2, "p9001")]).priceVnd));
test("GT6-AC-4 một bài: giá của bài", () => bang("một bài giá", A, bat([bai(G("3,2"), 1)]).priceVnd));
test("GT6-AC-4 GT6 tắt: giá bài đầu như GT5", () =>
  bang("tắt giá", A, dungGiaTin([bai(G("3,2"), 1), bai(G("3,0"), 5)], { doiGia: false, hasPhuong: true }).priceVnd));

// ---- AC-4 diện tích tin gộp, cả GT6 tắt và bật ----
for (const doiGia of [false, true]) {
  test(`GT6-AC-4 diện tích [GT6 ${doiGia ? "bật" : "tắt"}]: bài đầu thiếu, bài sau 69 → 69`, () => {
    const r = dungGiaTin([bai("Bán căn Origami S1.06 2pn giá 3,2 tỷ", 1), bai(G("3,2"), 4)], { doiGia, hasPhuong: true });
    bang("diện tích", 69, r.areaM2);
    bang("giá/m²", Math.round(A / 69), r.pricePerm2);
    bang("độ tin cậy", "high", r.confidence);
  });
}
for (const doiGia of [false, true]) {
  test(`GT6-AC-4 hai diện tích khác nhau [GT6 ${doiGia ? "bật" : "tắt"}]: lấy của bài mới nhất có ghi`, () => {
    const r = dungGiaTin([bai("Bán căn Origami S1.06 2pn 69m2 giá 3,2 tỷ", 1), bai("Bán căn Origami S1.06 2pn 72m2 giá 3,2 tỷ", 4),
      bai("Bán căn Origami S1.06 2pn giá 3,2 tỷ", 6)], { doiGia, hasPhuong: true });
    bang("diện tích", 72, r.areaM2);
    bang("giá/m²", Math.round(A / 72), r.pricePerm2);
  });
}
test("GT6-AC-4 độ tin cậy: không phường → medium", () => bang("độ tin cậy", "medium", bat([bai(G("3,2"), 1)], false).confidence));

// ---- AC-6 tín hiệu ----
const TIN_HIEU = [
  ["chưa đổi", [["3,2", 1], ["3,2", 4]], [A, null, null]],
  ["giảm một lần", [["3,2", 1], ["3,0", 4]], [A, A, ngayIso(4)]],
  ["tăng một lần", [["3,0", 1], ["3,2", 4]], [B, B, ngayIso(4)]],
  ["đổi hai lần", [["3,2", 1], ["3,0", 4], ["2,9", 7]], [A, B, ngayIso(7)]],
];
for (const [o, chuoi, [orig, prev, ts]] of TIN_HIEU) {
  const r = () => bat(chuoi.map(([g, d]) => bai(G(g), d)));
  test(`GT6-AC-6 ${o}: original_list_price`, () => bang(`${o} original`, orig, r().originalListPrice));
  test(`GT6-AC-6 ${o}: previous_list_price`, () => bang(`${o} previous`, prev, r().previousListPrice));
  test(`GT6-AC-6 ${o}: price_change_timestamp`, () => bang(`${o} timestamp`, ts, r().priceChangeTimestamp));
}
test("GT6-AC-6 GT6 tắt: ba tín hiệu null, không chuỗi", () => {
  const r = dungGiaTin([bai(G("3,2"), 1), bai(G("3,0"), 5)], { doiGia: false, hasPhuong: true });
  assert.deepEqual([r.originalListPrice, r.previousListPrice, r.priceChangeTimestamp, r.lichSu.length], [null, null, null, 0]);
});
test("GT6-AC-5 chuỗi A·A·B·A: hai dòng, dòng cuối mang bài cuối", () => {
  const ds = [bai(G("3,2"), 1), bai(G("3,2"), 2), bai(G("3,0"), 3), bai(G("3,2"), 6)];
  const r = bat(ds);
  assert.deepEqual(r.lichSu.map((d) => [d.previous, d.next]), [[A, B], [B, A]], "chuỗi A·A·B·A");
  assert.deepEqual([r.lichSu[1].post_id, r.lichSu[1].posted_at], [ds[3].post.post_id, ngayIso(6)], "dòng B→A mang bài cuối");
});

// ---- Review Focus ----
test("GT6 RF-2 A · (chỉ giá/m²) · A → 0 dòng lịch sử", () => {
  const giuaM2 = bai("Bán căn Origami S1.06 2pn 69m2 giá 45tr/m2", 3);
  assert.equal(giuaM2.priceVnd, null, "bài giữa phải chỉ có giá/m²");
  bang("RF-2 số dòng", 0, bat([bai(G("3,2"), 1), giuaM2, bai(G("3,2"), 5)]).lichSu.length);
});
test("GT6 RF-3 bài không ngày đăng không vào chuỗi, không là bài mới nhất", () => {
  const r = bat([bai(G("3,2"), 1), bai(G("3,0"), null)]);
  bang("RF-3 giá", A, r.priceVnd);
  bang("RF-3 số dòng", 0, r.lichSu.length);
});
