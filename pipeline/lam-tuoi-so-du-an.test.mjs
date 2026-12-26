// lam-tuoi-so-du-an.test.mjs — PB41 data-api-du-an-cho-inventory AC-2, AC-3, AC-4: hàm thuần tinhSoDuAn, không DB.
// Chạy: bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh vong-doi | gio-doi | ten-khac
// Mỗi bảng ca viết TRƯỚC kết quả mong đợi; bộ soát trả danh sách lệch nên cùng một fixture soi được cả hàm thật (0 lệch) lẫn bản sao
// bị phá (đúng ca lệch, thông điệp ghim). Bản sao phá nằm ở thư mục tạm, không có cửa thử nào trong mã chạy thật.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, test } from "node:test";

import { PROJECT_KEYS } from "../data-api/src/contract/project.ts";
import { docDoiSo, docTepMa, duAnCuaNut, gomToa, lamTuoiSoDuAn, NHOM_TRUONG, TRAN_ROI, tinhSoDuAn } from "./lam-tuoi-so-du-an.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";

const TEP = fileURLToPath(new URL("./lam-tuoi-so-du-an.mjs", import.meta.url));
const TAM = mkdtempSync(path.join(realpathSync(tmpdir()), "so-du-an-"));
after(() => rmSync(TAM, { recursive: true, force: true }));

/** Bản sao của tệp với một chỗ bị thay; chỗ ấy vắng hay có hơn một lần thì dừng, không cho xanh giả. */
async function moduleBanSaoPha(ten, cu, moi) {
  const goc = readFileSync(TEP, "utf8");
  assert.equal(goc.split(cu).length, 2, `chỗ phá «${ten}» phải có đúng một lần trong mã`);
  const chu = goc.replace(cu, () => moi).replaceAll(/from "\.\/(lib\/[^"]+)"/g, (_, t) => `from ${JSON.stringify(new URL(t, pathToFileURL(TEP)).href)}`);
  const tep = path.join(TAM, `${ten}.mjs`);
  writeFileSync(tep, chu);
  return import(pathToFileURL(tep).href);
}
const banSaoPha = async (...a) => (await moduleBanSaoPha(...a)).tinhSoDuAn;

// Tên nguồn đi qua bộ nạp của kho; giá trị là tên bịa vì tên thật không được nằm trong tệp công khai.
const clientSoNguon = { query: async (sql) => (/to_regclass/.test(sql) ? { rows: [{ bang: true, cot: true }] }
  : { rows: [{ code: "S99", real_name: "nguonbiadat", ids: [], match_whole: false }] }) };
const TEN_NGUON = await docSourceNameEntries(clientSoNguon);

const T0 = new Date("2026-12-21T03:00:00.123Z");
const T1 = new Date("2026-12-21T09:00:00.456Z");
const nut = (id, them = {}) => ({ id, node_type: "project", parent_id: null, name: `Dự án ${id}`, slug: `du-an-${id}`, aliases: [], area_ids: ["k1"], catalog_tier: "mot_loi_khai", nghi: false, ve_nut: null, ...them });
const HO_SO = { ward_area_id: "k1", subzone_count: 0, investor: "Chủ đầu tư A", legal_status: "Lâu dài", project_scale: "1 ha", development_status: "Complete", sales_status: null };
const KHU = new Map([
  ["k1", { name: "Hoàn Kiếm", region_type: "submarket", iso: "VN-HN" }],
  ["k2", { name: "Tân Phú", region_type: "submarket", iso: "VN-SG" }],
  ["m1", { name: "Thành phố Hà Nội", region_type: "market", iso: "VN-HN" }],
]);
const dauVao = (them = {}) => ({ soCu: [], nut: [], hoSo: new Map(), toa: new Map(), khu: KHU, tenNguon: TEN_NGUON, maNguon: new Set(), luc: T0, ...them });
const coHoSo = (...ids) => new Map(ids.map((id) => [id, { ...HO_SO }]));
const dongCua = (kq, id) => kq.dong.find((d) => d.project_node_id === id);

// ── AC-2: vòng đời ──────────────────────────────────────────────────────────────────────────────────────────────────
// 1 = dự án đang xét, 2 = dự án nhận (đã công bố), 3 = dự án chưa từng công bố, 4 = dự án cuối chuỗi (đã công bố).
const NUT_DAU = [nut(1), nut(2), nut(3), nut(4), nut(5)];
const KHAC = [nut(2), nut(3), nut(4), nut(5)];
const CON_LAI = coHoSo(2, 4, 5);
const VONG_DOI = [
  { ca: "a-het-tin", nut: [nut(1), ...KHAC], cho: ["active", null] },
  { ca: "b-thanh-phan-khu", nut: [nut(1, { node_type: "subzone", parent_id: 2 }), ...KHAC], cho: ["merged", 2] },
  { ca: "c-nghi-co-dau-nhan", nut: [nut(1, { nghi: true, ve_nut: 2 }), ...KHAC], cho: ["merged", 2] },
  { ca: "d-nghi", nut: [nut(1, { nghi: true }), ...KHAC], cho: ["retired", null] },
  { ca: "e-mat-nut", nut: KHAC, cho: ["retired", null] },
  { ca: "f-dau-nhan-chua-cong-bo", nut: [nut(1, { nghi: true, ve_nut: 3 }), ...KHAC], cho: ["retired", null] },
  { ca: "g-gop-tiep", nut: [nut(1, { nghi: true, ve_nut: 2 }), nut(2, { nghi: true, ve_nut: 4 }), nut(3), nut(4), nut(5)], hoSo: coHoSo(4, 5), cho: ["merged", 4], kem: [2, "merged", 4] },
  { ca: "h-song-lai", truoc: [nut(1, { nghi: true }), ...KHAC], nut: [nut(1), ...KHAC], cho: ["active", null] },
  // Dự án con nghỉ mà không ai ghi đầu nhận: cha không phải nơi nhận, khác dự án đã thành phân khu (ca b).
  { ca: "j-con-nghi-khong-dau-nhan", nut: [nut(1, { nghi: true, parent_id: 2 }), ...KHAC], cho: ["retired", null] },
  { ca: "i-chuoi-vong", nut: [nut(1, { nghi: true, ve_nut: 5 }), nut(2), nut(3), nut(4), nut(5, { nghi: true, ve_nut: 1 })], hoSo: coHoSo(2, 4), cho: ["retired", null], kem: [5, "retired", null] },
];

