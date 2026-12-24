/**
 * PB43 — bộ sinh ô địa chỉ có đáp án biết trước: tên đường × cách ghi số nhà, số ngõ × chỗ đứng × kiểu gõ.
 * Số cấy là 871 (kèm 64, 873), không tên nào ở TEN chứa các số ấy: đầu ra phải còn nguyên tên, hết số cấy, và chữ của cụm đứng ngay trước tên.
 * Test thuần chạy hàm trên mọi ô; `_acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts` chạy bộ dò trên cùng các ô để chứng bộ dò không mù.
 */
export const TEN = ["Lê Lợi", "Phan Văn Hớn", "Lý Thường Kiệt", "Võ Văn Kiệt", "Huyện Trân Công Chúa", "Xã Đàn", "Thăng Long", "Thang Long", "Phố Huế", "Hai Bà Trưng", "2 Bà Trưng",
  "Đường số 9", "Phố số 9", "Quốc lộ 22", "QL22", "Tỉnh lộ 9", "ĐT 943", "ĐT943", "Hương lộ 2", "Liên khu 4-5", "Liên Ấp 2-6", "Đường huyện 95", "ĐH 95", "DX 026", "Vành đai 3", "D2", "Đường D2", "N9", "TX22",
  "Thạnh Lộc 29", "An Thượng 2", "Bàu Cát 4", "3 Tháng 2", "Đường 3 Tháng 2", "Cách Mạng Tháng 9", "30/4", "Đường 30/4", "Đường 3/2", "19/5", "Đường 22/12", "Đường 9A", "Đường 379A", "Cầu số 5", "Cây số 9", "Đường Lê Lợi"];
export const SO = ["871", "871A", "871bis", "871/64", "871/64/3B", "871-873", "số 871", "số nhà 871", "nhà số 871/64", "SN 871", "số A871", "số nhà B871", "K871/64", "B871/3", "lô 871", "lô A871-3", "lô đất B871", "căn 871", "căn hộ P871", "block B871",
  "hẻm 871", "ngõ 871/64", "ngách 871", "kiệt 871", "hẻm số 871", "hẻm B871/3", "hẻm 871m", "Hẻm 871 ngách 64"];
