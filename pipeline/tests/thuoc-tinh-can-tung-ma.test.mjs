// thuoc-tinh-can-tung-ma.test.mjs — DA80 thuoc-tinh-can-theo-tung-ma: ca thuần của lõi lệnh bù (AC-5, AC-7). Mã căn trong tệp là mã bịa. Không DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chonLanThu, doiChieu } from "../lib/thuoc-tinh-can-chuan.mjs";
import { duTinh, inBang, keHoach, tomTat } from "../scripts/thuoc-tinh-can-nguon-kho.mjs";

const L1 = "2026-10-24T01:00:00Z", L2 = "2026-11-01T01:00:00Z", L3 = "2026-11-07T01:00:00Z";
const d08 = (snap, luc, ma, x = {}) => ({ snap, luc, product_code: ma, project_type: "low_rise", project_id: "p1", ...x });
const d10 = (snap, luc, ma, block_type, x = {}) => ({ snap, luc, unit_number: ma, block_type, ...x });
const gon = (r) => ({ dong: r.dong.map((x) => [x.product_code ?? x.unit_number, x.snap]).sort(), roi: [...r.roi].sort() });

test("DA80-AC-5 mỗi mã lấy dòng của lần thu mới nhất có mã đó; mã vắng ở lần mới nhất là căn rời, kèm ngày thấy lần cuối", () => {
  const r = chonLanThu("S08", [d08("a", L1, "XQ-1"), d08("a", L1, "XQ-2"), d08("b", L2, "XQ-1"), d08("b", L2, "XQ-3"), d08("c", L3, "XQ-1"), d08("c", L3, "XQ-2")], "product_code");
  assert.deepEqual(gon(r), { dong: [["XQ-1", "c"], ["XQ-2", "c"], ["XQ-3", "b"]], roi: [["XQ-3", "2026-11-01"]] });
});
test("DA80-AC-5 mã viết khác dấu hay chuyển mã dự án nguồn giữa hai lần thu vẫn là một mã", () => {
  const r = chonLanThu("S08", [d08("a", L1, "ZA2.101", { land_area: 90 }), d08("b", L2, "ZA2-101", { land_area: 91 }), d08("a", L1, "ZA2-102", { project_id: "p1" }), d08("b", L2, "ZA2-102", { project_id: "p2" })], "product_code");
  assert.deepEqual(gon(r), { dong: [["ZA2-101", "b"], ["ZA2-102", "b"]], roi: [] });
});
test("DA80-AC-5 dòng trùng mã trong cùng lần thu còn nguyên để bước gộp xét; dòng không mã bỏ", () => {
  const r = chonLanThu("S08", [d08("a", L1, "XQ-1", { land_area: 80 }), d08("b", L2, "XQ-1", { land_area: 90 }), d08("b", L2, "XQ.1", { land_area: 91 }), d08("b", L2, null)], "product_code");
  assert.deepEqual(r.dong.map((x) => x.land_area).sort(), [90, 91]);
});
test("DA80-AC-5 lần thu không giờ đứng sau mọi lần có giờ; cùng giờ thì theo mã lần thu", () => {
  const r = chonLanThu("S08", [d08("z", null, "XQ-1"), d08("a", L1, "XQ-1"), d08("z", null, "XQ-2"), d08("b", L1, "XQ-3"), d08("a", L1, "XQ-3")], "product_code");
  assert.deepEqual(gon(r).dong, [["XQ-1", "a"], ["XQ-2", "z"], ["XQ-3", "b"]]);
  assert.equal(r.roi.get("XQ-2"), null, "không giờ thì ngày để trống, không bịa");
});
test("DA80-AC-5 giờ của lần thu là giờ muộn nhất trong lần ấy: dòng lẻ thu sớm không làm lần mới thua lần cũ", () => {
  const r = chonLanThu("S08", [d08("cu", L2, "XQ-1"), d08("moi", L1, "XQ-1"), d08("moi", L3, "XQ-9")], "product_code");
  assert.deepEqual(gon(r), { dong: [["XQ-1", "moi"], ["XQ-9", "moi"]], roi: [] });
});
test("DA80-AC-5 S10 xét theo loại khối: khối vắng ở lần thu sau không bị coi là căn rời", () => {
  const rows = [d10("a", L1, "XQ-1", 177), d10("a", L1, "XQ-2", 177), d10("a", L1, "XQ-7", 178), d10("b", L2, "XQ-1", 177)];
  assert.deepEqual([...chonLanThu("S10", rows, "unit_number").roi], [["XQ-2", "2026-10-24"]]);
});

