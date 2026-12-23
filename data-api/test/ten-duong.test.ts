/**
 * PB43 (so-nha-khong-ra-ngoai) — tên đường ra ngoài không mang số nhà, số ngõ; tên đường tự nó có số thì nguyên.
 * Bảng viết trước theo hợp đồng AC-1, AC-2, AC-3; địa chỉ tự đặt. Test thuần, không chạm DB:
 *   cd data-api && node --import tsx --test test/ten-duong.test.ts
 * Thông điệp ghim: «PB43 còn số nhà: <ô>», «PB43 còn số ngõ: <ô>», «PB43 cắt nhầm tên đường: <ô>».
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { tenDuong } from "../src/lib/ten-duong.js";
import { loiCuaO, sinhO } from "./sinh-o-dia-chi.ts";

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
  ["12", null], ["Số 12", null], ["45/6", null], ["27CL", "27CL"], ["4m", null], ["Lô A1-2", null], [".", null],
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
  ["45Thành Thái", "Thành Thái"], ["Hẻm 4-Tổ 45 đường Bắc Hải", "Tổ 45 hẻm đường Bắc Hải"], ["Lô góc giá 5/tr M", "Lô góc giá 5/tr M"], ["Đường 12Bis", "Đường 12Bis"],
  ["", null], ["   ", null], [",", null], ["Lê Lợi".normalize("NFD"), "Lê Lợi"], ["HẺM 45 ĐƯỜNG SỐ 7", "Hẻm ĐƯỜNG SỐ 7"],
  ["Hẻm 45 Đường số 7".normalize("NFD"), "Hẻm Đường số 7"], ["Số 12ngõ 45 Láng", "Ngõ Láng"], ["12-Định Công", "Định Công"],
  ["1/Võ Thị Sáu", "Võ Thị Sáu"], ["12/ Ao Đôi", "Ao Đôi"], ["Ngách 234-Ngọc Thụy", "Ngách Ngọc Thụy"], ["Ngách 12/34Đường Mỹ Đình", "Ngách Đường Mỹ Đình"],
  ["  Lê   Lợi ,Phường 5 ", "Lê Lợi, Phường 5"],
];

/** Danh sách ngày đóng của AC-2, đủ mười ngày. */
const MUOI_NGAY = ["3/2", "8/3", "26/3", "30/4", "1/5", "19/5", "27/7", "2/9", "23/9", "22/12"];
const NGAY_CHO_DUNG = (n: string): Bang => [[n, n], [`Đường ${n}`, `Đường ${n}`], [`Đường ${n}, Phường 5`, `Đường ${n}, Phường 5`],
  [`12 Đường ${n}`, `Đường ${n}`], [`Hẻm 45 Đường ${n}`, `Hẻm Đường ${n}`], [`Đường ${n} số 45`, `Đường ${n}`], [`Đường ${n} 45/6`, `Đường ${n}`],
  [`${n} Lê Lợi`, "Lê Lợi"], [`Lê Lợi ${n}`, "Lê Lợi"]];
