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
const TU_HANH_CHINH = String.raw`(?:phường|quận|huyện|xã(?!\s+đàn)|thị trấn|thị xã|tp(?!\p{L})|t\.p|thành phố|tỉnh(?!\s+lộ)|p\.?\s*\d|q\.?\s*\d|f\.?\s*\d|kp(?!\p{L})|khu phố|tổ\s+\d|tổ dân phố|tdp(?!\p{L})|xóm\s+\d|ấp(?!\p{L}|\s+bắc)|thôn(?!\p{L}))`;
const HANH_CHINH = re(`^${TU_HANH_CHINH}`);
/** Ngày là trọn phần tên của đoạn: đứng một mình hay sau «Đường», «Kênh»…, và sau nó không còn tên khác. */
const LA_NGAY = re(String.raw`^(?:(?:đường|phố|đại lộ|đ\.|kênh|mùng|mồng|gần|khu|mặt tiền|mt|đập|tượng đài)\s*)*${NGAY}(?=$|\s*[().;–-]|\s+(?:nối dài|${TU_HANH_CHINH}))`);

/** Đầu mã đường: «QL13», «ĐT743», «TX22»… là tên, không phải mã nhà hay mã hẻm. */
const MA_DUONG = String.raw`(?:ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht|p|q|f)`;
const DAU_SO = re(String.raw`^(?:(?:địa chỉ|đc)\s*:?\s*)?(?:(?:số nhà|nhà số|sn|số)\s*:?\s*)?${SO}(?:\s*(?:[+&]|và)\s*${SO})*(?:\s+(?:bis|[a-d])(?=\s+\p{L}{2,}|$))?${SAU}${CU_MOI}`);
/** «K664 Trưng Nữ Vương»: kiệt viết tắt đứng trước một tên từ hai tiếng; «K20», «K7 Starlake» là tên. */
const DAU_KIET_TAT = /^k\s?\d{2,}[a-zđ]?\s+(?=\p{L}+\s+\p{L}+)/iu;
const DAU_LO = re(String.raw`^(?:lô đất|căn hộ|lô|căn|nhà|block)\s+(?:số\s+)?(?!\d+x(?!\p{L}))[a-zđ]{0,3}\d[\p{L}\d]*(?:\s?[-/.&]\s?[\p{L}\d]*\d[\p{L}\d]*)*(?![\p{L}\d])${SAU}${CU_MOI}`);
/** «K123/45 Hoàng Diệu», «B7/12 …»: mã chữ kèm gạch chéo là số nhà; mã trần («D2», «TX22») là tên đường. */
const DAU_MA_CHEO = re(String.raw`^(?!(?:ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht)\s?\d)[a-zđ]{1,2}\s?\d+[a-zđ]?(?:\s?/\s?[a-zđ]?\d+[a-zđ]?\d*)+(?![\p{L}\d])${SAU}`);

/** Loại đường đánh số: số đầu là tên, phần sau gạch chéo mới là số nhà («Đường số 12/4» → «Đường số 12»). */
const SO_CUA_TEN = String.raw`(?<=(?:đường số|phố số|quốc lộ|ql|tỉnh lộ|đường tỉnh|tl|[đd]t|hương lộ|hl|đường huyện|[đd]h|[đd]x|vành đai|tháng|liên khu|liên ấp|liên tỉnh|đường\s+[a-zđ]{1,2})\s*\d+[a-zđ]?)`;
const LIEN = /(?:liên khu|liên ấp|liên tỉnh)\s+\d+\s*[/-]\s*\d+[a-zđ]?/iu;
const DUOI_CHEO = re(String.raw`${SO_CUA_TEN}(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])`, "giu");
const TA_NHA = String.raw`(?:lầu|tầng|trệt|tấm|mặt|mt|m2|m²|pn|phòng|ngủ|wc|tỷ|tỉ|triệu|x)(?!\p{L})`;
/** «Quốc Lô 50», «Hương Lô 80B» là chữ «lộ» gõ thiếu dấu; «nhà 2 lẩu», «nhà 1,5 lầu» là lời tả nên «nhà» chỉ xét số từ hai chữ số.
 *  Số nhà có chữ báo trước hay mang gạch chéo sau chữ cái, ở bất kỳ chỗ nào: «số nhà 45», «SN 45», «lô A1-2», «căn A12», «nhà 45», «K45/6». */
