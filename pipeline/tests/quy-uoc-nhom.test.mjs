// quy-uoc-nhom.test.mjs — hồ sơ quy-uoc-nhom-do-theo-nhom (GCQ1) E3 · AC-3 và E5 · AC-5: hàm thuần, không DB.
//   cd pipeline && node --test tests/quy-uoc-nhom.test.mjs
// Ma trận viết trước; mỗi đột biến làm đỏ đúng ô, thông điệp nêu tên ô; cùng ma trận không đột biến thì xanh.
import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  apQuyUoc, bamMuc, chuThieu, giaSoTron, kiemMuc, kiemTep, lopBai, mauNguyenCum, NGUONG_QUY_UOC, noiDungChuan, TRUONG,
  wilsonDuoi, xetNguong,
} from "../lib/quy-uoc-nhom.mjs";

// ---- AC-3: chín bài × apQuyUoc ----
const QU = {
  card_code: "TN-901",
  bi_danh_toa: [{ viet: "tòa A", toa: "S1.05" }, { viet: "S105", toa: "S1.05" }],
  gia: { ban_so_tron: "ty", thue_so_tron: "trieu" },
  che_tang: [{ viet: "tầng đẹp", dai: "cao" }],
  ngoai_le: [{ mau: "dự án khác", ly_do: "bài đăng hộ nhóm khác" }],
};
const RONG = { building: null, price: null, floorBand: null };

/** Ô: tên · bài · bộ đọc · quy ước · trường · giá trị mong · lý do mong. */
const O_AC3 = [
  { ten: "bi-danh", bai: { chu: "Bán căn 2PN tòa A view hồ, giá tốt", kind: "sale" }, boDoc: RONG, qu: QU,
    truong: "building", gt: "s1.05", ly: "bi-danh" },
  { ten: "chu-bai-thang", bai: { chu: "Bán căn S2.03 cạnh tòa A, 2PN", kind: "sale" }, boDoc: { ...RONG, building: "s2" }, qu: QU,
    truong: "building", gt: "s2", ly: "chu-bai-thang" },
  { ten: "chuan-hoa", bai: { chu: "Cho thuê S105 full đồ", kind: "rent_lt" }, boDoc: { ...RONG, building: "s105" }, qu: QU,
    truong: "building", gt: "s1.05", ly: "chuan-hoa" },
  { ten: "so-tron-ban", bai: { chu: "Bán căn góc 2PN giá 2,35 sổ đỏ", kind: "sale" }, boDoc: RONG, qu: QU,
    truong: "price", gt: "2350000000", ly: "so-tron" },
  { ten: "so-tron-thue", bai: { chu: "Cho thuê 1PN full đồ giá 12 bao phí", kind: "rent_lt" }, boDoc: RONG, qu: QU,
    truong: "price", gt: "12000000", ly: "so-tron" },
  { ten: "gia-co-don-vi", bai: { chu: "Bán gấp 2PN giá 2,35 tỷ, thiện chí bớt lộc giá 50", kind: "sale" },
    boDoc: { ...RONG, price: "2350000000" }, qu: QU, truong: "price", gt: "2350000000", ly: "bo-doc" },
  { ten: "che-tang", bai: { chu: "Bán 2PN tầng đẹp view thoáng", kind: "sale" }, boDoc: RONG, qu: QU,
    truong: "floorBand", gt: "upper", ly: "che-tang" },
  { ten: "ngoai-le", bai: { chu: "Đăng hộ dự án khác: tòa A giá 3,1", kind: "sale" }, boDoc: RONG, qu: QU,
    truong: "building", gt: null, ly: "ngoai-le" },
  { ten: "quy-uoc-rong", bai: { chu: "Bán căn tòa A giá 2,35", kind: "sale" }, boDoc: { ...RONG, building: "s9" }, qu: null,
    truong: "building", gt: "s9", ly: "bo-doc" },
];

/** Chạy ma trận; trả danh sách ô sai (tên ô + giá trị nhận). */
function chayAC3(opts) {
  const sai = [];
  for (const o of O_AC3) {
    const r = apQuyUoc(o.bai, o.boDoc, o.qu, opts)[o.truong];
    if (r.gia_tri !== o.gt || r.ly_do !== o.ly) sai.push(`${o.ten}: nhận ${r.gia_tri}/${r.ly_do}, mong ${o.gt}/${o.ly}`);
  }
  return sai;
}
const ma3 = (opts) => { const s = chayAC3(opts); assert.deepEqual(s, [], `GCQ1-AC-3 ô sai: ${s.join(" · ")}`); };