/** Số nhà đứng SAU tên đường mang số. */
const HAU_TO = [" 123/45", " số 45", " số nhà 45", " hẻm 45"] as const;
/** Đơn vị hành chính đứng trước tên đường, cùng đoạn hay khác đoạn. */
const DON_VI = ["Tổ 5", "Ấp 2", "Khu phố 3", "KP3", "Phường 14", "Xã Tân Lập", "Thôn Đoài"];
const DON_VI_BANG: Bang = [
  ...DON_VI.flatMap((dv) => [
    [`${dv} số nhà 45 đường Lê Lợi`, `${dv} đường Lê Lợi`], [`${dv} số 45 Lê Lợi`, `${dv} Lê Lợi`], [`${dv} 45/6 Lê Lợi`, `${dv} Lê Lợi`],
    [`${dv} hẻm 45 Lê Lợi`, `${dv} hẻm Lê Lợi`], [`${dv}, 45 Lê Lợi`, `${dv}, Lê Lợi`], [`${dv}, hẻm 45/6 Lê Lợi`, `${dv}, Hẻm Lê Lợi`],
    [`${dv} hẻm 45`, null], [`45 ${dv}`, null], [dv, dv], [`${dv} đường số 7`, `${dv} đường số 7`],
  ] as [string, string | null][]),
  ["12, tổ 5, Lê Lợi, Phường 3", "tổ 5, Lê Lợi, Phường 3"], ["Hẻm 12, tổ 5, Lê Lợi, Phường 3", "tổ 5, Hẻm Lê Lợi, Phường 3"],
  // Sau tổ, ấp mà không có phường theo sau: tên viết trống là phường, không phải đường.
  ["45/6 Tổ 28 KP2, Tân Lập", "Tổ 28 KP2, Tân Lập"], ["45, Khu phố 3, P. Tân Lập, TP. Tân An", null], ["45 Phường 5, Tân An, Long An", null], ["ngõ 45 P.Lê Lợi, Tân Lập", "Ngõ P.Lê Lợi, Tân Lập"],
  ["Ấp 1, Phường Tân Lập (nay là TP Tân An);", "Ấp 1, Phường Tân Lập (nay là TP Tân An);"], ["Ấp 3/4", "Ấp 3/4"],
];
const MA_VA_NGOAC: Bang = [
  ["Hẻm B12/3 Lê Lợi", "Hẻm Lê Lợi"], ["Kiệt K12/3 Lê Lợi", "Kiệt Lê Lợi"], ["Hẻm A12 Lê Lợi", "Hẻm Lê Lợi"], ["Hẻm KC76 Lê Lợi", "Hẻm Lê Lợi"], ["Hẻm C7D Lê Lợi", "Hẻm Lê Lợi"],
  ["Hẻm D20", "Hẻm D20"], ["Hẻm TL54", "Hẻm TL54"], ["Hẻm 45 TL29", "Hẻm TL29"], ["Hẻm QL22b Kp Tân Lập", "Hẻm QL22b Kp Tân Lập"],
  ["Lê Lợi (hẻm 45)", "Hẻm Lê Lợi"], ["Lê Lợi (số 45)", "Lê Lợi"], ["(Số 45) Lê Lợi", "Lê Lợi"], ["Số 45 (cũ 12) Lê Lợi", "Lê Lợi"], ["45A Lê Lợi (số mới 1242)", "Lê Lợi"],
  ["Lê Lợi (nối dài)", "Lê Lợi (nối dài)"], ["Lê Lợi (Quốc lộ 13)", "Lê Lợi (Quốc lộ 13)"],
  ["123 Mặt Tiền Lê Lợi", "Mặt Tiền Lê Lợi"], ["12/3 mặt tiền Lê Lợi", "mặt tiền Lê Lợi"], ["Nhà số 12 mặt tiền Lê Lợi", "mặt tiền Lê Lợi"], ["Số 45 cũ Lê Lợi", "Lê Lợi"], ["12 mới Lê Lợi", "Lê Lợi"],
  ["2 mặt tiền Lê Lợi", "2 mặt tiền Lê Lợi"], ["Nhà 2 lầu Lê Lợi", "Nhà 2 lầu Lê Lợi"], ["7 nối dài", "7 nối dài"], ["Quốc lộ 13 cũ", "Quốc lộ 13 cũ"], ["Số 3 Tháng 2", "Số 3 Tháng 2"],
];

/** Chạy hàm trên mọi ô của bộ sinh; trả số ô. */
function soatSinh(f: Ham): number {
  let o = 0;
  const sai = new Map<string, number>(), vd: string[] = [];
  for (const x of sinhO()) {
    o++;
    const loi = loiCuaO(x, f(x.vao));
    if (!loi) continue;
    sai.set(loi, (sai.get(loi) ?? 0) + 1);
    if (vd.length < 10) vd.push(`PB43 ${loi}: ${x.vao} (được ${f(x.vao)})`);
  }
  assert.equal(sai.size, 0, `${[...sai].map(([k, n]) => `${n} ô ${k}`).join(", ")}\n${vd.join("\n")}`);
  return o;
}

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