/** Chạy trọn bảng ca bằng một bản của hàm; trả danh sách lệch và số phép so. */
function soatVongDoi(ham) {
  const lech = [];
  let phep = 0;
  const so = (ca, ten, cho, co) => { phep++; if (co !== cho) lech.push(`${ca}: chờ ${cho}, có ${co} (${ten})`); };
  for (const x of VONG_DOI) {
    let so1 = ham(dauVao({ nut: NUT_DAU, hoSo: coHoSo(1, 2, 4, 5) })).dong;
    if (x.truoc) {
      so1 = ham(dauVao({ soCu: so1, nut: x.truoc, hoSo: CON_LAI, luc: T0 })).dong;
      assert.equal(so1.find((d) => d.project_node_id === 1).status, "retired", "ca h: lượt trước phải ngừng dự án 1");
    }
    const kq = ham(dauVao({ soCu: so1, nut: x.nut, hoSo: x.hoSo ?? CON_LAI, luc: T1 }));
    const d = dongCua(kq, 1);
    so(x.ca, "status", x.cho[0], d?.status);
    so(x.ca, "merged_into", x.cho[1], d?.merged_into);
    so(x.ca, "số dòng sổ", so1.length, kq.dong.length);
    if (x.kem) assert.deepEqual([dongCua(kq, x.kem[0]).status, dongCua(kq, x.kem[0]).merged_into], x.kem.slice(1), `${x.ca}: dự án ${x.kem[0]}`);
    for (const r of kq.dong.filter((r) => r.merged_into !== null)) {
      if (dongCua(kq, r.merged_into)?.status !== "active") lech.push(`${x.ca}: merged_into không trỏ dòng active`);
    }
  }
  return { lech, phep };
}

test("PB41-vong-doi/bang-ca: mười ca đúng trạng thái, dự án nhận và còn dòng", () => {
  const { lech, phep } = soatVongDoi(tinhSoDuAn);
  assert.deepEqual(lech, []);
  assert.equal(phep, 30, "10 ca × 3 phép so");
});

test("PB41-vong-doi/chieu-do: bản sao coi vắng tập công bố là ngừng → đúng ca a-het-tin đỏ", async () => {
  const pha = await banSaoPha("vang-la-retired", "if (laDuAnSong(theoMa.get(id)))", "if (laDuAnSong(theoMa.get(id)) && datDieuKien.has(id))");
  assert.ok(soatVongDoi(pha).lech.some((l) => l.startsWith("a-het-tin: chờ active")), "bản sao phá mà ca a-het-tin vẫn xanh");
});

test("PB41-vong-doi/khong-cong-bo: dự án không hồ sơ, không toà thì không vào sổ; có toà thì vào", () => {
  const kq = tinhSoDuAn(dauVao({ nut: [nut(1), nut(2), nut(3)], hoSo: coHoSo(1), toa: new Map([[2, { building_count: 3, unit_count: 40, iso: ["VN-SG"] }]]) }));
  assert.deepEqual(kq.dong.map((d) => d.project_node_id), [1, 2]);
  assert.deepEqual([dongCua(kq, 2).building_count, dongCua(kq, 2).unit_count, dongCua(kq, 2).iso_region], [3, 40, "VN-SG"]);
  assert.deepEqual([dongCua(kq, 1).building_count, dongCua(kq, 1).unit_count, dongCua(kq, 1).iso_region, dongCua(kq, 1).city], [0, 0, "VN-HN", "Hoàn Kiếm"]);
});

test("PB41-vong-doi/them-ma: mã đã giao ra vào sổ dù không đạt điều kiện; mã không còn nút thì ném lỗi nêu số", () => {
  const kq = tinhSoDuAn(dauVao({ nut: [nut(1), nut(3)], hoSo: coHoSo(1), themMa: [3] }));
  assert.deepEqual([dongCua(kq, 3)?.status, kq.dong.length], ["active", 2]);
  assert.throws(() => tinhSoDuAn(dauVao({ nut: [nut(1)], hoSo: coHoSo(1), themMa: [77, 78] })), /2 mã.*không còn nút/);
});

test("PB41-vong-doi/het-ho-so: hết hồ sơ vì hết tin thì giữ thông tin dự án, chỉ bỏ tình trạng bán", () => {
  const co = new Map([[1, { ...HO_SO, subzone_count: 4, sales_status: "OnSale" }]]);
  const hai = nut(1, { area_ids: ["k1", "k2"] });
  const so1 = tinhSoDuAn(dauVao({ nut: [hai], hoSo: co })).dong;
  const d = dongCua(tinhSoDuAn(dauVao({ soCu: so1, nut: [hai], luc: T1 })), 1);
  assert.deepEqual([d.investor, d.legal_status, d.project_scale, d.development_status, d.subzone_count, d.city, d.sales_status],
    ["Chủ đầu tư A", "Lâu dài", "1 ha", "Complete", 4, "Hoàn Kiếm", null]);
});

