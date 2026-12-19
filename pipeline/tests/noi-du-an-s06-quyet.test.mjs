// noi-du-an-s06-quyet.test.mjs — hồ sơ _acceptance/noi-du-an-s06 (DA7) E1: hàm đề xuất thuần, tám ca viết trước (AC-1), mỗi
// ca một assert tên DA7-AC-1/<ca>; chiều đỏ: bản sao lib bỏ điều kiện cùng tỉnh thì ca khac-tinh đỏ đúng tên. Ca phụ DA7-quyet/*:
// khuôn ô quyet, rào một dòng, băm tờ, nhánh giữ quyết người của thẻ luật. Không DB.
import { strict as assert } from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import * as Q from "../lib/noi-du-an-s06-quyet.mjs";
import { bamKetCuc, dungThe, ketCucChuan, phanLop } from "../lib/noi-du-an-s06-lop.mjs";

const A = "vn-da7-a";
const B = "vn-da7-b";
const nut = (id, name, tinh = A, aliases = [], coXa = true) => ({ id, name, aliases, tinh, coXa });
const ma = (o) => ({ ten: "Đang cập nhật", tinh: [A], chu: [], ...o });

// ---- Tám ca AC-1, viết trước: [ca, mã, nút, kiểm] ----
const CA = [
  ["cung-tinh", ma({ chu: ["Bán căn 2PN Khu Đô Thị Sông Xanh view hồ", "căn góc giá tốt", "chính chủ — sông xanh city"] }),
    [nut(1, "Khu Đô Thị Sông Xanh", A, ["sông xanh city"])],
    (r) => assert.deepEqual(r, [{ node_id: 1, ten: "Khu Đô Thị Sông Xanh", so_tin_khop: 2, chua_biet_tinh: false }], "DA7-AC-1/cung-tinh")],
  ["khac-tinh", ma({ chu: ["Bán căn Khu Biển Bắc Thử", "Khu Biển Bắc Thử tầng cao"] }),
    [nut(2, "Khu Biển Bắc Thử", B)],
    (r) => assert.deepEqual(r, [], "DA7-AC-1/khac-tinh")],
  ["hai-nut", ma({ chu: ["Khu Hồ Tây Mới căn đẹp", "Khu Rừng Cọ Lớn 2PN", "bán gấp Khu Rừng Cọ Lớn", "không nói tên"] }),
    [nut(3, "Khu Hồ Tây Mới"), nut(4, "Khu Rừng Cọ Lớn")],
    (r) => assert.deepEqual(r.map((x) => [x.node_id, x.so_tin_khop]), [[4, 2], [3, 1]], "DA7-AC-1/hai-nut")],
  ["bi-danh-7", ma({ chu: ["căn hộ abcdefg tầng 9", "abcdefg view sông"] }),
    [nut(5, "Khu Trung Tâm Dài Tên Lắm", A, ["abcdefg"])],
    (r) => assert.deepEqual(r, [], "DA7-AC-1/bi-danh-7")],
  ["bi-danh-8", ma({ chu: ["căn hộ abcdefgh tầng 9", "không tên"] }),
    [nut(6, "Khu Trung Tâm Dài Tên Lắm", A, ["abcdefgh"])],
    (r) => assert.deepEqual(r.map((x) => [x.node_id, x.so_tin_khop]), [[6, 1]], "DA7-AC-1/bi-danh-8")],
  ["khong-xa", ma({ ten: "Khu Hồ Tây Mới", tinh: [], chu: ["bán gấp", "căn đẹp"] }),
    [nut(7, "Khu Hồ Tây Mới", B), nut(8, "Khu Không Liên Quan", A)],
    (r) => assert.deepEqual(r, [{ node_id: 7, ten: "Khu Hồ Tây Mới", so_tin_khop: 2, chua_biet_tinh: true }], "DA7-AC-1/khong-xa")],
  ["khong-khop", ma({ chu: ["căn hộ đẹp", "giá tốt"] }),
    [nut(9, "Khu Hồ Tây Mới"), nut(10, "Khu Rừng Cọ Lớn")],
    (r) => assert.deepEqual(r, [], "DA7-AC-1/khong-khop")],
  ["nam-nut", ma({ chu: ["Khu Nhà Một Mới Thử, Khu Nhà Hai Mới Thử", "Khu Nhà Ba Mới Thử; Khu Nhà Bốn Mới Thử", "Khu Nhà Năm Mới Thử",
    "Khu Nhà Một Mới Thử lần nữa"] }),
    [nut(11, "Khu Nhà Một Mới Thử"), nut(12, "Khu Nhà Hai Mới Thử"), nut(13, "Khu Nhà Ba Mới Thử"), nut(14, "Khu Nhà Bốn Mới Thử"),
      nut(15, "Khu Nhà Năm Mới Thử")],
    (r) => assert.deepEqual(r.map((x) => [x.node_id, x.so_tin_khop]), [[11, 2], [12, 1], [13, 1]], "DA7-AC-1/nam-nut")],
];

