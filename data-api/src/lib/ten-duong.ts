/**
 * Tên đường trả ra ngoài (PB43, hồ sơ so-nha-khong-ra-ngoai): bỏ số nhà ở mọi chỗ trong ô đường, bỏ số của cụm ngõ, ngách,
 * hẻm, kiệt mà giữ chữ của cụm; tên đường tự nó mang số («Đường số 7», «3 Tháng 2», «Đường 30/4», «An Thượng 2») thì nguyên.
 * Không còn tên đường → null. Ô gốc `street_raw` không đổi: Ops và bước gắn căn đọc ô gốc.
 *
 * Hai bản giống nhau từng byte ở `data-api/src/lib/` và `app/src/lib/` (gói data-api đứng riêng nên không import chéo);
 * `app/tests/ten-duong-hai-ban.test.tsx` đỏ khi hai bản lệch.
 */
const re = (s: string, f = "iu") => new RegExp(s, f);

/** Số nhà: «12», «12A», «12bis», «458/3A», «10 - 12», «12/B5», «3,5m». Không ăn vào chữ đứng sau («12/ Ao Đôi» chỉ lấy «12»). */
const MOT = String.raw`\d+(?:[.,]\d+)?(?:bis|[a-zđ]{1,2}\d*)?(?![\p{L}\d])`;
const SO = String.raw`${MOT}(?:\s?[/\\_–—-]\s?(?:${MOT}|[a-zđ]\d+[a-zđ]?(?![\p{L}\d])|(?:x{2,3}|[a-zđ])(?![\p{L}\d])))*`;
const SAU = String.raw`[\s'’"/\\.;:)_–—-]*`;
/** Số đứng trước các chữ này là một phần của tên hay lời tả, không phải số nhà. */
const KHONG_PHAI_SO_NHA = String.raw`(?!${SAU}(?:tháng|thang|nối dài|cũ|mới|mở rộng|tầng|lầu|mặt tiền)(?!\p{L}))`;
const HAI_BA_TRUNG = /^2 bà trưng(?!\p{L})/iu;

const NGAY = String.raw`(?:3\s?[/-]\s?2|8\s?[/-]\s?3|26\s?[/-]\s?3|30\s?[/-]\s?4|1\s?[/-]\s?5|19\s?[/-]\s?5|27\s?[/-]\s?7|2\s?[/-]\s?9|23\s?[/-]\s?9|22\s?[/-]\s?12)`;
const TU_HANH_CHINH = String.raw`(?:phường|quận|huyện|xã(?!\s+đàn)|thị trấn|thị xã|tp(?!\p{L})|t\.p|thành phố|tỉnh(?!\s+lộ)|p\.?\s*\d|q\.?\s*\d|f\.?\s*\d|kp(?!\p{L})|khu phố|tổ\s+\d|ấp(?!\p{L}|\s+bắc)|thôn(?!\p{L}))`;
const HANH_CHINH = re(`^${TU_HANH_CHINH}`);
/** Ngày là trọn phần tên của đoạn: đứng một mình hay sau «Đường», «Kênh»…, và sau nó không còn tên khác. */
const LA_NGAY = re(String.raw`^(?:(?:đường|phố|đại lộ|đ\.|kênh|mùng|mồng|gần|khu)\s*)*${NGAY}(?=$|\s*[).;-]|\s+(?:nối dài|${TU_HANH_CHINH}))`);

const DAU_SO = re(String.raw`^(?:(?:địa chỉ|đc)\s*:?\s*)?(?:(?:số nhà|nhà số|sn|số)\s*:?\s*)?${SO}${KHONG_PHAI_SO_NHA}${SAU}`);
const DAU_LO = re(String.raw`^(?:lô|căn|nhà|block)\s+(?:số\s+)?[a-zđ]{0,3}\d[\p{L}\d]*(?:\s?[-/.]\s?[\p{L}\d]*\d[\p{L}\d]*)*${KHONG_PHAI_SO_NHA}${SAU}`);
/** «K123/45 Hoàng Diệu», «B7/12 …»: mã chữ kèm gạch chéo là số nhà; mã trần («D2», «TX22») là tên đường. */
const DAU_MA_CHEO = re(String.raw`^[a-zđ]{1,2}\s?\d+[a-zđ]?(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])${SAU}`);

