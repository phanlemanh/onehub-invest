/**
 * PB43 (so-nha-khong-ra-ngoai) — tên đường ra ngoài không mang số nhà, số ngõ; tên đường tự nó có số thì nguyên.
 * Bảng viết trước theo hợp đồng AC-1, AC-2, AC-3; địa chỉ tự đặt. Test thuần, không chạm DB:
 *   cd data-api && node --import tsx --test test/ten-duong.test.ts
 * Thông điệp ghim: «PB43 còn số nhà: <ô>», «PB43 còn số ngõ: <ô>», «PB43 cắt nhầm tên đường: <ô>».
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { tenDuong } from "../src/lib/ten-duong.js";

type Ham = (raw: string | null | undefined) => string | null;
type Bang = readonly (readonly [string, string | null])[];

const SO_NHA: Bang = [
  ["12 Phố Huế", "Phố Huế"], ["458/3A Minh Khai", "Minh Khai"], ["1041/62/12 Trần Xuân Soạn", "Trần Xuân Soạn"],
  ["45A Lý Thường Kiệt, Phường 14, Quận 10", "Lý Thường Kiệt, Phường 14, Quận 10"], ["12bis Nguyễn Huệ", "Nguyễn Huệ"],
  ["10-12 Hàm Nghi", "Hàm Nghi"], ["10 - 12 Hàm Nghi", "Hàm Nghi"], ["1234 Huỳnh Tấn Phát", "Huỳnh Tấn Phát"],
  ["Số nhà 17 Lê Lợi", "Lê Lợi"], ["nhà số 17 Lê Lợi", "Lê Lợi"], ["Số 45 Đường Phan Văn Hớn", "Đường Phan Văn Hớn"],
  ["số 5, đường Thạnh Xuân 22, Quận 12", "đường Thạnh Xuân 22, Quận 12"], ["Số 2A, đường Thạnh Xuân 22", "đường Thạnh Xuân 22"],
  ["Lô A1-2 đường Lê Văn Duyệt", "đường Lê Văn Duyệt"], ["Lô P4 Nguyễn Lương Bằng", "Nguyễn Lương Bằng"],
  ["Trần Phú 123/4", "Trần Phú"], ["Trần Phú 123/4B, Phường 5", "Trần Phú, Phường 5"], ["Trần Phú số 45", "Trần Phú"],
  ["9/12, Nguyễn Thị Minh Khai, Thuận Giao", "Nguyễn Thị Minh Khai, Thuận Giao"], ["đường Trần Phú số nhà 45", "đường Trần Phú"],
  ["K123/45 Hoàng Diệu", "Hoàng Diệu"], ["45 Xã Đàn", "Xã Đàn"], ["45 Ấp Bắc, Phường 13", "Ấp Bắc, Phường 13"],
  ["Đc: 12/3 Đường Nguyễn Văn Linh", "Đường Nguyễn Văn Linh"],
  ["12", null], ["Số 12", null], ["45/6", null], ["27CL", null], ["4m", null], ["Lô A1-2", null], [".", null],
  ["12, Phường 5, Quận 8", null], ["45/6, Phường Phú Hòa, Thành phố Thủ Dầu Một, Bình Dương", null],
  ["12, Phường 5, Đường Lê Lợi", "Phường 5, Đường Lê Lợi"], ["Số 12 đường", null],
];
/** Số có gạch chéo: ngày trong danh sách và số ngoài danh sách, mỗi loại năm chỗ đứng. */
const GACH_CHEO: Bang = [
  ["30/4", "30/4"], ["30/4 Phan Văn Hớn", "Phan Văn Hớn"], ["Trần Phú 30/4", "Trần Phú"], ["Đường 30/4", "Đường 30/4"], ["Hẻm 45 30/4", "Hẻm 30/4"],
  ["45/6", null], ["45/6 Phan Văn Hớn", "Phan Văn Hớn"], ["Trần Phú 45/6", "Trần Phú"], ["Đường 45/6", null], ["Hẻm 45 45/6", null],
];