test("PB41-vong-doi/tinh: nhiều tỉnh thì null, toà thắng khu", () => {
  const kq = tinhSoDuAn(dauVao({
    nut: [nut(1, { area_ids: ["k1", "k2"] }), nut(2)], hoSo: coHoSo(1, 2),
    toa: new Map([[2, { building_count: 2, unit_count: 0, iso: ["VN-HN", "VN-SG"] }]]),
  }));
  assert.deepEqual([dongCua(kq, 1).iso_region, dongCua(kq, 2).iso_region], [null, null]);
});

test("PB41-vong-doi/phanh: quá 20 dự án rời active hay 0 nút dự án thì không ghi", () => {
  const n = 30;
  const tatCa = Array.from({ length: n }, (_, i) => nut(100 + i));
  const hoSo = coHoSo(...tatCa.map((x) => x.id));
  const soCu = tinhSoDuAn(dauVao({ nut: tatCa, hoSo })).dong;
  const roi = (k, them = {}) => tinhSoDuAn(dauVao({ soCu, nut: tatCa.map((x, i) => (i < k ? { ...x, nghi: true } : x)), hoSo, luc: T1, ...them }));
  assert.equal(TRAN_ROI, 20);
  const p21 = roi(21);
  assert.deepEqual([p21.phanh, p21.roi, p21.doi], ["phanh: 21", 21, []]);
  assert.deepEqual(p21.dong, soCu, "phanh mà sổ đổi");
  const p20 = roi(20);
  assert.deepEqual([p20.phanh, p20.roi, p20.doi.length], [null, 20, 20]);
  assert.deepEqual([roi(21, { choPhepRoi: 21 }).phanh, roi(21, { choPhepRoi: 21 }).doi.length], [null, 21]);
  assert.equal(roi(21, { choPhepRoi: 20 }).phanh, "phanh: 21");
  assert.equal(roi(22, { choPhepRoi: 21 }).phanh, "phanh: 22");
  const rong = tinhSoDuAn(dauVao({ soCu, nut: [], luc: T1 }));
  assert.deepEqual([rong.phanh, rong.doi, rong.dong], ["phanh: 0 nút dự án", [], soCu]);
});

// ── AC-3: giờ đổi ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Khoá của hợp đồng chưa thuộc nhóm nào. */
const khoaLac = (khoa) => {
  const biet = new Set([...Object.keys(NHOM_TRUONG.tinh), ...NHOM_TRUONG.khongTinh, ...NHOM_TRUONG.ngoai]);
  return khoa.filter((k) => !biet.has(k)).map((k) => `khoá chưa xếp nhóm: ${k}`);
};

// Nền: A=1, B=2, C=4 đang dùng, D=5 đã gộp vào B. Mỗi khoá tính vào giờ: một cách đổi đúng nguồn của nó.
const nen = () => ({ nut: [nut(1, { aliases: ["ten khac"] }), nut(2), nut(4), nut(5, { nghi: true, ve_nut: 2 })], hoSo: coHoSo(1, 2, 4), toa: new Map([[1, { building_count: 1, unit_count: 10, iso: ["VN-HN"] }]]) });
const doiNut = (them, id = 1) => (v) => { Object.assign(v.nut.find((x) => x.id === id), them); };
const doiHoSo = (them) => (v) => { v.hoSo.set(1, { ...v.hoSo.get(1), ...them }); };
const doiToa = (them) => (v) => { v.toa.set(1, { ...v.toa.get(1), ...them }); };
const CACH_DOI = {
  subdivisionName: doiNut({ name: "Tên mới hẳn" }), slug: doiNut({ slug: "slug-moi" }), alternateNames: doiNut({ aliases: ["ten khac", "ten khac nua"] }),
  stateOrProvince: doiToa({ iso: ["VN-SG"] }), city: doiHoSo({ ward_area_id: "k2" }), buildingCount: doiToa({ building_count: 2 }),
  subzoneCount: doiHoSo({ subzone_count: 3 }), unitCount: doiToa({ unit_count: 11 }), builderName: doiHoSo({ investor: "Chủ B" }),
  legalStatus: doiHoSo({ legal_status: "50 năm" }), projectScale: doiHoSo({ project_scale: "2 ha" }), developmentStatus: doiHoSo({ development_status: null }),
  salesStatus: doiHoSo({ sales_status: "OnSale" }), catalogTier: doiNut({ catalog_tier: "xac_minh" }), status: doiNut({ nghi: true }), mergedInto: doiNut({ ve_nut: 4 }, 5),
};