for (const [ca, m, n, kiem] of CA) {
  test(`DA7-AC-1/${ca}`, () => kiem(Q.deXuat(m, n)));
}

test("DA7-AC-1/nut-khong-xa-bo: nút không có xã cấp phường không vào đề xuất", () => {
  assert.deepEqual(Q.deXuat(ma({ chu: ["Khu Đô Thị Sông Xanh"] }), [nut(1, "Khu Đô Thị Sông Xanh", A, [], false)]), []);
});

test("DA7-AC-1/chieu-do: bản sao bỏ điều kiện cùng tỉnh thì ca khac-tinh đỏ đúng tên", async () => {
  const LIB = join(import.meta.dirname, "..", "lib", "noi-du-an-s06-quyet.mjs");
  const DONG = "    if (!chuaBietTinh && !tinh.has(n.tinh)) continue; // cùng tỉnh với tin của mã\n";
  const goc = readFileSync(LIB, "utf8");
  assert.ok(goc.includes(DONG), "chiều đỏ: không tìm thấy dòng điều kiện cùng tỉnh (mã nguồn đổi?)");
  const sao = LIB.replace(/\.mjs$/, `.dotbien-${process.pid}.mjs`);
  writeFileSync(sao, goc.replace(DONG, ""));
  try {
    const P = await import(pathToFileURL(sao).href);
    const [, m, n, kiem] = CA.find(([ca]) => ca === "khac-tinh");
    assert.throws(() => kiem(P.deXuat(m, n)), /DA7-AC-1\/khac-tinh/, "chiều đỏ: bản phá vẫn không đề xuất nút khác tỉnh");
    // Các ca khác vẫn xanh trên bản phá: ca khac-tinh là ca duy nhất phân biệt.
    for (const [ca, m2, n2, k2] of CA) if (ca !== "khac-tinh") k2(P.deXuat(m2, n2));
  } finally {
    rmSync(sao, { force: true });
  }
});

// ---- Khuôn ô quyet ----
test("DA7-quyet/khuon: sáu khuôn hợp lệ, khuôn sai và lý do rỗng", () => {
  assert.deepEqual(Q.docQuyet(""), { loai: "trong" });
  assert.deepEqual(Q.docQuyet("  "), { loai: "trong" });
  assert.deepEqual(Q.docQuyet("noi:12"), { loai: "noi", nodeId: 12, xa: null });
  assert.deepEqual(Q.docQuyet("noi:12@vn-da7-a-x1"), { loai: "noi", nodeId: 12, xa: "vn-da7-a-x1" });
  assert.deepEqual(Q.docQuyet("duc:Khu Mới"), { loai: "duc", ten: "Khu Mới", xa: null });
  assert.deepEqual(Q.docQuyet("duc: Khu Mới @ vn-da7-a-x2"), { loai: "duc", ten: "Khu Mới", xa: "vn-da7-a-x2" });
  assert.deepEqual(Q.docQuyet("tu-choi: không rõ dự án"), { loai: "tu-choi", lyDo: "không rõ dự án" });
  assert.equal(Q.docQuyet("tu-choi:   ").loi, Q.RAO.lyDoRong);
  for (const s of ["nối 12", "noi:abc", "noi:12@", "noi:12@Vn X", "duc:", "duc:Đang cập nhật", "xoa:12", "noi:0"]) {
    assert.equal(Q.docQuyet(s).loi, Q.RAO.khuonSai, `khuôn «${s}» phải là khuon-sai`);
  }
});