/** Mười hai họ tên đường mang số; phần tử đầu mỗi họ dùng cho ma trận ghép. */
const HO: Record<string, readonly string[]> = {
  "đường số": ["Đường số 7", "đường số 12A", "Đường số 10 - CL"],
  "quốc lộ": ["Quốc lộ 13", "QL1A", "Đường Quốc lộ 1K"],
  "tỉnh lộ": ["Tỉnh lộ 10", "ĐT 743", "Đường tỉnh 743A"],
  "hương lộ": ["Hương lộ 2", "Đường Hương lộ 80B"],
  "liên khu, liên ấp": ["Liên khu 4-5", "Đường liên ấp 2 - 6", "Liên khu 4/5"],
  "đường huyện": ["Đường huyện 402", "ĐH 409", "DX 006"],
  "vành đai": ["Vành đai 3", "Đường Vành đai 2"],
  "mã chữ": ["D2", "Đường N7", "TX22"],
  "địa danh": ["Thạnh Lộc 15", "Lái Thiêu 107", "An Thượng 2, Phường Mỹ An"],
  "tháng": ["3 Tháng 2", "Đường Cách Mạng Tháng 8", "Đường 19 tháng 5"],
  "ngày": ["30/4", "Đường 3/2", "Đường 30/4, Phường Phú Hòa"],
  "số kèm chữ": ["Đường 379A", "Đường 16B"],
};
const HO_DAU = Object.values(HO).map((ds) => ds[0]);
const NGUYEN = [...Object.values(HO).flat(), "2 Bà Trưng", "Kênh 19/5", "Đường Hiệp Thành 13 nối dài", "Ngã 4 Bình Phước"];
const TIEN_TO = [["12 ", ""], ["Số 12 ", ""], ["Hẻm 12 ", "Hẻm "]] as const;

/** Bốn loại cụm × năm chỗ đứng: đầu ô · sau «Đường» · cuối ô · lồng nhau · một mình. */
const LOAI = [["Ngõ", "ngõ"], ["Ngách", "ngách"], ["Hẻm", "hẻm"], ["Kiệt", "kiệt"]] as const;
const NGO: Bang = LOAI.flatMap(([hoa, thuong]) => [
  [`${hoa} 254 Phạm Văn Chiêu`, `${hoa} Phạm Văn Chiêu`], [`Đường ${thuong} 25/3 Phạm Văn Chiêu`, `${hoa} Phạm Văn Chiêu`],
  [`Tôn Thất Tùng ${thuong} 86`, `${hoa} Tôn Thất Tùng`], [`Ngách 12/3 ${thuong} 45 Láng`, `${hoa} Láng`], [`${hoa} 45`, null],
] as [string, string | null][]);
const NGO_THEM: Bang = [
  ["hem 45 Le Van Sy", "Hẻm Le Van Sy"], ["ngo 45 Lang", "Ngõ Lang"], ["ngach 45 Lang", "Ngách Lang"], ["kiet 45 Nui Thanh", "Kiệt Nui Thanh"],
  ["Hẻm 4m Lê Văn Sỹ", "Hẻm Lê Văn Sỹ"], ["hẻm 3,5m Lê Văn Sỹ", "Hẻm Lê Văn Sỹ"],
  ["Lý Thường Kiệt", "Lý Thường Kiệt"], ["12 Lý Thường Kiệt", "Lý Thường Kiệt"], ["Lý Thường Kiệt 123/4", "Lý Thường Kiệt"],
  ["Hẻm 45 Lý Thường Kiệt", "Hẻm Lý Thường Kiệt"], ["Ngõ Hòa Bình", "Ngõ Hòa Bình"],
  ["Ngõ 45, Đường Láng, Phường Láng Hạ", "Ngõ Đường Láng, Phường Láng Hạ"], ["Láng ngõ 45 ngách 12", "Ngõ Láng"],
  ["Đường 123 Cao Lỗ", "Đường Cao Lỗ"], ["Hẻm 45, Phường 5", null], ["45 Hẻm 12 Đường số 7", "Hẻm Đường số 7"],
];
const BIEN: Bang = [
  // «Thông» không phải «thôn»; gạch dài đứng đầu hay nối hai số nhà.
  ["12 Thông Thiên Học", "Thông Thiên Học"], ["Hẻm 45 Thông Tây Hội", "Hẻm Thông Tây Hội"], ["45 thôn Đoài", null],
  ["– 123 đường Trần Phú", "đường Trần Phú"], ["12 – 14 Lê Lợi", "Lê Lợi"],
  // Số dính liền tên; tổ đứng trước tên đường; «5/tr» là giá, không phải số nhà.
  ["45Thành Thái", "Thành Thái"], ["Hẻm 4-Tổ 45 đường Bắc Hải", "Hẻm Tổ 45 đường Bắc Hải"], ["Lô góc giá 5/tr M", "Lô góc giá 5/tr M"], ["Đường 12Bis", "Đường 12Bis"],
  ["", null], ["   ", null], [",", null], ["Lê Lợi".normalize("NFD"), "Lê Lợi"], ["HẺM 45 ĐƯỜNG SỐ 7", "Hẻm ĐƯỜNG SỐ 7"],
  ["Hẻm 45 Đường số 7".normalize("NFD"), "Hẻm Đường số 7"], ["Số 12ngõ 45 Láng", "Ngõ Láng"], ["12-Định Công", "Định Công"],
  ["1/Võ Thị Sáu", "Võ Thị Sáu"], ["12/ Ao Đôi", "Ao Đôi"], ["Ngách 234-Ngọc Thụy", "Ngách Ngọc Thụy"], ["Ngách 12/34Đường Mỹ Đình", "Ngách Đường Mỹ Đình"],
  ["  Lê   Lợi ,Phường 5 ", "Lê Lợi, Phường 5"],
];