/** Loại đường đánh số: số đầu là tên, phần sau gạch chéo mới là số nhà («Đường số 12/4» → «Đường số 12»). */
const SO_CUA_TEN = String.raw`(?<=(?:đường số|phố số|quốc lộ|ql|tỉnh lộ|đường tỉnh|tl|[đd]t|hương lộ|hl|đường huyện|[đd]h|[đd]x|vành đai|tháng|liên khu|liên ấp|liên tỉnh)\s*\d+[a-zđ]?)`;
const LIEN = /(?:liên khu|liên ấp|liên tỉnh)\s+\d+\s*[/-]\s*\d+/iu;
const DUOI_CHEO = re(String.raw`${SO_CUA_TEN}(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])`, "giu");
const SO_NHA_GIUA = re(String.raw`(?:số nhà|nhà số)\s*:?\s*${SO}`, "giu");
const SO_CUOI = re(String.raw`(?<=\S\s)(?<!(?:đường|phố|xá|khu|duong|đ\.|d\.)\s*)số\s+${SO}$`);
const CHEO = re(String.raw`(?<=\p{L}[\s-]+)\d+[a-zđ]?(?:\s?/\s?(?:\d*[a-zđ]?\d*|\d+[a-zđ]{2}|[a-zđ]{2}\d+)(?!\p{L}))+(?![\p{L}\d])`, "giu");
/** «Đường 123 Cao Lỗ»: số từ ba chữ số hay có gạch chéo kẹp giữa «Đường» và một tên khác. */
const DUONG_KEP = re(String.raw`^(đường)\s+(?:\d{3,}[a-zđ]?|\d+[a-zđ]?(?:/\d+[a-zđ]?)+)\s+(?=\p{L}{2,})(?!(?:nối dài|cũ|mới|mở rộng|${TU_HANH_CHINH})(?!\p{L}))(?:đường\s+)?`);

type Cum = "Ngõ" | "Ngách" | "Hẻm" | "Kiệt";
const loaiCum = (chu: string): Cum => {
  const c = chu.toLowerCase();
  return c.startsWith("k") ? "Kiệt" : c.startsWith("h") ? "Hẻm" : c === "ngõ" || c === "ngo" ? "Ngõ" : "Ngách";
};
/** «Lý Thường Kiệt 12», «Võ Văn Kiệt»: chữ «Kiệt» sau các tiếng này là tên người, không phải cụm. */
const CHU_CUM = String.raw`(ngõ|ngo|ngách|ngach|hẻm|hẽm|hem|(?<!(?:thường|thuờng|thương|văn|tuấn|anh|thuong|van|tuan)\s+)(?:kiệt|kiêt|kiet))`;
const CUM = re(String.raw`(?:^|(?<=[\s(-]))(?:(?:đường|trong)\s+(?=\S+\.?\s*(?:số\s*)?\d))?${CHU_CUM}\.?\s*(?:số\s*)?${SO}${SAU}`, "giu");
const CO_CHU_CUM = /^(?:ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

const CO_CHU_DUONG = /^(?:đường|phố|đại lộ|quốc lộ|tỉnh lộ|hương lộ|ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

const gonCho = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.;:/\\_–—-]+|[\s,;:/\\_–—-]+$/g, "");
const DOI_CHU = /(\d[a-zđ]?)(?=(?:ngõ|ngách|hẻm|kiệt|đường|phố)(?!\p{L}))/giu;
/** «45Thành Thái»: số dính liền tên viết hoa. Từ hai chữ thường trở lên, để «12Bis», «3Km» đứng ngoài. */
const DINH_TEN = /(\d)(?=(?!Bis)\p{Lu}\p{Ll}{2,})/gu;
/** «Tổ 45 đường Bắc Hải»: tổ đứng trước tên đường trong cùng đoạn, nên đoạn vẫn là tên đường. */
const TO_TRUOC_DUONG = /^tổ\s+\d+[a-zđ]?\s+(?=(?:đường|phố)\s+\p{L}{2,})/iu;