const SO_NHA_GIUA = re(String.raw`(?<![\p{L}\d])(?:(?:số nhà|nhà số|sn)\s*:?\s*${SO}|(?<!(?:quốc|hương|tỉnh|đường|đại)\s+)(?:lô đất|căn hộ|lô|căn|block)\s+(?:số\s+)?(?!${MA_DUONG}\d+(?![-\d])|\d+x(?!\p{L}))[a-zđ]{0,3}\d+[a-zđ]?(?:\s?[-/.&]\s?[a-zđ]{0,3}\d+[a-zđ]?)*(?![\p{L}\d])(?!\s*${TA_NHA})|(?:(?<!tòa\s+)nhà\s+|(?<=tòa nhà\s+))(?=\d{2,}(?![.,]))${SO}(?!\s*${TA_NHA})|(?<!đường\s+)(?!${MA_DUONG}\d)[a-zđ]{1,2}\d+[a-zđ]?(?:/\d+[a-zđ]?)+(?![\p{L}\d]))`, "giu");
/** Chữ đứng trước «số N» mà «số N» là tên: loại đường, địa danh đánh số («Cầu Số 5», «Cây Số 9»), và chữ «đường» gõ sai. */
const CHI_SO = String.raw`(?:đường|đg|dg|phố|xá|khu|cư|tuyến|hộp|duong|đ\.|d\.|cây|cầu|kênh|đê|ô tô|đuong|đướng|đươfng|đưofng|đưừng|đườnng|đừng)`;
const SO_CUOI = re(String.raw`(?<=\S\s)(?<!${CHI_SO}\s*)số\s+${SO}$`);
const CHEO = re(String.raw`(?<=\p{L}[\s-]+|\d[a-zđ]?\s+)\d+[a-zđ]?(?:\s?/\s?(?:\d*[a-zđ]?\d*|\d+[a-zđ]{2}|[a-zđ]{2}\d+)(?!\p{L}))+(?![\p{L}\d])`, "giu");
/** Số nhà đứng sau chữ mô tả và trước một tên: «Chung cư 282 Nguyễn Huy Tưởng», «mặt tiền 123 đường …», «(hoặc 584 …», «- 99 Trần Bình», «hẻm nhánh 141 …». */
const SAU_MO_TA = re(String.raw`(?<=(?:(?<![\p{L}\d])(?:chung cư|tập thể|m[ặă]t tiền|đối diện|thông ra|thông|hoặc|từ|nhánh|xe hơi|đuong|đồng)\s+|\(\s*|\s[–-]\s*))(?=\d{2})(?!${NGAY})${SO}(?=\s+(?:(?:đường|phố)\s+)?\p{L}{2,}\s+\p{L})(?!\s*(?:${TA_NHA}|tháng|thang|nối dài|mở rộng|căn|${TU_HANH_CHINH}))\s+`, "giu");
/** «Đường 123 Cao Lỗ»: số từ ba chữ số hay có gạch chéo kẹp giữa «Đường» và một tên khác; «Đường 047 …», «Đường 107B Khu dân cư …» và «Đường 100 Bình Thới» là tên. */
const DUONG_KEP = re(String.raw`^(đường)\s+(?!100 bình thới|100 binh thoi)(?:[1-9]\d{2,}[a-zđ]?|\d+[a-zđ]?(?:/\d+[a-zđ]?)+)\s+(?=\p{L}{2,})(?!(?:nối dài|cũ|mới|mở rộng|khu|kdc|${TU_HANH_CHINH})(?!\p{L}))(?:đường\s+)?`);

