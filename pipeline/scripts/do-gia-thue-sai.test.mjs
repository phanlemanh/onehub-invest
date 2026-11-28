// do-gia-thue-sai.test.mjs — PL44 AC-6: ngưỡng của thước, hai ô tin thuê 100 triệu–1 tỷ, biểu thức tháng riêng của thước, tệp mẫu.
import { test } from "node:test";
import assert from "node:assert/strict";

import { LUAT_PL44, chinhLoaiThueTy } from "../transform-zalo.mjs";
import { NGUONG, THANG_THUOC, TRUONG_MAU, coThang, demBoOan, demO, lyDoRoi, maThoat, vietMau, xet } from "./do-gia-thue-sai.mjs";
import { cheSo } from "./do-yeu-cau-lot-tin.mjs";

const TRUOC = { tin: 10_463, ro: 69, gia_tot_thue_ro: 7, o_mot: 44, o_hai: 6 };
const SAU = { tin: 10_415, ro: 66, gia_tot_thue_ro: 7, o_mot: 0, o_hai: 6, bo_oan: 0 };
const MAU = { roiKho: 20, tongRoiKho: 48 };

test("PL44-AC-6 ngưỡng khớp hợp đồng", () => {
  assert.deepEqual({ ...NGUONG }, { oMotTran: 0, boOanTran: 0, roTran: 90, giaTotThueRoTran: 17, giamTran: 80, mauRoiKho: 20 });
  assert.deepEqual([...TRUONG_MAU], ["ma_tin", "ly_do", "kind", "price_vnd", "nhan", "chu_bai"]);
});

test("PL44-AC-6 số đạt → không ngưỡng nào hỏng; biên đúng ngưỡng vẫn đạt", () => {
  assert.deepEqual(xet({ truoc: TRUOC, sau: SAU, mau: MAU }), []);
  assert.deepEqual(xet({ truoc: TRUOC, sau: { ...SAU, tin: TRUOC.tin - 80, ro: 90, gia_tot_thue_ro: 17 }, mau: MAU }), []);
  // Tin rời kho ít hơn 20 thì mẫu lấy hết, không hỏng.
  assert.deepEqual(xet({ truoc: TRUOC, sau: SAU, mau: { roiKho: 12, tongRoiKho: 12 } }), []);
  assert.equal(maThoat([]), 0);
});

test("PL44-AC-6 chiều đỏ: vượt từng ngưỡng thì gọi tên ngưỡng ấy, thoát 1", () => {
  const CA = [
    [{ sau: { ...SAU, o_mot: 1 } }, /ô một: tin thuê 100 triệu–1 tỷ không tháng 1 > 0/],
    [{ sau: { ...SAU, bo_oan: 1 } }, /ô ba: bài có đơn vị tháng rời tin thuê sống 1 > 0/],
    [{ sau: { ...SAU, o_hai: 5 } }, /ô hai: tin thuê 100 triệu–1 tỷ có tháng 6 → 5/],
    [{ sau: { ...SAU, ro: 91 } }, /tin rò 91 > 90/],
    [{ sau: { ...SAU, gia_tot_thue_ro: 18 } }, /tin thuê «giá tốt» rò 18 > 17/],
    [{ sau: { ...SAU, tin: TRUOC.tin - 81 } }, /tin S03 giảm 81 > 80/],
    [{ mau: { roiKho: 19, tongRoiKho: 48 } }, /mẫu thiếu: 19 < 20 tin rời kho/],
  ];
  for (const [doi, re] of CA) {
    const hong = xet({ truoc: TRUOC, sau: SAU, mau: MAU, ...doi });
    assert.equal(hong.length, 1, `PL44-AC-6 ca ${re} phải hỏng đúng một ngưỡng, ra: ${hong.join(" · ")}`);
    assert.match(hong[0], re);
    assert.equal(maThoat(hong), 1);
  }
});

// Sáu dạng tháng của AC-3 và các dạng còn lại của luật; câu không tháng.
const CO_THANG = ["Villa T13 8PN Giá 100tr/ tháng", "cho thuê biệt thự 120 triệu/tháng", "Biệt thự full đồ 150tr/th", "shophouse 200tr/thang",
  "nhà phố 180 triệu 1 tháng", "biệt thự 130tr mỗi tháng", "nhà 150tr/1 tháng", "nhà 150tr tháng", "nhà 150 triệu một tháng",
  // S4 vòng 1 Ngoài: «/thg», «1 thg», giá viết bằng đồng.
  "BH9A (80m2x 2 tầng=160m2) Giá 250tr/thg Đóng 3 cọc", "nhà phố 180tr 1 thg", "Cho thuê biệt thự 150.000.000đ/tháng",
  "shophouse 200.000.000 vnđ/tháng", "Cho thuê villa 120.000.000/th"];