test("PB43-AC-2 đủ mười ngày, và số nhà đứng sau tên mang số", () => {
  let o = 0;
  for (const n of MUOI_NGAY) o += soatBang(tenDuong, NGAY_CHO_DUNG(n), "PB43 cắt nhầm tên đường");
  assert.equal(o, 90);
  o = 0;
  for (const ten of HO_DAU) o += soatBang(tenDuong, HAU_TO.map((h) => [ten + h, h.includes("hẻm") ? `Hẻm ${ten}` : ten] as const), "PB43 còn số nhà");
  assert.equal(o, 48);
  // Bản quên một ngày trong danh sách.
  do_(() => soatBang((r) => (r === "Đường 2/9" ? null : tenDuong(r)), NGAY_CHO_DUNG("2/9"), "PB43 cắt nhầm tên đường"), "PB43 cắt nhầm tên đường: Đường 2/9");
});

test("PB43-AC-1, AC-3 số đứng sau phường, tổ, ấp; mã hẻm có chữ; số trong ngoặc", () => {
  assert.equal(soatBang(tenDuong, DON_VI_BANG, "PB43 còn số nhà"), 78);
  assert.equal(soatBang(tenDuong, MA_VA_NGOAC, "PB43 còn số ngõ"), 26);
  // Bản trả nguyên đoạn mở đầu bằng đơn vị hành chính.
  do_(() => soatBang((r) => (/^(?:tổ|ấp|khu phố|kp|phường|xã|thôn)/iu.test(r ?? "") ? r! : tenDuong(r)), DON_VI_BANG, "PB43 còn số nhà"), "PB43 còn số nhà: Tổ 5 số nhà 45 đường Lê Lợi");
});

test("PB43-AC-1, AC-2, AC-3 bộ sinh: tên đường × cách ghi số × chỗ đứng × kiểu gõ", () => {
  assert.ok(soatSinh(tenDuong) >= 90_000);
  // Bốn bản hỏng, mỗi bản một vế: để lọt «lô», xoá chữ cụm, cắt số của tên, trả trống.
  do_(() => soatSinh((r) => (/\S lô 871/iu.test(r ?? "") ? r! : tenDuong(r))), "ô còn số");
  do_(() => soatSinh((r) => tenDuong(r)?.replace(/(?:hẻm|ngõ|ngách) /giu, "") ?? null), "chữ cụm không đứng trước tên");
  do_(() => soatSinh((r) => tenDuong(r)?.replace(/Đường số 9/giu, "Đường") ?? null), "ô mất tên đường");
  do_(() => soatSinh((r) => (/Huyện Trân/iu.test(r ?? "") ? null : tenDuong(r))), "ô mất tên đường");
});

