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
/** Số trần đứng đầu mà là một phần của tên hay lời tả: «3 Tháng 2», «7 nối dài», «2 mặt tiền». Từ hai chữ số trở lên trước «mặt tiền», «tầng» là số nhà. */
const SO_LA_TEN = re(String.raw`^(?:(?:nhà|số|căn)\s+){0,2}(?:\d{1,2}${SAU}(?:tháng|thang)|\d+[a-zđ]?${SAU}(?:nối dài|mở rộng)|\d${SAU}(?:tầng|lầu|mặt tiền))(?!\p{L})`);
/** «Số 45 cũ Lê Lợi»: chữ cũ, mới theo số nhà thì bỏ cùng số. */
const CU_MOI = String.raw`(?:(?:cũ|mới)(?!\p{L})${SAU})?`;
const HAI_BA_TRUNG = /^2 bà trưng(?!\p{L})/iu;

const NGAY = String.raw`(?:3\s?[/-]\s?2|8\s?[/-]\s?3|26\s?[/-]\s?3|30\s?[/-]\s?4|1\s?[/-]\s?5|19\s?[/-]\s?5|27\s?[/-]\s?7|2\s?[/-]\s?9|23\s?[/-]\s?9|22\s?[/-]\s?12)`;
const TU_HANH_CHINH = String.raw`(?:phường|quận|huyện|xã(?!\s+đàn)|thị trấn|thị xã|tp(?!\p{L})|t\.p|thành phố|tỉnh(?!\s+lộ)|p\.?\s*\d|q\.?\s*\d|f\.?\s*\d|kp(?!\p{L})|khu phố|tổ\s+\d|ấp(?!\p{L}|\s+bắc)|thôn(?!\p{L}))`;
const HANH_CHINH = re(`^${TU_HANH_CHINH}`);
/** Ngày là trọn phần tên của đoạn: đứng một mình hay sau «Đường», «Kênh»…, và sau nó không còn tên khác. */
const LA_NGAY = re(String.raw`^(?:(?:đường|phố|đại lộ|đ\.|kênh|mùng|mồng|gần|khu)\s*)*${NGAY}(?=$|\s*[).;-]|\s+(?:nối dài|${TU_HANH_CHINH}))`);

const DAU_SO = re(String.raw`^(?:(?:địa chỉ|đc)\s*:?\s*)?(?:(?:số nhà|nhà số|sn|số)\s*:?\s*)?${SO}${SAU}${CU_MOI}`);
const DAU_LO = re(String.raw`^(?:lô|căn|nhà|block)\s+(?:số\s+)?[a-zđ]{0,3}\d[\p{L}\d]*(?:\s?[-/.]\s?[\p{L}\d]*\d[\p{L}\d]*)*(?![\p{L}\d])${SAU}${CU_MOI}`);
/** «K123/45 Hoàng Diệu», «B7/12 …»: mã chữ kèm gạch chéo là số nhà; mã trần («D2», «TX22») là tên đường. */
const DAU_MA_CHEO = re(String.raw`^[a-zđ]{1,2}\s?\d+[a-zđ]?(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])${SAU}`);

/** Loại đường đánh số: số đầu là tên, phần sau gạch chéo mới là số nhà («Đường số 12/4» → «Đường số 12»). */
const SO_CUA_TEN = String.raw`(?<=(?:đường số|phố số|quốc lộ|ql|tỉnh lộ|đường tỉnh|tl|[đd]t|hương lộ|hl|đường huyện|[đd]h|[đd]x|vành đai|tháng|liên khu|liên ấp|liên tỉnh)\s*\d+[a-zđ]?)`;
const LIEN = /(?:liên khu|liên ấp|liên tỉnh)\s+\d+\s*[/-]\s*\d+[a-zđ]?/iu;
const DUOI_CHEO = re(String.raw`${SO_CUA_TEN}(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])`, "giu");
const SO_NHA_GIUA = re(String.raw`(?:số nhà|nhà số)\s*:?\s*${SO}`, "giu");
const SO_CUOI = re(String.raw`(?<=\S\s)(?<!(?:đường|phố|xá|khu|duong|đ\.|d\.)\s*)số\s+${SO}$`);
const CHEO = re(String.raw`(?<=\p{L}[\s-]+|\d[a-zđ]?\s+)\d+[a-zđ]?(?:\s?/\s?(?:\d*[a-zđ]?\d*|\d+[a-zđ]{2}|[a-zđ]{2}\d+)(?!\p{L}))+(?![\p{L}\d])`, "giu");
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
/** «Hẻm C7D Phạm Hùng», «Hẻm KC32/90 …»: mã có chữ là số của cụm khi kèm gạch chéo hay còn tên đường phía sau; «Hẻm D20», «Hẻm TL54» là tên. */
const CUM_MA = re(String.raw`(?:^|(?<=[\s(-]))${CHU_CUM}\.?\s*(?:số\s*)?(?!(?:ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht|p|q|f)\d)[a-zđ]{1,2}\d+[a-zđ]?(?:(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])${SAU}|\s+(?=\p{L}{2,})(?!${TU_HANH_CHINH}))`, "giu");
const CO_CHU_CUM = /^(?:ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

const CO_CHU_DUONG = /^(?:đường|phố|đại lộ|quốc lộ|tỉnh lộ|hương lộ|ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

const gonCho = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.;:/\\_–—-]+|[\s,;:/\\_–—-]+$/g, "");
const DOI_CHU = /(\d[a-zđ]?)(?=(?:ngõ|ngách|hẻm|kiệt|đường|phố)(?!\p{L}))/giu;
/** «45Thành Thái»: số dính liền tên viết hoa. Từ hai chữ thường trở lên, để «12Bis», «3Km» đứng ngoài. */
const DINH_TEN = /(\d)(?=(?!Bis)\p{Lu}\p{Ll}{2,})/gu;
/** «Tổ 45 đường Bắc Hải»: tổ đứng trước tên đường trong cùng đoạn, nên đoạn vẫn là tên đường. */
const TO_TRUOC_DUONG = /^tổ\s+\d+[a-zđ]?\s+(?=(?:đường|phố)\s+\p{L}{2,})/iu;

