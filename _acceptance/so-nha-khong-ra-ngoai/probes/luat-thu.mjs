// luat-thu.mjs — luật cắt THỬ để đếm cho Cổng Phạm vi; bản thật viết ở bước thi công. Hàm thuần.
// catSoNha: bỏ số nhà, số lô, số căn đứng trong ô đường. catCaNgo: bỏ thêm số ngõ, ngách, hẻm, kiệt. Trả null khi không còn tên đường.
const N = String.raw`\d+[a-zđ]{0,2}\d*(?:\s?[/\\-]\s?\d*[a-zđ]{0,2}\d*)*`;
const HET = String.raw`(?=$|[\s,;.)])`;
const LE = /^(?:3\s?[/-]\s?2|30\s?[/-]\s?4|19\s?[/-]\s?5|2\s?[/-]\s?9|1\s?[/-]\s?5|23\s?[/-]\s?9|8\s?[/-]\s?3|26\s?[/-]\s?3|27\s?[/-]\s?7|22\s?[/-]\s?12)$/;
const re = (s, f = "iu") => new RegExp(s, f);
const PHAY = /,(?!\d)|(?<!\d),/u;
const HANH_CHINH = /^(?:phường|quận|huyện|xã|thị trấn|thị xã|tp\b|t\.p|thành phố|tỉnh(?!\s+lộ)|p\.?\s*\d|q\.?\s*\d|f\.?\s*\d|kp\b|khu phố|tổ\s+\d|ấp|thôn)/iu;
const DAU = [
  re(String.raw`^(?:số nhà|nhà số|sn|địa chỉ\s*:?|số)\s*:?\s*${N}${HET}[\s,;.-]*(?=\S)`),
  re(String.raw`^(?:lô|căn|nhà|block)\s+(?:số\s+)?[a-zđ]{0,3}\d[\p{L}\d]*(?:\s?[-/.]\s?[\p{L}\d]*\d[\p{L}\d]*)*${HET}[\s,;.-]*(?=\S)`),
  re(String.raw`^${N}${HET}[\s,;.-]*(?=\S)(?!\s*(?:tháng|thang|nối dài|cũ|mới|mở rộng)(?!\p{L}))`),
];
const GIUA = re(String.raw`(?:số nhà|nhà số)\s*${N}${HET}`, "giu");
const SO_GIUA = re(String.raw`(?<!(?:đường|phố|xá|khu|duong|đ\.|d\.)\s*)(?<=\S\s)số\s+${N}$`);
const CUOI_CHEO = re(String.raw`(?<=\p{L}\s)(?!\d+\s?[/-]\s?\d+\s?-)\d+[a-z]?(?:\s?/\s?\d+[a-z]?)+$`);
const TRAN = re(String.raw`^(?:số\s+)?${N}$`);
const ngayLeCuoi = (s) => LE.test((/(\d+\s?[/-]\s?\d+)$/.exec(s) ?? [])[1] ?? "");

function doanNha(d) {
  let t = d.trim();
  if (!t || HANH_CHINH.test(t) || LE.test(t)) return t;
  for (let i = 0; i < 4; i++) { const c = t; for (const r of DAU) t = t.replace(r, ""); t = t.trim(); if (t === c || LE.test(t)) break; }
  t = t.replace(GIUA, " ").replace(SO_GIUA, "").replace(/\s+/g, " ").trim();
  if (!/(?:ngõ|ngo|ngách|ngach|hẻm|hem|hẽm|(?<!(?:thường|văn|tuấn|anh)\s)kiệt|kiet|đường|phố|khu)\s+(?:số\s+)?[\d/\\a-z-]*$/iu.test(t) && !(ngayLeCuoi(t) && /(?:kênh|mùng|mồng|gần)\s+\S+$/iu.test(t))) t = t.replace(CUOI_CHEO, "").trim();
  return TRAN.test(t) && !LE.test(t) ? "" : t;
}
const NGO = re(String.raw`(?:^|(?<=[\s,(-]))(?:(?:đường|trong)\s+)?(?:ngõ|ngo|ngách|ngach|hẻm|hem|hẽm|kiêt|(?<!\p{L}\s)kiệt|(?<=^đường\s)kiệt|kiet)\.?\s*(?:số\s*)?${N}${HET}[\s,;.-]*`, "giu");
const DUONG_NHANH = /^đường\s+(?:\d{3,}[a-z]?|\d+(?:\/\d+[a-z]?)+)\s+(?=\p{L}{2,})(?!(?:nối dài|cũ|mới|mở rộng|phường|quận)(?!\p{L}))/iu;
function doanNgo(d) {
  let t = d.trim();
  if (!t || HANH_CHINH.test(t)) return t;
  t = t.replace(/^đường\s+(?=kiệt\s*\d)/iu, "").replace(NGO, " ").replace(DUONG_NHANH, "").replace(/\s+/g, " ").trim();
  return t;
}
/** Chuẩn chỗ trống và dấu phẩy, không đổi chữ; so «có đổi không» phải so trên bản này. Phẩy giữa hai chữ số («4,5m») giữ nguyên. */
export const gon = (v) => v.normalize("NFC").split(PHAY).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean).join(", ");
// Cắt xong chỉ còn phường, quận thì không còn tên đường → trống; ô vốn chỉ có «Xã Đàn», «Ấp 3» thì giữ như cũ.
const ghep = (goc, ds) => { const t = ds.filter(Boolean).join(", ").replace(/^[\s,.;-]+|[\s,;-]+$/g, ""); return t && /[\p{L}\d]/u.test(t) && (t === goc || !HANH_CHINH.test(t)) ? t : null; };
const qua = (v, f) => { if (v == null) return null; const g = gon(v); return ghep(g, g.split(", ").map(f)); };
export const catSoNha = (v) => qua(v, doanNha);
export const catCaNgo = (v) => { const a = catSoNha(v); return a === null ? null : qua(a, (d) => doanNha(doanNgo(d))); };
/** Lối giữ chữ: «Hẻm 254 Phạm Văn Chiêu» → «Hẻm Phạm Văn Chiêu». Nhiều cụm lồng nhau thì giữ chữ của cụm cuối (gần đường nhất). */
const LOAI = { "ngõ": "Ngõ", ngo: "Ngõ", "ngách": "Ngách", ngach: "Ngách", "hẻm": "Hẻm", hem: "Hẻm", "hẽm": "Hẻm", "kiệt": "Kiệt", kiet: "Kiệt", "kiêt": "Kiệt" };
export const catGiuChu = (v) => {
  const a = catSoNha(v);
  if (a === null) return null;
  return qua(a, (d) => {
    const c = doanNha(doanNgo(d));
    if (c === d || !c || HANH_CHINH.test(c)) return c;
    const m = [...d.matchAll(/(ngõ|ngo|ngách|ngach|hẻm|hem|hẽm|kiệt|kiet|kiêt)\.?\s*(?:số\s*)?\d/giu)].at(-1);
    return m && !/^(?:ngõ|ngách|hẻm|kiệt)(?!\p{L})/iu.test(c) ? `${LOAI[m[1].toLowerCase()]} ${c}` : c;
  });
};
/** Hàm trang tin đang dùng (app/src/lib/offers-public.ts streetOf), chép nguyên văn. */
export const trangTinHomNay = (raw) => raw?.replace(/^[\d\s/.,-]+/, "").trim() || null;
