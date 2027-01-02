// GT21 gom-tin-thue-cung-can, AC-1 và AC-2: luật nhận tin thuê cùng căn, dấu ảnh chung và mã trục. Hàm thuần, không DB; chữ, mã và số đều bịa.
// Cùng cách với nhom-cung-can.test.mjs: một bộ ca chạy trên bản thật (phải xanh) và trên bản sao bị phá một chỗ (phải đỏ đúng ca).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = new URL("../lib/nhom-cung-can.mjs", import.meta.url);
const that = await import(GOC.href);

const S = (...x) => new Set(x);
const tu = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");
const chuRieng = (id) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
/** Mặc định: tin thuê thiếu m², mỗi tin một người và một chữ riêng. `hien` là khoá màn hiện ra; cùng giá thì giống hệt. */
const thue = (offerId, ghiDe = {}) => ({
  offerId, loaiTin: "rent_lt", duAn: "da-1", phuong: "p-1", loaiNha: "apartment", pn: 2, gia: 100, m2: null, maCan: S(), maHang: S(), toa: null, truc: null,
  tang: S(), phanKhu: S(), huong: S(), chu: [chuRieng(offerId)], nguoi: `n-${offerId}`, hien: "man-1", anh: S(), ...ghiDe,
});
const ban = (id, g = {}) => thue(id, { loaiTin: "sale", m2: 100, ...g });
const nhom = (m, ds, moiTin) => { const g = m.gomCungCan(ds, moiTin ? { moiTin } : undefined); return ds.map((t) => g.get(t.offerId) ?? null); };
const chung = (m, a, b, vi) => { const [x, y] = nhom(m, [a, b]); assert.ok(x !== null && x === y, `${vi}: phải chung nhóm`); };
const tach = (m, a, b, vi) => assert.deepEqual(nhom(m, [a, b]), [null, null], `${vi}: phải tách`);
const hoanVi = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => hoanVi([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

// ---- AC-1: dấu nhận × m² × cùng hay khác người ----
const M2 = { "đủ m²": [50, 50], "một bên thiếu m²": [50, null], "cả hai thiếu m²": [null, null] };
const DAU = {
  "mã căn đầy đủ": { maCan: S("S9.0812") },
  "mã tin môi giới": { maCan: S("ZZZ12345") },
  "mã hàng": { maHang: S("Z12345") },
  "ảnh chung": { anh: S("anh-1") },
  "chữ giống": { chu: [tu(20)] },
  "không dấu nào": {},
};
/** Ca nào phải gom; ngoài bảng này là tách. */
const GOM = (dau, m2) => dau === "ảnh chung" || (m2 !== "một bên thiếu m²" && dau.startsWith("mã "));
const AC1 = {};
for (const [dau, d] of Object.entries(DAU)) for (const [m2, [x, y]] of Object.entries(M2)) for (const cung of [true, false]) {
  const ten = `thuê: ${dau}, ${m2}, ${cung ? "cùng" : "khác"} người`;
  AC1[ten] = (m) => (GOM(dau, m2) ? chung : tach)(m, thue("a", { ...d, m2: x, nguoi: "n-1" }), thue("b", { ...d, m2: y, nguoi: cung ? "n-1" : "n-2" }), ten);
}
const anh = (id, g = {}) => thue(id, { anh: S("anh-1"), ...g });
/** Chữ chỉ là dấu nhận ở tin bán; thiếu m² để đo luật «cùng người, giống hệt trên màn». */
const cungChu = (id, n, g = {}) => ban(id, { m2: null, nguoi: "n-1", chu: [tu(n)], ...g });
Object.assign(AC1, {
  "biên giá: lệch đúng 5%": (m) => chung(m, anh("a"), anh("b", { gia: 95 }), "giá 95"),
  "biên giá: lệch 5,1%": (m) => tach(m, anh("a"), anh("b", { gia: 94.9 }), "giá 94,9"),
  "biên m²: lệch đúng 3%": (m) => chung(m, anh("a", { m2: 100 }), anh("b", { m2: 97 }), "97 m²"),
  "biên m²: lệch 3,1%": (m) => tach(m, anh("a", { m2: 100 }), anh("b", { m2: 96.9 }), "96,9 m²"),
  "biên chữ, thiếu m²: giống đúng 0,8": (m) => chung(m, cungChu("a", 7), cungChu("b", 6), "4/5"),
  "biên chữ, thiếu m²: giống 0,79": (m) => tach(m, cungChu("a", 21), cungChu("b", 17), "15/19"),
  "chữ giống, cùng người mà màn hiện khác nhau": (m) => tach(m, cungChu("a", 20), cungChu("b", 20, { hien: "man-2" }), "khác trường hiện ra"),
  "chữ giống, không rõ người rao": (m) => tach(m, cungChu("a", 20, { nguoi: null }), cungChu("b", 20, { nguoi: null }), "không rõ người"),
  "giống hệt trên màn, cùng người, chữ khác": (m) => tach(m, thue("a", { nguoi: "n-1" }), thue("b", { nguoi: "n-1" }), "chỉ giống trên màn"),
  "chữ trùng mà hai bên có ảnh rời nhau": (m) => tach(m, cungChu("a", 20, { anh: S("anh-1") }), cungChu("b", 20, { anh: S("anh-2") }), "ảnh rời"),
  "chữ chỉ giống ở bản đăng lại thứ năm": (m) => chung(m, cungChu("a", 20), cungChu("b", 20, { chu: [..."pqrs"].map(chuRieng).concat(tu(20)) }), "bản thứ năm"),
  "chữ trùng, chỉ một bên có ảnh": (m) => chung(m, cungChu("a", 20, { anh: S("anh-1") }), cungChu("b", 20), "một bên có ảnh"),
  "khác dự án": (m) => tach(m, anh("a"), anh("b", { duAn: "da-2" }), "dự án"),
  "cùng thiếu dự án, cùng phường": (m) => chung(m, anh("a", { duAn: null }), anh("b", { duAn: null }), "cùng phường"),
  "cùng thiếu dự án, khác phường": (m) => tach(m, anh("a", { duAn: null }), anh("b", { duAn: null, phuong: "p-2" }), "khác phường"),
  "mốc thời gian không phải mã tin môi giới": (m) => tach(m, thue("a", { maCan: S("LS2026") }), thue("b", { maCan: S("LS2026") }), "LS2026"),
  "bán: ảnh chung": (m) => tach(m, ban("a", { anh: S("anh-1") }), ban("b", { anh: S("anh-1") }), "bán ảnh chung"),
  "bán: ảnh chung, một bên thiếu m²": (m) => tach(m, ban("a", { anh: S("anh-1"), maCan: S("S9.0812") }), ban("b", { anh: S("anh-1"), maCan: S("S9.0812"), m2: null }), "ảnh không nối m² thiếu"),
  "bán: chữ giống, khác người, đủ m² như GT19": (m) => chung(m, ban("a", { chu: [tu(20)], anh: S("anh-1") }), ban("b", { chu: [tu(20)], anh: S("anh-2") }), "GT19 giữ nguyên"),
  "bán: mã trục có tên toà, cùng người, giống hệt": (m) => chung(m, ban("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), ban("b", { nguoi: "n-1", maCan: S("C3L2.XX05") }), "mã trục"),
  "bán: mã trục hai cách viết": (m) => chung(m, ban("a", { nguoi: "n-1", maCan: S("S9.XX12") }), ban("b", { nguoi: "n-1", maCan: S("S9XX12") }), "S9.XX12 với S9XX12"),
  "bán: mã trục không có tên toà": (m) => tach(m, ban("a", { nguoi: "n-1", maCan: S("XX05") }), ban("b", { nguoi: "n-1", maCan: S("XX05") }), "XX05"),
  "bán: mã trục, khác người": (m) => tach(m, ban("a", { maCan: S("C3L2.XX05") }), ban("b", { maCan: S("C3L2.XX05") }), "khác người"),
  "bán: mã trục, màn hiện khác nhau": (m) => tach(m, ban("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), ban("b", { nguoi: "n-1", hien: "man-2", maCan: S("C3L2.XX05") }), "khác trường hiện ra"),
  "thuê: mã trục không phải dấu nhận": (m) => tach(m, thue("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), thue("b", { nguoi: "n-1", maCan: S("C3L2.XX05") }), "thuê mã trục"),
});

// ---- AC-2 ----
const TRAI = [
  ["ma-can", { maCan: S("S9.0812") }, { maCan: S("S9.1015") }], ["toa", { toa: "toa-1" }, { toa: "toa-2" }], ["truc", { truc: "truc-1" }, { truc: "truc-2" }],
  ["tang", { tang: S(8) }, { tang: S(12) }], ["phan-khu", { phanKhu: S("da-1:mot") }, { phanKhu: S("da-1:hai") }], ["huong", { huong: S("DN") }, { huong: S("TB") }],
  ["ma-hang", { maHang: S("Z12345") }, { maHang: S("Z54321") }],
];
/**
 * Mọi cách viết toà có trong tin thuê thật (quét bản chép 02/01/2027), dựng cho hai toà cạnh nhau. Mỗi cách của toà này so với mọi cách của toà kia và của chính nó.
 * «S7.0206» đứng một mình đọc được hai cách (S7 tầng 2 căn 6, hay S7.02 căn 06) nên không nằm trong bảng.
 */
const CACH_VIET = {
  "toà hai chữ cái": [["GS2", "GS2.1215", "GS2-1215", "GS2 12.15", "GS21215", "GS2XX15", "GS2 XX15"], ["GS3", "GS3.1215", "GS3-1215", "GS3 12.15", "GS31215", "GS3XX15", "GS3 XX15"]],
  "toà hai số": [["BS16", "BS16.0803", "BS1608.03", "BS160803", "BS16XX03", "BS1603"], ["BS17", "BS17.0803", "BS1708.03", "BS170803", "BS17XX03", "BS1703"]],
  "toà có số phân khu": [["S5.03", "S503", "S5.03.0812", "S503.0812", "S5.030812", "S5.03.08.12"], ["S5.04", "S504", "S5.04.0812", "S504.0812", "S5.040812", "S5.04.08.12"]],
  "toà bốn số, chung mã": [["BS16", "BS16.0812", "BS1612"], ["BS17", "BS17.0812", "BS1712"]],
};
const capCachViet = (x, y) => x.flatMap((a) => y.map((b) => [a, b]));
const moiGioi = (id, ma) => thue(id, { maCan: S("ZZZ12345", ma) });
const AC2 = {
  ...Object.fromEntries(TRAI.map(([ten, a, b]) => [`chung ảnh mà trái ${ten}`, (m) => tach(m, anh("a", a), anh("b", b), ten)])),
  // Hai tin khác số phòng thì ảnh ấy đã hết làm bằng chứng; ở đây nối bằng mã để đo riêng luật số phòng.
  "chung mã mà khác số phòng": (m) => tach(m, thue("a", DAU["mã căn đầy đủ"]), thue("b", { ...DAU["mã căn đầy đủ"], pn: 3 }), "số phòng"),
  "chung ảnh mà khác loại nhà": (m) => tach(m, anh("a"), anh("b", { loaiNha: "villa" }), "loại nhà"),
  "chung ảnh mà lệch giá": (m) => tach(m, anh("a"), anh("b", { gia: 80 }), "giá"),
  "ảnh ở sáu tin còn nhận": (m) => { const g = nhom(m, ["a", "b", "c", "d", "e", "f"].map((x) => anh(x))); assert.deepEqual(g, Array(6).fill("a")); },
  "ảnh ở bảy tin thì không": (m) => assert.deepEqual(nhom(m, ["a", "b", "c", "d", "e", "f", "g"].map((x) => anh(x))), Array(7).fill(null)),
  "ảnh ở ba tin có nhãn và năm tin không nhãn": (m) => {
    const ds = ["a", "b", "c"].map((x) => anh(x));
    assert.deepEqual(nhom(m, ds), ["a", "a", "a"], "thước mù: ba tin ấy phải gom khi không kể tin khác");
    assert.deepEqual(nhom(m, ds, [...ds, ...["k1", "k2", "k3", "k4", "k5"].map((x) => anh(x))]), [null, null, null]);
  },
  "ảnh ở tin thứ ba khác số phòng": (m) => assert.deepEqual(nhom(m, [anh("a"), anh("b"), anh("c", { pn: 3 })]), [null, null, null]),
  "ảnh ở tin thứ ba trống số phòng": (m) => assert.deepEqual(nhom(m, [anh("a"), anh("b"), anh("c", { pn: null })]), ["a", "a", "a"]),
  ...Object.fromEntries([["S503", "S5.03"], ["S1003", "S10.03"], ["BS1003", "BS10.03"]].flatMap(([lien, cham]) => [
    [`${lien} và ${cham} là một toà`, (m) => chung(m, anh("a", { maCan: S(lien) }), anh("b", { maCan: S(cham) }), lien)],
    [`chung ${lien}, không dấu nào khác`, (m) => tach(m, thue("a", { maCan: S(lien) }), thue("b", { maCan: S(lien) }), lien)],
  ])),
  "chung mã môi giới, khác căn": (m) => tach(m, moiGioi("a", "S5.0812"), moiGioi("b", "S5.0912"), "S5.0812 với S5.0912"),
  "chung mã môi giới, khác toà": (m) => tach(m, moiGioi("a", "S5.03"), moiGioi("b", "S5.05"), "S5.03 với S5.05"),
  // Số căn viết liền của toà tên hai chữ cái cùng hình với mã môi giới («GS21215» là GS2, tầng 12, căn 15).
  "chung mã môi giới, số căn viết liền khác nhau": (m) => tach(m, moiGioi("a", "GS21215"), moiGioi("b", "GS20816"), "GS21215 với GS20816"),
  "chung ảnh và mã môi giới, số căn viết liền khác nhau": (m) => tach(m, { ...moiGioi("a", "SA1215"), anh: S("anh-1") }, { ...moiGioi("b", "SA1216"), anh: S("anh-1") }, "SA1215 với SA1216"),
  "chung mã môi giới, một bên viết liền một bên có chấm, khác căn": (m) => tach(m, moiGioi("a", "GS21215"), moiGioi("b", "GS2.0816"), "GS21215 với GS2.0816"),
  "chung mã môi giới, viết liền và có chấm cùng một căn": (m) => chung(m, moiGioi("a", "GS21215"), moiGioi("b", "GS2.1215"), "GS21215 với GS2.1215"),
  "chung mã môi giới, chỉ một bên thêm mã viết liền": (m) => chung(m, moiGioi("a", "GS21215"), thue("b", { maCan: S("ZZZ12345") }), "một bên"),
  "chung cả mã môi giới lẫn số căn viết liền": (m) => chung(m, moiGioi("a", "GS21215"), moiGioi("b", "GS21215"), "GS21215"),
  ...Object.fromEntries(Object.entries(CACH_VIET).flatMap(([ten, [x, y]]) => [["chung ảnh", (id, ma) => anh(id, { maCan: S(ma) })], ["chung mã môi giới", moiGioi]].flatMap(([dau, tin]) => [
    [`${ten}, ${dau}: khác toà thì tách ở mọi cách viết`, (m) => { for (const [a, b] of capCachViet(x, y)) { tach(m, tin("a", a), tin("b", b), `${a} với ${b}`); tach(m, tin("a", b), tin("b", a), `${b} với ${a}`); } }],
    [`${ten}, ${dau}: cùng toà cùng căn thì gom ở mọi cách viết`, (m) => { for (const [a, b] of capCachViet(x, x)) chung(m, tin("a", a), tin("b", b), `${a} với ${b}`); }],
  ]))),
  "chung mã môi giới, viết liền và mã trục khác trục": (m) => tach(m, moiGioi("a", "GS21215"), moiGioi("b", "GS2XX16"), "GS21215 với GS2XX16"),
  "chung ảnh, mã môi giới khác chữ với toà": (m) => chung(m, anh("a", { maCan: S("NTL21215") }), anh("b", { maCan: S("GS3.0812") }), "NTL21215 với GS3.0812"),
  "chung số căn viết liền, một bên kể thêm toà khác": (m) => chung(m, anh("a", { maCan: S("GS21215", "GS3.0816") }), anh("b", { maCan: S("GS21215") }), "chung GS21215"),
  "chung ảnh, mốc năm không phải số căn viết liền": (m) => {
    for (const moc of ["LS2026", "NAM2026", "HD2026", "DEC2026"]) { chung(m, anh("a", { maCan: S(moc) }), anh("b", { maCan: S("ZZZ12345") }), moc); chung(m, anh("a", { maCan: S(moc) }), anh("b", { maCan: S("KM2027") }), moc); }
  },
  "bán và thuê chung ảnh": (m) => tach(m, anh("a", { m2: 100 }), ban("b", { anh: S("anh-1") }), "bán với thuê"),
  "bắc cầu m²: A có, B và C thiếu": (m) => {
    for (const ds of hoanVi([anh("a", { m2: 50 }), anh("b", { maCan: S("S9.0812") }), thue("c", { maCan: S("S9.0812") })])) {
      const g = m.gomCungCan(ds);
      assert.ok(!(g.get("a") && g.get("a") === g.get("c")), `A chung nhóm với C: ${JSON.stringify([...g])}`);
    }
  },
  "bắc cầu ảnh: A trái C": (m) => {
    for (const ds of hoanVi([anh("a", { tang: S(8) }), anh("b"), anh("c", { tang: S(12) })])) {
      const g = m.gomCungCan(ds);
      assert.ok(g.size === 2 && g.get("a") !== g.get("c"), `thứ tự ${ds.map((t) => t.offerId).join("")}: ${JSON.stringify([...g])}`);
    }
  },
};
for (const [ten, f] of Object.entries(AC1)) test(`GT21-AC-1 ${ten}`, () => f(that));
for (const [ten, f] of Object.entries(AC2)) test(`GT21-AC-2 ${ten}`, () => f(that));
test("GT21-AC-2 tin đưa vào không bị sửa, xáo thứ tự không đổi kết quả", () => {
  const ds = [anh("t0"), anh("t1", { gia: 96 }), anh("t2", { maCan: S("S503") }), moiGioi("t3", "S5.03"), moiGioi("t4", "S503"), cungChu("t5", 20), cungChu("t6", 20), ban("t7"), ban("t8", { maCan: S("S9.0812") }), ban("t9", { maCan: S("S9.0812") })];
  const truoc = structuredClone(ds), chuan = (g) => [...g].sort(([a], [b]) => (a < b ? -1 : 1)), goc = chuan(that.gomCungCan(ds));
  assert.deepEqual(ds, truoc);
  assert.ok(goc.length >= 8, JSON.stringify(goc));
  for (let k = 1; k < 10; k++) assert.deepEqual(chuan(that.gomCungCan([...ds.slice(k), ...ds.slice(0, k)].reverse())), goc, `xoay ${k}`);
});

// ---- Chiều đỏ: bản sao của tệp, thay đúng một chỗ; tên ca phải đỏ ----
const nguon = readFileSync(GOC, "utf8");
async function banPha(cu, moi) {
  assert.equal(nguon.split(cu).length, 2, `chuỗi phá phải có đúng một chỗ: ${cu}`);
  const d = mkdtempSync(join(tmpdir(), "gt21-"));
  try {
    const p = join(d, "ban-sao.mjs");
    writeFileSync(p, nguon.replace(cu, () => moi).replace(/from "(\.[^"]+)"/g, (_, x) => `from "${new URL(x, GOC).href}"`));
    return await import(pathToFileURL(p).href);
  } finally { rmSync(d, { recursive: true, force: true }); }
}
const caDo = (m, bo) => Object.entries(bo).filter(([, f]) => { try { f(m); return false; } catch { return true; } }).map(([t]) => t);
const PHA = [
  ["AC-1", "bỏ dấu mã căn", 'if (chungMaCan(a, b)) return "ma-can";', "", "thuê: mã căn đầy đủ, cả hai thiếu m², khác người"],
  ["AC-1", "bỏ dấu mã hàng", 'if (chung(a.maHang, b.maHang)) return "ma-hang";', "", "thuê: mã tin môi giới, cả hai thiếu m², khác người"],
  ["AC-1", "bỏ dấu ảnh", 'if (chungAnh(a, b)) return "anh";', "", "thuê: ảnh chung, cả hai thiếu m², khác người"],
  ["AC-1", "bỏ dấu mã trục", 'if (!laThue(a) && giongHet(a, b) && chungMaTruc(a, b)) return "truc";', "", "bán: mã trục có tên toà, cùng người, giống hệt"],
  ["AC-1", "mã trục nhận cả tin thuê", "if (!laThue(a) && giongHet", "if (giongHet", "thuê: mã trục không phải dấu nhận"],
  ["AC-1", "mã trục không đòi giống hệt", "&& giongHet(a, b) && chungMaTruc(a, b)", "&& chungMaTruc(a, b)", "bán: mã trục, khác người"],
  ["AC-1", "mã trục không đòi tên toà", "x.muc === 1 && san(b).ma.some((y) => y.muc === 1 &&", "x.muc < 2 && san(b).ma.some((y) => y.muc < 2 &&", "bán: mã trục không có tên toà"],
  ["AC-1", "bỏ dấu chữ", 'if (giongChu(a, b) >= NGUONG.chu) return "chu";', "", "bán: chữ giống, khác người, đủ m² như GT19"],
  ["AC-1", "chữ đủ khi thiếu m²", "if (laThue(a) || !chuDuDung(a, b)) return null;", "if (laThue(a)) return null;", "chữ giống, cùng người mà màn hiện khác nhau"],
  ["AC-1", "tin thuê nhận bằng chữ", "if (laThue(a) || !chuDuDung(a, b))", "if (!chuDuDung(a, b))", "thuê: chữ giống, đủ m², khác người"],
  ["AC-1", "tin bán nhận bằng ảnh", "=> laThue(a) && chung(a.anhChung", "=> chung(a.anhChung", "bán: ảnh chung"],
  ["AC-1", "chữ không đòi ảnh khớp", "&& !roi(a.anh ?? RONG, b.anh ?? RONG)", "", "chữ trùng mà hai bên có ảnh rời nhau"],
  ["AC-1", "giống hệt không xét trường hiện ra", "&& a.hien != null && a.hien === b.hien", "", "chữ giống, cùng người mà màn hiện khác nhau"],
  ["AC-1", "một bên thiếu m² cũng nhận mọi dấu", "? chungAnh(a, b) : !lech(a.m2", "? true : !lech(a.m2", "thuê: mã căn đầy đủ, một bên thiếu m², khác người"],
  ["AC-1", "một bên thiếu m² thì luôn tách", "? chungAnh(a, b) : !lech(a.m2", "? false : !lech(a.m2", "thuê: ảnh chung, một bên thiếu m², khác người"],
  ["AC-1", "cả hai thiếu m² thì tách như GT19", "(a.m2 == null && b.m2 == null) || ((", "((", "thuê: mã căn đầy đủ, cả hai thiếu m², cùng người"],
  ["AC-1", "chỉ so bốn bản chữ đầu", "ban: t.chu.map(baTu)", "ban: t.chu.slice(0, 4).map(baTu)", "chữ chỉ giống ở bản đăng lại thứ năm"],
  ["AC-1", "nới giá", "gia: 0.05", "gia: 0.06", "biên giá: lệch 5,1%"],
  ["AC-1", "siết giá", "gia: 0.05", "gia: 0.049", "biên giá: lệch đúng 5%"],
  ["AC-1", "nới m²", "dienTich: 0.03", "dienTich: 0.04", "biên m²: lệch 3,1%"],
  ["AC-1", "siết m²", "dienTich: 0.03", "dienTich: 0.029", "biên m²: lệch đúng 3%"],
  ["AC-1", "nới chữ", "chu: 0.8", "chu: 0.78", "biên chữ, thiếu m²: giống 0,79"],
  ["AC-1", "siết chữ", "chu: 0.8", "chu: 0.81", "biên chữ, thiếu m²: giống đúng 0,8"],
  ["AC-1", "không lọc mốc thời gian ở mã môi giới", "[...t.maCan].filter((x) => !MOC_THOI_GIAN.test(x)).map(chamToa)", "[...t.maCan].map(chamToa)", "mốc thời gian không phải mã tin môi giới"],
  ["AC-2", "mốc năm tính là mã viết liền", "[...t.maCan].filter((x) => !MOC_THOI_GIAN.test(x)).map(chamToa)", "[...t.maCan].map(chamToa)", "chung ảnh, mốc năm không phải số căn viết liền"],
  ...TRAI.map(([ten]) => ["AC-2", `bỏ dấu loại ${ten}`, `${nguon.split("\n").find((l) => l.trim().startsWith(`["${ten}",`))}\n`, "", `chung ảnh mà trái ${ten}`]),
  ["AC-2", "bỏ luật số phòng", " && !khac(a.pn, b.pn)", "", "chung mã mà khác số phòng"],
  ["AC-2", "bỏ loại nhà", '"da", t.duAn, t.loaiNha]', '"da", t.duAn]', "chung ảnh mà khác loại nhà"],
  ["AC-2", "bỏ luật giá", " && !lech(a.gia, b.gia, NGUONG.gia)", "", "chung ảnh mà lệch giá"],
  ["AC-2", "nới số tin mang ảnh", "ANH_TOI_DA = 6", "ANH_TOI_DA = 7", "ảnh ở bảy tin thì không"],
  ["AC-2", "siết số tin mang ảnh", "ANH_TOI_DA = 6", "ANH_TOI_DA = 5", "ảnh ở sáu tin còn nhận"],
  ["AC-2", "đếm ảnh trong tin đem gom", "anhDungTran(moiTin);", "anhDungTran(tin);", "ảnh ở ba tin có nhãn và năm tin không nhãn"],
  ["AC-2", "không xét số phòng của ảnh", " || x.pn.size > 1", "", "ảnh ở tin thứ ba khác số phòng"],
  ["AC-2", "số phòng trống tính là khác", "if (t.pn != null) x.pn.add(t.pn);", "x.pn.add(t.pn);", "ảnh ở tin thứ ba trống số phòng"],
  ["AC-2", "không quy mã toà viết liền", ".map(chamToa)", "", "S1003 và S10.03 là một toà"],
  ["AC-2", "không quy toà viết liền đứng trước số căn", "(?=$|[._-]\\d{4}$)", "(?=$)", "toà có số phân khu, chung ảnh: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "không tách số phân khu dính số căn", '.replace(/^([A-Z]{1,3}\\d{1,2}[._-]\\d{2})(\\d{4})$/, "$1.$2")', "", "toà có số phân khu, chung mã môi giới: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "mã môi giới ở lại mã căn", "maCan: new Set(ma.filter((x) => !MA_MOI_GIOI.test(x)))", "maCan: new Set(ma)", "chung mã môi giới, khác căn"],
  ["AC-2", "không so hai mã viết liền riêng", "if ([...p].some((x) => !q.has(x)) && [...q].some((x) => !p.has(x))) return true;", "", "chung mã môi giới, số căn viết liền khác nhau"],
  ["AC-2", "mã viết liền không so với mã có chấm", "roiMa([...A, ...doc(p)], [...B, ...doc(q)])", "roiMa(A, B)", "chung mã môi giới, một bên viết liền một bên có chấm, khác căn"],
  ["AC-2", "mã viết liền chỉ so khi cùng tên toà", "chuDau(x.toa) === chuDau(ma)", "docMaLien(ma).some((y) => y.toa === x.toa)", "toà hai chữ cái, chung ảnh: khác toà thì tách ở mọi cách viết"],
  ["AC-2", "mã môi giới nào cũng đọc là số căn", ".some((x) => chuDau(x.toa) === chuDau(ma))", ".length > 0", "chung ảnh, mã môi giới khác chữ với toà"],
  ["AC-2", "mã bốn số chỉ đọc một cách", "[can(so.slice(0, 2), null), can(so[0], Number(so[1]))]", "[can(so[0], Number(so[1]))]", "toà bốn số, chung mã, chung ảnh: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "chỉ đọc mã viết liền của một bên", "...doc(q)]", "]", "toà hai chữ cái, chung ảnh: khác toà thì tách ở mọi cách viết"],
  ["AC-2", "một bên thêm mã viết liền đã tách", "!q.has(x)) && [...q]", "!q.has(x)) || [...q]", "chung mã môi giới, chỉ một bên thêm mã viết liền"],
  ["AC-2", "bán và thuê chung ngăn", '[laThue(t), "da"', '["da"', "bán và thuê chung ảnh"],
  ["AC-2", "chỉ đòi hợp với một tin của nhóm", "A.every((x) => B.every((y) => hopNhau(x, y)))", "A.some((x) => B.some((y) => hopNhau(x, y)))", "bắc cầu m²: A có, B và C thiếu"],
  ["AC-2", "chỉ đòi hợp với một tin của nhóm (ảnh)", "A.every((x) => B.every((y) => hopNhau(x, y)))", "A.some((x) => B.some((y) => hopNhau(x, y)))", "bắc cầu ảnh: A trái C"],
];
for (const [ac, ten, cu, moi, ca] of PHA) test(`GT21-${ac} chiều đỏ: ${ten}`, async () => {
  const d = caDo(await banPha(cu, moi), ac === "AC-1" ? AC1 : AC2);
  assert.ok(d.includes(ca), `${ten}: ca «${ca}» phải đỏ, đang đỏ: ${d.join(" · ") || "không ca nào"}`);
});