const KHONG_THANG = ["Căn 2n era lankmark cắt 700tr Thanh toán tiến độ . Gốc 4.630 - 700tr = 3.930 Ib ngay cho e",
  "Studio London cắt 600 tr gần hết thu 150 tr", "chủ làm nội thất 400triệu 2n2vs", "bàn giao tháng 12 giá 150tr", "150tr thương lượng",
  "Căn 2n tặng thêm 24 tháng phí quản lý, thu 150tr"];

test("PL44-AC-6 biểu thức tháng của thước: nhận mọi dạng tháng, không nhận câu không tháng", () => {
  assert.deepEqual(CO_THANG.filter((t) => !coThang(t)), [], "thước bỏ sót dạng tháng");
  assert.deepEqual(KHONG_THANG.filter((t) => coThang(t)), [], "thước nhận nhầm câu không tháng");
  assert.ok(THANG_THUOC.flags.includes("u") && THANG_THUOC.flags.includes("i"));
});

test("PL44-AC-6 thước và luật đồng ý trên cùng ma trận (lệch thì ô một hay ô hai đỏ trên dữ liệu thật)", () => {
  const luatGat = (t) => { const pr = { kind: "rent_lt", priceVnd: 150_000_000 }; chinhLoaiThueTy(pr, t, LUAT_PL44); return pr.giaPhiLy == null; };
  const lech = [...CO_THANG, ...KHONG_THANG].filter((t) => luatGat(t) !== coThang(t));
  assert.deepEqual(lech, [], "luật và thước hiểu đơn vị tháng khác nhau");
});

test("PL44-AC-6 hai ô: chỉ tin thuê sống giá > 100 triệu, < 1 tỷ; có tháng khi một bài của tin ghi tháng", () => {
  const chu = new Map([["a", "chủ làm nội thất 400triệu 2n2vs"], ["b", "shophouse 200tr/thang"], ["c", "bài lặp không tháng 200tr"], ["d", "Studio 7tr"]]);
  const tin = [
    { offer_id: "o1", kind: "rent_lt", price_vnd: "400000000", post_ids: ["a"] },
    { offer_id: "o2", kind: "rent_lt", price_vnd: "200000000", post_ids: ["c", "b"] },
    { offer_id: "o3", kind: "rent_lt", price_vnd: "100000000", post_ids: ["a"] },
    { offer_id: "o4", kind: "rent_lt", price_vnd: "1000000000", post_ids: ["a"] },
    { offer_id: "o5", kind: "sale", price_vnd: "400000000", post_ids: ["a"] },
    { offer_id: "o6", kind: "rent_lt", price_vnd: "7000000", post_ids: ["d"] },
  ];
  assert.deepEqual(demO({ tin, chu }), { o_mot: 1, o_hai: 1 });
  assert.equal(lyDoRoi(tin[0], chu), "P3 thuê > 100 triệu không tháng");
  assert.equal(lyDoRoi({ kind: "rent_lt", price_vnd: "7000000", post_ids: ["k"] }, new Map([["k", "KH 1 nữ 1/12 in Stu full 7tr"]])), "P4 câu tìm");
  assert.equal(lyDoRoi(tin[5], chu), "khác");
});

// Ô ba đếm theo bài (S4 vòng 2, GS phán 17:24Z 28/11). Ca gộp tái hiện đúng tin DB máy thu: bài thuê thật «5.500.000 đ/tháng»
// (post 68758fbd…) cùng người đăng với 6 bài bán chữ in đậm Unicode bị đọc thành thuê; P1 làm giá trùng nên lượt sau gom bảy bài
// vào một tin, offer_id thừa kế theo nhóm 6 bài, offer_id cũ của bài thuê nghỉ — bài vẫn ở trong tin thuê sống.
const CHU_O_BA = new Map([
  ["thue", "🔥 CHO THUÊ 📍 1PN+ Rèm, bếp tạm, máy giặt ORIGAMI · Ở ĐƯỢC 20/11 📐 47m² | 5.500.000 đ/tháng 20/11 giao nhà"],
  ...[1, 2, 3, 4, 5, 6].map((i) => [`ban${i}`, "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #𝐑𝐀𝐈𝐍𝐁𝐎𝐖 𝟏𝐏𝐍+ 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 𝟏,𝟗𝟐 𝐭𝐲̉ 𝐁𝐓𝐏 47m²| 1PN+ 5tr5"]),
  ["thue2", "Cho thuê biệt thự 150.000.000đ/tháng"],
]);
const BAN6 = ["ban1", "ban2", "ban3", "ban4", "ban5", "ban6"];
/** Bản đếm theo offer_id của vòng 1 — giữ trong test để chứng chiều đỏ của ca gộp. */
const demTheoOffer = ({ truocTin, sauTin, chu }) => {
  const song = new Set(sauTin.map((o) => o.offer_id));
  return truocTin.filter((o) => o.kind === "rent_lt" && !song.has(o.offer_id) && o.post_ids.some((id) => coThang(chu.get(id)))).length;
};

