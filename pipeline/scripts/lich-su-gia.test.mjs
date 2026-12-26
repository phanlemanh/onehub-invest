// GT6 doi-gia-cung-can AC-4 (giá hiện hành, diện tích), AC-6 (tín hiệu), RF-2, RF-3: hàm dungGiaTin. Một assert mỗi trường.
// Bài mẫu đi qua bộ đọc thật của transform (docBaiS03 → giá/m²); chữ viết ngắn theo dạng bài thật.
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dungGiaTin, doiSoatLichSu, ghiLichSuGia, donVetDoiGia } from "../lib/lich-su-gia.mjs";
import { docBaiS03, suyLoaiBaiS03 } from "../transform-zalo.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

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
const LIB = new URL("../lib/lich-su-gia.mjs", import.meta.url);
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

// ---- Trước khi bật (AC-9): lịch sử có khoá bài là dữ liệu dựng lại, mỗi lượt đối soát với chuỗi mới thay vì chỉ thêm ----
const dongCo = (id, d, o = "o1") => ({ id, offer_id: o, post_id: d.post_id, previous: d.previous, next: d.next, posted_at: d.posted_at });
const dich = (ls, o = "o1") => ls.map((d) => ({ offer_id: o, ...d }));
const gon = (r) => ({ them: r.them.map((d) => [d.offer_id, d.post_id, d.previous, d.next]), sua: r.sua.map((d) => [d.id, d.post_id, d.previous, d.next]), rut: r.rut });
const chuoi = (...bo) => bat(bo.map(([g, d, id]) => bai(G(g), d, id))).lichSu;

test("GT6-AC-9 bài muộn cùng giá mới chen giữa: rút dòng cũ, còn đúng một dòng cho một lần đổi giá", () => {
  const cu = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  const moi = chuoi(["3,2", 1, "a"], ["3,0", 3, "c"], ["3,0", 5, "b"]);
  assert.deepEqual(gon(doiSoatLichSu(cu.map((d) => dongCo("7", d)), dich(moi))), { them: [["o1", "c", A, B]], sua: [], rut: ["7"] });
});
test("GT6-AC-9 bài muộn giá thứ ba chen giữa: dòng cũ sửa giá trước, thêm dòng của bài muộn", () => {
  const cu = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  const moi = chuoi(["3,2", 1, "a"], ["3,1", 3, "c"], ["3,0", 5, "b"]);
  assert.deepEqual(gon(doiSoatLichSu(cu.map((d) => dongCo("7", d)), dich(moi))), { them: [["o1", "c", A, 3.1e9]], sua: [["7", "b", 3.1e9, B]], rut: [] });
});
test("GT6-AC-9 bộ đọc giá đổi, chuỗi không còn đổi giá: rút hết dòng cũ của tin", () => {
  const cu = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  assert.deepEqual(gon(doiSoatLichSu(cu.map((d) => dongCo("7", d)), [])), { them: [], sua: [], rut: ["7"] });
});
test("GT6-AC-9 nạp lại y nguyên: không thêm, sửa hay rút (giờ là Date hay chuỗi đều khớp)", () => {
  const ls = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  const co = ls.map((d) => ({ ...dongCo("7", d), previous: String(d.previous), next: String(d.next), posted_at: new Date(d.posted_at) }));
  assert.deepEqual(gon(doiSoatLichSu(co, dich(ls))), { them: [], sua: [], rut: [] });
});
test("GT6-AC-9 bài chuyển sang tin khác: dòng ở tin cũ bị rút, tin mới có dòng của bài", () => {
  const ls = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  assert.deepEqual(gon(doiSoatLichSu([dongCo("7", ls[0], "o_cu")], dich(ls))), { them: [["o1", "b", A, B]], sua: [], rut: ["7"] });
});
test("GT6-AC-9 lùi 176 rồi áp lại: dòng mất khoá khớp trọn được trả khoá, không ghi lần hai; dòng của trigger 059 giữ nguyên", () => {
  const ls = chuoi(["3,2", 1, "a"], ["3,0", 5, "b"]);
  const matKhoa = { ...dongCo("7", ls[0]), post_id: null };
  const trigger = { ...dongCo("8", ls[0]), post_id: null, posted_at: ngayIso(20) };
  assert.deepEqual(gon(doiSoatLichSu([matKhoa, trigger], dich(ls))), { them: [], sua: [["7", "b", A, B]], rut: [] });
});

/** Client giả ghi lại câu SQL; `dap(sql)` trả { rows, rowCount }. */
const clientGhi = (dap) => { const cau = []; return { cau, query: async (sql, p) => { cau.push([sql, p]); return dap(sql) ?? { rows: [], rowCount: 0 }; } }; };
test("GT6-AC-9 bộ ghi: tin không còn đổi giá vẫn được đối soát (lichSu rỗng không thoát sớm)", async () => {
  const c = clientGhi((sql) => (/^\s*SELECT/.test(sql) ? { rows: [{ id: "7", offer_id: "o1", post_id: "b", previous: String(A), next: String(B), posted_at: new Date(ngayIso(5)) }], rowCount: 1 } : { rows: [], rowCount: 1 }));
  assert.deepEqual(await ghiLichSuGia(c, [{ offer_id: "o1", postIds: ["a", "b"], lichSu: [] }]), { them: 0, sua: 0, rut: 1 });
  assert.ok(c.cau.some(([sql, p]) => /DELETE FROM history_transactional/.test(sql) && p[0].includes("7")), "thiếu câu rút dòng 7");
});