test("GCQ1-AC-3 ma trận chín bài: mỗi ô một giá trị + lý do", () => {
  assert.equal(O_AC3.length, 9);
  for (const o of O_AC3) {
    const r = apQuyUoc(o.bai, o.boDoc, o.qu)[o.truong];
    assert.deepEqual([r.gia_tri, r.ly_do], [o.gt, o.ly], `GCQ1-AC-3 ô ${o.ten}`);
  }
});

test("GCQ1-AC-3 che tầng ra dải, không có số tầng", () => {
  const r = apQuyUoc({ chu: "Bán 2PN tầng đẹp", kind: "sale" }, RONG, QU);
  assert.ok(!("floor" in r), "GCQ1-AC-3 ô che-tang: kết quả mang số tầng");
});

test("GCQ1-AC-3 ba đột biến đỏ đúng ô, thông điệp nêu tên ô", () => {
  const dotBien = {
    "bi-danh-de-chu-bai": /chu-bai-thang/,
    "bo-ngoai-le": /ngoai-le/,
    "don-vi-cho-gia-co-don-vi": /gia-co-don-vi/,
  };
  for (const [db, o] of Object.entries(dotBien)) {
    assert.throws(() => ma3({ _dotBien: db }), o, `đột biến ${db} không làm đỏ ô của nó`);
  }
  ma3(); // đối chứng dương: cùng ma trận, không đột biến → xanh
});

test("GCQ1 Review Focus 1: bí danh khớp nguyên cụm, không khớp chuỗi con của mã toà khác", () => {
  assert.equal(mauNguyenCum("S1").test("Bán căn S10.05 view hồ"), false, "«S1» khớp trong «S10.05»");
  assert.equal(mauNguyenCum("S1").test("căn S1.05 tầng 12"), false, "«S1» khớp đầu mã «S1.05»");
  assert.equal(mauNguyenCum("S1").test("toà S1, căn góc"), true);
  const qu = { bi_danh_toa: [{ viet: "S1", toa: "S1.01" }] };
  assert.equal(apQuyUoc({ chu: "Bán S10.05 2PN" }, RONG, qu).building.gia_tri, null);
});

test("GCQ1 Review Focus 2: giá số trơn có dấu phẩy thập phân đọc như dấu chấm", () => {
  assert.equal(giaSoTron("giá 2,35", "ty"), "2350000000");
  assert.equal(giaSoTron("giá 2.35", "ty"), "2350000000");
  assert.equal(giaSoTron("giá 2,35.", "ty"), "2350000000");
  assert.equal(giaSoTron("giá 2,35 tỷ", "ty"), null, "số có đơn vị bị coi là số trơn");
  assert.equal(giaSoTron("giá 2,35 và giá 2,4", "ty"), null, "hai số trơn khác nhau mà vẫn chọn");
});

// ---- AC-5: ma trận biên ngưỡng ----
const O_AC5 = [
  { ten: "29/30", p: { doi: 30, dung: 29, lamSaiChuNeu: 0 }, tt: "dat" },
  { ten: "28/30", p: { doi: 30, dung: 28, lamSaiChuNeu: 0 }, tt: "duoi_nguong" },
  { ten: "16/16", p: { doi: 16, dung: 16, lamSaiChuNeu: 0 }, tt: "dat" },
  { ten: "15/15", p: { doi: 15, dung: 15, lamSaiChuNeu: 0 }, tt: "thieu_mau", thieu: "cần thêm 1 bài đúng" },
  { ten: "30/30 làm sai chữ nêu", p: { doi: 30, dung: 30, lamSaiChuNeu: 1 }, tt: "duoi_nguong", ly: "lam-sai-chu-neu" },
  { ten: "0 bài đổi", p: { doi: 0, dung: 0, lamSaiChuNeu: 0 }, tt: "thieu_mau" },
];
function chayAC5(opts) {
  const sai = [];
  for (const o of O_AC5) {
    const x = xetNguong(o.p, opts);
    if (x.trang_thai !== o.tt || (o.ly && x.ly_do !== o.ly) || (o.thieu && chuThieu(x) !== o.thieu)) {
      sai.push(`ô ${o.ten}: nhận ${x.trang_thai}/${x.ly_do}/${chuThieu(x)}`);
    }
  }
  return sai;
}
const ma5 = (opts) => { const s = chayAC5(opts); assert.deepEqual(s, [], `GCQ1-AC-5 ô sai: ${s.join(" · ")}`); };