// Một dự án S08 thấp tầng: 30 căn so đất khớp S16, rồi các căn cần xét.
const nen = (n = 30) => Array.from({ length: n }, (_, i) => `XN-${100 + i}`);
function duAn({ s08 = [], s10 = [], ma = [], moHo = [], daCo = () => false } = {}) {
  const het = [...nen(), ...ma];
  return { du_an: "x-thu", ma: het.map((m) => ({ ma: m, mo_ho: moHo.includes(m) })), s16: new Map(nen().map((m) => [m, { cao: "LOW_RISE", gt: { lot_size_area: "100", property_type: "house" } }])),
    s08: [...nen().map((m) => d08("b", L2, m, { land_area: 100 })), ...s08], s10, can: new Map(het.map((m) => [m, `u:${m}`])), da_co: daCo };
}
let id = 0;
const songCu = (ma, field, value, rule_id = "ttc-s08") => ({ id: String(++id), subject_key: `u:${ma}`, field, value, rule_id });
const tinhThu = (d, song = [], daCo = new Set()) => { const kq = { ...doiChieu([d]), song, da_co: daCo, lan_thu: [] }; return { kq, kh: keHoach(kq) }; };
const rutCua = (kh) => kh.rut.map((r) => [r.subject_key, r.field, r.ly_do, r.nguyen_nhan ?? null]);

test("DA80-AC-5 căn rời bảng hàng: số cũ sống, đếm theo ngày thấy lần cuối, không có dòng rút", () => {
  const { kq, kh } = tinhThu(duAn({ ma: ["XQ-1", "XQ-2"], s08: [d08("a", L1, "XQ-1", { land_area: 90, base_direction_name: "Đông" }), d08("a", L1, "XQ-2", { land_area: 80 })] }), [songCu("XQ-1", "lot_size_area", "90")]);
  assert.deepEqual([kh.rut, kh.them.map((x) => [x.subject_key, x.value])], [[], [["u:XQ-2", "80"]]]);
  assert.deepEqual(tomTat(kq, kh).giu_da_roi, [{ nguon: "S08", ngay: "2026-10-24", can: 2, o: 2 }]);
  assert.match(inBang(kq, kh), /S08 \| 2026-10-24 \| 2 \| 2/);
  assert.doesNotMatch(inBang(kq, kh) + JSON.stringify(tomTat(kq, kh)), /XQ-|XN-|u:/, "đầu ra có mã căn");
});
test("DA80-AC-5 lý do rút: nguồn sửa số, nguồn bỏ trống, và nguyên nhân của mọi dòng rút khác", () => {
  const cu = (ma) => songCu(ma, "lot_size_area", "90");
  const xet = (o, song = [cu("XQ-1")]) => rutCua(tinhThu(duAn({ ma: ["XQ-1"], ...o }), song).kh);
  const R = (...x) => [["u:XQ-1", "lot_size_area", ...x]];
  const hai = (moi) => [d08("a", L1, "XQ-1", { land_area: 90 }), ...moi];
  assert.deepEqual(xet({ s08: hai([d08("b", L2, "XQ-1", { land_area: 91 })]) }), R("gia-tri-nguon-doi", null));
  assert.deepEqual(xet({ s08: hai([d08("b", L2, "XQ-1", { land_area: 0 })]) }), R("nguon-bo-trong", null));
  assert.deepEqual(xet({ s08: hai([d08("b", L2, "XQ-1", { land_area: 90 }), d08("b", L2, "XQ.1", { land_area: 92 })]) }), R("khong-con-can-cu", "trung-khac-so"));
  assert.deepEqual(xet({ s08: hai([]), moHo: ["XQ-1"] }), R("khong-con-can-cu", "mo-ho"));
  assert.deepEqual(xet({}), R("khong-con-can-cu", "mat-lien-ket"));
  assert.deepEqual(rutCua(tinhThu(duAn({ ma: ["XQ-1"], s08: [d08("b", L2, "XQ-1", { land_area: 90, base_direction_name: "Hướng lạ" })] }), [cu("XQ-1"), songCu("XQ-1", "direction_faces", "east")]).kh),
    [["u:XQ-1", "direction_faces", "khong-con-can-cu", "chu-la"]]);
  assert.deepEqual(xet({ s08: [d08("b", L2, "XQ-1", { project_type: "high_rise", carpet_area: 60 })] }), R("khong-con-can-cu", "cao-thap-doi"));
});
test("DA80-AC-5 nguồn đã bỏ trống mà nguồn kia có số chưa đạt: lý do vẫn là nguồn bỏ trống, không đổ cho nhóm", () => {
  const { kh } = tinhThu(duAn({ ma: ["XQ-1"], s08: [d08("b", L2, "XQ-1", { land_area: null })], s10: [d10("b", L2, "XQ-1", 177, { lot_size_m2: 90, property_sub_type_raw: "Liền kề" })] }), [songCu("XQ-1", "lot_size_area", "90")]);
  assert.deepEqual(rutCua(kh), [["u:XQ-1", "lot_size_area", "nguon-bo-trong", null]]);
});
test("DA80-AC-5 S16 đã có số, nhóm tụt ngưỡng: lý do như DA77", () => {
  const s08 = [d08("b", L2, "XQ-1", { land_area: 90 })];
  const k = "u:XQ-1|lot_size_area";
  assert.deepEqual(rutCua(tinhThu(duAn({ ma: ["XQ-1"], s08, daCo: (u, f) => `${u}|${f}` === k }), [songCu("XQ-1", "lot_size_area", "90")], new Set([k])).kh), [["u:XQ-1", "lot_size_area", "s16-da-co-so", null]]);
  const d = duAn({ ma: ["XQ-1"], s08 });
  for (const x of d.s08.slice(0, 4)) x.land_area = 150;
  assert.deepEqual(rutCua(tinhThu(d, [songCu("XQ-1", "lot_size_area", "90")]).kh), [["u:XQ-1", "lot_size_area", "nhom-khong-dat", null]]);
});