/** So bảng, gom mọi ô sai trước khi đỏ: một lượt chạy thấy hết. Trả số ô đã so. */
function soatBang(f: Ham, bang: Bang, nhan: string): number {
  const sai = bang.filter(([vao, ra]) => !Object.is(f(vao), ra)).map(([vao, ra]) => `${nhan}: ${vao} (mong ${ra}, được ${f(vao)})`);
  assert.equal(sai.length, 0, sai.join("\n"));
  return bang.length;
}
function soatNguyen(f: Ham): number {
  return soatBang(f, NGUYEN.map((v) => [v, v] as const), "PB43 cắt nhầm tên đường");
}
/** Ma trận 12 họ × 3 tiền tố: hết số của tiền tố, và phần tên còn nguyên. */
function soatGhep(f: Ham): number {
  let o = 0;
  const sai: string[] = [];
  for (const ten of HO_DAU) for (const [tt, chu] of TIEN_TO) {
    o++;
    const ra = f(tt + ten);
    if (ra?.startsWith("12") || /(?:số|hẻm) 12/iu.test(ra ?? "")) sai.push(`PB43 còn số nhà: ${tt}${ten} (được ${ra})`);
    if (!ra?.endsWith(ten) || ra !== chu + ten) sai.push(`PB43 cắt nhầm tên đường: ${tt}${ten} (được ${ra})`);
  }
  assert.equal(sai.length, 0, sai.join("\n"));
  return o;
}
const do_ = (f: () => unknown, thongDiep: string) => assert.throws(f, (e: Error) => { assert.ok(e.message.includes(thongDiep), `chiều đỏ phải ghim «${thongDiep}», được: ${e.message.slice(0, 300)}`); return true; });

test("PB43-AC-1 bỏ số nhà", () => {
  assert.equal(soatBang(tenDuong, SO_NHA, "PB43 còn số nhà"), 35);
  assert.equal(soatBang(tenDuong, GACH_CHEO, "PB43 còn số nhà"), 10);
  const cu: Ham = (raw) => raw?.replace(/^[\d\s/.,-]+/, "").trim() || null;
  do_(() => soatBang(cu, SO_NHA, "PB43 còn số nhà"), "PB43 còn số nhà: Trần Phú 123/4");
});

test("PB43-AC-2 tên đường mang số giữ nguyên", () => {
  assert.equal(HO_DAU.length, 12);
  assert.ok(soatNguyen(tenDuong) >= 24);
  assert.equal(soatGhep(tenDuong), 36);
  // Bản bỏ bước bảo vệ: cắt mọi số đứng đầu, kể cả «3» của «3 Tháng 2».
  do_(() => soatNguyen((r) => tenDuong(r?.replace(/^\d+\s+(?=\p{L})/u, ""))), "PB43 cắt nhầm tên đường: 3 Tháng 2");
  // Bản bảo vệ trọn ô: thấy tên có số ở đâu là trả nguyên ô.
  do_(() => soatGhep((r) => (/đường số \d/iu.test(r ?? "") ? r! : tenDuong(r))), "PB43 còn số nhà: 12 Đường số 7");
});

test("PB43-AC-3 cụm ngõ", () => {
  assert.equal(soatBang(tenDuong, NGO, "PB43 còn số ngõ"), 20);
  assert.equal(soatBang(tenDuong, NGO_THEM, "PB43 còn số ngõ"), 16);
  // Bản chỉ bỏ số nhà: ô mở đầu bằng cụm ngõ thì trả nguyên.
  do_(() => soatBang((r) => (/^(?:ngõ|ngách|hẻm|kiệt)/iu.test(r ?? "") ? r! : tenDuong(r)), NGO, "PB43 còn số ngõ"), "PB43 còn số ngõ: Hẻm 254 Phạm Văn Chiêu");
  // Bản coi mọi chữ «kiệt» là cụm.
  do_(() => soatBang((r) => tenDuong(r)?.replace(/\s*kiệt$/iu, "") ?? null, NGO_THEM, "PB43 cắt nhầm tên đường"), "PB43 cắt nhầm tên đường: Lý Thường Kiệt");
});

test("PB43 ca biên", () => {
  assert.equal(soatBang(tenDuong, BIEN, "PB43 ca biên"), 22);
  assert.equal(tenDuong(null), null);
  assert.equal(tenDuong(undefined), null);
  // Chạy lại trên chính đầu ra không đổi thêm gì. Trừ «Hẻm 30/4»: đứng một mình thì 30/4 là số hẻm, không phải ngày.
  for (const [vao, ra] of [...SO_NHA, ...GACH_CHEO, ...NGO, ...NGO_THEM, ...BIEN]) { if (ra === "Hẻm 30/4") continue; const a = tenDuong(vao); assert.equal(tenDuong(a), a, `không ổn định: ${vao}`); }
});