/** Các dạng người soát độc lập tìm ra trên ô thật 24/12 (số đã đổi). */
const SOAT_DOC_LAP: readonly (readonly [string, string | null])[] = [
  ["K664 Trưng Nữ Vương", "Trưng Nữ Vương"], ["K20", "K20"], ["K7 Starlake", "K7 Starlake"],
  ["Chung cư 282 Nguyễn Huy Tưởng", "Chung cư Nguyễn Huy Tưởng"], ["Mặt tiền 262 Trần Văn Kiểu", "Mặt tiền Trần Văn Kiểu"],
  ["The Garden - 99 Trần Bình", "The Garden - Trần Bình"], ["Nguyễn Văn Tưởng (hoặc 584 Huỳnh Tấn Phát)", "Nguyễn Văn Tưởng (hoặc Huỳnh Tấn Phát)"],
  ["Văn Cao (50 Hàm Nghi)", "Văn Cao (Hàm Nghi)"], ["Lô đất S6-1, Đường Nguyễn Lương Bằng, Quận 7", "Đường Nguyễn Lương Bằng, Quận 7"],
  ["Hẻn 958 An Dương Vương", "Hẻm An Dương Vương"], ["Nghách 149 ngõ 285 Đội Cấn", "Ngõ Đội Cấn"], ["Hẻm nhánh 141 Tám Danh", "Hẻm nhánh Tám Danh"],
  ["nhà bán hẻm 59 Bùi Tư Toàn", "nhà bán hẻm Bùi Tư Toàn"], ["B10 Ngõ 109 Trường Chinh", "Ngõ Trường Chinh"], ["D2 hẻm 45", "Hẻm D2"],
  ["720 a Điện Biên Phủ", "Điện Biên Phủ"], ["18 B", null], ["45 bis Lê Lợi", "Lê Lợi"], ["45+47 Lê Lợi", "Lê Lợi"], ["45 và 47 Lê Lợi", "Lê Lợi"],
  ["Tổ 5, hẻm 45, Lê Lợi", "Tổ 5, Hẻm Lê Lợi"],
  // Lượt chấm 2 nêu.
  ["Lê Lợi số 45 Phường 5", "Lê Lợi Phường 5"], ["Lê Lợi số 45 (gần chợ)", "Lê Lợi (gần chợ)"], ["Đường 30/4 45", "Đường 30/4"], ["Đường 3/2 45, Quận 10", "Đường 3/2, Quận 10"], ["Đường số 7 số 45 Phường 5", "Đường số 7 Phường 5"],
  ["Số 45 Huyện Trân Công Chúa, Phường 8, Vũng Tàu", "Huyện Trân Công Chúa, Phường 8, Vũng Tàu"], ["Hẻm 3 Tháng 2, Quận 10", "Hẻm 3 Tháng 2, Quận 10"], ["Ngõ 19 Tháng 5", "Ngõ 19 Tháng 5"], ["45 Thang Long", "Thang Long"],
  ["Số nhà A45 Lê Lợi", "Lê Lợi"], ["SN B12, Lê Lợi", "Lê Lợi"], ["Số TA15, Đường Lê Văn Khương", "Đường Lê Văn Khương"],
  ["số 19 ngách 43 ngõ 140 Trần Phú", "Ngõ Trần Phú"], ["Ngõ 45 Xã Đàn 2", "Ngõ Xã Đàn 2"], ["Đường số 35CL", "Đường số 35CL"], ["Đường số M1", "Đường số M1"], ["\uFF14\uFF15 Lê Lợi", "Lê Lợi"], ["\u200B45 Lê Lợi", "Lê Lợi"], ["45\u20446 Lê Lợi", "Lê Lợi"], ["Đường N7/12", "Đường N7"],
];
test("PB43 dạng do soát độc lập tìm ra", () => {
  for (const [v, mong] of SOAT_DOC_LAP) assert.equal(tenDuong(v), mong, `PB43 soát độc lập: ${v}`);
});

test("PB43-AC-2 chữ dễ nhầm là số nhà mà là tên đường hay lời tả", () => {
  for (const v of ["Đường Quốc Lô 50", "Hương Lô 80B", "Đường Lô 2 Ấp 1", "Tuyến Số 2", "Khu dân cư số 5", "Bán nhà 3 lầu Lê Lợi", "Khu phố Phú Hòa 1, phường Phú Đức", "Phường 5 đường 30/4", "Ấp 2 đường 45", "Cây Số 9", "Cầu Số 5", "Đường Đê Số 3", "Đuong số 4", "Đường 100 Bình Thới", "Đường 047 An Tây", "Đường 107B Khu dân cư số 2", "Căn hộ 8X Đầm Sen", "D1Mension", "MẶT TIỀN 30/4 – VŨNG TÀU"]) assert.equal(tenDuong(v), v);
  // Chữ Ð (U+00D0) gõ thay Đ.
  assert.equal(tenDuong("Hẻm 45 \u00D0ường số 4"), "Hẻm Đường số 4");
  assert.equal(tenDuong(`10°46'12.3"N 106°40'05.1"E`), null);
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
  // Chuỗi lặp bất thường: có trần độ dài nên không treo (trước khi có trần, ca đầu chạy 95 giây).
  // Chuỗi ghép từ hai tiếng bất kỳ trong từ vựng địa chỉ: dạng làm biểu thức chạy theo hàm mũ («Đường 30/4 số nhà số nhà … Lê Lợi»).
  const TIENG = ["số ", "nhà ", "số nhà ", "sn ", "hẻm ", "ngõ ", "lô ", "căn ", "đường ", "phường ", "tổ 5 ", "p5 ", "45 ", "45/", "4-", " - ", "30/4 ", "A1 ", "a", "Vũng Tàu ", "Lê ", "và ", "(", ". "];
  const LAP = ["", "Đường 30/4 ", "Tổ 5 ", "Lê Lợi ("].flatMap((dau) => TIENG.flatMap((a) => TIENG.map((b) => (dau + (a + b).repeat(60)).slice(0, 390) + "Lê Lợi")));
  for (const x of ["Tổ 5 " + "số 45 ".repeat(2000), "đường 1/2 ".repeat(1000), "hẻm 1/".repeat(3000), ...LAP]) {
    const t = performance.now(); tenDuong(x); const ms = performance.now() - t;
    assert.ok(ms < 1000, `PB43 chạy lâu: ${x.slice(0, 12)}… ${Math.round(ms)} ms`);
  }
  // Chạy lại trên chính đầu ra không đổi thêm gì. Trừ «Hẻm 30/4»: đứng một mình thì 30/4 là số hẻm, không phải ngày.
  for (const [vao, ra] of [...SO_NHA, ...GACH_CHEO, ...NGO, ...NGO_THEM, ...BIEN, ...DON_VI_BANG, ...MA_VA_NGOAC]) { if (ra === "Hẻm 30/4") continue; const a = tenDuong(vao); assert.equal(tenDuong(a), a, `không ổn định: ${vao}`); }
});