test("PB41-gio-doi/tung-khoa: đổi một trường thì đúng dòng ấy nhận giờ mới, dòng khác giữ giờ", () => {
  assert.deepEqual(khoaLac(PROJECT_KEYS.map((k) => k.key)), []);
  const canh = PROJECT_KEYS.map((k) => k.key).filter((k) => k in NHOM_TRUONG.tinh);
  assert.equal(canh.length, 16);
  const dau = nen();
  const soGoc = tinhSoDuAn(dauVao({ nut: [...dau.nut.slice(0, 3), nut(5)], hoSo: coHoSo(1, 2, 4, 5), toa: dau.toa })).dong;
  const soCu = tinhSoDuAn(dauVao({ soCu: soGoc, ...nen() })).dong;
  assert.deepEqual([soCu.find((d) => d.project_node_id === 5).status, soCu.find((d) => d.project_node_id === 5).merged_into], ["merged", 2]);
  for (const khoa of canh) {
    const v = nen();
    CACH_DOI[khoa](v);
    const kq = tinhSoDuAn(dauVao({ soCu, ...v, luc: T1 }));
    const cho = khoa === "mergedInto" ? 5 : 1;
    assert.deepEqual(kq.doi, [cho], `${khoa}: dòng đổi`);
    const cot = NHOM_TRUONG.tinh[khoa];
    assert.notDeepEqual(dongCua(kq, cho)[cot], soCu.find((d) => d.project_node_id === cho)[cot], `${khoa}: cột ${cot} không đổi`);
    for (const d of kq.dong) {
      const cu = soCu.find((x) => x.project_node_id === d.project_node_id);
      if (d.project_node_id === cho) assert.equal(d.modified_at.toISOString(), T1.toISOString(), `${khoa}: giờ mới`);
      else assert.deepEqual(d, cu, `${khoa}: dòng ${d.project_node_id} không được đổi`);
    }
  }
});

test("PB41-gio-doi/khong-doi: đầu vào y hệt, thêm mã đã có → không dòng nào đổi", () => {
  const soCu = tinhSoDuAn(dauVao(nen())).dong;
  assert.equal(soCu.length, 3, "nền phải có dòng");
  const kq = tinhSoDuAn(dauVao({ soCu, ...nen(), themMa: [1], luc: T1 }));
  assert.deepEqual([kq.doi, kq.dong], [[], soCu]);
});

test("PB41-gio-doi/gia-khong-tinh: sáu trường giá, quỹ căn không nằm trong sổ, đổi chúng thì giờ giữ nguyên", () => {
  assert.deepEqual([...NHOM_TRUONG.khongTinh].sort(), ["builderPriceAsOf", "builderPriceMaxVnd", "builderPriceMinVnd", "inventoryAsOf", "inventoryAvailable", "inventoryTotal"]);
  const soCu = tinhSoDuAn(dauVao(nen())).dong;
  const v = nen();
  v.hoSo.set(1, { ...v.hoSo.get(1), cdt_price_min_vnd: 1, cdt_price_max_vnd: 2, cdt_price_as_of: "2026-12-21", inventory_total: 3, inventory_available: 4, inventory_as_of: "2026-12-21" });
  assert.deepEqual(tinhSoDuAn(dauVao({ soCu, ...v, luc: T1 })).doi, []);
});

test("PB41-gio-doi/dong-ho-lui: đồng hồ lùi một giờ, giờ mới vẫn lớn hơn mọi giờ cũ", () => {
  const soCu = tinhSoDuAn(dauVao({ ...nen(), luc: T1 })).dong;
  const v = nen();
  CACH_DOI.slug(v);
  const kq = tinhSoDuAn(dauVao({ soCu, ...v, luc: new Date(T1.getTime() - 3600_000) }));
  assert.equal(dongCua(kq, 1).modified_at.getTime(), T1.getTime() + 1);
});

test("PB41-gio-doi/chieu-do: thêm khoá lạ vào hợp đồng → gọi đúng tên khoá chưa xếp nhóm", () => {
  assert.deepEqual(khoaLac([...PROJECT_KEYS.map((k) => k.key), "khoaLaThu"]), ["khoá chưa xếp nhóm: khoaLaThu"]);
});

// ── AC-4: tên khác ──────────────────────────────────────────────────────────────────────────────────────────────────
const SUNRISE = (aliases) => dauVao({
  nut: [nut(1, { name: "Sunrise City", aliases }), nut(2, { name: "Đảo Sen", aliases: ["dao sen xanh"] })], hoSo: coHoSo(1, 2), maNguon: new Set(["P-9001"]),
});
const SAU_LOAI = [
  { ca: "trung-ten-chinh", ten: "sunrise  city", giu: false }, { ca: "ten-khu", ten: "tan phu", giu: false },
  { ca: "du-an-khac", ten: "DAO SEN XANH", giu: false }, { ca: "ten-nguon", ten: "nguonbiadat sunrise", giu: false },
  { ca: "ma-nguon", ten: " p-9001 ", giu: false }, { ca: "thuong", ten: "srs", giu: true },
];
const soatTenKhac = (ham) => SAU_LOAI.flatMap(({ ca, ten, giu }) =>
  (dongCua(ham(SUNRISE([ten])), 1).alternate_names.length > 0) === giu ? [] : [`${ca}: chờ ${giu ? "giữ" : "bỏ"}`]);

test("PB41-ten-khac/sau-loai: chỉ bí danh thường được giữ", () => {
  assert.ok(TEN_NGUON.length > 0, "bộ nạp tên nguồn trả rỗng thì ca ten-nguon xanh giả");
  assert.deepEqual(soatTenKhac(tinhSoDuAn), []);
  assert.deepEqual(dongCua(tinhSoDuAn(SUNRISE(SAU_LOAI.map((x) => x.ten))), 1).alternate_names, ["srs"]);
  assert.deepEqual(dongCua(tinhSoDuAn(SUNRISE(["ha noi", "thanh pho ha noi", "tp ha noi"])), 1).alternate_names, ["tp ha noi"], "tên tỉnh có hay không có chữ «Thành phố»");
});

test("PB41-ten-khac/chieu-do: tắt bộ lọc tên khu → đúng ca ten-khu đỏ", async () => {
  assert.deepEqual(soatTenKhac(await banSaoPha("khong-loc-khu", "|| tenKhu.has(g)", "")), ["ten-khu: chờ bỏ"]);
});