/** Số trần ở cuối tên đường: giữ theo phạm vi đã duyệt (cùng dạng với «An Thượng 2»), nên không sinh ở các chỗ đứng cuối. */
const SO_TRAN = new Set(["871", "871A", "871bis", "871-873"]);
type Cho = { ten: string; dat: (t: string, x: string) => string; cuoi?: true; loiTa?: true };
export const CHO: readonly Cho[] = [
  { ten: "đầu", dat: (t, x) => `${x} ${t}` }, { ten: "đầu, phẩy", dat: (t, x) => `${x}, ${t}` }, { ten: "đầu, gạch", dat: (t, x) => `${x} - ${t}` },
  { ten: "đầu, có phường", dat: (t, x) => `${x} ${t}, Phường 5, Quận 3` }, { ten: "đầu, phường không phẩy", dat: (t, x) => `${x} ${t} Phường 5 Quận 3` }, { ten: "đầu, phường viết tắt", dat: (t, x) => `${x} ${t} p5 q3` },
  { ten: "cuối", dat: (t, x) => `${t} ${x}`, cuoi: true }, { ten: "cuối, phẩy", dat: (t, x) => `${t}, ${x}` }, { ten: "giữa tên và phường", dat: (t, x) => `${t} ${x}, Phường 5`, cuoi: true },
  { ten: "giữa, không phẩy", dat: (t, x) => `${t} ${x} Phường 5`, cuoi: true }, { ten: "giữa, viết tắt", dat: (t, x) => `${t} ${x} p5 q3`, cuoi: true }, { ten: "giữa, gạch", dat: (t, x) => `${t} ${x} - Phường 5`, cuoi: true },
  { ten: "đoạn riêng giữa", dat: (t, x) => `${t}, ${x}, Phường 5` }, { ten: "ngoặc", dat: (t, x) => `${t} (${x})` }, { ten: "ngoặc, có phường", dat: (t, x) => `${t} (${x}), Phường 5` },
  { ten: "sau phường", dat: (t, x) => `Phường 5 ${x} ${t}` }, { ten: "sau phường, phẩy", dat: (t, x) => `Phường 5, ${x} ${t}` }, { ten: "sau tổ", dat: (t, x) => `Tổ 5 ${x} ${t}` }, { ten: "sau tổ, đoạn riêng", dat: (t, x) => `Tổ 5, ${x}, ${t}` },
  { ten: "sau ấp", dat: (t, x) => `Ấp 2 ${x} ${t}, Xã Tân Kiên` }, { ten: "sau thôn", dat: (t, x) => `Thôn Đoài, ${x} ${t}` },
  { ten: "phường trước, số sau tên", dat: (t, x) => `Phường 5 ${t} ${x}`, cuoi: true }, { ten: "phường trước phẩy, số sau tên", dat: (t, x) => `Phường 5, ${t} ${x}`, cuoi: true },
  { ten: "tổ trước, số giữa tên và phường", dat: (t, x) => `Tổ 5 ${t} ${x}, Phường 5`, cuoi: true }, { ten: "phường hai đầu", dat: (t, x) => `P5 ${t} ${x} Quận 3`, cuoi: true }, { ten: "phường trước, số đoạn riêng", dat: (t, x) => `Phường 5 ${t}, ${x}, Quận 3` },
  { ten: "sau mặt tiền", dat: (t, x) => `Mặt tiền ${x} ${t}` }, { ten: "trước mặt tiền", dat: (t, x) => `${x} mặt tiền ${t}` }, { ten: "sau đối diện", dat: (t, x) => `Đối diện ${x} ${t}` },
  { ten: "sau tên chung cư", dat: (t, x) => `Chung cư Sao Mai ${x} ${t}`, cuoi: true, loiTa: true }, { ten: "sau bán nhà", dat: (t, x) => `Bán nhà ${x} ${t}`, loiTa: true },
];
const KIEU: readonly ((s: string) => string)[] = [(s) => s, (s) => s.toUpperCase(), (s) => s.toLowerCase()];
export type O = { vao: string; ten: string; so: string; cum: boolean; quanh: string };
/** Mọi ô. Ngày có gạch chéo sau một tên khác («Bán nhà 871 30/4») không sinh: AC-1 chỉ coi ngày là tên khi nó là trọn phần tên của đoạn. */
export function* sinhO(motKieu = false): Generator<O> {
  for (const k of motKieu ? KIEU.slice(0, 1) : KIEU) for (const c of CHO) for (const t of TEN) for (const x of SO) {
    if ((c.cuoi && SO_TRAN.has(x)) || (c.loiTa && /^\d+\/\d+$/.test(t))) continue;
    yield { vao: k(c.dat(t, x)), ten: t, so: x, cum: /hẻm|ngõ|ngách|kiệt/i.test(x), quanh: c.dat("", "") };
  }
}
/** Lỗi của một đầu ra, hay null khi đúng. */
export function loiCuaO(o: O, ra: string | null): string | null {
  if (ra === null) return "mất tên đường";
  const r = ra.toLowerCase(), t = o.ten.toLowerCase(), viTri = r.indexOf(t);
  if (viTri < 0) return "mất tên đường";
  if (/87[13]|(?<!\d)64/.test(r)) return "còn số";
  // Chữ của cụm phải đúng loại đã cấy («kiệt 871» không được ra «Hẻm»), và phần quanh tên (phường, quận, tổ, ấp) còn đủ.
  const loai = o.so.toLowerCase().match(/hẻm|ngõ|ngách|kiệt/g) ?? [];
  if (o.cum && !new RegExp(`(?:${loai.join("|")}) (?:mặt tiền )?$`).test(r.slice(0, viTri))) return "chữ cụm không đứng trước tên";
  const con = new Set(r.split(/[\s,()]+/));
  if (o.quanh.toLowerCase().split(/[\s,()-]+/).some((x) => x && x !== "nhà" && !con.has(x))) return "mất phần phường, quận, tổ, ấp";
  return null;
}