/** Hai người soát ngoài vòng chấm nêu 24/12 trước lượt 3: chữ lạ đứng trước số, cách gõ lạ, và các nhánh luật mà bộ test cũ không chạm. */
const SOAT_LUOT_3: readonly (readonly [string, string | null])[] = [
["35CL", "35CL"], ["56-TML", "56-TML"], ["đỗ văn dậy 1/", "đỗ văn dậy"], ["Phạm Văn Chiêu 252/", "Phạm Văn Chiêu"], ["Phạm Văn Chiêu 252/, Phường 5", "Phạm Văn Chiêu, Phường 5"], ["Times City 458 Minh Khai", "Times City Minh Khai"], ["Royal City 72A Nguyễn Trãi", "Royal City Nguyễn Trãi"], ["Saigon Pearl 92 Nguyễn Hữu Cảnh", "Saigon Pearl Nguyễn Hữu Cảnh"],
...["Nhà phố", "Nhà riêng", "Phòng trọ", "Văn phòng", "Kho", "Tòa", "Cao ốc", "MT", "MB", "HXH", "Gần", "Góc", "Cho thuê", "Biệt thự", "Khách sạn", "Villa", "Shophouse", "Kiot", "Dãy", "Tại", "Ngay"].flatMap((x) => [[`${x} 45 Lê Lợi`, `${x} Lê Lợi`], [`${x} 5 Lê Lợi`, `${x} Lê Lợi`]]),
["Hẻm nhựa 45 Lê Lợi", "Hẻm nhựa Lê Lợi"], ["Hẻm ba gác 45 Lê Lợi", "Hẻm ba gác Lê Lợi"], ["ngõ nhỏ 45 Láng", "ngõ nhỏ Láng"], ["45 Lê Lợi & 12 Hàm Nghi", "Lê Lợi & Hàm Nghi"], ["45 Lê Lợi và 12 Hàm Nghi", "Lê Lợi và Hàm Nghi"], ["45 Lê Lợi giao 12 Hàm Nghi", "Lê Lợi giao Hàm Nghi"], ["Bình Thạnh 45 Lê Lợi", "Bình Thạnh Lê Lợi"], ["Quận 3 - 45 Lê Lợi", "Quận 3 - Lê Lợi"],
["Thửa 628", null], ["Thửa đất số 61, tờ bản đồ số 71", null], ["P302 45 Láng", "Láng"], ["Phòng 302, 45 Láng", "Láng"], ["12/3 khu phố 2 đường Trần Phú, phường Tân Lập", "khu phố 2 đường Trần Phú, phường Tân Lập"], ["12/3 ấp 2 đường Trần Phú, xã Tân Kiên", "ấp 2 đường Trần Phú, xã Tân Kiên"], ["45/6 Ấp Tân Tiến đường Lê Lợi", "Ấp Tân Tiến đường Lê Lợi"], ["45 Tổ 5 KP2 đường Lê Lợi", "Tổ 5 KP2 đường Lê Lợi"],
["10an Duong Vuong P10 Q6", "an Duong Vuong P10 Q6"], ["45/6an dương vương", "an dương vương"], ["530 Tỉnh lô 10.an lạc bình tân", "Tỉnh lô 10.an lạc bình tân"], ["ĐHT14B ( Hẻm 666 Nguyễn Văn Quá)", "ĐHT14B ( hẻm Nguyễn Văn Quá)"], ["Đường n5 Ô Số 9", "Đường n5 Ô"],
["Chung cư số 45 Lê Lợi, Phường 5", "Chung cư Lê Lợi, Phường 5"], ["Nhà mặt phố số 45 Lê Lợi", "Nhà mặt phố Lê Lợi"], ["Nhà phố số 45 Lê Lợi", "Nhà phố Lê Lợi"], ["Ng. 45/12 P. Vọng, Hà Nội", "Ngõ P. Vọng, Hà Nội"], ["12 Ng. 45 P. Vọng", "Ngõ P. Vọng"], ["Ngh. 12 Ng. 45 Đ. Láng", "Ngõ Đ. Láng"],
["so 45 Le Loi", "Le Loi"], ["so nha 45 Le Loi", "Le Loi"], ["duong Le Loi so 45", "duong Le Loi"], ["Hem so 45 Le Loi", "Hẻm Le Loi"], ["45, Phuong 5, Quan 3", null], ["45 duong 3/2, quan 10", "duong 3/2, quan 10"], ["Lien khu 4/5", "Lien khu 4/5"], ["Đường 30/04, Phường 5", "Đường 30/04, Phường 5"], ["12 Đường 03/02, Quận 10", "Đường 03/02, Quận 10"], ["Đường 3/2 và Lê Hồng Phong", "Đường 3/2 và Lê Hồng Phong"], ["Góc 3/2 và Lê Hồng Phong", "Góc 3/2 và Lê Hồng Phong"],
["A45 đường Lê Lợi", "đường Lê Lợi"], ["A45, đường Lê Lợi, Phường 5", "đường Lê Lợi, Phường 5"], ["B2-15 Nguyễn Hữu Thọ", "Nguyễn Hữu Thọ"], ["LK5-12 đường Lê Trọng Tấn", "đường Lê Trọng Tấn"], ["C1-45 Phạm Hùng", "Phạm Hùng"], ["Lê Lợi/45", "Lê Lợi"], ["Lê Lợi/ 45", "Lê Lợi"], ["Lê Lợi/hẻm 45", "Hẻm Lê Lợi"], ["Lê Lợi. 45/6", "Lê Lợi"],
["📍 45/6 Lê Lợi, P.5", "Lê Lợi, P.5"], ["\"45/6 Lê Lợi\"", "Lê Lợi"], ["• 45 Lê Lợi", "Lê Lợi"], ["#45 Láng", "Láng"], ["No.45 Láng", "Láng"], ["Đ/c: 45 Lê Lợi", "Lê Lợi"], ["📍 Hẻm 45 Lê Lợi", "Hẻm Lê Lợi"], ["Số.45 Láng", "Láng"], ["Số-45 Láng", "Láng"], ["Số nhà - 45 Láng", "Láng"], ["SN.5 Láng", "Láng"], ["sô 45 Láng", "Láng"], ["Số mới 45 Lê Lợi", "Lê Lợi"], ["Số cũ 45, số mới 47 Lê Lợi", "Lê Lợi"], ["45 Lê Lợi (số cũ: 12/3)", "Lê Lợi"], ["45 Lê Lợi, số cũ 47", "Lê Lợi"],
["45nguyễn trãi", "nguyễn trãi"], ["45/6nguyễn trãi", "nguyễn trãi"], ["hẻm 45nguyễn trãi", "Hẻm nguyễn trãi"], ["Ngỏ 45 Láng", "Ngõ Láng"], ["Ngạch 12 ngõ 45 Láng", "Ngõ Láng"], ["Hẻm 45 và 47 Lê Lợi", "Hẻm Lê Lợi"], ["Hẻm 45 A Lê Lợi", "Hẻm Lê Lợi"], ["45 đến 49 Láng", "Láng"], ["Sát hẻm 45 Lê Lợi", "Sát hẻm Lê Lợi"], ["Phân lô ngõ 45/12 phố Vọng", "Phân lô ngõ phố Vọng"], ["Cách ngõ 45 Láng 50m", "Cách ngõ Láng 50m"], ["Láng (ngõ 45, số 7)", "Ngõ Láng"], ["Láng [ngõ 45]", "Ngõ Láng"],
["K45H6/7 Lê Lợi", "Lê Lợi"], ["K45-H6 Lê Lợi", "Lê Lợi"], ["K.45 Lê Lợi", "Lê Lợi"], ["Khóm 5 45 Lê Lợi", "Khóm 5 Lê Lợi"], ["Nhà nguyên căn 45 Lê Lợi", "Nhà nguyên căn Lê Lợi"], ["45 Đ số 7", "Đ số 7"], ["hẻm45 Lê Lợi", "Hẻm Lê Lợi"], ["Ngõ.45 Láng", "Ngõ Láng"], ["số45 Lê Lợi", "Lê Lợi"],
["Đại lộ 30/4", "Đại lộ 30/4"], ["45 Phố 30/4", "Phố 30/4"], ["45, Khu phố 5, Lê Lợi, Phường 3", "Khu phố 5, Lê Lợi, Phường 3"], ["Xóm 5 45 Lê Lợi", "Xóm 5 Lê Lợi"], ["Ly Thuong Kiet 45/6", "Ly Thuong Kiet"], ["Võ Tuấn Kiệt 45/6", "Võ Tuấn Kiệt"], ["Khu phố 3 45 Lê Lợi", "Khu phố 3 Lê Lợi"], ["45/6, Quận 8", null], ["Hẽm 45 Lê Lợi", "Hẻm Lê Lợi"], ["45 Lái Thiêu 107", "Lái Thiêu 107"], ["Hẻm 45 Đường 16B", "Hẻm Đường 16B"], ["Số 45 Đường N12", "Đường N12"], ["45 Lê Lợi p5 q3", "Lê Lợi p5 q3"], ["Phường 5 ngõ 45 Lê Lợi", "Phường 5 ngõ Lê Lợi"],
  ["Phường 5 - 45 - Lê Lợi", "Phường 5 - Lê Lợi"], ["45, Tổ 5, Lê Lợi", "Tổ 5, Lê Lợi"], ["45 tổ 5, Lê Lợi, Dĩ An", "tổ 5, Lê Lợi, Dĩ An"], ["Đường 30/4 hẻm 45 Tổ 5", "Hẻm Đường 30/4 Tổ 5"], ["Đường 30/4 45 - 47 Vũng Tàu", "Đường 30/4 - Vũng Tàu"], ["Đường 30/4 Hải Châu Đà Nẵng", "Đường 30/4 Hải Châu Đà Nẵng"], ["Bàu Cát 4 - 45/6", "Bàu Cát 4"], ["Hẻm 45 - 30/4", "Hẻm 30/4"],
  ["Lê Lợi 45 - 47/2, Phường 5", "Lê Lợi, Phường 5"], ["Hẻm 45 Lê Lợi 12 - 14/2", "Hẻm Lê Lợi"], ["Đường 30/4 - 145", "Đường 30/4"], ["Đường số 10 - 12", "Đường số 10 - 12"], ["Đông Thạnh 12 - 13", "Đông Thạnh 12 - 13"], ["Đường Lê Lợi - 12m", "Đường Lê Lợi - 12m"],
  ["Tổ 5 Láng ngõ 45 ngách 6", "Tổ 5 ngõ Láng"], ["Phường 5 Láng số 45", "Phường 5 Láng"], ["Phường 5 A45 Lê Lợi", "Phường 5 Lê Lợi"], ["Đường 3/2 45 Đà Lạt", "Đường 3/2 Đà Lạt"],
  // Đơn vị đứng trước, số đứng sau tên: tên đường không được mất.
  ["Phường 5 Lê Lợi số 45", "Phường 5 Lê Lợi"], ["Phường 5 đường 30/4 45 Vũng Tàu", "Phường 5 đường 30/4 Vũng Tàu"], ["Phường 5, Lê Lợi 45 Vũng Tàu", "Phường 5, Lê Lợi Vũng Tàu"], ["45 Phường 5 Lê Lợi", "Phường 5 Lê Lợi"],
  ["Phường 5 D2 số 45", "Phường 5 D2"], ["Phường 5 Lê Lợi hẻm 45", "Phường 5 hẻm Lê Lợi"], ["Phường 5 Lê Lợi, hẻm 45, Quận 3", "Phường 5 hẻm Lê Lợi, Quận 3"], ["45 Phường 5 Gò Vấp", null], ["Phường 5 số 45", null],
  // Phố trùng tên quận, thành phố: số đứng trước là số nhà. «Đường <ngày> <thành phố>» thì ngày là tên.
  ["30/4 Cầu Giấy", "Cầu Giấy"], ["3/2 Đống Đa", "Đống Đa"], ["1/5 Hoàng Mai, Phường Tương Mai", "Hoàng Mai, Phường Tương Mai"], ["A45 Cầu Giấy", "Cầu Giấy"], ["B12 Hải Phòng", "Hải Phòng"], ["A1-45 Đống Đa", "Đống Đa"], ["LK12 Hoàng Mai", "Hoàng Mai"],
  ["Quán 45 Cầu Giấy", "Quán Cầu Giấy"], ["Mặt tiền đường 145 Đống Đa", "Mặt tiền đường Đống Đa"], ["45 Đống Đa", "Đống Đa"], ["Đường 30/4 Vũng Tàu", "Đường 30/4 Vũng Tàu"], ["45/6 đường 3/2 Cần Thơ", "đường 3/2 Cần Thơ"], ["Đường 30/4 45/6 Vũng Tàu", "Đường 30/4 Vũng Tàu"], ["Đường 30/4 số 45 Vũng Tàu", "Đường 30/4 Vũng Tàu"], ["Đường 30/4 Vũng Tàu số 45", "Đường 30/4 Vũng Tàu"], ["Đường 30/4 45 Vũng Tàu", "Đường 30/4 Vũng Tàu"], ["Đường 3 Tháng 2 45 Cần Thơ", "Đường 3 Tháng 2 Cần Thơ"], ["Đường số 15 và 20", "Đường số 15 và 20"],
  ["E3-48 KĐT Phước Đông", "KĐT Phước Đông"], ["45 TCH21 Tân Chánh Hiệp", "TCH21 Tân Chánh Hiệp"], ["Thạnh Lộc 12.45", "Thạnh Lộc"],
  // Tên thật mà bản thử của chốt từng cắt nhầm.
  ...["Ngã 4 Bảy Hiền", "Đường Đông Thạnh 2-3", "Đường ĐT.741", "Đường ĐX - 042", "Đường Vành Đai 2.5", "Đường Tập đoàn 7 Phước Bình", "Thạnh Lộc 29 chợ cầu đồng", "Đường 107B Khu dân cư số 2 Tân Thạnh Đông- Củ Chi", "Căn hộ 8X Đầm Sen", "D8 KDC Thuận Giao", "2D nối dài", "Đường 5m5", "Đường DA1-1", "Đường Lô 2 Ấp 1", "KCN Vsip2", "Nguyễn Vĩnh Phú 10 & QL13", "Cầu vượt Ngã 6 Gò Vấp", "Đường 28 Bình Phú"].map((x) => [x, x] as const),
];
test("PB43 chữ lạ, cách gõ lạ: số không nhận ra thì bỏ, tên có số thì còn", () => {
  const sai = SOAT_LUOT_3.filter(([v, mong]) => tenDuong(v) !== mong).map(([v, mong]) => `${v} (mong ${mong}, được ${tenDuong(v)})`);
  assert.deepEqual(sai, []);
  // Chữ chưa từng thấy đứng trước số nhà: chốt cuối phải bỏ số mà không cần biết chữ ấy.
  for (const chu of ["Xưởng may", "Quán cà phê", "Homestay", "Zzz"]) assert.equal(tenDuong(`${chu} 45 Lê Lợi`), `${chu} Lê Lợi`, `PB43 số sau chữ lạ còn lộ: ${chu}`);
});