test("GCQ1-AC-5 ma trận sáu ô ở ngưỡng 0,80", () => {
  for (const o of O_AC5) {
    const x = xetNguong(o.p);
    assert.equal(x.trang_thai, o.tt, `GCQ1-AC-5 ô ${o.ten}`);
    if (o.ly) assert.equal(x.ly_do, o.ly, `GCQ1-AC-5 ô ${o.ten}: lý do`);
    if (o.thieu) assert.equal(chuThieu(x), o.thieu, `GCQ1-AC-5 ô ${o.ten}: số bài còn thiếu`);
  }
});

test("GCQ1-AC-5 ngưỡng đọc từ một hằng mang giá trị chốt ở Cổng Phạm vi (0,80; z 1,96)", () => {
  assert.equal(NGUONG_QUY_UOC.canDuoi, 0.8);
  assert.equal(NGUONG_QUY_UOC.z, 1.96);
  assert.ok(Object.isFrozen(NGUONG_QUY_UOC));
  assert.ok(wilsonDuoi(16, 16) >= 0.8 && wilsonDuoi(15, 15) < 0.8, "biên 16/16 · 15/15 lệch với Wilson");
});

test("GCQ1-AC-5 đột biến: bỏ rào làm-sai đỏ ô 5; thêm cỡ mẫu 30 đỏ ô 16/16", () => {
  assert.throws(() => ma5({ _dotBien: "bo-rao-lam-sai" }), /ô 30\/30 làm sai chữ nêu/);
  assert.throws(() => ma5({ _dotBien: "co-mau-30" }), /ô 16\/16/);
  ma5();
});

// ---- Ba lớp bài, băm, kiểm mục (phần thuần của AC-1, AC-2) ----
test("GCQ1 ba lớp bài: chữ nêu · chữ viết riêng · chữ im", () => {
  assert.equal(lopBai("s1", "s1.05", "căn S1.05"), "chu-neu");
  assert.equal(lopBai(null, "s1.05", "căn S1.05.12 view hồ"), "chu-rieng");
  assert.equal(lopBai(null, "s1.05", "căn góc toà A"), "chu-im");
  assert.equal(lopBai(null, null, "căn góc"), "chu-im");
});

test("GCQ1 băm: đổi thứ tự khoá và phần tử mảng không đổi băm; đổi bí danh thì đổi", () => {
  const a = { card_code: "TN-1", bi_danh_toa: [{ viet: "A", toa: "S1" }, { viet: "B", toa: "S2" }], gia: { ban_so_tron: "ty" } };
  const b = { gia: { ban_so_tron: "ty" }, bi_danh_toa: [{ toa: "S2", viet: "B" }, { toa: "S1", viet: "A" }], card_code: "TN-1" };
  assert.equal(bamMuc(a), bamMuc(b), "đổi thứ tự sinh phiên bản");
  assert.equal(noiDungChuan(a), noiDungChuan(b));
  assert.notEqual(bamMuc(a), bamMuc({ ...a, bi_danh_toa: [{ viet: "A", toa: "S3" }] }));
  assert.match(bamMuc(a), /^[0-9a-f]{64}$/);
  assert.notEqual(bamMuc(a, { _dotBien: "khong-xep-khoa" }), bamMuc(b, { _dotBien: "khong-xep-khoa" }),
    "đột biến không xếp khoá mà băm vẫn bằng — ca itest AC-2 sẽ không đỏ");
});

