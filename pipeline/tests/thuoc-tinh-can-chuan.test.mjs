// thuoc-tinh-can-chuan.test.mjs — hồ sơ chuan-hoa-thuoc-tinh-can (DA77): ca «DA77-AC-1, 2, 3» của lõi thuần. Giá trị mong đợi viết tay
// từ bảng phủ ca §1, §3 và thiết kế §2.4. Mã căn trong tệp là mã bịa. Chạy: bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh <mã>
import { test } from "node:test";
import assert from "node:assert/strict";
import { LECH, LOAI_S10, NGHIA_COT, chonGiaTri, chuanHuongViet, doiChieu, gomKhoaS16, gomNguon, gopMaTrung, khoaMa, khop, phanNhom, phatBieuNguon, quyetCaoThap } from "../lib/thuoc-tinh-can-chuan.mjs";

const duAn = (ten, o) => ({ du_an: ten, ma: [], s16: new Map(), s10: [], s08: [], can: new Map(), da_co: () => false, ...o });
const boDau = (ma) => String(ma).toUpperCase().replace(/[^A-Z0-9]/g, "");

function kiemKhoa(khoa) {
  for (const [a, b] of [["XQ-102", "XQ1-02"], ["ĐX1-102", "ĐX11-02"], ["A1-2-3", "A12-3"]]) assert.notEqual(khoa(a), khoa(b), `DA77-AC-1 khoá gộp nhầm: ${a} và ${b}`);
}
test("DA77-AC-1 khoá mã căn: giữ vị trí dấu, Đ và D một khoá, 12A và 8A giữ chữ", () => {
  kiemKhoa(khoaMa);
  assert.equal(khoaMa("ĐX1-102"), "DX1-102");
  assert.equal(khoaMa("ĐX1-102".normalize("NFD")), "DX1-102");
  assert.equal(khoaMa("dx1.102"), khoaMa("ĐX1-102"));
  for (const x of ["XQ 102", "XQ.102", "xq--102", " XQ-102 ", "XQ – 102"]) assert.equal(khoaMa(x), "XQ-102", `DA77-AC-1 dấu phân cách ở «${x}»`);
  assert.equal(khoaMa("XQ1-12A-05"), "XQ1-12A-05");
  assert.equal(khoaMa("XQ1-8A-05"), "XQ1-8A-05");
  assert.equal(khoaMa("XQ-HOÀ-1"), "XQ-HOA-1");
  assert.throws(() => kiemKhoa(boDau), /khoá gộp nhầm/, "DA77-AC-1 phép đo không đỏ với khoá bỏ hết dấu phân cách");
});
test("DA77-AC-1 hai mã S16 cùng khoá: cả hai không được bù, đếm 2; mã ở hai toà cũng bỏ", () => {
  const g = gomKhoaS16([{ ma: "XQ.102" }, { ma: "XQ-102" }, { ma: "XQ-103" }, { ma: "XQ-104", mo_ho: true }]);
  assert.deepEqual([[...g.theoKhoa], g.trung, g.mo_ho], [[["XQ-103", "XQ-103"]], 2, 1]);
  const kq = doiChieu([duAn("a", { ma: [{ ma: "XQ.102" }, { ma: "XQ-102" }], can: new Map([["XQ.102", "u1"], ["XQ-102", "u2"]]),
    s08: [{ product_code: "XQ-102", project_type: "low_rise", land_area: 90 }] })]);
  assert.deepEqual(kq.o, [], "DA77-AC-1 căn trùng khoá vẫn được xét bù");
});
test("DA77-AC-1 mã trùng ở hai dự án không ghép chéo", () => {
  const s08 = [{ product_code: "XQ-102", project_type: "low_rise", land_area: 90 }];
  const kq = doiChieu([duAn("a", { ma: [{ ma: "XQ-102" }], can: new Map([["XQ-102", "ua"]]), s08 }), duAn("b", { ma: [{ ma: "XQ-102" }], can: new Map([["XQ-102", "ub"]]) })]);
  assert.deepEqual([...new Set(kq.o.map((x) => x.unit_key))], ["ua"]);
});