test("PB41-ten-khac/doi-ten: tên cũ vào danh sách, đổi lại thì rời danh sách", () => {
  const luot = (soCu, name) => tinhSoDuAn(dauVao({ soCu, nut: [nut(1, { name })], hoSo: coHoSo(1), luc: T1 })).dong;
  const s1 = luot([], "Sunrise City");
  const s2 = luot(s1, "Bình Minh City");
  assert.deepEqual(s2[0].alternate_names, ["Sunrise City"]);
  assert.deepEqual(luot(s2, "Sunrise City")[0].alternate_names, ["Bình Minh City"]);
});

test("PB41-ten-khac/ten-cu-co-dau: đã có bí danh không dấu của tên cũ thì vẫn hiện tên cũ đủ dấu", () => {
  const luot = (soCu, name) => tinhSoDuAn(dauVao({ soCu, nut: [nut(1, { name, aliases: ["dao sen"] })], hoSo: coHoSo(1), luc: T1 })).dong;
  assert.deepEqual(luot(luot([], "Đảo Sen"), "Bình Minh City")[0].alternate_names, ["Đảo Sen"]);
});

test("PB41-ten-khac/ma-nguon-den-sau: dự án đã gộp hay ngừng vẫn bỏ tên khác vừa trùng mã nguồn mới hoặc tên nguồn, giữ tên lành", () => {
  const vao = (them) => dauVao({ nut: [nut(1, { aliases: ["ocp1", "srs"] }), nut(2)], hoSo: coHoSo(1, 2), ...them });
  const s1 = tinhSoDuAn(vao()).dong;
  assert.deepEqual(s1[0].alternate_names, ["ocp1", "srs"], "tiền đề: lúc đầu là tên lành");
  for (const [cho, nghi] of [["merged", { nghi: true, ve_nut: 2 }], ["retired", { nghi: true }]]) {
    const v = { nut: [nut(1, { aliases: ["ocp1", "srs"], ...nghi }), nut(2)] };
    const s2 = tinhSoDuAn(vao({ soCu: s1, ...v, luc: T1 })).dong;
    assert.deepEqual([s2[0].status, s2[0].alternate_names], [cho, ["ocp1", "srs"]]);
    const kq = tinhSoDuAn(vao({ soCu: s2, ...v, maNguon: new Set(["OCP1"]), luc: new Date(T1.getTime() + 1000) }));
    assert.deepEqual([kq.dong[0].alternate_names, kq.doi], [["srs"], [1]], cho);
  }
});

test("PB41-ten-khac/hoa-thuong-dau: đổi hoa thường không sinh tên cũ; hai bí danh chỉ khác dấu còn một", () => {
  const luot = (soCu, name, aliases = []) => tinhSoDuAn(dauVao({ soCu, nut: [nut(1, { name, aliases })], hoSo: coHoSo(1), luc: T1 })).dong;
  assert.deepEqual(luot(luot([], "Sunrise City"), "SUNRISE CITY")[0].alternate_names, []);
  assert.equal(luot([], "Sunrise City", ["Đảo Sen", "dao sen"])[0].alternate_names.length, 1);
});

test("PB41-doi-so/doc: đủ cờ, thiếu cờ, cờ lạ, số sai", () => {
  assert.deepEqual(docDoiSo(["--neu-cu", "21600"]), { neuCuGiay: 21600, tepMa: [], choPhepRoi: null });
  assert.deepEqual(docDoiSo(["--neu-cu", "0", "--them-ma", "a.json", "--them-ma", "b.json", "--cho-phep-roi", "21"]),
    { neuCuGiay: 0, tepMa: ["a.json", "b.json"], choPhepRoi: 21 });
  for (const sai of [[], ["--neu-cu"], ["--neu-cu", "-1"], ["--neu-cu", "0", "--them-ma"], ["--neu-cu", "0", "--them-ma", "--cho-phep-roi"],
    ["--neu-cu", "0", "--cho-phep-roi", "x"], ["--neu-cu", "0", "--la"], ["--neu-cu", "0", "du-thua"]]) assert.equal(docDoiSo(sai), null, sai.join(" "));
});

test("PB41-doi-so/tep-ma: mảng số nguyên dương, gộp nhiều tệp, bỏ trùng; sai khuôn thì ném", () => {
  const thu = mkdtempSync(path.join(tmpdir(), "pb41-ma-"));
  try {
    const tep = (ten, chu) => { const p = path.join(thu, ten); writeFileSync(p, chu); return p; };
    assert.deepEqual(docTepMa([tep("a", "[3, 1]"), tep("b", "[1, 7]")]), [3, 1, 7]);
    for (const [i, chu] of ['["1"]', "[1.5]", "[0]", "{}", "khong-phai-json"].entries()) {
      assert.throws(() => docTepMa([tep(`s${i}`, chu)]), /mảng JSON các số nguyên/, chu);
    }
  } finally { rmSync(thu, { recursive: true, force: true }); }
});