type Cum = "Ngõ" | "Ngách" | "Hẻm" | "Kiệt";
const loaiCum = (chu: string): Cum => {
  const c = chu.toLowerCase();
  return c.startsWith("k") ? "Kiệt" : c.startsWith("h") ? "Hẻm" : c === "ngõ" || c === "ngo" ? "Ngõ" : "Ngách";
};
/** «Lý Thường Kiệt 12», «Võ Văn Kiệt»: chữ «Kiệt» sau các tiếng này là tên người, không phải cụm. */
const CHU_CUM = String.raw`(ngõ|ngo|ngách|ngach|nghách|hẻm|hẽm|hèm|hẻn|hém|hêm|hem|(?<!(?:thường|thuờng|thương|văn|tuấn|anh|thuong|van|tuan)\s+)(?:kiệt|kiêt|kiet))`;
const CHU_CUM_TRAN = CHU_CUM.replace(/^\(/, "(?:");
const CUM = re(String.raw`(?:^|(?<=[\s(.-]))(?:(?:đường|trong)\s+(?=\S+\.?\s*(?:số\s*)?\d))?${CHU_CUM}[.:]?\s*(?:số\s*)?${SO}(?:\s+mét(?!\p{L}))?${SAU}${CU_MOI}`, "giu");
/** «Hẻm C7D Phạm Hùng», «Hẻm KC32/90 …»: mã có chữ là số của cụm khi kèm gạch chéo, còn tên đường phía sau hay đứng sau tên đường; «Hẻm D20», «Hẻm TL54» là tên. */
const CUM_MA = re(String.raw`(?:^|(?<=[\s(-]))${CHU_CUM}\.?\s*(?:số\s*)?(?!${MA_DUONG}\d)[a-zđ]{1,2}\d+[a-zđ]?(?:(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])${SAU}|\s+(?=\p{L}{2,})(?!${TU_HANH_CHINH})|(?<=[\p{L}\d]\s+${CHU_CUM_TRAN}\.?\s*(?:số\s*)?[a-zđ]{1,2}\d+[a-zđ]?)$)`, "giu");
/** Đoạn chỉ có cụm và mã: «Hẻm C7» đứng cạnh một đoạn tên đường thì C7 là số hẻm. */
const CUM_MA_TRON = re(String.raw`^${CHU_CUM}\.?\s*(?:số\s*)?(?!${MA_DUONG}\d)[a-zđ]{1,2}\d+[a-zđ]?$`);
/** «B10 Ngõ 109 Trường Chinh»: mã đứng ngay trước cụm có số là số nhà. */
const MA_TRUOC_CUM = re(String.raw`^(?!${MA_DUONG}\d)[a-zđ]{1,2}\d+[a-zđ]?\s+(?=${CHU_CUM_TRAN}\s*(?:số\s*)?\d[^\s]*\s+\p{L}{2,})`);
const LOI_TA_TRUOC = /^(?:cần |cho )?(?:nhà|bán|thuê|cuối|đầu|nguyên căn)(?!\p{L})/iu;
const CO_CHU_CUM = /^(?:ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

const CO_CHU_DUONG = /^(?:đường|phố|đại lộ|quốc lộ|tỉnh lộ|hương lộ|ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;

/** Ký tự không nhìn thấy và chữ số toàn khổ: để nguyên thì số nhà lọt qua mọi mẫu. */
const KHONG_RONG = /[\u200B-\u200D\u2060\uFEFF]/g, SO_RONG = /[\uFF10-\uFF19]/g;
const gonCho = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.;:/\\_–—-]+|[\s,;:/\\_–—-]+$/g, "");
const DOI_CHU = /(\d[a-zđ]?)(?=(?:ngõ|ngách|hẻm|kiệt|đường|phố)(?!\p{L}))/giu;
/** «45Thành Thái»: số dính liền tên viết hoa. Từ hai chữ thường trở lên, để «12Bis», «3Km» đứng ngoài. */
const DINH_TEN = /(?<!\p{L}\d*)(\d)(?=(?!Bis)\p{Lu}\p{Ll}{2,})/gu;
/** «Tổ 45 đường Bắc Hải»: tổ đứng trước tên đường trong cùng đoạn, nên đoạn vẫn là tên đường. */
const TO_TRUOC_DUONG = /^tổ\s+\d+[a-zđ]?\s+(?=(?:đường|phố)\s+\p{L}{2,})/iu;

/** Đơn vị dưới phường: đứng trước tên đường được («Tổ 5, Lê Lợi»), nên không báo hiệu phần còn lại là quận, tỉnh. */
const DON_VI_NHO = /^(?:tổ|tdp|xóm|khu phố|kp|ấp|thôn)(?!\p{L})/iu;
/** Phần mở đầu của đoạn hành chính: từ chỉ đơn vị kèm số hay chữ đứng liền. */
const MO_HANH_CHINH = re(String.raw`^(?:p|q|f|kp|tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|phường|quận|huyện|xã|tp)\.?\s*\d*[a-zđ]?(?:\s?[/-]\s?\d+)?(?!\p{L})`);
const SO_GIUA = re(String.raw`(?<=\S\s)(?<!${CHI_SO}\s*)số\s+${SO}(?=\s|$)${CU_MOI}`, "giu");
/** Ngoặc chỉ chứa số nhà hay cụm ngõ: số cũ, số mới thì bỏ cả ngoặc, còn lại thì bỏ dấu ngoặc để xét như chữ thường. */
const NGOAC = re(String.raw`\(\s*((?:(?:(?:số nhà|nhà số|số|cũ|mới|sn|nhà|lô|căn|block|${CHU_CUM})\s*)+[a-zđ]{0,3}${SO}|${SO}|[a-zđ]{1,2}\d+(?:/\d+)+)(?:\s*(?:cũ|mới))?)\s*\)`, "giu");
const boNgoac = (ca: string, trong: string) => {
  if (re(`^${NGAY}$`).test(trong)) return ca;
  if (/(?:cũ|mới)(?!\p{L})/iu.test(trong)) return " ";
  return /^\d/.test(trong) ? ` số ${trong} ` : ` ${trong} `;
};
/** «Tổ 5 45 Lê Lợi»: số trần giữa đơn vị có số và một tên. */
const SO_TRAN_SAU_DON_VI = re(String.raw`(?<=^(?:p|q|f|kp|tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|phường|quận)\.?\s*\d+[a-zđ]?\s+)${SO}(?=\s+\p{L}{2,})(?!${SAU}(?:tháng|thang|nối dài|mở rộng)(?!\p{L}))`, "giu");
/** «Thôn Đoài 45 Lê Lợi»: đơn vị gọi bằng tên thì chỉ số từ hai chữ số, vì «Khu phố Phú Hòa 1» là tên. */
const SO_TRAN_SAU_TEN = re(String.raw`(?<=\p{L}\s+)(?!\d(?:[a-zđ]{1,2})?\s)${SO}(?=\s+\p{L}{2,})(?!${SAU}(?:tháng|thang|nối dài|mở rộng)(?!\p{L}))(?!\s*${TA_NHA})`, "giu");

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
    t = gonCho(t.replace(DAU_LO, "").replace(DAU_MA_CHEO, "").replace(DAU_KIET_TAT, "").replace(DAU_SO, ""));
  }
  return t;
}
/** Bỏ số nhà ở mọi chỗ của một đoạn đã hết cụm ngõ. */
function boSoNha(doan: string): string {
  // `giuTron` chỉ giữ số ĐỨNG ĐẦU; số nhà ở sau vẫn phải bỏ («3 Tháng 2 số 45» ra «3 Tháng 2»).
  let t = gonCho(boDau(doan).replace(SO_NHA_GIUA, " ").replace(SAU_MO_TA, "").replace(SO_CUOI, ""));
  if (LA_NGAY.test(t)) return t;
  t = boCheo(t);
  return gonCho(t.replace(DUONG_KEP, "$1 ").replace(/\(\s*\)/g, " "));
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
  t = bo(t.replace(/\s+/g, " "), SO_TRAN_SAU_DON_VI, false);
  if (!/^\S+(?:\s+phố)?\.?\s*\d/iu.test(t)) t = t.replace(SO_TRAN_SAU_TEN, (so, viTri: number, ca: string) => {
    // «Ấp 2 đường 45 …» thì 45 là tên đường; theo sau là đơn vị khác thì số thuộc tên đơn vị trước.
    if (/(?:đường|phố|số|tháng|lộ|khu|ấp|tổ)\s+$/iu.test(ca.slice(0, viTri)) || !conTen(ca.slice(viTri + so.length))) return so;
    ten = true;
    return " ";
  });
  t = t.replace(/\s+/g, " ");
  const truoc = t;
  t = boCheo(t, mo);
  if (t !== truoc) ten ||= conTen(t.slice(mo));
  return { chu: t === doan ? doan : gonCho(t), ten };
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
    // «nhà bán hẻm 59 Bùi Tư Toàn»: trước cụm là lời tả thì chữ của cụm ở nguyên chỗ, ngay trước tên đường.
    if (LOI_TA_TRUOC.test(phanTruoc) && /^\p{L}{2,}/u.test(ca.slice(viTri + khop.length)) && !HANH_CHINH.test(ca.slice(viTri + khop.length))) return `${loaiCum(chu).toLowerCase()} `;
    if (!phanTruoc) truoc = loaiCum(chu); else sau ??= loaiCum(chu);
    return " ";
  };
  const con = doan.replace(MA_TRUOC_CUM, "").replace(CUM_MA, bo).replace(CUM, bo);
  return { con: gonCho(con), truoc, sau };
}