/** Đơn vị dưới phường: đứng trước tên đường được («Tổ 5, Lê Lợi»), nên không báo hiệu phần còn lại là quận, tỉnh. */
const DON_VI_NHO = /^(?:tổ|khu phố|kp|ấp|thôn)(?!\p{L})/iu;
/** Phần mở đầu của đoạn hành chính: từ chỉ đơn vị kèm số hay chữ đứng liền. */
const MO_HANH_CHINH = re(String.raw`^(?:p|q|f|kp|tổ|ấp|thôn|khu phố|phường|quận|huyện|xã|tp)\.?\s*\d*[a-zđ]?(?:\s?[/-]\s?\d+)?(?!\p{L})`);
const SO_GIUA = re(String.raw`(?<=\S\s)(?<!(?:đường|phố|xá|khu|duong|đ\.|d\.)\s*)số\s+${SO}(?=\s|$)${CU_MOI}`, "giu");
/** Ngoặc chỉ chứa số nhà hay cụm ngõ: số cũ, số mới thì bỏ cả ngoặc, còn lại thì bỏ dấu ngoặc để xét như chữ thường. */
const NGOAC = re(String.raw`\(\s*((?:(?:số nhà|nhà số|số|cũ|mới|${CHU_CUM})\s*)+${SO}(?:\s*(?:cũ|mới))?)\s*\)`, "giu");

/** «30/4 số 45»: ngày đứng trần, sau nó chỉ có số nhà hay số cụm thì vẫn là tên đường. */
const NGAY_ROI_SO = re(String.raw`^${NGAY}\s+(?:(?:số nhà|nhà số|số|${CHU_CUM})\s*${SO}|\d+[a-zđ]?(?:/\d+[a-zđ]?)+)$`);
/** Ô dài hơn mức này không phải địa chỉ (dài nhất đo 24/12: dưới 200 ký tự); cắt để chuỗi lặp bất thường không làm hàm chạy lâu. */
const DAI_NHAT = 400;

const giuTron = (t: string) => LA_NGAY.test(t) || NGAY_ROI_SO.test(t) || HAI_BA_TRUNG.test(t) || SO_LA_TEN.test(t);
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
  // `giuTron` chỉ giữ số ĐỨNG ĐẦU; số nhà ở sau vẫn phải bỏ («3 Tháng 2 số 45» ra «3 Tháng 2»).
  let t = gonCho(boDau(doan).replace(SO_NHA_GIUA, " ").replace(SO_CUOI, ""));
  if (LA_NGAY.test(t)) return t;
  t = boCheo(t);
  return gonCho(t.replace(DUONG_KEP, "$1 "));
}
/** Bỏ số có gạch chéo, từ phải sang: hết số nhà ở sau thì mới nhận ra ngày đứng trước («Đường 30/4 45/6» ra «Đường 30/4»). */
function boCheo(doan: string, tu = 0): string {
  const lien = LIEN.exec(doan);
  const dau = Math.max(tu, lien ? lien.index + lien[0].length : 0);
  let t = doan.replace(DUOI_CHEO, (so, viTri: number) => (viTri < dau ? so : ""));
  for (;;) {
    const so = [...t.matchAll(CHEO)].filter((m) => m.index >= dau && !LA_NGAY.test(ngayQuanh(t, m.index))).at(-1);
    if (!so) return t;
    t = `${t.slice(0, so.index)} ${t.slice(so.index + so[0].length)}`.trim();
  }
}
/**
 * Đoạn mở đầu bằng tổ, ấp, khu phố, phường: giữ phần đơn vị, bỏ số nhà và số cụm đứng sau nó. Chữ của cụm ở nguyên chỗ
 * khi còn tên đường phía sau («Tổ 5 hẻm 12 đường Lê Lợi» ra «Tổ 5 hẻm đường Lê Lợi»). `ten`: sau số đã bỏ là một tên đường.
 */