// ── AC-5 (E8): bước làm tươi trong tác vụ đồng bộ — chạy NGUYÊN scripts/cloud-sync.sh ở cây tạm, `node` giả ghi nhãn bước, không DB ───────
const REPO = path.dirname(path.dirname(TEP));
const TAC_VU = "scripts/cloud-sync.sh";
const NODE_GIA = `#!/bin/bash
step=node
for a in "$@"; do case "$a" in *.mjs|*.js) step="$(basename "$a")"; step="\${step%.*}"; break;; esac; done
echo "$step" >> "$CALLS"
[ "$step" = "\${HONG:-}" ] && exit 1
exit 0
`;
function chayTacVu(hong, sua = (x) => x) {
  const goc = mkdtempSync(path.join(TAM, "tac-vu-"));
  for (const d of ["scripts/lib", ".bin", ".home", "pipeline/logs"]) mkdirSync(path.join(goc, d), { recursive: true });
  writeFileSync(path.join(goc, TAC_VU), sua(readFileSync(path.join(REPO, TAC_VU), "utf8")));
  copyFileSync(path.join(REPO, "scripts/lib/job-step.sh"), path.join(goc, "scripts/lib/job-step.sh"));
  writeFileSync(path.join(goc, ".bin/node"), NODE_GIA, { mode: 0o755 });
  const calls = path.join(goc, ".calls");
  writeFileSync(calls, "");
  const r = spawnSync("/bin/bash", [path.join(goc, TAC_VU)], { cwd: goc, encoding: "utf8",
    env: { PATH: `${path.join(goc, ".bin")}:/usr/bin:/bin`, HOME: path.join(goc, ".home"), CALLS: calls, HONG: hong } });
  return { ma: r.status, stderr: r.stderr, buoc: readFileSync(calls, "utf8").split("\n").filter(Boolean) };
}
const CANH_BAO = "JOB WARN [cloud-sync] bước lam-tuoi-so-du-an mã 1";

test("PB41-tac-vu/lam-tuoi-hong: tác vụ vẫn thoát 0, đúng một dòng JOB WARN, bước sau vẫn chạy", () => {
  const r = chayTacVu("lam-tuoi-so-du-an");
  assert.equal(r.ma, 0, r.stderr);
  assert.equal(r.stderr.split("\n").filter((l) => l === CANH_BAO).length, 1, r.stderr);
  assert.ok(r.buoc.includes("push-ops-facts"));
});

test("PB41-tac-vu/sync-hong: đối chứng — sync hỏng thì tác vụ thoát 1, bước làm tươi vẫn được gọi", () => {
  const r = chayTacVu("sync-cloud");
  assert.equal(r.ma, 1);
  assert.ok(r.buoc.includes("lam-tuoi-so-du-an"));
});

test("PB41-tac-vu/thu-tu: ngay sau lam-tuoi-ban-chieu, sau sync-cloud, trước lối thoát của lượt chỉ sync, ngưỡng 21600", () => {
  const { buoc } = chayTacVu("");
  assert.deepEqual(buoc.slice(buoc.indexOf("sync-cloud"), buoc.indexOf("sync-cloud") + 3), ["sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an"]);
  const dong = readFileSync(path.join(REPO, TAC_VU), "utf8").split("\n");
  const i = dong.findIndex((l) => l.includes("lam-tuoi-so-du-an.mjs"));
  assert.ok(dong[i].includes("${CLOUD_SYNC_SO_DU_AN_TUOI_GIAY:-21600}") && !dong[i].includes("job_run"), dong[i]);
  assert.ok(dong.findIndex((l) => /^if \[ "\$phu" = 0 \]; then exit/.test(l)) > i);
});

test("PB41-tac-vu/do-job-run: bản chép gọi qua job_run thì làm tươi hỏng kéo tác vụ thoát 1", () => {
  const cu = 'node "$ROOT/pipeline/lam-tuoi-so-du-an.mjs"';
  const r = chayTacVu("lam-tuoi-so-du-an", (s) => { assert.equal(s.split(cu).length, 2); return s.replace(cu, () => `job_run cloud-sync lam-tuoi-so-du-an ${cu}`); });
  assert.equal(r.ma, 1);
});

test("PB41-tac-vu/con-non: sổ còn non thì in đúng một dòng, không mở giao dịch, không ghi", async () => {
  const cau = [];
  const client = { query: async (sql) => { cau.push(sql); return { rows: [/to_regclass/.test(sql) ? { co: true } : { tuoi: 3600 }] }; } };
  const dong = [];
  assert.deepEqual(await lamTuoiSoDuAn({ client, neuCuGiay: 21600, log: (x) => dong.push(x) }), { ket: "con-non" });
  assert.deepEqual(dong, ["lam-tuoi-so-du-an: còn non (1.0 giờ < 6.0 giờ)"]);
  assert.ok(cau.every((x) => /^SELECT/.test(x)), cau.join(" | "));
});

// ── PB42 (du-an-cho-toa-treo-sau): dự án gần toà nhất ────────────────────────────────────────────────────────────────────────
// Chạy: bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh luat | so | doi
// Cây: 1 ← 11 (phân khu) ← 12 (cụm) · 1 ← 13 (nút building) · 1 ← 2 (dự án con) · 3 ← mười phân khu nối nhau · 4 ← mười một phân khu ·
// 20 (phân khu không cha) · 21 ⇄ 22 (vòng).
const pk = (id, cha) => nut(id, { node_type: "subzone", parent_id: cha });
const day = (dau, n, dinh) => Array.from({ length: n }, (_, i) => pk(dau + i, i === 0 ? dinh : dau + i - 1));
const CAY = [nut(1), nut(2, { parent_id: 1 }), nut(3), nut(4), pk(11, 1), pk(12, 11), nut(13, { node_type: "building", parent_id: 1 }),
  pk(20, null), pk(21, 22), pk(22, 21), ...day(31, 10, 3), ...day(51, 11, 4)];
