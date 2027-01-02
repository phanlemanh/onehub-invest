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
const { maTrongBai } = await import("../lib/doc-tin-cung-can.mjs");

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
  "mốc thời gian không phải mã tin môi giới": (m) => { for (const moc of ["LS2026", "HDLD2026"]) tach(m, thue("a", { maCan: S(moc) }), thue("b", { maCan: S(moc) }), moc); },
  "bán: ảnh chung": (m) => tach(m, ban("a", { anh: S("anh-1") }), ban("b", { anh: S("anh-1") }), "bán ảnh chung"),
  "bán: ảnh chung, một bên thiếu m²": (m) => tach(m, ban("a", { anh: S("anh-1"), maCan: S("S9.0812") }), ban("b", { anh: S("anh-1"), maCan: S("S9.0812"), m2: null }), "ảnh không nối m² thiếu"),
  "bán: chữ giống, khác người, đủ m² như GT19": (m) => chung(m, ban("a", { chu: [tu(20)], anh: S("anh-1") }), ban("b", { chu: [tu(20)], anh: S("anh-2") }), "GT19 giữ nguyên"),
  "bán: mã trục có tên toà, cùng người, giống hệt": (m) => chung(m, ban("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), ban("b", { nguoi: "n-1", maCan: S("C3L2.XX05") }), "mã trục"),
  "bán: mã trục hai cách viết": (m) => chung(m, ban("a", { nguoi: "n-1", maCan: S("S9.XX12") }), ban("b", { nguoi: "n-1", maCan: S("S9XX12") }), "S9.XX12 với S9XX12"),
  "bán: mã trục không có tên toà": (m) => tach(m, ban("a", { nguoi: "n-1", maCan: S("XX05") }), ban("b", { nguoi: "n-1", maCan: S("XX05") }), "XX05"),
  "bán: mã trục, khác người": (m) => tach(m, ban("a", { maCan: S("C3L2.XX05") }), ban("b", { maCan: S("C3L2.XX05") }), "khác người"),
  "bán: mã trục, màn hiện khác nhau": (m) => tach(m, ban("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), ban("b", { nguoi: "n-1", hien: "man-2", maCan: S("C3L2.XX05") }), "khác trường hiện ra"),
  "thuê: mã trục không phải dấu nhận": (m) => tach(m, thue("a", { nguoi: "n-1", maCan: S("C3L2.XX05") }), thue("b", { nguoi: "n-1", maCan: S("C3L2.XX05") }), "thuê mã trục"),
  "thuê: tên toà có số phân khu không phải dấu nhận": (m) => tach(m, thue("a", { nguoi: "n-1", maCan: S("S5.03") }), thue("b", { nguoi: "n-1", maCan: S("S5.03") }), "thuê S5.03"),
});

// ---- AC-2 ----
const TRAI = [
  ["ma-can", { maCan: S("S9.0812") }, { maCan: S("S9.1015") }], ["toa", { toa: "toa-1" }, { toa: "toa-2" }], ["truc", { truc: "truc-1" }, { truc: "truc-2" }],
  ["tang", { tang: S(8) }, { tang: S(12) }], ["phan-khu", { phanKhu: S("da-1:mot") }, { phanKhu: S("da-1:hai") }], ["huong", { huong: S("DN") }, { huong: S("TB") }],
  ["ma-hang", { maHang: S("Z12345") }, { maHang: S("Z54321") }],
];
/**
 * Mọi cách viết toà có trong tin thuê thật (quét bản chép 02/01/2027), dựng cho hai toà cạnh nhau. Mỗi cách của toà này so với mọi cách của toà kia và của chính nó.
 * Cột thứ ba là cùng toà với cột đầu mà khác căn, hay khác số phân khu: các cách viết chưa nói tới căn thì không có mặt ở đó.
 */
const CACH_VIET = {
  "toà hai chữ cái": [["GS2", "GS2.1215", "GS2-1215", "GS2 12.15", "GS21215", "GS2XX15", "GS2 XX15"], ["GS3", "GS3.1215", "GS3-1215", "GS3 12.15", "GS31215", "GS3XX15", "GS3 XX15"], ["GS2.1216", "GS2-1216", "GS2 12.16", "GS21216", "GS2XX16", "GS2 XX16"]],
  "toà hai số": [["BS16", "BS16.0837", "BS1608.37", "BS160837", "BS16XX37", "BS1637"], ["BS17", "BS17.0837", "BS1708.37", "BS170837", "BS17XX37", "BS1737"], ["BS16.0838", "BS1608.38", "BS160838", "BS16XX38", "BS1638", "BS16.38"]],
  "toà có số phân khu": [["S5.03", "S503", "S5-03", "S5.03.0812", "S503.0812", "S5.030812", "S5.03.08.12"], ["S5.04", "S504", "S5-04", "S5.04.0812", "S504.0812", "S5.040812", "S5.04.08.12"], null],
  "toà phân khu từ 10": [["S2.12", "S212", "S2-12", "S2.12.0805", "S212.0805"], ["S2.13", "S213", "S2-13", "S2.13.0805", "S213.0805"], null],
  "toà phân khu, chưa nói tầng": [["S6.01", "S601", "S6.01-37", "S601.37", "S6.0137"], ["S6.02", "S602", "S6.02-37", "S602.37", "S6.0237"], null],
  "căn của toà có số phân khu": [["S5.03.0812", "S503.0812", "S5.030812", "S503.12", "S5.03 XX12"], ["S5.04.0812", "S504.0812", "S5.040812", "S504.12", "S5.04 XX12"], ["S5.03.0813", "S503.0813", "S5.030813", "S503.13", "S5.03 XX13"]],
  "toà bốn số, chung mã": [["BS16", "BS16.0812", "BS1612"], ["BS17", "BS17.0812", "BS1712"], ["BS16.0813", "BS1613"]],
  "toà một chữ cái, bốn số": [["S10", "S10.10", "S1010", "S10.10.0805"], ["S11", "S11.10", "S1110", "S11.10.0805"], null],
};
/**
 * Mọi dạng mã đếm được trong 14.858 tin thuê đang sống (bản chép 02/01/2027), mỗi dạng một mã bịa: [mã, các mã cùng căn hay cùng toà, các mã khác căn].
 * L là chữ, 9 là số, x là ô che. Dạng chỉ có một mã môi giới thì cột ba là mã môi giới khác.
 */
const DANG_MA = {
  "L9": ["S2", ["S2.0812", "S2.05"], ["S3", "S3.0812"]], "L99": ["S10", ["S10.02", "S1002"], ["S11", "S1"]], "L999": ["S607", ["S6.07", "S6"], ["S608", "S7"]], "L9999": ["S1003", ["S10.03", "S10"], ["S1004", "S11"]],
  "L9.99": ["S2.06", ["S206", "S2-06"], ["S2.07", "S3.06"]], "L9-99": ["S5-03", ["S5.03", "S503"], ["S5.04"]], "L99.99": ["S10.02", ["S1002", "S10"], ["S10.03", "S11.02"]], "L9.999": ["S2.037", ["S2"], ["S2.038", "S3"]],
  "L9.9999": ["S8.0237", ["S8-0237", "S8.02"], ["S8.0238", "S8.03"]], "L9-9999": ["S5-0803", ["S5.0803", "S5 08.03"], ["S5.0804"]], "L9-99.99": ["S5-08.03", ["S5.0803"], ["S5.0804", "S6"]], "L9.99.99": ["S5.08.03", ["S5.0803", "S508.03"], ["S5.08.04"]], "L9.99-99": ["S6.01-37", ["S6.0137", "S601.37", "S6.01.0537"], ["S6.01-38", "S6.02"]],
  "L99.9999": ["S10.0812", ["S10-0812", "S10"], ["S10.0813", "S11"]], "L99-9999": ["S10-0812", ["S10.0812"], ["S10.0912"]], "L9.999999": ["S2.070837", ["S2.07.0837", "S207.0837", "S2.07"], ["S2.070838", "S2.08"]], "L9.99-99.99": ["S2.07-08.37", ["S2.070837"], ["S2.070937"]], "L9.99.99.99": ["S7.01.02.37", ["S7.01.0237", "S701"], ["S7.01.02.38", "S7.02"]],
  "L999-99": ["S503-08", ["S503.08", "S5.03.1208"], ["S503-09", "S504"]], "L999.99": ["S503.08", ["S5.0308", "S5.03"], ["S503.09"]], "L999-9999": ["S503-0637", ["S5.03.0637"], ["S503-0638"]], "L999-99.99": ["S503-06.37", ["S503.0637"], ["S503.0737"]], "L999.99.99": ["S503.06.37", ["S503.0637"], ["S504.0637"]], "L999.9999": ["S101.1737", ["S1.01.1737", "S1.01"], ["S101.1738", "S1.02"]], "L9999-99": ["S1006-37", ["S10.06", "S10.06.1537"], ["S1006-38", "S1007"]],
  "L9 xx99": ["S9 XX12", ["S9.0812", "S9XX12"], ["S9 XX15", "S9.0815"]], "L9.xx-99": ["S9.XX-12", ["S9.0812"], ["S9.0815"]], "L9-9x-99": ["S9-3X-12", ["S9.3412"], ["S9.3415"]], "L9.9x99": ["S9.3X12", ["S9.3412"], ["S10"]], "L9.99 xx.99": ["S5.03 XX.12", ["S5.03.0812"], ["S5.03.0813"]], "L9.99 xx99": ["S5.03 XX12", ["S503.0812"], ["S504"]], "L9.99xx99": ["S5.03XX12", ["S503.0812"], ["S5.03XX13"]],
  "L9L9.9999": ["C4Z2.0537", ["C4Z2-0537", "C4Z2"], ["C4Z2.0538", "C4Z3"]], "L9L9-99-99": ["C4Z2-05-37", ["C4Z2.0537"], ["C4Z2.0637"]], "L9L9-99-99L": ["C4Z2-05-37A", ["C4Z2.0537A"], ["C4Z2.0537"]], "L9L9.9x99": ["C4Z2.1X37", ["C4Z2.1537"], ["C4Z2.1538"]], "L9L9.xx99": ["C4Z2.XX37", ["C4Z2.0537"], ["C4Z2.XX38"]],
  "LL9": ["GH3", ["GH3.0812", "GH30812"], ["GH5"]], "LL99": ["BS10", ["BS10.02", "BS10XX37"], ["BS11"]], "LL999": ["LV765", ["LV7.65"], ["LV654"]], "LL9999, hai số cuối là số căn": ["BS1612", ["BS16", "BS16.0812"], ["BS1613"]], "LL9999, mã môi giới": ["HN9876", ["HN9876"], ["HN8765"]], "LL99999": ["LD14554", ["LD1", "LD1.4554"], ["LD1.4678", "LD2"]], "LL999999": ["PR987654", ["PR987654"], ["PR876543"]],
  "LL9-99": ["GH3-05", ["GH3.05", "GH305"], ["GH3.06"]], "LL9.99": ["BS9.05", ["BS905", "BS9"], ["BS9.06"]], "LL9-99.99": ["GH3-08.12", ["GH3.0812"], ["GH3.0813"]], "LL9-9999": ["GH3-0812", ["GH3.0812"], ["GH3.0912"]], "LL9.9999": ["GH3.0812", ["GH30812"], ["GH5.0812"]], "LL9.99.99": ["GH3.08.12", ["GH3.0812"], ["GH3.08.13"]], "LL9 99.99": ["GH3 08.12", ["GH3.0812"], ["GH3 08.13"]],
  "LL9 xx99": ["LD1 XX07", ["LD1.1207", "LD1"], ["LD1 XX08"]], "LL9xx99": ["LD1XX03", ["LD1 XX03"], ["LD2XX03"]], "LL9.xx99": ["LD1.XX03", ["LD1XX03"], ["LD1.XX04"]], "LL9 9x99": ["LD1 2X07", ["LD1.2407"], ["LD1.2408"]], "LL9.9x99": ["LD1.2X07", ["LD1.2407"], ["LD1.2408"]], "LL9-9x.99": ["LD1-2X.07", ["LD1.2407"], ["LD1.2408"]],
  "LL99.99": ["BS10.02", ["BS1002"], ["BS10.03"]], "LL99.99.99": ["BS10.08.12", ["BS10.0812"], ["BS10.0813"]], "LL999.99": ["BS914.37", ["BS9.1437", "BS9.14"], ["BS914.38"]], "LL9999.99": ["BS1608.37", ["BS16.0837", "BS16"], ["BS1608.38"]], "LL99xx99": ["BS10XX37", ["BS10.0837"], ["BS10XX38"]],
  "LLL9": ["ABC1", ["ABC1.0812"], ["ABC2"]], "LLL99": ["ABC12", ["ABC12.0812"], ["ABC13"]], "LLL9999": ["ABC1612", ["ABC16"], ["ABC1613"]], "LLL99999": ["ZZZ12345", ["ZZZ12345"], ["ZZZ54321"]], "LLLL999999": ["ZZZZ123456", ["ZZZZ123456"], ["ZZZZ654321"]], "xx99": ["XX07", ["XX07"], ["XX08"]],
};
const capCachViet = (x, y) => x.flatMap((a) => y.map((b) => [a, b]));
/** Đi từ chữ bài qua đúng bộ đọc mã của bước xếp hạng, để mã viết tay ở trên không che một chỗ bộ đọc làm rơi. [tên, bài này, bài kia, chung ảnh, có gom không] */
const TU_CHU = [
  ["số căn viết liền của toà một chữ, hai bài cùng nhắc toà, khác căn", "toà S9 căn S90812", "toà S9 căn S91015", true, false],
  ["số căn viết liền với mã có chấm, khác căn", "toà S9 căn S90812", "căn S9.1015", true, false],
  ["số căn viết liền, toà kia chỉ bài kia nhắc", "căn S90812", "căn S10.0815", true, false],
  ["chung mã môi giới, số căn viết liền khác nhau", "toà S9 căn S90812 mã ZZZ12345", "toà S9 căn S91015 mã ZZZ12345", false, false],
  ["số căn viết liền với mã có chấm, cùng căn", "toà S9 căn S90812", "căn S9.0812", false, true],
  ["tầng 20, số căn trông như năm, khác toà", "căn GS22026", "căn GS3.0812", true, false],
  ["tầng 20, số căn trông như năm, khác tầng", "căn GS22026", "căn GS22126", true, false],
  ["cùng số căn mà hai mã môi giới khác nhau: trái ở dấu mã hàng của GT19", "toà GS2 căn GS21215 mã ZZZ12345", "toà GS2 căn GS21215 mã KKK54321", true, false],
  ["hai môi giới, chưa rõ mã chung là số căn", "GS21215 ZZZ12345", "GS21215 KKK54321", true, false],
  ["số căn viết liền một bên, mã môi giới bên kia", "toà GS2 căn GS21215", "mã ZZZ12345", true, true],
  ["mốc năm hai bài", "lãi suất LS2026", "căn S5.0812 tới LS2027", true, true],
  ["tháng năm viết liền trong bài có nhắc toà T1", "toà T1 vào ở T12026", "toà T1 căn T1.0812", true, true],
  ["toà gạch nối và toà viết liền", "toà S5-03", "toà S503", true, true],
  ["chung mã môi giới cùng chữ với toà, khác số phân khu", "mã S12345 toà S5.03", "mã S12345 toà S5.05", false, false],
  ["chung mã môi giới cùng chữ với toà hai chữ, khác số phân khu", "mã BS12345 toà BS9.05", "mã BS12345 toà BS9.08", false, false],
  ["chung mã môi giới cùng chữ với toà, khác trục", "mã LD12345 căn LD1XX03", "mã LD12345 căn LD1XX07", false, false],
  ["chung mã môi giới cùng chữ với toà, khác toà", "mã LD12345 toà LD1", "mã LD12345 toà LD2", false, false],
  ["chung mã môi giới cùng chữ với toà, cùng toà", "mã S12345 toà S5.03", "mã S12345 toà S5.03", false, true],
  ["mã riêng không khớp toà của chính tin thì không phải số căn", "toà S5.03 mã S12345", "toà S5.03 căn S5.03.0812", true, true],
  ["chung mã môi giới trùng chữ với toà không che chỗ khác căn", "căn GS2-0845 mã GS21215", "căn GS20807 mã GS21215", false, false],
  ["chung mã môi giới trùng chữ với toà không che chỗ khác trục", "toà LD1 căn LD10808 mã LD12345", "toà LD1 căn XX07 mã LD12345", false, false],
  ["chung số căn viết liền mà mỗi bên còn một toà khác", "toà GS2 toà S5.03 mã GS21215", "toà GS2 toà S5.05 mã GS21215", false, false],
  ["chung mã mà mỗi bên còn một số căn viết liền riêng", "toà LD1 căn LD10201 mã LD12345", "căn LD11501 mã LD12345", false, false],
  ["chung mã mà mỗi bên còn một mã một chữ riêng", "căn S122312 mã BS12345", "căn S121212 mã BS12345", false, false],
  ["trục viết rời, khác toà", "toà LD1 căn XX07", "toà LD2 căn XX07", true, false],
  ["trục viết rời, một bên viết liền toà, khác toà", "căn LD1 XX07", "toà LD2 căn XX07", true, false],
  ["trục viết rời, khác trục", "toà LD1 căn XX07", "toà LD1 căn XX09", true, false],
  ["trục viết rời, toà có số phân khu, khác trục", "toà S10.03 căn XX07", "toà S10.03 căn XX09", true, false],
  ["trục viết rời với số căn đủ, khác trục", "toà LD1 căn XX07", "căn LD1.0809", true, false],
  ["trục viết rời với số căn đủ, cùng trục", "toà LD1 căn XX07", "căn LD1.0807", true, true],
  ["trục viết rời không kèm toà, cùng trục", "căn XX07", "căn LD1XX07", true, true],
  ["trục viết rời không kèm toà, bên kia chỉ nói toà", "căn XX07", "toà S5.03", true, true],
  ["số phân khu không phải tầng: gạch nối", "căn S6.01-37", "căn S6.01.0537", true, true],
  ["số phân khu không phải tầng: toà viết liền", "căn S503.08", "căn S5.03.1208", true, true],
  ["số phân khu không phải tầng: toà bốn số", "căn S1006-37", "căn S10.06.1537", true, true],
  ["tầng ghi chỗ khác trong bài vẫn là dấu loại", "căn S503.08 tầng 3", "căn S5.03.1208", true, false],
  ["tầng 0 không có thật nên mã ấy không chắc một căn", "căn S3.037", "căn S3.037", false, false],
];
const tuChu = (id, chu, noi) => { const ma = maTrongBai(chu, "rent_lt"); return thue(id, { maCan: S(...ma.maCan), maHang: S(...ma.maHang), tang: ma.tang == null ? S() : S(ma.tang), anh: noi ? S("anh-1") : S() }); };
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
  ...Object.fromEntries(Object.entries(CACH_VIET).flatMap(([ten, [x, y, z]]) => [["chung ảnh", (id, ma) => anh(id, { maCan: S(ma) })], ["chung mã môi giới", moiGioi]].flatMap(([dau, tin]) => {
    const moiCap = (kiem, u, v) => (m) => { for (const [a, b] of capCachViet(u, v)) { kiem(m, tin("a", a), tin("b", b), `${a} với ${b}`); kiem(m, tin("a", b), tin("b", a), `${b} với ${a}`); } };
    return [
      [`${ten}, ${dau}: khác toà thì tách ở mọi cách viết`, moiCap(tach, x, y)],
      [`${ten}, ${dau}: cùng toà cùng căn thì gom ở mọi cách viết`, moiCap(chung, x, x)],
      ...(z ? [[`${ten}, ${dau}: cùng toà khác căn thì tách ở mọi cách viết`, moiCap(tach, x.filter((a) => !/^[A-Z]+\d{1,2}$/.test(a)), z)]] : []),
    ];
  }))),
  ...Object.fromEntries(["BS1612", "S1010", "S212", "S503.08", "S6.01-37", "S1006-37", "BS10.03", "S5-03"].map((ma) => [`chung ${ma}, chưa chắc căn nào, không dấu nào khác`, (m) => tach(m, thue("a", { maCan: S(ma) }), thue("b", { maCan: S(ma) }), ma)])),
  ...Object.fromEntries(["S5.03.0812", "S503.0812", "S923.05", "GS2.1215"].map((ma) => [`chung ${ma}, đủ căn`, (m) => chung(m, thue("a", { maCan: S(ma) }), thue("b", { maCan: S(ma) }), ma)])),
  ...Object.fromEntries(Object.entries(DANG_MA).map(([dang, [ma, cung, khacCan]]) => [`dạng ${dang} (${ma})`, (m) => {
    const t = (id, x) => anh(id, { maCan: S(x) });
    for (const x of [ma, ...cung]) { chung(m, t("a", ma), t("b", x), `${ma} với ${x}`); chung(m, t("a", x), t("b", ma), `${x} với ${ma}`); }
    for (const x of khacCan) { tach(m, t("a", ma), t("b", x), `${ma} với ${x}`); tach(m, t("a", x), t("b", ma), `${x} với ${ma}`); }
  }])),
  "dạng một chữ kèm năm, sáu số": (m) => { const t = (id, h, c) => anh(id, { maHang: S(h), maCan: S(...c) }); chung(m, t("a", "S90812", []), t("b", "S90812", []), "cùng mã"); tach(m, t("a", "S90812", []), t("b", "S91015", []), "khác mã"); tach(m, t("a", "S120815", []), anh("b", { maCan: S("S12.0915") }), "S120815 với S12.0915"); chung(m, t("a", "S120815", []), anh("b", { maCan: S("S12.0815") }), "S120815 với S12.0815"); },
  "toà không số phân khu với toà có số phân khu, đã nói căn": (m) => { tach(m, anh("a", { maCan: S("S7.0237") }), anh("b", { maCan: S("S7.03") }), "S7.0237 với S7.03"); chung(m, anh("a", { maCan: S("S7.0237") }), anh("b", { maCan: S("S7.02") }), "S7.0237 với S7.02"); },
  "chung tên toà, khác số phân khu": (m) => tach(m, anh("a", { maCan: S("S10", "S10.03") }), anh("b", { maCan: S("S10", "S10.08") }), "S10.03 với S10.08"),
  ...Object.fromEntries(TU_CHU.map(([ten, a, b, noi, mong]) => [`từ chữ bài: ${ten}`, (m) => (mong ? chung : tach)(m, tuChu("a", a, noi), tuChu("b", b, noi), `«${a}» với «${b}»`)])),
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
  ["AC-1", "mã trục nhận cả tin thuê", "if (!laThue(a) && giongHet", "if (giongHet", "thuê: tên toà có số phân khu không phải dấu nhận"],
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
  ["AC-1", "không lọc mốc thời gian ở mã môi giới", "const ma = [...t.maCan].filter((x) => !MOC_NAM_THUE.test(x))", "const ma = [...t.maCan]", "mốc thời gian không phải mã tin môi giới"],
  ["AC-2", "mốc năm tính là mã viết liền", "const ma = [...t.maCan].filter((x) => !MOC_NAM_THUE.test(x))", "const ma = [...t.maCan]", "chung ảnh, mốc năm không phải số căn viết liền"],
  ["AC-2", "số căn tầng 20 tính là mốc năm", "(?:T|Q|QUY|QUI|LS|NAM)\\d{1,2}20[23]\\d|Q(?:UY|UI)?[1-4][.\\-]20[23]\\d)$/;\n/** Hai hay ba", "[A-Z]{1,4}\\d{1,2}20[23]\\d)$/;\n/** Hai hay ba", "từ chữ bài: tầng 20, số căn trông như năm, khác toà"],
  ...TRAI.map(([ten]) => ["AC-2", `bỏ dấu loại ${ten}`, `${nguon.split("\n").find((l) => l.trim().startsWith(`["${ten}",`))}\n`, "", `chung ảnh mà trái ${ten}`]),
  ["AC-2", "bỏ luật số phòng", " && !khac(a.pn, b.pn)", "", "chung mã mà khác số phòng"],
  ["AC-2", "bỏ loại nhà", '"da", t.duAn, t.loaiNha]', '"da", t.duAn]', "chung ảnh mà khác loại nhà"],
  ["AC-2", "bỏ luật giá", " && !lech(a.gia, b.gia, NGUONG.gia)", "", "chung ảnh mà lệch giá"],
  ["AC-2", "nới số tin mang ảnh", "ANH_TOI_DA = 6", "ANH_TOI_DA = 7", "ảnh ở bảy tin thì không"],
  ["AC-2", "siết số tin mang ảnh", "ANH_TOI_DA = 6", "ANH_TOI_DA = 5", "ảnh ở sáu tin còn nhận"],
  ["AC-2", "đếm ảnh trong tin đem gom", "anhDungTran(moiTin);", "anhDungTran(tin);", "ảnh ở ba tin có nhãn và năm tin không nhãn"],
  ["AC-2", "không xét số phòng của ảnh", " || x.pn.size > 1", "", "ảnh ở tin thứ ba khác số phòng"],
  ["AC-2", "số phòng trống tính là khác", "if (t.pn != null) x.pn.add(t.pn);", "x.pn.add(t.pn);", "ảnh ở tin thứ ba trống số phòng"],
  ["AC-2", "không quy gạch nối về dấu chấm", 'goc.replace(/[-_]/g, ".")', "goc", "từ chữ bài: toà gạch nối và toà viết liền"],
  ["AC-2", "không đọc toà viết liền", 'toaPhu: mau("[. ]?(', 'toaPhu: mau("[. ](', "S1003 và S10.03 là một toà"],
  ["AC-2", "toà viết liền tính là mã căn đầy đủ", "return { muc: 1, khoa: null, doc };", "return { muc: 2, khoa: ma, doc };", "chung S1003, không dấu nào khác"],
  ["AC-2", "mã chưa nói tầng tính là đủ căn", "Number(m[1]) >= 20 ?", "true ?", "chung S503.08, chưa chắc căn nào, không dấu nào khác"],
  ["AC-2", "tầng từ 20 cũng coi là chưa chắc", "Number(m[1]) >= 20 ?", "false ?", "chung S923.05, đủ căn"],
  ["AC-2", "hai ba chữ và bốn số là mã môi giới", " && !TOA_BON_SO.test(ma)", "", "chung BS1612, chưa chắc căn nào, không dấu nào khác"],
  ["AC-2", "số giữa chỉ đọc là tầng", '{ toa, phu: "", tang: Number(so), truc }, { toa, phu: so.padStart(2, "0"), truc }', '{ toa, phu: "", tang: Number(so), truc }', "toà phân khu, chưa nói tầng, chung ảnh: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "số giữa chỉ đọc là số phân khu", '{ toa, phu: "", tang: Number(so), truc }, { toa, phu: so.padStart(2, "0"), truc }', '{ toa, phu: so.padStart(2, "0"), truc }', "toà hai số, chung ảnh: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "toà không số phân khu hợp với mọi số phân khu", '{ toa, phu: "", tang: Number(so), truc }', "{ toa, tang: Number(so), truc }", "toà không số phân khu với toà có số phân khu, đã nói căn"],
  ["AC-2", "số phân khu không hơn gì tên toà", "return { muc: 1, khoa: null, doc };", "return { muc: 0, khoa: null, doc };", "chung tên toà, khác số phân khu"],
  ["AC-2", "toà bốn số không đọc là trục", 'if (/^[A-Z]{2}/.test(ma)) doc.push(', "if (false) doc.push(", "toà bốn số, chung mã, chung ảnh: cùng toà cùng căn thì gom ở mọi cách viết"],
  ["AC-2", "trục của toà bốn số không nói gì về số phân khu", 'doc.push({ toa: m[0], phu: "", truc: m[1] })', "doc.push({ toa: m[0], truc: m[1] })", "chung ảnh và mã môi giới, số căn viết liền khác nhau"],
  ["AC-2", "mã viết liền ở lại mã căn", "maCan: new Set(ma.filter((x) => !laMaLien(x)))", "maCan: new Set(ma)", "chung mã môi giới, khác căn"],
  ["AC-2", "số căn viết liền vẫn tính là mã môi giới", "if (!la || !t.maLien?.has(ma)) moiGioi", "moiGioi", "từ chữ bài: số căn viết liền một bên, mã môi giới bên kia"],
  ["AC-2", "số căn viết liền không làm dấu nhận", "[...san(t).ma, ...docLien(t, u).can].filter", "san(t).ma.filter", "từ chữ bài: số căn viết liền với mã có chấm, cùng căn"],
  ["AC-2", "chung mã viết liền gỡ được chỗ trái ở toà", "roiMa(san(a).ma, san(b).ma, hopMaThue) || ", "", "từ chữ bài: chung số căn viết liền mà mỗi bên còn một toà khác"],
  ["AC-2", "trục viết rời coi là tên toà", "  if ((m = ma.match(/^XX", "  if (false && (m = ma.match(/^XX", "từ chữ bài: trục viết rời, khác trục"],
  ["AC-2", "trục viết rời không ghép với toà", "docCacMa([...t.maCan])", "[...t.maCan].map(docMaThue)", "từ chữ bài: trục viết rời, khác toà"],
  ["AC-2", "tầng 0 vẫn là chắc một căn", "khoa: Number(m[1]) ? ", "khoa: true ? ", "từ chữ bài: tầng 0 không có thật nên mã ấy không chắc một căn"],
  ["AC-2", "không so hai mã viết liền riêng", "if (chung(a.maHang, b.maHang) && coMaRieng(a, b) && coMaRieng(b, a)) return true;", "", "chung mã môi giới, số căn viết liền khác nhau"],
  ["AC-2", "một bên thêm mã viết liền đã tách", "coMaRieng(a, b) && coMaRieng(b, a)", "(coMaRieng(a, b) || coMaRieng(b, a))", "chung mã môi giới, chỉ một bên thêm mã viết liền"],
  ["AC-2", "số căn viết liền không so với mã có chấm", " || roiMa([...san(a).ma, ...docLien(a, b).can], [...san(b).ma, ...docLien(b, a).can], hopMaThue)", "", "chung mã môi giới, một bên viết liền một bên có chấm, khác căn"],
  ["AC-2", "chỉ đọc mã viết liền của một bên", "...san(b).ma, ...docLien(b, a).can]", "...san(b).ma]", "toà hai chữ cái, chung ảnh: khác toà thì tách ở mọi cách viết"],
  ["AC-2", "mã môi giới nào cũng đọc là số căn", "minh.length + kia.length > 0 && ", "", "chung ảnh, mã môi giới khác chữ với toà"],
  ["AC-2", "chỉ xét toà mà chính tin ấy ghi", "minh.length + kia.length > 0", "minh.length > 0", "từ chữ bài: số căn viết liền, toà kia chỉ bài kia nhắc"],
  ["AC-2", "mã viết liền đọc là số căn dù không khớp toà của chính tin", "&& hop(minh) &&", "&&", "từ chữ bài: mã riêng không khớp toà của chính tin thì không phải số căn"],
  ["AC-2", "mã chung chỉ xét toà của một bên", " && (!u.maHang.has(ma) || hop(kia))", "", "chung số căn viết liền, một bên kể thêm toà khác"],
  ["AC-2", "bán và thuê chung ngăn", '[laThue(t), "da"', '["da"', "bán và thuê chung ảnh"],
  ["AC-2", "chỉ đòi hợp với một tin của nhóm", "A.every((x) => B.every((y) => hopNhau(x, y)))", "A.some((x) => B.some((y) => hopNhau(x, y)))", "bắc cầu m²: A có, B và C thiếu"],
  ["AC-2", "chỉ đòi hợp với một tin của nhóm (ảnh)", "A.every((x) => B.every((y) => hopNhau(x, y)))", "A.some((x) => B.some((y) => hopNhau(x, y)))", "bắc cầu ảnh: A trái C"],
];
for (const [ac, ten, cu, moi, ca] of PHA) test(`GT21-${ac} chiều đỏ: ${ten}`, async () => {
  const d = caDo(await banPha(cu, moi), ac === "AC-1" ? AC1 : AC2);
  assert.ok(d.includes(ca), `${ten}: ca «${ca}» phải đỏ, đang đỏ: ${d.join(" · ") || "không ca nào"}`);
});