const giuTron = (t: string) => LA_NGAY.test(t) || HAI_BA_TRUNG.test(t);
/** Bỏ số nhà, số lô đứng đầu một đoạn (giữa hai dấu phẩy). */
function boDau(doan: string): string {
  let t = doan.replace(/^[\s–—-]+/, "");
  for (let truoc = ""; t !== truoc && !giuTron(t); ) {
    truoc = t;
    t = gonCho(t.replace(DAU_LO, "").replace(DAU_MA_CHEO, "").replace(DAU_SO, ""));
  }
  return t;
}
/** Bỏ số nhà ở mọi chỗ của một đoạn đã hết cụm ngõ. */
function boSoNha(doan: string): string {
  let t = boDau(doan);
  if (giuTron(t)) return t;
  t = t.replace(SO_NHA_GIUA, " ").replace(SO_CUOI, "");
  if (!LIEN.test(t)) t = t.replace(DUOI_CHEO, "").replace(CHEO, (so, viTri: number, ca: string) => (LA_NGAY.test(ngayQuanh(ca, viTri)) ? so : " "));
  return gonCho(t.replace(DUONG_KEP, "$1 "));
}
/** Phần từ chữ chỉ đường gần nhất trước số tới hết đoạn: để «mặt tiền đường 3/2)» nhận ra ngày. */
function ngayQuanh(ca: string, viTri: number): string {
  const truoc = /(?:đường|phố|đại lộ|kênh|mùng|mồng|gần|khu)\s+$/iu.exec(ca.slice(0, viTri));
  return truoc ? ca.slice(truoc.index) : "";
}

/** Bỏ cụm ngõ kèm số; trả phần còn lại và chữ của cụm gần tên đường nhất (đứng trước tên thì cụm cuối, đứng sau thì cụm đầu). */
function boCum(doan: string): { con: string; truoc: Cum | null; sau: Cum | null } {
  let truoc: Cum | null = null, sau: Cum | null = null;
  const con = doan.replace(CUM, (khop: string, chu: string, viTri: number, ca: string) => {
    const phanTruoc = ca.slice(0, viTri).replace(CUM, "").trim();
    if (!phanTruoc) truoc = loaiCum(chu); else sau ??= loaiCum(chu);
    return " ";
  });
  return { con: gonCho(con), truoc, sau };
}

export function tenDuong(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const doan = raw.normalize("NFC").replace(DOI_CHU, "$1 ").replace(DINH_TEN, "$1 ").split(/,(?!\d)|(?<!\d),/u).map((d) => d.trim().replace(/\s+/g, " ")).filter(Boolean);
  const goc = doan.join(", ");
  const ra: { chu: string; ten: boolean; cum: Cum | null }[] = [];
  let choTruoc: Cum | null = null;
  for (const d of doan) {
    if (HANH_CHINH.test(d)) { ra.push({ chu: d, ten: false, cum: null }); continue; }
    const { con, truoc, sau } = boCum(boDau(d));
    const chu = boSoNha(con);
    if (!/[\p{L}\d]/u.test(chu) || /^(?:đường|phố|số)$/iu.test(chu)) {
      // Đoạn chỉ có cụm: chữ của cụm thuộc về tên đường đoạn kế, không có thì đoạn trước.
      const cum = truoc ?? sau, ten = ra.filter((x) => x.ten).at(-1);
      if (cum && ten) ten.cum ??= cum; else if (cum) choTruoc = cum;
      continue;
    }
    if (HANH_CHINH.test(chu) && !TO_TRUOC_DUONG.test(chu)) { ra.push({ chu, ten: false, cum: null }); continue; }
    // Sau phường, quận thì đoạn không mở đầu bằng chữ chỉ đường là tên tỉnh («…, Thủ Dầu Một, Bình Dương»), không phải tên đường.
    const ten = !ra.some((x) => !x.ten) || CO_CHU_DUONG.test(chu);
    ra.push({ chu, ten, cum: ten ? truoc ?? choTruoc ?? sau : null });
    if (ten) choTruoc = null;
  }
  const ket = ra.map((x) => (x.cum && !CO_CHU_CUM.test(x.chu) ? `${x.cum} ${x.chu}` : x.chu)).join(", ");
  if (!ket || (ket !== goc && !ra.some((x) => x.ten))) return null;
  return ket;
}