/** Hình dạng đường leo → [nút vùng của toà, dự án chờ]. Viết trước khi chạy. */
const HINH = [
  ["project", 1, 1],
  ["subzone>project", 11, 1],
  ["subzone>subzone>project", 12, 1],
  ["building>project", 13, 1],
  ["project con>project cha", 2, 2],
  ["dự án ở đúng bước 10", 40, 3],
  ["hết nút", 20, null],
  ["vòng", 21, null],
  ["quá 10 bước", 61, null],
];
const soatHinh = (ham) => {
  const theoMa = new Map(CAY.map((n) => [n.id, n]));
  return HINH.flatMap(([ca, n, cho]) => {
    const co = ham(n, theoMa);
    return co === cho ? [] : [`${ca}: chờ ${cho === null ? "không dự án" : `dự án ${cho}`}, có ${co}`];
  });
};
// Luật cũ (DN4): chỉ nhận toà treo ở dự án hoặc ở phân khu con trực tiếp.
const LUAT_CU = ["if (n.node_type === \"project\") return n.id;",
  "if (n.node_type === \"project\" && (buoc === 0 || (buoc === 1 && theoMa.get(id).node_type === \"subzone\"))) return n.id;"];

for (const [ca, n, cho] of HINH) {
  test(`PB42-luat/${ca}: ${cho === null ? "không có dự án" : `dự án ${cho}`}`, { timeout: 1000 }, () => {
    assert.equal(duAnCuaNut(n, new Map(CAY.map((x) => [x.id, x]))), cho, `${ca}: chờ dự án ${cho}`);
  });
}

test("PB42-luat/chieu-do: bản sao theo luật hai cấp đỏ ở ca cụm và ca nút building", async () => {
  assert.deepEqual(soatHinh(duAnCuaNut), []);
  const { duAnCuaNut: cu } = await moduleBanSaoPha("pb42-hai-cap", ...LUAT_CU);
  assert.deepEqual(soatHinh(cu), ["subzone>subzone>project: chờ dự án 1, có null", "building>project: chờ dự án 1, có null",
    "dự án ở đúng bước 10: chờ dự án 3, có null"]);
});

// Mỗi hình dạng một toà; số căn mỗi toà khác nhau để cộng nhầm là lộ.
const TOA_THO = HINH.map(([ca, n], i) => ({ building_key: `bld_${i}`, nut: n, iso: "VN-HN", can: 10 ** i, ca }));
/** Số chờ của từng dự án, tính tay: dự án 1 = bốn toà đầu, dự án 2 = toà thứ năm, dự án 3 = toà thứ sáu, dự án 4 = không toà nào. */
const CHO_SO = [[1, 4, 1111], [2, 1, 10_000], [3, 1, 100_000], [4, 0, 0]];
const soTheo = (gom, them = {}) => tinhSoDuAn(dauVao({ nut: CAY, hoSo: coHoSo(1, 2, 3, 4), toa: gom(TOA_THO, CAY), ...them }));
const lechSo = (kq) => CHO_SO.flatMap(([id, toa, can]) => {
  const d = dongCua(kq, id);
  return d.building_count === toa && d.unit_count === can ? [] : [`dự án ${id}: chờ ${toa} toà ${can} căn, có ${d.building_count} toà ${d.unit_count} căn`];
});

test("PB42-so/dem: số toà, số căn của mỗi dự án bằng số tính tay", () => {
  assert.deepEqual(lechSo(soTheo(gomToa)), []);
});

test("PB42-so/cha-con: dự án cha không cộng toà của dự án con", () => {
  const boCon = soTheo((t, n) => gomToa(t.filter((x) => x.nut !== 2), n));
  assert.deepEqual([dongCua(boCon, 1).building_count, dongCua(boCon, 1).unit_count], [4, 1111], "bỏ toà của dự án con mà số của dự án cha đổi");
  assert.equal(dongCua(boCon, 2).building_count, 0);
});

test("PB42-so/khong-du-an: toà không leo tới dự án không vào dòng nào", () => {
  const gom = gomToa(TOA_THO, CAY);
  assert.deepEqual([...gom.keys()].sort(), [1, 2, 3]);
  assert.equal([...gom.values()].reduce((s, d) => s + d.building_count, 0), TOA_THO.length - 3, "ba toà không có dự án");
});

test("PB42-so/chieu-do: gom theo luật hai cấp thì dự án có toà treo sâu thiếu số", async () => {
  const { gomToa: cu } = await moduleBanSaoPha("pb42-gom-hai-cap", ...LUAT_CU);
  assert.deepEqual(lechSo(soTheo(cu)), ["dự án 1: chờ 4 toà 1111 căn, có 2 toà 11 căn", "dự án 3: chờ 1 toà 100000 căn, có 0 toà 0 căn"]);
});

/** Từ sổ của luật cũ sang luật mới: mã dòng đổi và cột đổi của từng dòng. */
async function doiLuat(toaMoi) {
  const { gomToa: cu } = await moduleBanSaoPha("pb42-doi-hai-cap", ...LUAT_CU);
  const truoc = soTheo(cu).dong;
  const kq = soTheo((_, n) => gomToa(toaMoi, n), { soCu: truoc, luc: T1 });
  const cot = kq.dong.flatMap((d, i) => Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(truoc[i][k])).map((k) => `${d.project_node_id}.${k}`));
  return { doi: kq.doi, cot };
}

test("PB42-doi/chi-toa-treo-sau: chỉ dự án có toà treo sâu đổi, chỉ hai số đếm và giờ", async () => {
  const { doi, cot } = await doiLuat(TOA_THO);
  assert.deepEqual(doi, [1, 3]);
  assert.deepEqual(cot.sort(), [1, 3].flatMap((id) => [`${id}.building_count`, `${id}.modified_at`, `${id}.unit_count`]));
});