// ---- Rào một dòng ----
const CTX = {
  ma: new Map([["m1", { tinh: [A], xaNhieu: "a-x1" }], ["m0", { tinh: [], xaNhieu: null }], ["m9", { tinh: [A], xaNhieu: A }]]),
  nut: new Map([
    [1, { node_type: "project", region_type: "submarket", tinh: A }],
    [2, { node_type: "project", region_type: "submarket", tinh: B }],
    [3, { node_type: "subzone", region_type: "submarket", tinh: A }],
    [4, { node_type: "project", region_type: "market", tinh: A }],
  ]),
  khu: new Map([["a-x1", { region_type: "submarket", tinh: A }], ["b-x1", { region_type: "submarket", tinh: B }],
    [A, { region_type: "market", tinh: A }]]),
};
const rao = (ma, quyet) => Q.kiemDong({ ma, quyet }, CTX).loi.map((l) => l.rao);

test("DA7-quyet/rao-dong: mỗi rào một dòng cấy, đối chứng hợp lệ", () => {
  assert.deepEqual(rao("m1", "noi:1"), []);
  assert.deepEqual(rao("m1", "noi:2"), [Q.RAO.lechTinh]);
  assert.deepEqual(rao("m1", "noi:3"), [Q.RAO.khongPhaiDuAn]);
  assert.deepEqual(rao("m1", "noi:4"), [Q.RAO.nutKhongXa]);
  assert.deepEqual(rao("m1", "noi:99"), [Q.RAO.nutKhongCo]);
  assert.deepEqual(rao("m1", "tu-choi:"), [Q.RAO.lyDoRong]);
  assert.deepEqual(rao("m1", "nối"), [Q.RAO.khuonSai]);
  assert.deepEqual(rao("m1", `duc:Khu X@${A}`), [Q.RAO.xaSaiCap]);
  assert.deepEqual(rao("m0", "noi:1"), [Q.RAO.maKhongTinh]);
  assert.deepEqual(rao("m0", "duc:Khu X"), [Q.RAO.maKhongTinh]);
  // Đối chứng dương: mã không biết tỉnh, xã ghi cùng tỉnh với nút → hợp lệ; khác tỉnh → lệch.
  assert.deepEqual(rao("m0", "noi:1@a-x1"), []);
  assert.deepEqual(rao("m0", "noi:2@a-x1"), [Q.RAO.lechTinh]);
  assert.deepEqual(rao("m0", "duc:Khu X@a-x1"), []);
  assert.deepEqual(rao("m1", "duc:Khu X@b-x1"), [Q.RAO.lechTinh]);
  assert.deepEqual(rao("m1", "duc:Khu X"), []);
  assert.deepEqual(rao("m9", "duc:Khu X"), [Q.RAO.xaSaiCap], "xã nhiều tin nhất cấp tỉnh");
});

test("DA7-quyet/rao-to: tờ cũ, mã lặp, thiếu mã mới", () => {
  const ctx = { ...CTX, hang: new Map([["m1", "khong-ten"], ["m0", "khong-xa"]]) };
  const to = { dong: [{ ma: "m1", ly_do_may: "khong-ten", quyet: "noi:1" }, { ma: "m0", ly_do_may: "khong-xa", quyet: "" }] };
  assert.deepEqual(Q.kiemTo(to, ctx).loi, []);
  const cu = { dong: [{ ma: "m1", ly_do_may: "khong-xa", quyet: "noi:1" }, { ma: "m0", ly_do_may: "khong-xa", quyet: "" }] };
  assert.deepEqual(Q.kiemTo(cu, ctx).loi.map((l) => [l.dong, l.rao]), [[1, Q.RAO.toCu]]);
  const thieu = { dong: [{ ma: "m1", ly_do_may: "khong-ten", quyet: "" }] };
  assert.deepEqual(Q.kiemTo(thieu, ctx).loi.map((l) => [l.dong, l.rao]), [[0, Q.RAO.toCu]]);
  const lap = { dong: [...to.dong, { ma: "m1", ly_do_may: "khong-ten", quyet: "" }] };
  assert.deepEqual(Q.kiemTo(lap, ctx).loi.map((l) => [l.dong, l.rao]), [[3, Q.RAO.khuonSai]]);
  assert.equal(Q.dongLoi({ dong: 0, rao: Q.RAO.bamLech, chi: "x" }), "cả tờ: bam-lech — x");
  assert.equal(Q.dongLoi({ dong: 3, rao: Q.RAO.lechTinh, chi: "x" }), "dòng 3: lech-tinh — x");
});