test("PL44-AC-6 ô ba ca gộp: bài thuê có tháng gom vào tin thuê khác — đếm theo offer_id ra 1 (đỏ), đếm theo bài ra 0; dòng thông tin ghi offer_id đổi", () => {
  const truocTin = [{ offer_id: "o_thue", kind: "rent_lt", post_ids: ["thue"] }, { offer_id: "o_ban", kind: "rent_lt", post_ids: BAN6 }];
  const sauTin = [{ offer_id: "o_ban", kind: "rent_lt", post_ids: [...BAN6, "thue"] }];
  assert.equal(demTheoOffer({ truocTin, sauTin, chu: CHU_O_BA }), 1, "bản đếm theo offer_id phải tái lập đỏ của vòng 2");
  const r = demBoOan({ truocTin, sauTin, chu: CHU_O_BA });
  assert.equal(r.n, 0, "đếm theo bài: bài thuê vẫn trong tin thuê sống");
  assert.deepEqual(r.doiKhoa, [{ offer_id: "o_thue", bai: ["thue"] }]);
});

test("PL44-AC-6 ô ba đối chứng âm: bài thuê có tháng rời kho, hay bị gom vào tin BÁN, thì thước đỏ gọi tên bài", () => {
  const truocTin = [{ offer_id: "o_thue", kind: "rent_lt", post_ids: ["thue"] }, { offer_id: "o_thue2", kind: "rent_lt", post_ids: ["thue2"] },
    { offer_id: "o_ban", kind: "rent_lt", post_ids: BAN6 }];
  // Rời kho hẳn: bài «thue2» không nằm trong tin sống nào.
  const roi = demBoOan({ truocTin, sauTin: [{ offer_id: "o_thue", kind: "rent_lt", post_ids: ["thue"] }, { offer_id: "o_ban", kind: "rent_lt", post_ids: BAN6 }], chu: CHU_O_BA });
  assert.deepEqual([roi.n, roi.bai], [1, ["thue2"]]);
  // Gom vào tin BÁN: bài «thue» vẫn nằm trong một tin sống nhưng không phải tin thuê — vẫn là mất.
  const vaoBan = demBoOan({ truocTin, sauTin: [{ offer_id: "o_ban", kind: "sale", post_ids: [...BAN6, "thue"] }, { offer_id: "o_thue2", kind: "rent_lt", post_ids: ["thue2"] }], chu: CHU_O_BA });
  assert.deepEqual([vaoBan.n, vaoBan.bai], [1, ["thue"]]);
  assert.deepEqual(xet({ truoc: TRUOC, sau: { ...SAU, bo_oan: vaoBan.n }, mau: MAU }), ["ô ba: bài có đơn vị tháng rời tin thuê sống 1 > 0"]);
  // Bài không tháng rời kho không tính (đó là việc của P3).
  const p3 = demBoOan({ truocTin: [{ offer_id: "o", kind: "rent_lt", post_ids: ["x"] }], sauTin: [], chu: new Map([["x", "chủ làm nội thất 400triệu 2n2vs"]]) });
  assert.equal(p3.n, 0);
});

const MUC = { ma_tin: "offer_x", ly_do: "P3 thuê > 100 triệu không tháng", kind: "rent_lt", price_vnd: "700000000", nhan: null, chu_bai: "cắt 700tr LH 0912345678 hay 123456789012" };

test("PL44-AC-6 tệp mẫu: đủ sáu trường, chữ che số dài; thiếu trường hay không che được thì ném", () => {
  const md = vietMau([MUC], { sha: "abc", tong: 48, che: (t) => cheSo(t) });
  assert.match(md, /sha: abc/);
  assert.match(md, /hat_giong: pl44-roi-kho/);
  assert.match(md, /1 trong 48 tin rời kho/);
  assert.doesNotMatch(md, /123456789012/);
  const { chu_bai: _bo, ...thieu } = MUC;
  assert.throws(() => vietMau([thieu], { sha: "abc", tong: 1, che: (t) => t }), /mẫu thiếu trường: chu_bai/);
  assert.throws(() => vietMau([MUC], { sha: "abc", tong: 1, che: () => null }), /không che được tên nguồn/);
});