test("PB42-doi/chieu-do: thêm một toà treo thẳng vào dự án khác thì tập dòng đổi gọi tên dự án ấy", async () => {
  const { doi } = await doiLuat([...TOA_THO, { building_key: "bld_x", nut: 2, iso: "VN-HN", can: 1 }]);
  assert.deepEqual(doi, [1, 2, 3], "dự án 2 phải lộ ra trong tập đổi");
});

// ── DA83 phan-khu-thay-cum AC-4 (E3): subzone_count là số phân khu trả ra, không phải số nút subzone ─────────────────────────────
// Chạy: bash _acceptance/phan-khu-thay-cum/rang/chay.sh so
// 1: hồ sơ ghi 5, còn hai tên (Sapphire, Ngọc Trai) sau khi bỏ cụm S1, loại hàng TMDV, nút nghỉ · 2: không hồ sơ, một tên · 3: hồ sơ ghi 0,
// không nút phân khu · 4: không hồ sơ, không nút phân khu · 5: hồ sơ ghi 3, luật bỏ hết nút · 6: dự án đã nghỉ, sổ cũ ghi 4.
const khu83 = (id, cha, ten, them = {}) => nut(id, { node_type: "subzone", parent_id: cha, name: ten, ...them });
const NUT83 = [nut(1), nut(2), nut(3), nut(4), nut(5), nut(6),
  khu83(101, 1, "Sapphire"), khu83(102, 101, "S1"), khu83(103, 1, "TMDV"), khu83(104, 1, "Khu Cũ", { nghi: true }), khu83(105, 1, "Ngọc Trai"),
  khu83(201, 2, "Sao Biển"), khu83(501, 5, "S2"), khu83(502, 5, "Parking zone"), khu83(601, 6, "San Hô")];
const HO_SO83 = new Map([[1, 5], [3, 0], [5, 3], [6, 4]].map(([id, n]) => [id, { ...HO_SO, subzone_count: n }]));
const TOA83 = new Map([[2, { building_count: 1, unit_count: 1, iso: ["VN-HN"] }], [4, { building_count: 1, unit_count: 1, iso: ["VN-HN"] }]]);
const vao83 = (them = {}) => dauVao({ nut: NUT83, hoSo: HO_SO83, toa: TOA83, ...them });
/** Sổ tính bằng số cũ (số của hồ sơ, không hồ sơ thì rỗng), đi qua chính tinhSoDuAn với danh bạ bỏ hết nút phân khu. */
const SO_CU83 = tinhSoDuAn(vao83({ nut: NUT83.filter((n) => n.node_type === "project") })).dong;
const SAU83 = (ham = tinhSoDuAn) => ham(vao83({ soCu: SO_CU83, nut: NUT83.map((n) => (n.id === 6 ? { ...n, nghi: true } : n)), luc: T1 }));
/** Số chờ của từng dự án, viết tay. */
const CHO83 = [[1, 2], [2, 1], [3, 0], [4, null], [5, 0], [6, 4]];
const lech83 = (kq) => CHO83.flatMap(([id, cho]) => {
  const co = dongCua(kq, id).subzone_count;
  return co === cho ? [] : [`dự án ${id}: có ${co}, chờ ${cho}`];
});

test("DA83-so/tien-de: sổ cũ mang số của hồ sơ, không hồ sơ thì rỗng", () => {
  assert.deepEqual(SO_CU83.map((d) => d.subzone_count), [5, null, 0, null, 3, 4]);
});

test("DA83-so/co-phan-khu: số phân khu có tên thắng số của hồ sơ; không hồ sơ vẫn ra số đếm; luật bỏ hết thì là 0", () => {
  const kq = SAU83();
  assert.deepEqual([1, 2, 5].map((id) => dongCua(kq, id).subzone_count), [2, 1, 0]);
});

test("DA83-so/khong-phan-khu: không nút phân khu thì 0 giữ 0, rỗng giữ rỗng, dòng không vào tập đổi", () => {
  const kq = SAU83();
  assert.deepEqual([3, 4].map((id) => dongCua(kq, id).subzone_count), [0, null]);
  for (const id of [3, 4]) assert.equal(kq.doi.includes(id), false, `dự án ${id} không đổi mà vào tập đổi`);
});

test("DA83-so/da-nghi: dự án đã nghỉ giữ số cuối của sổ, dù còn nút phân khu dưới nó", () => {
  const d = dongCua(SAU83(), 6);
  assert.deepEqual([d.status, d.subzone_count], ["retired", 4]);
});

test("DA83-so/dong-doi: dự án còn hoạt động chỉ khác subzone_count và giờ", () => {
  const kq = SAU83();
  assert.deepEqual(kq.doi, [1, 2, 5, 6]);
  const cot = kq.dong.flatMap((d, i) => Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(SO_CU83[i][k])).map((k) => `${d.project_node_id}.${k}`));
  assert.deepEqual(cot.sort(), [...[1, 2, 5].flatMap((id) => [`${id}.modified_at`, `${id}.subzone_count`]), "6.modified_at", "6.status"]);
});

test("DA83-so/chieu-do: bản sao đếm mọi nút subzone thì dự án 1 lệch, in hai số", async () => {
  assert.deepEqual(lech83(SAU83()), []);
  const pha = await banSaoPha("da83-dem-moi-nut", "tenPhanKhuCuaDuAn(phanKhu).length", "phanKhu.length");
  assert.deepEqual(lech83(SAU83(pha)), ["dự án 1: có 5, chờ 2", "dự án 5: có 2, chờ 0"]);
});