/** Chữ «Ð» (U+00D0) hay lẫn vào ô đường thay cho «Đ» (U+0110): đổi về Đ, không thì «Ðường số 3» không nhận ra là tên. */
export function tenDuong(raw: string | null | undefined): string | null {
  // Toạ độ («10°46'…"N») chỉ đúng vị trí căn hơn cả số nhà.
  if (raw == null || /\d\s*°/.test(raw)) return null;
  const doan = raw.slice(0, DAI_NHAT).normalize("NFC").replace(KHONG_RONG, "").replace(SO_RONG, (x) => String(x.charCodeAt(0) - 0xff10)).replace(/[\u2044\u2215]/g, "/").replace(/\u00D0/g, "Đ").replace(/\u00F0/g, "đ").replace(NGOAC, boNgoac).replace(DOI_CHU, "$1 ").replace(DINH_TEN, "$1 ").split(/,(?!\d)|(?<!\d),/u).map((d) => d.trim().replace(/\s+/g, " ")).filter(Boolean);
  const goc = doan.join(", ");
  const ra: { chu: string; ten: boolean; cum: Cum | null }[] = [];
  let choTruoc: Cum | null = null, ngaySau = -1;
  for (const [i, dGoc] of doan.entries()) {
    const d = DAU_MA_CHEO.test(dGoc) ? gonCho(dGoc.replace(DAU_MA_CHEO, "")) || dGoc : dGoc;
    if (HANH_CHINH.test(d)) { ra.push({ ...boTrongHanhChinh(d), cum: null }); continue; }
    const canhTen = ra.some((x) => x.ten) || (doan[i + 1] !== undefined && !HANH_CHINH.test(doan[i + 1]));
    const { con, truoc, sau } = CUM_MA_TRON.test(d) && canhTen ? { con: "", truoc: loaiCum(d), sau: null } : boCum(boDau(d));
    const chu = boSoNha(con);
    if (!/[\p{L}\d]/u.test(chu) || /^(?:đường|phố|số)$/iu.test(chu)) {
      // Đoạn chỉ có cụm: chữ của cụm thuộc về tên đường đoạn kế, không có thì đoạn trước.
      const cum = truoc ?? sau, ten = ra.filter((x) => x.ten).at(-1);
      ngaySau = i + 1;
      if (cum && ten) ten.cum ??= cum; else if (cum) choTruoc = cum;
      continue;
    }
    if (HANH_CHINH.test(chu) && !TO_TRUOC_DUONG.test(chu)) { ra.push({ chu, ten: false, cum: null }); continue; }
    // Sau phường, quận thì đoạn không mở đầu bằng chữ chỉ đường là tên tỉnh («…, Thủ Dầu Một, Bình Dương»), không phải tên đường.
    // Đoạn vừa bỏ số nhà hay số cụm thì vẫn là tên đường («Phường 5, 45 Lê Lợi»); đoạn kẹp giữa tổ, ấp và phường cũng vậy
    // («12, tổ 5, Lê Lợi, Phường 3»), còn sau tổ, ấp mà không có phường theo sau thì là tên phường viết trống («Tổ 28, Trung Mỹ Tây»).
    const sauHanhChinh = ra.some((x) => !x.ten), sauDonViNho = !ra.some((x) => !x.ten && !DON_VI_NHO.test(x.chu));
    const kep = sauDonViNho && !/^[pq]\.\s?\p{L}/iu.test(chu) && HANH_CHINH.test(doan[i + 1] ?? "") && !DON_VI_NHO.test(doan[i + 1]);
    const ten = !sauHanhChinh || kep || ngaySau === i || CO_CHU_DUONG.test(chu) || chu !== gonCho(dGoc);
    ra.push({ chu, ten, cum: ten ? truoc ?? choTruoc ?? sau : null });
    if (ten) choTruoc = null;
  }
  const ket = ra.map((x) => (x.cum && !CO_CHU_CUM.test(x.chu) ? `${x.cum} ${x.chu}` : x.chu)).join(", ");
  if (!ket || (ket !== goc && !ra.some((x) => x.ten))) return null;
  return ket;
}