const s10Nen = () => nen().map((m) => d10("b", L2, m, 177, { lot_size_m2: 100, building_area_m2: 200, property_sub_type_raw: "Liền kề" }));
test("DA80-AC-7 S10 thấp tầng nhãn Shophouse, TMDV: không ghi loại nhà, đếm chờ DA12; đất vẫn ghi; Liền kề ra house", () => {
  const { kq, kh } = tinhThu(duAn({ ma: ["XQ-1", "XQ-2", "XQ-3"], s10: [...s10Nen(), ...[["XQ-1", "Shophouse"], ["XQ-2", "TMDV"], ["XQ-3", "Liền kề"]].map(([m, l]) => d10("b", L2, m, 177, { lot_size_m2: 90, property_sub_type_raw: l }))] }));
  const loai = kh.them.filter((x) => x.field === "property_type").map((x) => [x.subject_key, x.value]);
  assert.deepEqual(loai, [["u:XQ-3", "house"]]);
  assert.deepEqual(kh.them.filter((x) => x.field === "lot_size_area").map((x) => x.subject_key), ["u:XQ-1", "u:XQ-2", "u:XQ-3"]);
  assert.deepEqual(tomTat(kq, kh).giu_cho_da12, { co_can: 2, cho_can: 0 });
  assert.match(inBang(kq, kh), /giữ, chờ DA12: có căn 2 · chờ căn 0/);
});
test("DA80-AC-7 ô giữ vẫn vào nhóm so; khối cao tầng nhãn Shophouse ra mặt bằng", () => {
  const d = duAn({ ma: ["XQ-1"], s10: [...s10Nen(), d10("b", L2, "XQ-1", 177, { property_sub_type_raw: "Shophouse" })] });
  d.s16.set("XN-100", { cao: "LOW_RISE", gt: { lot_size_area: "100", property_type: "commercial" } });
  d.s10[0].property_sub_type_raw = "Shophouse";
  const n = tinhThu(d).kq.nhom.find((x) => x.field === "property_type");
  assert.deepEqual([n.n, n.k], [30, 30], "căn nhãn Shophouse mà S16 đã có loại phải vẫn được so");
  const cao = duAn({ ma: ["XQ-1"], s10: [...nen().map((m) => d10("b", L2, m, 178, { property_sub_type_raw: "Shophouse" })), d10("b", L2, "XQ-1", 178, { property_sub_type_raw: "Shophouse" })], s08: [d08("b", L2, "XQ-1", { project_type: "high_rise" })] });
  for (const m of nen()) cao.s16.set(m, { cao: "HIGH_RISE", gt: { property_type: "commercial" } });
  assert.deepEqual(tinhThu(cao).kh.them.filter((x) => x.field === "property_type").map((x) => x.value), ["commercial"]);
});
test("DA80-AC-7 S16 để trống shophouse thấp tầng (DA81): không nguồn nào điền thay, dù nhãn S10 là Liền kề; căn ấy vẫn vào nhóm so", () => {
  const giu = { cao: "LOW_RISE", gt: { lot_size_area: "100" }, giu: { property_type: "commercial" } };
  const d = duAn({ ma: ["XQ-1", "XQ-2"], s10: [...s10Nen(), d10("b", L2, "XQ-1", 177, { property_sub_type_raw: "Liền kề" }), d10("b", L2, "XQ-2", 177, { property_sub_type_raw: "Shophouse" })] });
  d.s16.set("XQ-1", giu).set("XQ-2", giu);
  const { kq, kh } = tinhThu(d);
  assert.deepEqual(kh.them.filter((x) => x.field === "property_type"), [], "ô S16 cố ý để trống bị điền bằng số nguồn khác");
  assert.deepEqual(tomTat(kq, kh).giu_cho_da12, { co_can: 2, cho_can: 0 });
  const n = kq.nhom.find((x) => x.field === "property_type");
  assert.deepEqual([n.n, n.k], [32, 31]);
  d.s16.set("XQ-1", { ...giu, giu: { property_type: null } });
  const kn = tinhThu(d);
  assert.deepEqual([kn.kh.them.filter((x) => x.field === "property_type"), kn.kq.nhom.find((x) => x.field === "property_type").n], [[], 31], "mã không quy ra loại: giữ, không vào mẫu");
});
test("DA80-AC-7 dòng loại nhà S10 đang sống ở ô phải giữ thì không bị rút", () => {
  const d = duAn({ ma: ["XQ-1"], s10: [...s10Nen(), d10("b", L2, "XQ-1", 177, { property_sub_type_raw: "Shophouse" })] });
  assert.deepEqual(tinhThu(d, [songCu("XQ-1", "property_type", "commercial", "ttc-s10")]).kh.rut, []);
});
test("DA80-AC-7 ô phải giữ mà nguồn đã đổi nhãn: số cũ rút, không ghi số mới; nguồn bỏ trống thì rút như thường", () => {
  const voi = (l) => {
    const d = duAn({ ma: ["XQ-1"], s10: [...s10Nen(), d10("b", L2, "XQ-1", 177, { property_sub_type_raw: l })] });
    d.s16.set("XQ-1", { cao: "LOW_RISE", gt: {} });
    return d;
  };
  const { kq, kh } = tinhThu(voi("Shophouse"), [songCu("XQ-1", "property_type", "house", "ttc-s10")]);
  assert.deepEqual([rutCua(kh), kh.them], [[["u:XQ-1", "property_type", "gia-tri-nguon-doi", null]], []]);
  assert.equal(duTinh(kq, kh).mat, 1);
  assert.deepEqual(rutCua(tinhThu(voi(null), [songCu("XQ-1", "property_type", "commercial", "ttc-s10")]).kh), [["u:XQ-1", "property_type", "nguon-bo-trong", null]]);
});
test("DA80-AC-5 hai nguồn cùng đạt mà lệch nhau: rút với nguyên nhân riêng, không đổ cho nhóm", () => {
  const { kh } = tinhThu(duAn({ ma: ["XQ-1"], s08: [d08("b", L2, "XQ-1", { land_area: 90 })], s10: [...s10Nen(), d10("b", L2, "XQ-1", 177, { lot_size_m2: 95, property_sub_type_raw: "Liền kề" })] }), [songCu("XQ-1", "lot_size_area", "90")]);
  assert.deepEqual([rutCua(kh), kh.them.filter((x) => x.field === "lot_size_area")], [[["u:XQ-1", "lot_size_area", "khong-con-can-cu", "hai-nguon-lech"]], []]);
});
test("DA80-AC-6 đối chiếu in số ô dự tính theo dự án và trường: mới, đổi, mất, và ô trả về cho S16", () => {
  const k = "u:XQ-4|lot_size_area";
  const d = duAn({ ma: ["XQ-1", "XQ-2", "XQ-3", "XQ-4"], s08: [d08("b", L2, "XQ-1", { land_area: 90 }), d08("b", L2, "XQ-2", { land_area: 91 }), d08("b", L2, "XQ-3"), d08("b", L2, "XQ-4", { land_area: 90 })], daCo: (u, f) => `${u}|${f}` === k });
  const { kq, kh } = tinhThu(d, ["XQ-2", "XQ-3", "XQ-4"].map((m) => songCu(m, "lot_size_area", "90")), new Set([k]));
  const t = duTinh(kq, kh);
  assert.deepEqual([t.moi, t.doi, t.mat, t.tra_s16], [1, 1, 1, 1]);
});