test("DA7-quyet/bam: băm tờ trống ổn định theo thứ tự dòng, đổi một ô quyet thì băm đổi", () => {
  const ds = [
    { ma: "b", ten: "Khu B", tinh: "T", xa: "X", xa_id: "x", so_tin: 10, ly_do_may: "khong-ten", de_xuat: [] },
    { ma: "a", ten: "", tinh: null, xa: null, xa_id: null, so_tin: 30, ly_do_may: "khong-xa", de_xuat: [] },
  ];
  const { to, bam, markdown } = Q.dungTo(ds);
  assert.deepEqual(to.dong.map((d) => [d.dong, d.ma, d.quyet]), [[1, "a", ""], [2, "b", ""]]);
  assert.equal(bam, Q.bamTo([...to.dong].reverse()));
  assert.ok(markdown.trimEnd().endsWith(`băm tờ trống: ${bam}`));
  const dien = to.dong.map((d) => ({ ...d, quyet: d.ma === "a" ? "tu-choi:thu" : "" }));
  assert.notEqual(Q.bamTo(dien), bam);
  assert.notEqual(Q.bamTo(dien.map((d) => ({ ...d, quyet: d.ma === "a" ? "tu-choi:khac" : "" }))), Q.bamTo(dien));
  assert.equal(Q.bamTo(dien.map((d) => ({ ...d, quyet: `  ${d.quyet} ` }))), Q.bamTo(dien), "khoảng trắng hai đầu không đổi băm");
});

test("DA7-quyet/vao-to: chỉ chua_noi do máy", () => {
  assert.equal(Q.vaoTo({ status: "chua_noi", ly_do: "khong-ten" }), true);
  assert.equal(Q.vaoTo({ status: "chua_noi", ly_do: "dao-luat", luat_can_cu: "S06-ma-nguon" }), true);
  assert.equal(Q.vaoTo({ status: "noi" }), false);
  assert.equal(Q.vaoTo(undefined), false);
  assert.equal(Q.vaoTo({ status: "chua_noi", ly_do: "nguoi:x", luat_can_cu: Q.CAN_CU_NGUOI, luat_dao: false }), false);
  assert.equal(Q.vaoTo({ status: "chua_noi", ly_do: "khong-ten", luat_can_cu: Q.CAN_CU_NGUOI, luat_dao: false }), false);
});

// ---- Nhánh giữ quyết người của thẻ luật (AC-5 phần thuần) ----
test("DA7-quyet/giu: mã có tờ chưa đảo giữ, kết cục chuẩn riêng; không tờ thì băm như DA32", () => {
  const m = { ma: "1", ten: "Đang cập nhật", tinh: [A], xaNhieu: "a-x1", soTin: 12, dlatM: 0 };
  assert.deepEqual(phanLop(m, [], { asset_node_id: null, laUngVien: false, nguoiQuyet: true }), { status: "giu", co_diem_tan: false });
  assert.deepEqual(phanLop(m, [], { asset_node_id: 7, laUngVien: true, nguoiQuyet: true }), { status: "giu", node_id: 7, co_diem_tan: false });
  assert.deepEqual(phanLop(m, [], { asset_node_id: null, laUngVien: false, nguoiQuyet: false }), phanLop(m, [], null));
  assert.equal(ketCucChuan({ status: "giu" }), "giu-quyet-nguoi");
  const ds = [{ ma: "1", ten: "Khu", tinh: "T", xa: "X", soTin: 12, kq: { status: "chua_noi", ly_do: "khong-ten", co_diem_tan: false } }];
  const goc = dungThe(ds);
  assert.equal(goc.bam, bamKetCuc([["1", "chua_noi:khong-ten"]]));
  assert.ok(!goc.markdown.includes("Giữ quyết người"), "thẻ không có tờ in tầng giữ quyết người");
  const coGiu = dungThe([...ds, { ma: "2", ten: "Khu 2", tinh: "T", xa: "X", soTin: 10, kq: { status: "giu", co_diem_tan: false } }]);
  assert.match(coGiu.markdown, /\| Giữ quyết người \| 1 \| 10 \|/);
  assert.match(coGiu.markdown, /## Giữ quyết người \(tờ quyết DA7, áp thẻ không đụng\) \(1\)/);
});