function boTrongHanhChinh(doan: string): { chu: string; ten: boolean } {
  let ten = false;
  const conTen = (s: string) => { const x = boDau(gonCho(s)); return /\p{L}{2,}/u.test(x) && !HANH_CHINH.test(x); };
  const bo = (s: string, mau: RegExp, giuChu: boolean) => s.replace(mau, (khop: string, ...a: unknown[]) => {
    const viTri = a.find((x) => typeof x === "number") as number, co = conTen(s.slice(viTri + khop.length));
    ten ||= co;
    return giuChu && co ? `${String(a[0]).toLowerCase()} ` : " ";
  });
  const mo = MO_HANH_CHINH.exec(doan)?.[0].length ?? 0;
  let t = bo(bo(bo(bo(doan, CUM, true), CUM_MA, true), SO_NHA_GIUA, false), SO_GIUA, false);
  const truoc = t;
  t = boCheo(t, mo);
  if (t !== truoc) ten ||= conTen(t.slice(mo));
  return { chu: t === doan ? doan : gonCho(t).replace(/\s+/g, " "), ten };
}
/** Phần từ chữ chỉ đường gần nhất trước số tới hết đoạn: để «mặt tiền đường 3/2)» nhận ra ngày. */
function ngayQuanh(ca: string, viTri: number): string {
  const truoc = /(?:đường|phố|đại lộ|kênh|mùng|mồng|gần|khu)\s+$/iu.exec(ca.slice(0, viTri));
  return truoc ? ca.slice(truoc.index) : "";
}

/** Bỏ cụm ngõ kèm số; trả phần còn lại và chữ của cụm gần tên đường nhất (đứng trước tên thì cụm cuối, đứng sau thì cụm đầu). */
function boCum(doan: string): { con: string; truoc: Cum | null; sau: Cum | null } {
  let truoc: Cum | null = null, sau: Cum | null = null;
  const bo = (khop: string, chu: string, viTri: number, ca: string) => {
    const phanTruoc = ca.slice(0, viTri).replace(CUM, "").trim();
    if (!phanTruoc) truoc = loaiCum(chu); else sau ??= loaiCum(chu);
    return " ";
  };
  const con = doan.replace(CUM_MA, bo).replace(CUM, bo);
  return { con: gonCho(con), truoc, sau };
}

export function tenDuong(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const doan = raw.slice(0, DAI_NHAT).normalize("NFC").replace(NGOAC, (_, trong: string) => (/(?:cũ|mới)(?!\p{L})/iu.test(trong) ? " " : ` ${trong} `)).replace(DOI_CHU, "$1 ").replace(DINH_TEN, "$1 ").split(/,(?!\d)|(?<!\d),/u).map((d) => d.trim().replace(/\s+/g, " ")).filter(Boolean);
  const goc = doan.join(", ");
  const ra: { chu: string; ten: boolean; cum: Cum | null }[] = [];
  let choTruoc: Cum | null = null;
  for (const [i, dGoc] of doan.entries()) {
    const d = DAU_MA_CHEO.test(dGoc) ? gonCho(dGoc.replace(DAU_MA_CHEO, "")) || dGoc : dGoc;
    if (HANH_CHINH.test(d)) { ra.push({ ...boTrongHanhChinh(d), cum: null }); continue; }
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
    // Đoạn vừa bỏ số nhà hay số cụm thì vẫn là tên đường («Phường 5, 45 Lê Lợi»); đoạn kẹp giữa tổ, ấp và phường cũng vậy
    // («12, tổ 5, Lê Lợi, Phường 3»), còn sau tổ, ấp mà không có phường theo sau thì là tên phường viết trống («Tổ 28, Trung Mỹ Tây»).
    const sauHanhChinh = ra.some((x) => !x.ten), sauDonViNho = !ra.some((x) => !x.ten && !DON_VI_NHO.test(x.chu));
    const kep = sauDonViNho && !/^[pq]\.\s?\p{L}/iu.test(chu) && HANH_CHINH.test(doan[i + 1] ?? "") && !DON_VI_NHO.test(doan[i + 1]);
    const ten = !sauHanhChinh || kep || CO_CHU_DUONG.test(chu) || chu !== gonCho(d);
    ra.push({ chu, ten, cum: ten ? truoc ?? choTruoc ?? sau : null });
    if (ten) choTruoc = null;
  }
  const ket = ra.map((x) => (x.cum && !CO_CHU_CUM.test(x.chu) ? `${x.cum} ${x.chu}` : x.chu)).join(", ");
  if (!ket || (ket !== goc && !ra.some((x) => x.ten))) return null;
  return ket;
}