const D10 = { unit_number: "XQ-1", lot_size_m2: "84.5", building_area_m2: "210", direction_faces_raw: "ĐN", property_sub_type_raw: "Liền kề", block_type: 177 };
const D08 = { product_code: "XQ-1", project_type: "low_rise", land_area: "84.5", construction_area: "210", carpet_area: "61.2", built_up_area: "68", base_direction_name: "Đông Nam", number_of_room: 3, number_of_wc: 2 };
const g1 = (nguon, r) => gopMaTrung(nguon, [r]);
function kiemDienTich(nghia) {
  const s10 = (cao, r = D10) => phatBieuNguon("S10", g1("S10", r), cao, { nghia }).gt;
  assert.deepEqual([s10(false).living_area, s10(false).lot_size_area, s10(false).building_area_total], ["210", "84.5", undefined], "DA77-AC-2 S10 thấp tầng: sàn vào sai trường");
  const c10 = s10(true, { ...D10, lot_size_m2: 61.2, building_area_m2: 68, property_sub_type_raw: "Mới CĐT" });
  assert.deepEqual([c10.living_area, c10.building_area_total, c10.lot_size_area], ["61.2", "68", undefined], "DA77-AC-2 S10 cao tầng: sàn vào sai trường");
  const s08 = (cao, r = D08) => phatBieuNguon("S08", g1("S08", r), cao, { nghia }).gt;
  assert.deepEqual([s08(false).living_area, s08(false).lot_size_area, s08(false).building_area_total], ["210", "84.5", undefined], "DA77-AC-2 S08 thấp tầng: sàn vào sai trường");
  assert.deepEqual([s08(true).living_area, s08(true).building_area_total, s08(true).lot_size_area], ["61.2", "68", undefined], "DA77-AC-2 S08 cao tầng: sàn vào sai trường");
}
test("DA77-AC-2 diện tích vào đúng trường theo cao thấp tầng, hai nguồn", () => {
  kiemDienTich(NGHIA_COT);
  const theoTen = { ...NGHIA_COT, S10: { ...NGHIA_COT.S10, living_area: { cao: null, thap: null }, building_area_total: { cao: "building_area_m2", thap: "building_area_m2" }, lot_size_area: { cao: "lot_size_m2", thap: "lot_size_m2" } } };
  assert.throws(() => kiemDienTich(theoTen), /sàn vào sai trường/, "DA77-AC-2 phép đo không đỏ với luật đọc theo tên cột");
});
test("DA77-AC-2 không rõ cao thấp thì không phát biểu; block_type không được đọc", () => {
  for (const n of ["S10", "S08"]) assert.deepEqual(phatBieuNguon(n, g1(n, n === "S10" ? D10 : D08), null), { gt: {}, bo: [{ field: null, ly_do: "khong-ro-cao-thap" }] });
  assert.deepEqual(g1("S10", { ...D10, block_type: 178 }), g1("S10", D10));
});
test("DA77-AC-2 cao thấp theo thứ tự S16, S08, loại S10", () => {
  const ca = [
    [{ s16: "HIGH_RISE", s08: "low_rise", s10: "Liền kề" }, true], [{ s16: "LOW_RISE", s08: "high_rise", s10: "Mới CĐT" }, false],
    [{ s08: "high_rise", s10: "Liền kề" }, true], [{ s08: "low_rise", s10: "Mới CĐT" }, false],
    [{ s10: "Mới CĐT" }, true], [{ s10: "Shophouse" }, false], [{ s10: "Nhãn lạ" }, null], [{ s16: "", s08: null, s10: "" }, null], [{}, null],
  ];
  for (const [v, m] of ca) assert.equal(quyetCaoThap(v), m, `DA77-AC-2 cao thấp ở ${JSON.stringify(v)}`);
});
test("DA77-AC-2 số 0, âm, trống là chưa có; S08 cao tầng chỉ có land_area không ra living_area", () => {
  for (const v of [0, "0", -5, "", null, undefined, "abc"]) {
    const p = phatBieuNguon("S08", g1("S08", { ...D08, land_area: v }), false);
    assert.equal(p.gt.lot_size_area, undefined, `DA77-AC-2 giá trị ${v} thành phát biểu`);
    assert.ok(p.bo.some((x) => x.field === "lot_size_area" && x.ly_do === "trong"));
  }
  const p = phatBieuNguon("S08", g1("S08", { ...D08, carpet_area: null }), true);
  assert.equal(p.gt.living_area, undefined, "DA77-AC-2 land_area thay carpet_area");
});