test("GCQ1 kiemMuc: lỗi gọi tên ô, ô hợp lệ không lỗi, thẻ khai hai lần", () => {
  const ctx = {
    theDaDuyet: new Map([["TN-1", { duAn: ["10"] }], ["TN-0", { duAn: [] }], ["TN-2", { duAn: ["10", "20"] }]]),
    toaCuaDuAn: new Map([["10", new Set(["s1.05"])], ["20", new Set(["r2"])]]),
  };
  assert.deepEqual(kiemMuc({ card_code: "TN-1", bi_danh_toa: [{ viet: "A", toa: "S1.05" }] }, ctx), []);
  assert.deepEqual(kiemMuc({ card_code: "TN-0", gia: { ban_so_tron: "ty", thue_so_tron: null } }, ctx), []);
  assert.deepEqual(kiemMuc({ card_code: "TN-2", bi_danh_toa: [{ viet: "R", toa: "R2" }] }, ctx), []);
  const loi = (m) => kiemMuc(m, ctx).join("\n");
  assert.match(loi({ card_code: "TN-9" }), /^TN-9\.card_code: /);
  assert.match(loi({ card_code: "TN-1", bi_danh_toa: [{ viet: "A", toa: "R2" }] }), /TN-1\.bi_danh_toa\[0\]\.toa: toà đích ngoài danh bạ/);
  assert.equal(kiemMuc({ card_code: "TN-1", bi_danh_toa: [{ viet: "A", toa: "R2" }] }, ctx, { _dotBien: "bo-kiem-toa-dich" }).length, 0);
  assert.match(loi({ card_code: "TN-1", gia: { ban_so_tron: "nghin" } }), /TN-1\.gia\.ban_so_tron: /);
  assert.match(loi({ card_code: "TN-1", che_tang: [{ viet: "x", dai: "giua" }] }), /TN-1\.che_tang\[0\]\.dai: /);
  assert.match(loi({ card_code: "TN-1", ngoai_le: [{ mau: "(" }] }), /TN-1\.ngoai_le\[0\]\.mau: /);
  assert.match(loi({ card_code: "TN-1", ma_can: [] }), /TN-1\.ma_can: khoá ngoài khuôn/);
  assert.match(loi({ card_code: "TN-0", bi_danh_toa: [{ viet: "A", toa: "S1.05" }] }), /TN-0\.bi_danh_toa: thẻ 0 dự án/);
  assert.match(kiemTep({ quy_uoc: [{ card_code: "TN-1" }, { card_code: "TN-1" }] }, ctx).join("\n"), /TN-1\.card_code: thẻ khai hai lần/);
  assert.deepEqual(kiemTep({ quy_uoc: [] }, ctx), [], "GCQ1 Review Focus 3: tệp rỗng mảng phải hợp lệ");
  assert.deepEqual([...TRUONG], ["building", "price", "floor"]);
});

// ---- Phần thuần của AC-7: lớp mẫu, chọn sáu tầng, chỗ ghi nháp ----
test("GCQ1-AC-7 thuần: sáu tầng của nhóm A bằng đếm độc lập; mỗi bài vào lát một lần; --out chỉ ngoài kho hay research-local/", async () => {
  const { lopMau, outHopLe } = await import("../scripts/do-quy-uoc-nhom.mjs");
  const { chonMauQuyUoc, TANG_QUY_UOC } = await import("../lib/eval-labels.mjs");
  const { BAI } = await import("./quy-uoc-nhom-fixture.mjs");
  const posts = BAI.a.map((b) => ({ post_id: b.ma, text: b.chu }));
  const tang = new Map(posts.map((p) => {
    const l = lopMau(p.text, new Set(["s1.05", "s2.03"]));
    return [p.post_id, [`toa:${l.building}`, `gia:${l.price}`]];
  }));
  const kq = chonMauQuyUoc(posts, tang, { seed: "gcq1", co: 10 });
  assert.deepEqual(Object.fromEntries(TANG_QUY_UOC.map((t) => [t, kq.moiTang[t].co])),
    { "toa:chu-neu": 2, "toa:chu-rieng": 2, "toa:chu-im": 3, "gia:chu-neu": 5, "gia:chu-rieng": 0, "gia:chu-im": 2 });
  assert.equal(kq.chon.length, 7);
  assert.equal(new Set(kq.chon.map((x) => x.ref_id)).size, 7, "một bài vào lát hai lần");
  assert.deepEqual(chonMauQuyUoc(posts, tang, { seed: "gcq1", co: 10 }).chon, kq.chon, "cùng seed khác kết quả");
  const goc = "/kho";
  assert.equal(outHopLe("/kho/pipeline/nhap.json", goc), false);
  assert.equal(outHopLe("/kho/research-local/nhap.json", goc), true);
  assert.equal(outHopLe("/tmp/nhap.json", goc), true);
  assert.equal(outHopLe("/kho", goc), false);
});