// ---- Trước khi bật (AC-1): tắt sau khi đã bật thì dọn vết ----
const coVet = (n) => (sql) => (/information_schema/.test(sql) ? { rows: [{ co: true }] } : /^\s*(UPDATE|DELETE)/.test(sql) ? { rows: [], rowCount: n } : { rows: [], rowCount: 0 });
test("GT6-AC-1 lượt tắt có vết lượt bật: xoá ba tín hiệu, rút dòng có khoá bài, chặn trigger 059 ở lượt ấy", async () => {
  const c = clientGhi(coVet(3));
  assert.deepEqual(await donVetDoiGia(c), { tinHieu: 3, dong: 3 });
  const sql = c.cau.map(([s]) => s).join("\n");
  assert.match(sql, /previous_list_price = NULL/, "không xoá tín hiệu");
  assert.match(sql, /onehub\.gia_tu_bai/, "trigger 059 không bị chặn ở lượt dọn vết");
});
test("GT6-AC-1 lượt tắt không có vết: trigger 059 chạy như thường", async () => {
  const c = clientGhi(coVet(0));
  assert.deepEqual(await donVetDoiGia(c), { tinHieu: 0, dong: 0 });
  assert.ok(!c.cau.some(([s]) => /onehub\.gia_tu_bai/.test(s)), "chặn trigger khi không có vết là mất lần đổi giá thật của GT5");
});
test("GT6-AC-1 DB chưa áp 176: không chạm gì", async () => {
  const c = clientGhi((sql) => (/information_schema/.test(sql) ? { rows: [{ co: false }] } : null));
  assert.deepEqual(await donVetDoiGia(c), { tinHieu: 0, dong: 0 });
  assert.equal(c.cau.length, 1, "chưa áp 176 mà vẫn chạy câu ghi");
});

// ---- Trước khi bật: giá/m² người rao tự viết không bị tính đè khi diện tích của tin là diện tích của chính bài lấy giá ----
// Đo 23/12 trên bản chép: GT5 bật, GT6 tắt thì 228 tin đổi giá/m² dù cùng giá, cùng diện tích; hai tin đọc nhầm 1 m² nhảy lên 2,8 tỷ/m².
for (const doiGia of [false, true]) {
  const o = `[GT6 ${doiGia ? "bật" : "tắt"}]`;
  const it = (id, ngay, priceVnd, areaM2, pricePerm2Vnd) => ({ priceVnd, areaM2, pricePerm2Vnd, post: { post_id: id, posted_at: ngayIso(ngay) } });
  const m2 = (...ds) => dungGiaTin(ds, { doiGia, hasPhuong: true }).pricePerm2;
  test(`GT6 giá/m² ${o}: bài ghi cả giá lẫn giá/m² → giữ số người rao viết`, () => bang("giá/m²", 46e6, m2(it("a", 1, A, 69, 46e6))));
  test(`GT6 giá/m² ${o}: diện tích đọc nhầm 1 m² → không thành hàng tỷ mỗi m²`, () => {
    const g = dungGiaTin([it("a", 1, 2.799e9, 1, 41e6)], { doiGia, hasPhuong: true });
    assert.deepEqual([g.pricePerm2, g.priceVnd, g.areaM2], [41e6, 2.799e9, 1]);
  });
  // Hai tin thật của lượt đo 23/12 (giá 2,799 tỷ và 2,75 tỷ, diện tích đọc thành 1 m²), ở dạng bài không tự ghi giá/m².
  for (const gia of [2.799e9, 2.75e9]) {
    const oTran = (dung) => {
      const g = dung([it("a", 1, gia, 1, gia)], { doiGia, hasPhuong: true });
      bang("giá/m² quá trần", null, g.pricePerm2);
      assert.deepEqual([g.priceVnd, g.areaM2], [gia, 1]);
    };
    test(`GT17 giá/m² ${o}: ${gia / 1e9} tỷ trên 1 m² mà bài không ghi giá/m² → để trống, giá giữ nguyên`, () => oTran(dungGiaTin));
    test(`GT17 chiều đỏ ${o}: bỏ trần thì ô ${gia / 1e9} tỷ trên 1 m² đỏ`, async () => {
      const m = await banSaoMoDun(LIB, "giaM2 != null && giaM2 > TRAN_GIA_M2 ? null : giaM2", "giaM2");
      assert.throws(() => oTran(m.dungGiaTin), new RegExp(`giá/m² quá trần: mong null, thấy ${gia}`));
    });
  }
  test(`GT17 giá/m² ${o}: đúng 1 tỷ/m² còn giữ, quá 1 tỷ/m² thì trống`, () =>
    assert.deepEqual([m2(it("a", 1, 50e9, 50, null)), m2(it("a", 1, 50.5e9, 50, null))], [1e9, null]));
  test(`GT6 giá/m² ${o}: diện tích lấy từ bài khác → tính lại`, () => bang("giá/m²", Math.round(A / 72), m2(it("a", 1, A, 69, 46e6), it("b", 4, A, 72, null))));
  test(`GT6 giá/m² ${o}: bài lấy giá không ghi diện tích → tính từ diện tích của tin`, () => bang("giá/m²", Math.round(A / 72), m2(it("a", 1, A, null, 46e6), it("b", 4, A, 72, null))));
}