function kiemHuong(ham) {
  const ca = { "Đ": "east", "T": "west", "N": "south", "B": "north", "ĐB": "northeast", "TB": "northwest", "ĐN": "southeast", "TN": "southwest",
    "Đông": "east", "Tây": "west", "Nam": "south", "Bắc": "north", "Đông Bắc": "northeast", "Tây Bắc": "northwest", "Đông Nam": "southeast", "Tây Nam": "southwest" };
  for (const [chu, m] of Object.entries(ca)) assert.deepEqual(ham(chu).ma, [m], `DA77-AC-3 hướng sai: ${chu}`);
}
test("DA77-AC-3 tám hướng ở hai dạng, căn hai hướng ra hai mã, chữ lạ ra lý do", () => {
  kiemHuong(chuanHuongViet);
  assert.deepEqual(chuanHuongViet("ĐN-TN").ma, ["southeast", "southwest"]);
  assert.deepEqual(chuanHuongViet("Đông Nam - Tây Nam").ma, ["southeast", "southwest"]);
  assert.deepEqual(chuanHuongViet("Đông Nam".normalize("NFD")).ma, ["southeast"]);
  assert.deepEqual(chuanHuongViet("ĐN-??"), { ma: [], ly_do: "huong-la" });
  assert.deepEqual(chuanHuongViet("  "), { ma: [], ly_do: "huong-trong" });
  assert.throws(() => kiemHuong((c) => (c === "TB" ? { ma: ["northeast"] } : chuanHuongViet(c))), /hướng sai: TB/, "DA77-AC-3 phép đo không đỏ khi đổi một cặp hướng");
});
test("DA77-AC-3 mười nhãn loại S10; nhãn trống, lạ, trái cao thấp ra lý do", () => {
  const mong = { "Liền kề": "house", "Song Lập": "house", "Đơn Lập": "house", "Tứ Lập": "house", "Biệt thự": "house", "LK-Góc": "house", "LK-Xẻ Khe": "house", "Shophouse": "commercial", "TMDV": "commercial", "Mới CĐT": "apartment" };
  assert.deepEqual({ ...LOAI_S10 }, mong);
  const loai = (v, cao) => phatBieuNguon("S10", g1("S10", { ...D10, property_sub_type_raw: v }), cao);
  for (const [v, m] of Object.entries(mong)) assert.equal(loai(v, m === "apartment").gt.property_type, m, `DA77-AC-3 nhãn ${v}`);
  for (const [v, cao, ly] of [["", false, "loai-trong"], ["Căn gì đó", false, "loai-la"], ["Mới CĐT", false, "loai-trai-cao-thap"], ["Liền kề", true, "loai-trai-cao-thap"]]) {
    const p = loai(v, cao);
    assert.equal(p.gt.property_type, undefined);
    assert.ok(p.bo.some((x) => x.field === "property_type" && x.ly_do === ly), `DA77-AC-3 nhãn «${v}» không ra lý do ${ly}`);
  }
});
test("DA77-AC-3 phòng ngủ, WC 0 không phát biểu; mã trùng khác giá trị chỉ mất đúng trường đó", () => {
  const p = phatBieuNguon("S08", g1("S08", { ...D08, number_of_room: 0, number_of_wc: 0 }), true).gt;
  assert.deepEqual([p.bedrooms, p.bathrooms], [undefined, undefined]);
  const g = gomNguon("S08", [D08, { ...D08, land_area: "84.6" }], "product_code").get("XQ-1");
  assert.equal(g.land_area, LECH);
  const q = phatBieuNguon("S08", g, false);
  assert.equal(q.gt.lot_size_area, undefined, "DA77-AC-3 mã trùng khác đất mà vẫn ghi đất");
  assert.deepEqual([q.gt.direction_faces, q.gt.living_area], [["southeast"], "210"]);
  assert.ok(q.bo.some((x) => x.ly_do === "ma-trung-khac-gia-tri"));
  assert.equal(gopMaTrung("S08", [D08, { ...D08, land_area: 84.5 }]).land_area, 84.5, "cùng số khác cách viết là một giá trị");
});
test("DA77-AC-4 luật chấm: 0,5 m² khớp, 0,51 lệch; 27/30 đạt, 26/30 dưới, 29/29 thiếu mẫu; chọn nguồn", () => {
  assert.equal(khop("living_area", "85.2", "85.7"), true);
  assert.equal(khop("living_area", "85.20", "85.71"), false);
  assert.equal(khop("direction_faces", ["east"], ["east", "south"]), false);
  assert.deepEqual([[30, 27], [30, 26], [29, 29]].map(([n, k]) => phanNhom({ n, k })), ["dat", "duoi-nguong", "thieu-mau"]);
  const a = { nguon: "S10", gt: "85.2", n: 100, k: 99 }, b = { nguon: "S08", gt: "85.4", n: 50, k: 48 };
  assert.equal(chonGiaTri("living_area", [b, a]).nguon, "S10");
  assert.equal(chonGiaTri("living_area", [a, { ...b, n: 200, k: 198 }]).nguon, "S08", "bằng tỉ lệ thì S08");
  assert.equal(chonGiaTri("living_area", [a, { ...b, gt: "86" }]), null);
});
