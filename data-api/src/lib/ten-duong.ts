/**
 * Tên đường trả ra ngoài (PB43, hồ sơ so-nha-khong-ra-ngoai): bỏ số nhà ở mọi chỗ trong ô đường, bỏ số của cụm ngõ, ngách,
 * hẻm, kiệt mà giữ chữ của cụm; tên đường tự nó mang số («Đường số 7», «3 Tháng 2», «Đường 30/4», «An Thượng 2») thì nguyên.
 * Không còn tên đường → null. Ô gốc `street_raw` không đổi: Ops và bước gắn căn đọc ô gốc.
 *
 * Ba bước cho mỗi đoạn giữa hai dấu phẩy: (1) CHE tên đường mang số bằng một từ giả không có chữ số; (2) bỏ số nhà, số cụm bằng
 * cùng một bộ luật ở mọi chỗ; (3) trả tên đã che về chữ gốc. Che trước nên bước 2 không cắt nhầm tên, và không phải đoán ở từng chỗ.
 *
 * Hai bản giống nhau từng byte ở `data-api/src/lib/` và `app/src/lib/` (gói data-api đứng riêng nên không import chéo);
 * `app/tests/ten-duong-hai-ban.test.tsx` đỏ khi hai bản lệch.
 */
const re = (s: string, f = "iu") => new RegExp(s, f);

// ── Mảnh dùng chung ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Từ giả đứng thay một tên đã che: ba chữ cái Di, không có trong địa chỉ Việt Nam, và là chữ cái nên các luật coi nó như một tên. */
const CHE = "\uA000", CHE_MOT = String.raw`\uA000\p{L}\uA000`;
/** Số nhà: «12», «12A», «12bis», «458/3A», «10 - 12», «12/B5», «3,5m». Không ăn vào chữ đứng sau («12/ Ao Đôi» chỉ lấy «12»). */
const MOT = String.raw`\d+(?:[.,]\d+)?(?:bis|[a-zđ]{1,2}\d*)?(?![\p{L}\d])`;
const SO = String.raw`${MOT}(?:\s?[/\\_–—-]\s?(?:${MOT}|[a-zđ]\d+[a-zđ]?(?![\p{L}\d])|(?:x{2,3}|[a-zđ])(?![\p{L}\d])))*`;
/** Mã có thể mở đầu bằng chữ: «A45», «B12/3», «P5-0607», «S6-1». */
const MA = String.raw`(?:[a-zđ]{1,3}\s?(?=\d))?${SO}`;
const SAU = String.raw`[\s'’"/\\.;:)_–—-]*`;
/** «Số 45 cũ Lê Lợi»: chữ cũ, mới theo số nhà thì bỏ cùng số. */
const CU_MOI = String.raw`(?:(?:cũ|mới)(?!\p{L})${SAU})?`;
/** Đầu mã đường: «QL13», «ĐT743», «TX22»… là tên, không phải mã nhà hay mã hẻm. */
const DAU_MA_DUONG = "ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht";
const TA_NHA = String.raw`(?:lầu|lẩu|tầng|trệt|tấm|mặt|mt|m2|m²|pn|phòng|ngủ|wc|tỷ|tỉ|triệu|x|xẹt|sẹc|căn|chiều|ô tô|oto)(?!\p{L})`;
const NOI_DAI = String.raw`(?:nối dài|mở rộng)(?!\p{L})`;
const TU_HANH_CHINH = String.raw`(?:phường|quận|huyện|xã|thị trấn|thị xã|tp(?!\p{L})|t\.p|thành phố|tỉnh|[pqf]\.?\s*\d{1,2}(?!\d)|phuong\s+\d|quan\s+\d|kp(?!\p{L})|khu phố|khóm\s+\d|tổ\s+\d|tổ dân phố|tdp(?!\p{L})|xóm\s+\d|ấp(?!\p{L})|thôn(?!\p{L}))`;
const HANH_CHINH = re(`^${TU_HANH_CHINH}`);
/** «Lý Thường Kiệt 12», «Võ Văn Kiệt»: chữ «Kiệt» sau các tiếng này là tên người, không phải cụm. */
const CHU_CUM = String.raw`(?:ngõ|ngỏ|ngo|ngách|ngach|nghách|ngạch|hẻm|hẽm|hèm|hẻn|hém|hêm|hem|(?<!(?:thường|thuờng|thương|văn|tuấn|anh|thuong|van|tuan)\s+)(?:kiệt|kiêt|kiet))`;

/** «Đường 30/4 Vũng Tàu»: có chữ «đường» trước ngày và sau ngày chỉ còn tên thành phố, quận viết trống. Không dùng cho số khác: «45 Cầu Giấy» là số nhà ở phố Cầu Giấy. */
const NOI = String.raw`(?:vũng tàu|cần thơ|đà nẵng|nha trang|biên hòa|bình dương|đồng nai|thủ dầu một|thuận an|dĩ an|bến cát|tân uyên|hà nội|hải phòng|hạ long|sài gòn|tp\.?hcm|hồ chí minh|gò vấp|thủ đức|bình tân|bình thạnh|tân bình|tân phú|phú nhuận|bình chánh|hóc môn|củ chi|nhà bè|liên chiểu|cẩm lệ|sơn trà|hải châu|thanh khê|ngũ hành sơn|hà đông|long biên|cầu giấy|đống đa|ba đình|thanh xuân|hoàng mai|tây hồ|gia lâm|đông anh|quy nhơn|tây ninh|bà rịa)(?!\p{L})`;
/** Tên tỉnh, thành còn lại: chỉ để biết phần đứng sau phường, quận là tỉnh chứ không phải tên đường. */
const TINH = String.raw`(?:an giang|bạc liêu|bắc giang|bắc kạn|bắc ninh|bến tre|bình định|bình phước|bình thuận|buôn ma thuột|cà mau|cao bằng|đà lạt|đắk lắk|đắk nông|điện biên|đồng tháp|đồng xoài|gia lai|hà giang|hà nam|hà tĩnh|hải dương|hậu giang|hòa bình|hưng yên|khánh hòa|kiên giang|kon tum|lai châu|lạng sơn|lào cai|lâm đồng|long an|long xuyên|mỹ tho|nam định|nghệ an|ninh bình|ninh thuận|phan thiết|phú quốc|phú thọ|phú yên|quảng bình|quảng nam|quảng ngãi|quảng ninh|quảng trị|rạch giá|sóc trăng|sơn la|tân an|thái bình|thái nguyên|thanh hóa|thừa thiên huế|tiền giang|trà vinh|tuyên quang|vinh|vĩnh long|vĩnh phúc|yên bái)(?!\p{L})`;
/** Chữ chỉ đơn vị đánh số. */
const DON_VI_NGAN = String.raw`p|q|f|kp|khóm|tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|phường|quận`;
/** Địa danh đặt tên đường bằng số («Thạnh Lộc 29»). */
const DIA_DANH_SO = String.raw`(?:thạnh lộc|thạnh xuân|hiệp thành|an thượng|bàu cát|đông thạnh|tân thới nhất|tân thới hiệp|tân chánh hiệp|tân hiệp|an phú đông|trung mỹ tây|xuân thới (?:thượng|sơn|đông)|bình hòa|thới an|an cư|đa phước|mỹ phước|vĩnh phú|lái thiêu|bình phú)`;

// ── Bước 1: tên đường mang số ───────────────────────────────────────────────────────────────────────────────────────
const NGAY = String.raw`(?:0?3\s?[/-]\s?0?2|0?8\s?[/-]\s?0?3|26\s?[/-]\s?0?3|30\s?[/-]\s?0?4|0?1\s?[/-]\s?0?5|19\s?[/-]\s?0?5|27\s?[/-]\s?0?7|0?2\s?[/-]\s?0?9|23\s?[/-]\s?0?9|22\s?[/-]\s?12)`;
/** Chữ đứng trước «số N» mà «số N» là tên: loại đường, địa danh đánh số («Cầu Số 5», «Cây Số 9»), và chữ «đường» gõ sai. */
const CHI_SO = String.raw`(?:đường|đg\.?|dg|(?<!(?:dân|nhà|mặt)\s+)phố|xá|khu|(?<!chung\s+)cư|tuyến|hộp|duong|(?<![\p{L}\d])đ|đ\.|d\.|cây|cầu|kênh|đê|ô tô|đuong|đướng|đươfng|đưofng|đưừng|đườnng|đừng)`;
/** Mã đường «35CL», «56-TML»: cùng ô thật có «Đường Số 35 - CL», «Đường 56-TML». */
const MA_DUOI = String.raw`\d{1,3}\s?-?\s?(?:cl|tml)(?![\p{L}\d])`;
const N = String.raw`\d+[a-zđ]?(?![\p{L}\d])`;
const TEN_CO_SO = re(String.raw`(?<![\p{L}\d])(?:${[
  String.raw`${CHI_SO}\s*số\s*(?:[a-zđ]{1,2})?\d+[a-zđ]{0,3}(?![\p{L}\d])`,
  String.raw`(?:đường\s+)?(?:quốc l[ộô]|hương l[ộô]|tỉnh l[ộô]|đường tỉnh|đường huyện|vành đai)\s*(?:\d[.,]\d(?!\d)|${N})`,
  String.raw`(?:đường\s+)?(?:${DAU_MA_DUONG})(?:\s?|\.\s?|\s?[-–]\s?)${N}`,
  String.raw`li[êe]n (?:khu|ấp|tỉnh|tổ)\s*(?:\d+(?:\s*[-_]\s*\d+)+[a-zđ]?|\d+\s*/\s*\d+[a-zđ]?|${N})(?![\p{L}\d])`,
  String.raw`(?<!\d\s?/\s?|\d-)\d{1,2}[\s.–-]*(?:tháng(?!\p{L})(?:\s*\d{1,2}(?!\d))?|thang\s*\d{1,2}(?!\d))`,
  String.raw`(?:tháng|thang)\s*\d{1,2}(?!\d)`,
  String.raw`(?:đường\s+)?(?:số\s+)?${MA_DUOI}`,
  String.raw`(?<!\d\s?/\s?|\d-)2 bà trưng(?!\p{L})`,
  String.raw`huyện (?:trân công chúa|thanh quan)|(?:xã đàn|ấp bắc)(?:\s+\d(?![\p{L}\d/]))?`,
  String.raw`(?:đường\s+)?100 b[ìi]nh th[ớo]i`,
  String.raw`đường\s+[a-zđ]{1,2}\d+[a-zđ]?(?![\p{L}\d])`,
  String.raw`đường\s+0\d+[a-zđ]?(?![\p{L}\d/])`,
].join("|")})`, "giu");
/** «100 Bình Thới» đứng một mình thì 100 là số nhà; chỉ «Đường 100 Bình Thới» mới là tên. */
const KHONG_CHE = /^100 /u;
/** «D2», «N9» đứng một mình trong đoạn, sau số nhà hay trước cụm, phường: tên đường đặt bằng mã. */
const DON_VI_SO = String.raw`(?:p|q|f|kp|tổ|xóm|ấp|khu phố|phường|quận)\.?\s*\d+[a-zđ]?`;
const MA_TEN = re(String.raw`(?<=^|^(?:${DON_VI_SO}\s+)?(?:(?:số nhà|nhà số|sn|số|lô đất|căn hộ|lô|căn|nhà|block|mặt tiền|đối diện)\s+${MA}|(?:[a-zđ]{1,2}(?=\d+/))?${SO})\s+(?:-\s+)?|${CHU_CUM}\s*(?:số\s*)?${MA}\s+(?:-\s+)?)(?!(?:p|q|f|k|kp|sn)\d)[a-zđ]{1,2}\d+[a-zđ]?(?=$|(?:\s+(?:${CHU_CUM}\s*(?:số\s*)?${MA}|(?:số nhà|nhà số|số|sn)\s*${MA})){0,3}\s*(?:$|\(|[–-](?!\d)|${TU_HANH_CHINH}))`, "giu");
/** Mọi cách ghi số nhà, số cụm: chỉ dùng để xem quanh một ngày còn tên nào khác không. */
const CACH_GHI = re(String.raw`(?<![\p{L}\d])(?:${CHU_CUM}\s*(?:số\s*)?${MA}|(?:số nhà|nhà số|lô đất|căn hộ|số|sn|lô|căn|nhà|block)\s*:?\s*${MA}|[a-zđ]{1,2}\d+(?:/\d+)+|${SO})`, "giu");
const TRUOC_NGAY = re(String.raw`(?:^|(?:^|[\s(])(?:đường|duong|phố|pho|đại lộ|đ\.|kênh|mùng|mồng|gần|góc|khu|mặt tiền|mt|đập|tượng đài|đối diện)|[(–-]|^(?:p|q|f|kp|tổ|ấp|xóm|khu phố|phường|quận)\.?\s*\d*[a-zđ]?)\s*$`);
const SAU_NGAY = re(String.raw`^\s*(?:$|[().;&–-]|(?:và|giao|với|khu|kdc|kcn|gần)(?!\p{L})|${NOI_DAI}|${TU_HANH_CHINH})`);
const MOT_NGAY = re(String.raw`(?<![\d/-])${NGAY}(?![\d/]|-\s?\d|\s-\d|\p{L})`, "giu");

type Kho = string[];
const catVao = (kho: Kho, chu: string) => `${CHE}${String.fromCharCode(0xa001 + (kho.push(chu) - 1))}${CHE}`;
const moRa = (s: string, kho: Kho) => s.replace(re(CHE_MOT, "gu"), (x) => kho[x.charCodeAt(1) - 0xa001]);
const DUONG_TRUOC = /(?:^|[^\p{L}])đường\s*$/iu, SAU_LA_NOI = re(String.raw`^[\s–-]*(?:$|${TU_HANH_CHINH}|(?:${NOI}|${TINH})(?=\s*(?:$|[().;–-]|\d|${TU_HANH_CHINH}|(?:${NOI}|${TINH})|${CHU_CUM}|số(?!\p{L}))))`);
/** Số nhà, số ngõ đứng ngay sau ngày: «Đường 30/4 45 Vũng Tàu», «Đường 30/4 hẻm 45 Tổ 5». Bỏ ra rồi mới xét sau ngày là gì.
 * Chữ báo số lặp tối đa ba lần và không mẫu nào ghép được từ mẫu khác: để tự do thì chuỗi «số nhà số nhà …» làm biểu thức chạy theo hàm mũ. */
const SO_SAU_NGAY = /^(?:[\s–-]+(?:(?:số|sn|nhà|ngõ|ngách|hẻm|kiệt|căn|lô)\s*){0,3}[a-zđ]{0,2}\d[\da-zđ/.]*(?!\p{L}))+/iu;
function che(doan: string, kho: Kho): string {
  let t = doan.replace(TEN_CO_SO, (x) => (KHONG_CHE.test(x) ? x : catVao(kho, x)));
  // Ngày chỉ là tên đường khi là trọn phần tên của đoạn: bỏ mọi số nhà, số cụm quanh nó thì không còn tên nào khác.
  t = t.replace(MOT_NGAY, (x, viTri: number, ca: string) =>
    (DUONG_TRUOC.test(ca.slice(0, viTri)) && SAU_LA_NOI.test(ca.slice(viTri + x.length).replace(SO_SAU_NGAY, " ")))
    || (!/^\s-\s\d/.test(ca.slice(viTri + x.length)) && TRUOC_NGAY.test(ca.slice(0, viTri).replace(CACH_GHI, " ")) && SAU_NGAY.test(ca.slice(viTri + x.length).replace(CACH_GHI, " "))) ? catVao(kho, x) : x);
  return t.replace(MA_TEN, (x) => catVao(kho, x));
}

// ── Bước 2: số nhà, số cụm ──────────────────────────────────────────────────────────────────────────────────────────
/** Số đứng đầu là lời tả hay một phần tên: «7 nối dài», «2 mặt tiền». Từ hai chữ số trở lên trước «mặt tiền», «tầng» là số nhà. */
const SO_LA_TEN = re(String.raw`^(?:(?:nhà|số|căn)\s+){0,2}(?:\d+[a-zđ]?${SAU}${NOI_DAI}|\d${SAU}(?:tầng|lầu|mặt tiền)(?!\p{L}))`);
const DAU_SO = re(String.raw`^(?:(?:địa chỉ|đc)\s*:?\s*)?(?:(?:số nhà|nhà số|sn|số)\s*:?\s*${MA}|${SO})(?:\s*(?:[+&]|và|đến)\s*${SO})*(?:\s+(?:bis|[a-d])(?=\s+\p{L}{2,}|$))?${SAU}${CU_MOI}`);
const DAU_LO = re(String.raw`^(?:lô đất|căn hộ|lô|căn|nhà|block)\s+(?:số\s+)?(?!\d+x(?!\p{L}))[a-zđ]{0,3}\d[\p{L}\d]*(?:\s?[-/.&]\s?[\p{L}\d]*\d[\p{L}\d]*)*(?![\p{L}\d])${SAU}${CU_MOI}`);
/** «K123/45 Hoàng Diệu», «B7/12 …»: mã chữ kèm gạch chéo là số nhà; mã trần («D2», «TX22») là tên đường. */
const DAU_MA_CHEO = re(String.raw`^[a-zđ]{1,2}\s?\d+[a-zđ]?(?:\s?/\s?[a-zđ]?\d+[a-zđ]?\d*)+(?![\p{L}\d])${SAU}`);
/** «K664 Trưng Nữ Vương»: kiệt viết tắt đứng trước một tên từ hai tiếng; «K20», «K7 Starlake» là tên. */
const DAU_KIET_TAT = /^k\.?\s?\d+[a-zđ]?\s?[/-]?\s?h\d+(?:\/\d+)*\s+(?=\p{L}{2,})|^k\.?\s?\d{2,}[a-zđ]?\s+(?=\p{L}+\s+\p{L}+)/iu;
/**
 * Số nhà có chữ báo trước, hay mã chữ có gạch chéo, ở bất kỳ chỗ nào: «số 45», «số nhà A45», «SN 45», «lô A1-2», «căn A12», «nhà 45», «K45/6».
 * «Đường Lô 2» là tên; «nhà 2 lầu», «nhà 1,5 lầu» là lời tả nên «nhà» chỉ xét số từ hai chữ số; «căn hộ 8X» là tên.
 */
const CO_CHU_BAO = re(String.raw`(?<![\p{L}\d])(?:(?:(?:số nhà|nhà số|sn)\s*:?\s*|(?<!dân phố\s+)số\s*:?\s*)${MA}(?!\s*${NOI_DAI})(?:\s+${CU_MOI})?|(?<!(?:đường|đại)\s+)(?:lô đất|căn hộ|(?<!tỉnh\s+)lô|(?<!nguyên\s+)căn|block)\s+(?:số\s+)?(?!\d+x(?!\p{L}))[a-zđ]{0,3}\d+[a-zđ]?(?:\s?[-/.&]\s?[a-zđ]{0,3}\d+[a-zđ]?)*(?![\p{L}\d])(?!\s*${TA_NHA})|(?:(?<!tòa\s+)nhà\s+|(?<=tòa nhà\s+))(?=\d{2,}(?![.,]))${SO}(?!\s*${TA_NHA})|[a-zđ]{1,2}\d+[a-zđ]?(?:/\d+[a-zđ]?)+(?![\p{L}\d]))`, "giu");
/** Số có gạch chéo sau chữ hay sau số; số nhà dính sau tên đã che («Đường số 12/4»), và số trần đứng cuối ngay sau tên đã che («Đường số 7 45»). */
const CHEO = re(String.raw`(?<=\p{L}[\s-]+|\d[a-zđ]?\s+)\d+[a-zđ]?(?:\s?/\s?(?:\d*[a-zđ]?\d*|\d+[a-zđ]{2}|[a-zđ]{2}\d+)(?!\p{L}))+(?![\p{L}\d])`, "giu");
const SAU_TEN_CHE = re(String.raw`(?<=${CHE})(?:(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])|\s+${SO}(?=\s*(?:$|[(–-]|${TU_HANH_CHINH})))`, "giu");
/** Số nhà đứng sau chữ mô tả và trước một tên: «Chung cư 282 Nguyễn Huy Tưởng», «mặt tiền 123 đường …», «(hoặc 584 …», «- 99 Trần Bình», «hẻm nhánh 141 …». */
const SAU_MO_TA = re(String.raw`(?<=(?:(?<![\p{L}\d])(?:chung cư|tập thể|m[ặă]t tiền|đối diện|thông ra|thông|hoặc|từ|nhánh|xe hơi|đuong|đồng)\s+|\(\s*|\s[–-]\s*))(?=\d{2})${SO}(?=\s+(?:(?:đường|phố)\s+)?(?:\p{L}{2,}\s+\p{L}|${CHE})|\s+đường\s+\d)(?!\s*(?:${TA_NHA}|${NOI_DAI}|${TU_HANH_CHINH}))\s+`, "giu");
/** «Đường 123 Cao Lỗ»: số từ ba chữ số hay có gạch chéo kẹp giữa «Đường» và một tên khác; «Đường 107B Khu dân cư …» là tên. */
const DUONG_KEP = re(String.raw`^(đường)\s+(?:[1-9]\d{2,}[a-zđ]?|\d+[a-zđ]?(?:/\d+[a-zđ]?)+)\s+(?=\p{L}{2,})(?!(?:nối dài|cũ|mới|mở rộng|khu|kdc|${TU_HANH_CHINH})(?!\p{L}))(?:đường\s+)?`);

type Cum = "Ngõ" | "Ngách" | "Hẻm" | "Kiệt";
const loaiCum = (chu: string): Cum => {
  const c = chu.toLowerCase();
  return c.startsWith("k") ? "Kiệt" : c.startsWith("h") ? "Hẻm" : c === "ngõ" || c === "ngỏ" || c === "ngo" ? "Ngõ" : "Ngách";
};
const CUM = re(String.raw`(?:^|(?<=[\s(.-]))(?:(?:đường|trong)\s+(?=\S+\.?\s*(?:số\s*)?\d))?(${CHU_CUM})[.:]?\s*(?:số\s*)?${SO}(?:\s*(?:[+&]|và|đến)\s*(?:số\s*)?${SO})*(?:\s+[a-d](?=\s+\p{L}{2,}))?(?:\s+mét(?!\p{L}))?${SAU}${CU_MOI}`, "giu");
/** «Hẻm C7D Phạm Hùng», «Hẻm KC32/90 …»: mã có chữ là số của cụm khi kèm gạch chéo, còn tên đường phía sau hay đứng sau tên đường; «Hẻm D20» là tên. */
const CUM_MA = re(String.raw`(?:^|(?<=[\s(-]))(${CHU_CUM})\.?\s*(?:số\s*)?[a-zđ]{1,2}\d+[a-zđ]?(?:(?:\s?/\s?\d+[a-zđ]?)+(?![\p{L}\d])${SAU}|\s+(?=\p{L}{2,})(?!${TU_HANH_CHINH})|(?<=[\p{L}\d]\s+${CHU_CUM}\.?\s*(?:số\s*)?[a-zđ]{1,2}\d+[a-zđ]?)(?=$|\s+${TU_HANH_CHINH}))`, "giu");
/** Đoạn chỉ có cụm và mã: «Hẻm C7» đứng cạnh một đoạn tên đường thì C7 là số hẻm. */
const CUM_MA_TRON = re(String.raw`^${CHU_CUM}\.?\s*(?:số\s*)?[a-zđ]{1,2}\d+[a-zđ]?$`);
/** «B10 Ngõ 109 Trường Chinh»: mã đứng ngay trước cụm có số là số nhà. */
const MA_TRUOC_CUM = re(String.raw`^[a-zđ]{1,2}\d+[a-zđ]?\s+(?=${CHU_CUM}\s*(?:số\s*)?\d[^\s]*\s+\p{L}{2,})`);
const LOI_TA_TRUOC = /^(?:cần |cho )?(?:nhà|bán|thuê|cuối|đầu|nguyên căn|chung cư|tập thể|đối diện|mặt tiền|gần|sát|cách|phân lô)(?!\p{L})/iu;
const CO_CHU_CUM = /^(?:ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})/iu;
const CO_CHU_DUONG = /^(?:đường|phố|đại lộ|ngõ|ngách|hẻm|hẽm|kiệt)(?!\p{L})|^\uA000/iu;

/** Ký tự không nhìn thấy và chữ số toàn khổ: để nguyên thì số nhà lọt qua mọi mẫu. */
const KHONG_RONG = /[\u200B-\u200D\u2060\uFEFF]/g, SO_RONG = /[\uFF10-\uFF19]/g;
const gonCho = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.;:/\\_–—-]+|[\s,;:/\\_–—-]+$/g, "");
const DOI_CHU = /(\d[a-zđ]?)(?=(?:ngõ|ngách|hẻm|kiệt|đường|phố)(?!\p{L}))/giu;
/** «45Thành Thái»: số dính liền tên viết hoa. Từ hai chữ thường trở lên, để «12Bis», «3Km» đứng ngoài. */
const DINH_TEN = /(?<!\p{L}\d*)(\d)(?=(?!Bis)\p{Lu}\p{Ll}{2,})/gu;
/** «Tổ 45 đường Bắc Hải»: tổ đứng trước tên đường trong cùng đoạn, nên đoạn vẫn là tên đường. */
const TO_TRUOC_DUONG = /^tổ\s+\d+[a-zđ]?\s+(?=(?:đường|phố)\s+\p{L}{2,})/iu;
/** «Khu phố 2 đường Trần Phú», «Khu phố 14 Huỳnh Tấn Phát»: sau đơn vị nhỏ còn tên đường trong cùng đoạn. */
const DON_VI_ROI_TEN = re(String.raw`^(?:tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|kp|khóm)(?:\.?\s*\d+[a-zđ]?\s+(?!${TU_HANH_CHINH})(?=\p{L}{2,}\s+\p{L}|${CHE})|(?!\p{L}).*\s(?:đường|phố)\s+(?=\p{L}{2,}|${CHE}|\d)|(?!\p{L}).*\s${CHE})`);

/** Đơn vị dưới phường: đứng trước tên đường được («Tổ 5, Lê Lợi»), nên không báo hiệu phần còn lại là quận, tỉnh. */
const DON_VI_NHO = /^(?:tổ|khóm|tdp|xóm|khu phố|kp|ấp|thôn)(?!\p{L})/iu;
/** Phần mở đầu của đoạn hành chính: từ chỉ đơn vị kèm số hay chữ đứng liền. */
const MO_HANH_CHINH = re(String.raw`^(?:p|q|f|kp|khóm|tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|phường|quận|huyện|xã|tp)\.?\s*\d*[a-zđ]?(?:\s?[/-]\s?\d+)?(?!\p{L})`);
/** Ngoặc chỉ chứa số nhà hay cụm ngõ: số cũ, số mới thì bỏ cả ngoặc, còn lại thì bỏ dấu ngoặc để xét như chữ thường.
 * Danh sách lặp không được có «số nhà» cạnh «số» và «nhà»: hai cách ghép cho cùng một chữ làm biểu thức chạy theo hàm mũ. */
const NGOAC = re(String.raw`\(\s*((?:(?:(?:lô đất|căn hộ|số|cũ|mới|sn|nhà|lô|căn|block|${CHU_CUM})\s*)+${MA}|${SO}|[a-zđ]{1,2}\d+(?:/\d+)+)(?:\s*(?:cũ|mới))?)\s*\)`, "giu");
const boNgoac = (ca: string, trong: string) => {
  if (re(`^${NGAY}$`).test(trong)) return ca;
  if (/(?:cũ|mới)(?!\p{L})/iu.test(trong)) return " ";
  return /^\d/.test(trong) ? ` số ${trong} ` : ` ${trong} `;
};
/** «Tổ 5 45 Lê Lợi»: số trần giữa đơn vị có số và một tên. */
const SO_TRAN_SAU_DON_VI = re(String.raw`(?<=^(?:p|q|f|kp|khóm|tổ dân phố|tdp|tổ|xóm|ấp|thôn|khu phố|phường|quận)\.?\s*\d+[a-zđ]?\s+(?:-\s+)?)${SO}(?=\s+\p{L}{2,})(?!${SAU}${NOI_DAI})`, "giu");
/** «Thôn Đoài 45 Lê Lợi»: đơn vị gọi bằng tên thì chỉ số từ hai chữ số, vì «Khu phố Phú Hòa 1» là tên. */
const SO_TRAN_SAU_TEN = re(String.raw`(?<=\p{L}\s+)(?!\d(?:[a-zđ]{1,2})?\s)${SO}(?=\s+\p{L}{2,})(?!${SAU}${NOI_DAI})(?!\s*${TA_NHA})`, "giu");

/** Đưa các cách gõ khác nhau về một: «Ng. 45», «Số.45», «No.45», «so nha 45», «số cũ: 45», «thửa đất số 6», «Lê Lợi/45», «[ngõ 45]». */
const GO_LAI: readonly [RegExp, string][] = [
  [/\[([^\]]*\d[^\]]*)\]/g, "($1)"],
  [/(?<![\p{L}\d])ngh\.\s*(?=\d)/giu, "Ngách "], [/(?<![\p{L}\d])ng\.\s*(?=\d)/giu, "Ngõ "],
  [/(?<![\p{L}\d])(?:đ\/c|địa chỉ|đc)\s*:\s*/giu, ""],
  [/(?<![\p{L}\d])(?:so|sô)\s+(?:nha|nhà)(?!\p{L})/giu, "số nhà"],
  [re(String.raw`(?<![\p{L}\d]|(?:duong|đ\p{L}{0,4}g|dg|cu|cư|khu|pho|phố)\s+)(?:so|sô|no\.|#)\s*(?=\d)`, "giu"), "số "],
  [/(?<![\p{L}\d])(số nhà|nhà số|số|sn)\s*[.:–-]+\s*(?=\p{L}?\d)/giu, "$1 "],
  [/(?<![\p{L}\d])(?:số|sn)\s+(?:cũ|mới)\s*:?\s*(?=\p{L}?\d)/giu, "số "],
  // «Bàu Cát 4 - 45/6»: vế sau có gạch chéo nên không phải khoảng số «45 - 47».
  [re(String.raw`(?<=${DIA_DANH_SO}\s+\d{1,3}[a-zđ]?)\s+[–-]\s+(?=\d+[a-zđ]?\/\d)(?!${NGAY}(?![\d/]))`, "giu"), " số "],
  [/(?<=\p{L}{2,}\s\p{L}{2,})\s*(?:\/\s*(?=\d)|\.\s*(?=\d+\/\d))/giu, " số "], [/(?<=\p{L}{2,}\s\p{L}{2,})\s*\/\s*(?=(?:hẻm|ngõ|ngách|kiệt)(?!\p{L}))/giu, " "],
];
/** Số dính một tiếng viết thường («45nguyễn trãi», «10an Dương Vương»): tách ra, trừ đơn vị đo và chữ chỉ quy mô. */
const DINH_THUONG = /(?<![\p{L}\d]\d*)(\d+(?:\/\d+)*)(?=(?!(?:mét|met|xẹt|xet|sẹc|sec|tầng|tang|lầu|lau|lẩu|triệu|trieu|tấn|chỗ|chổ|phút|phut|bis|bước|căn|phòng|cổng|tháng|thang|nền|người)(?!\p{L}))(?:an\s+d|(?=\p{L}{3})\p{L}{0,3}[aeiouyăâêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]\p{L}+\s+\p{L}))/giu;
/** Số thửa, số tờ bản đồ, số phòng: chỉ đúng một thửa, một phòng như số lô. */
const THUA_PHONG = re(String.raw`(?<![\p{L}\d])(?:thửa(?:\s+đất)?|tờ(?:\s+bản đồ)?|(?<!hải\s+)phòng|(?<!(?:căn|hộ)\s+)p(?=\d{3}))\s*(?:số\s*)?:?\s*(?:\d{3,}|(?<!phòng\s*(?:số\s*)?)\d+)(?:\s?[/-]\s?\d+)*(?![\p{L}\d])`, "giu");

// ── Chốt cuối: chữ số không nhận ra thì bỏ ──────────────────────────────────────────────────────────────────────────
/*
 * Các luật trên bỏ số nhà theo chữ đứng quanh nó, nên một chữ lạ («Biệt thự 45 Lê Lợi») sẽ lọt. Chốt này hỏi ngược lại: chữ số còn
 * lại phải thuộc một trong các loại dưới, không thì bỏ. Tên đã che không có chữ số nên không bao giờ tới đây.
 */
const MOT_SO = /[\p{L}\d]*\d[\p{L}\d]*(?:(?:[.,/\\_+'–-]|\s[-–]\s(?=\d))+[\p{L}\d]*\d[\p{L}\d]*)*/gu;
const CHU_DUONG = String.raw`(?:đường|đường nhựa|đ\p{L}{1,4}g|dường|đg|dg|đ\.|d\.|duong|(?<!(?:nhà|mặt)\s+)phố|quốc l\p{L}|tỉnh l\p{L}|hương l\p{L}|quoc l\p{L}|tinh l\p{L}|vành đai|đê bao|km)`;
/** Đơn vị và mốc đứng ngay trước số: «Phường 5», «Khu 6», «Ngã 4», «Tập đoàn 7», «Đường số 7». */
const SAU_DON_VI = re(String.raw`(?:^|[^\p{L}\d])(?:phường|phuong|p|quận|quan|q|f|huyện|xã|tổ dân phố|tdp|tổ|to|xóm|ấp|âp|ap|thôn|khu phố|khu|khóm|đội|khối|cụm|kp|kdc|kcn|cấp|ngã|nga|tập đoàn|nhánh|giai đoạn|đường lô|(?:${CHU_DUONG}|tổ|ấp|xá|khu|cư|dân phố)\s*s[ốôo])\.?\s*$`);
/** Số đứng ngay sau một địa danh như thế là tên dù phía sau còn chữ («Thạnh Lộc 29 chợ Cầu Đồng»). */
const SAU_DIA_DANH = re(String.raw`${DIA_DANH_SO}\s*$`);
const SAU_DUONG = re(String.raw`(?:^|[^\p{L}\d])${CHU_DUONG}\s*[.-]?\s*$`);
/** Chữ báo số nhà đứng ngay trước: số sau nó không được coi là số cuối tên. */
const SAU_CHU_BAO = re(String.raw`(?:^|[^\p{L}\d])(?:số|so|sô|nhà|căn|lô|sn|thửa|tờ|đất|từ|đến|hoặc|tại|ở|gần|sát|ngay|góc|cách|bán|thuê|dãy|kiot|kios|villa|biệt thự|shophouse|khách sạn|văn phòng|nhà phố|nhà riêng|phòng trọ|tòa nhà|tòa|cao ốc|kho|mt|mb|hxh|mặt phố|${CHU_CUM})\s*$`);
const DO_DAC = /^\d+(?:[.,]\d+)?\s?(?:m\d*|m2|m²|km|ha|x|xẹt|sẹc|pn|wc|mét|tỷ|tỉ|tr|triệu|lầu|lẩu|tầng|tấn|chỗ|chổ|phút|phut|')$/iu;
const SAU_DO_DAC = re(String.raw`^(?:'|\s*(?:${TA_NHA}|(?:m|km|ha|tấn|chỗ|chổ|phút|phut|bước|xíu|cây|tr)(?!\p{L})|%))`);
const HET_TEN = re(String.raw`^\s*(?:$|[().;&–-]|(?:giáp|giao|trong|ngay|gần|sát|vào|qua|đi|ra|cách|cũ|mới|khu|kdc|kđt|kcn|đường|phố)(?!\p{L})|${NOI_DAI}|${TU_HANH_CHINH})`);
const CON_TEN = /^\s+(?:\p{L}{2,}\s+\p{L}|(?:đường|phố)(?!\p{L})|\uA000)/iu;
function giuSo(x: string, truoc: string, sau: string): boolean {
  if (DO_DAC.test(x) || (/^\d+(?:[.,]\d+)?$/.test(x) && SAU_DO_DAC.test(sau))) return true;
  // Đơn vị viết liền: «P14», «Q10», «KP3»; phòng «P302» thì không.
  if (/^đ\p{L}{2,4}g\d{1,2}[a-zđ]?$/iu.test(x) || /^(?:p|q|f|kp|phường|quận|ấp|tổ|km)\d{1,2}(?:tb)?(?:[+.,]\d+)?$/iu.test(x)) return true;
  if (SAU_DON_VI.test(truoc)) return /^\p{L}{0,5}\d{1,3}(?:[a-zđ]|bis)?(?:[.,/-]\d+[a-zđ]?)?(?:[.,]?q\d{1,2})?$/iu.test(x);
  if (/\/|\\/.test(x)) return false;
  if (SAU_DIA_DANH.test(truoc)) return /^\d{1,3}[a-zđ]?(?:[-_+]\d{1,2}[a-zđ]?|\.\d(?!\d))*$/iu.test(x.replace(/\s/g, ""));
  if (/^\d/.test(x)) {
    // «Đường 28 Bình Phú» là tên; từ ba chữ số mà sau còn tên thì là số nhà («đường 551 Lê Văn Khương»).
    if (SAU_DUONG.test(truoc)) return !(/^\d{3}/.test(x) && CON_TEN.test(sau) && !HET_TEN.test(sau));
    if (/^\s*$/.test(truoc)) return re(`^\\s*${NOI_DAI}`).test(sau);
    // «Đường số 15 và 20»: hai tên đường nối nhau.
    if (/\uA000 (?:và|&) $/iu.test(truoc)) return HET_TEN.test(sau);
    if (/(?:^|\s)(?:và|&)\s*$/iu.test(truoc) || !/[\p{L}\uA000]\s*[._-]?\s*$/u.test(truoc) || SAU_CHU_BAO.test(truoc)) return false;
    // Số cuối tên («An Thượng 2», «Đông Thạnh 2-3», «Vành đai 2.5») giữ theo phạm vi; số kẹp giữa hai tên thì chỉ giữ số một chữ số.
    return /^\d{1,4}[a-zđ]{0,3}(?:[-+.,_]\d{1,2}[a-zđ]?)*$/iu.test(x.replace(/\s/g, "")) && (HET_TEN.test(sau) || /^\d$/.test(x));
  }
  if (/^(?:tch|xtt|ttn|dct?|đht)\d+[a-zđ]?$/iu.test(x)) return true;
  // Mã kèm số từ hai chữ số trước tên khu («E3-48 KĐT …»): mã lô, mã căn.
  if (/^\s*$/.test(truoc) && /^[a-zđ]{1,4}\d*-\d{2,}[a-zđ]?$/iu.test(x) && /^\s+(?:khu|kđt|kdc|đường|phố)(?!\p{L})/iu.test(sau)) return false;
  // Mã có chữ («D2», «DA1-1», «S2.08», «CT4»): là tên hay mã toà, trừ khi đứng đầu và sau nó là tên đường thì là số nhà.
  return !(dauDonVi(truoc) >= truoc.trimEnd().length && CON_TEN.test(sau) && !HET_TEN.test(sau.replace(/^\s+(?:đường|phố)(?!\p{L})/iu, " x")) && !/^đ\d/iu.test(x) && (/\d{2}|\d-|\d\./.test(x) || /^\s+(?:đường|phố)/iu.test(sau)));
}
/** «Phường 5 - 45 - Lê Lợi»: số trần đứng riêng giữa hai dấu gạch là số nhà; «Đường số 10 - 12», «Đông Thạnh 12 - 13» là hai tên, «- 12m» là số đo. */
const SO_RIENG = /(?<=\p{L}[^,]*)\s[–-]\s(\d{2,4}[a-ln-zđ]?)(?=\s[–-]\s|$)/giu;
const SAU_DON_VI_SO = re(String.raw`(?:^|[^\p{L}\d])(?:${DON_VI_NGAN})\.?\s*\d+[a-zđ]?$`);
const boSoRieng = (khop: string, so: string, viTri: number, ca: string) => {
  const truoc = ca.slice(0, viTri);
  return /^\d{2}(?!\d)/.test(so) && /(?:\d[a-zđ]?|\uA000)$/iu.test(truoc) && !SAU_DON_VI_SO.test(truoc) ? khop : "";
};
function chot(doan: string): string {
  let bo = false;
  const t = doan.replace(SO_RIENG, boSoRieng).replace(MOT_SO, (x, i: number, ca: string) => {
    if (giuSo(x, ca.slice(0, i), ca.slice(i + x.length))) return x;
    bo = true;
    return " ";
  });
  return bo ? gonCho(t.replace(/\(\s*\)/g, " ").replace(/\(\s*[/–-]\s*/g, "(").replace(/\s+([.,;)])/g, "$1")) : t;
}

/** «Đỗ Văn Dậy 1/»: số nhà gõ dở, dấu gạch chéo ở cuối đoạn. */
const SO_BO_DO = /(?<=\p{L}\s*)(?:(?<!\p{L})số\s*)?\d+[a-zđ]?\s*\/+\s*$/iu;

/** Ô dài hơn mức này không phải địa chỉ (dài nhất đo 24/12: dưới 200 ký tự); cắt để chuỗi lặp bất thường không làm hàm chạy lâu. */
const DAI_NHAT = 400;

const MA_RIENG = /^[a-zđ]{1,3}\d{2,}[a-zđ]?(?:-\d+)?$|^[a-zđ]{1,3}\d+-\d+[a-zđ]?$/iu;

/** Bỏ số nhà, số lô đứng đầu một đoạn (giữa hai dấu phẩy). */
function boDau(doan: string): string {
  let t = doan.replace(/^[\s–—-]+/, "");
  for (let truoc = ""; t !== truoc && !SO_LA_TEN.test(t); ) {
    truoc = t;
    t = gonCho(t.replace(DAU_LO, "").replace(DAU_MA_CHEO, "").replace(DAU_KIET_TAT, "").replace(DAU_SO, ""));
  }
  return t;
}
/** Bỏ số nhà ở mọi chỗ của một đoạn đã hết cụm ngõ. */
function boSoNha(doan: string): string {
  const t = boDau(boDau(doan).replace(CO_CHU_BAO, " ").replace(SAU_MO_TA, "").replace(/\s+/g, " ").trim());
  return gonCho(boCheo(t).replace(SAU_TEN_CHE, "").replace(DUONG_KEP, "$1 ").replace(/\(\s*\)/g, " "));
}
/** Bỏ số có gạch chéo, từ phải sang. */
function boCheo(doan: string, tu = 0): string {
  let t = doan;
  for (;;) {
    const so = [...t.matchAll(CHEO)].filter((m) => m.index >= tu).at(-1);
    if (!so) return t;
    t = `${t.slice(0, so.index)} ${t.slice(so.index + so[0].length)}`.trim();
  }
}
/**
 * Đoạn mở đầu bằng tổ, ấp, khu phố, phường: giữ phần đơn vị, bỏ số nhà và số cụm đứng sau nó. Chữ của cụm ở nguyên chỗ
 * khi còn tên đường phía sau («Tổ 5 hẻm 12 đường Lê Lợi» ra «Tổ 5 hẻm đường Lê Lợi»). `ten`: sau số đã bỏ là một tên đường.
 */
function boTrongHanhChinh(doan: string): { chu: string; ten: boolean; cum: Cum | null } {
  let ten = false, cum: Cum | null = null;
  const conTen = (s: string) => { const x = boDau(gonCho(s.replace(CUM, " "))); return /\p{L}{2,}/u.test(x) && !HANH_CHINH.test(x); };
  const bo = (s: string, mau: RegExp, giuChu: boolean) => s.replace(mau, (khop: string, ...a: unknown[]) => {
    const viTri = a.find((x) => typeof x === "number") as number, co = conTen(s.slice(viTri + khop.length));
    ten ||= co;
    if (giuChu && !co) cum ??= loaiCum(String(a[0]));
    return giuChu && co ? `${loaiCum(String(a[0])).toLowerCase()} ` : " ";
  });
  const mo = MO_HANH_CHINH.exec(doan)?.[0].length ?? 0;
  let t = bo(bo(bo(doan, CUM, true), CUM_MA, true), CO_CHU_BAO, false);
  t = bo(t.replace(/\s+/g, " "), SO_TRAN_SAU_DON_VI, false);
  if (!/^\S+(?:\s+phố)?\.?\s*\d/iu.test(t)) t = t.replace(SO_TRAN_SAU_TEN, (so, viTri: number, ca: string) => {
    // «Ấp 2 đường 45 …» thì 45 là tên đường; theo sau là đơn vị khác thì số thuộc tên đơn vị trước.
    if (/(?:đường|phố|số|tháng|lộ|khu|ấp|tổ)\s+$/iu.test(ca.slice(0, viTri)) || !conTen(ca.slice(viTri + so.length))) return so;
    ten = true;
    return " ";
  });
  t = t.replace(/\s+/g, " ").replace(SAU_TEN_CHE, "");
  const truoc = t;
  t = boCheo(t, mo);
  if (t !== truoc) ten ||= conTen(t.slice(mo));
  return { chu: t === doan ? doan : gonCho(t), ten, cum };
}

/** Bỏ cụm ngõ kèm số; trả phần còn lại và chữ của cụm gần tên đường nhất (đứng trước tên thì cụm cuối, đứng sau thì cụm đầu). */
function boCum(doan: string): { con: string; truoc: Cum | null; sau: Cum | null } {
  let truoc: Cum | null = null, sau: Cum | null = null;
  const bo = (khop: string, chu: string, viTri: number, ca: string) => {
    const phanTruoc = ca.slice(0, viTri).replace(CUM, "").trim(), phanSau = ca.slice(viTri + khop.length).replace(CUM, "").trim();
    // «nhà bán hẻm 59 Bùi Tư Toàn»: trước cụm là lời tả thì chữ của cụm ở nguyên chỗ, ngay trước tên đường.
    if (LOI_TA_TRUOC.test(phanTruoc) && /^\p{L}{2,}/u.test(phanSau) && !HANH_CHINH.test(phanSau)) return re(`^${CHU_CUM}`).test(ca.slice(viTri + khop.length)) ? " " : `${loaiCum(chu).toLowerCase()} `;
    // «ĐHT14B (hẻm 666 Nguyễn Văn Quá)»: cụm trong ngoặc thuộc về tên trong ngoặc.
    if (/\(\s*$/.test(ca.slice(0, viTri)) && /^\p{L}{2,}/u.test(phanSau)) return `${loaiCum(chu).toLowerCase()} `;
    if (!phanTruoc) truoc = loaiCum(chu); else sau ??= loaiCum(chu);
    return " ";
  };
  const con = doan.replace(MA_TRUOC_CUM, "").replace(CUM_MA, bo).replace(CUM, bo);
  return { con: gonCho(con), truoc, sau };
}

const DON_VI_DAU = re(String.raw`^(?:${DON_VI_NGAN})\.?\s*\d+[a-zđ]?(?!\p{L})[\s–-]*`);
const TOAN_NOI = re(`^(?:(?:tp\\.?\\s*)?(?:${NOI}|${TINH})[\\s.–-]*)+$`), MO_BANG_TEN = re(String.raw`^(?:${CHE}|(?:đường|phố)\s+[\p{L}\d]|\p{L}{2,}\s+(?:\p{L}|${CHE})|[a-zđ]{1,3}\d+[a-zđ]?(?![\p{L}\d])|(?:láng|vọng|bưởi)$)`);
/** Phần đơn vị có số ở đầu đoạn: «Phường 5 Quận 3 ». */
const dauDonVi = (chu: string) => { let n = 0; for (let m; (m = DON_VI_DAU.exec(chu.slice(n))) && m[0]; ) n += m[0].length; return n; };
/** «Phường 5 Lê Lợi số 45»: số nhà đứng sau tên thì sau đơn vị có số vẫn còn tên đường; chỉ còn tên quận, tỉnh («Phường 5 Gò Vấp») thì không. */
function tenSauDonVi(chu: string): boolean {
  const c = chot(chu), n = dauDonVi(c), t = c.slice(n);
  return n > 0 && MO_BANG_TEN.test(t) && !HANH_CHINH.test(t) && !TOAN_NOI.test(t);
}

/** Phần này còn một tên không phải đơn vị hành chính hay tên quận, tỉnh. */
function conTenDuong(phan: string): boolean {
  const t = phan.slice(dauDonVi(phan));
  return MO_BANG_TEN.test(t) && !HANH_CHINH.test(t) && !TOAN_NOI.test(t);
}
/** Chữ của cụm đứng ngay trước tên: «Phường 5 Lê Lợi hẻm 45» ra «Phường 5 hẻm Lê Lợi». */
function themCum(chu: string, cum: Cum | null): string {
  if (!cum) return chu;
  const n = dauDonVi(chu), t = chu.slice(n);
  return CO_CHU_CUM.test(t) ? chu : n ? `${chu.slice(0, n)}${cum.toLowerCase()} ${t}` : `${cum} ${chu}`;
}

export function tenDuong(raw: string | null | undefined): string | null {
  // Toạ độ («10°46'…"N») chỉ đúng vị trí căn hơn cả số nhà.
  if (raw == null || /\d\s*°/.test(raw)) return null;
  const tho = raw.slice(0, DAI_NHAT).normalize("NFC").replace(KHONG_RONG, "").replace(SO_RONG, (x) => String(x.charCodeAt(0) - 0xff10)).replace(/[\u2044\u2215]/g, "/")
    // Chữ «Ð» (U+00D0) hay lẫn vào ô đường thay cho «Đ» (U+0110).
    .replace(/\u00D0/g, "Đ").replace(/\u00F0/g, "đ").replaceAll(CHE, "").replace(/^\s*["“”'](.*)["“”']\s*$/u, "$1")
    .replace(re(String.raw`^[^\p{L}\d(]+(?=\d|số|sn|nhà|lô|căn|no\.|${CHU_CUM}|đ/c)`), "");
  const sach = GO_LAI.reduce((t, [mau, chu]) => t.replace(mau, chu), tho).replace(NGOAC, boNgoac).replace(DOI_CHU, "$1 ").replace(DINH_TEN, "$1 ").replace(DINH_THUONG, "$1 ").replace(THUA_PHONG, " ");
  const kho: Kho = [], doan = sach.split(/,(?!\d)|(?<!\d),/u).map((d) => che(d.replace(/^[\s/.;:–—-]+/, "").trim().replace(/\s+/g, " "), kho).replace(SO_BO_DO, "")).filter(Boolean);
  const goc = doan.join(", ");
  const ra: { chu: string; ten: boolean; cum: Cum | null }[] = [];
  let choTruoc: Cum | null = null, ngaySau = -1;
  for (const [i, dGoc] of doan.entries()) {
    const d = DAU_MA_CHEO.test(dGoc) ? gonCho(dGoc.replace(DAU_MA_CHEO, "")) || dGoc : dGoc;
    if (HANH_CHINH.test(d)) { const x = boTrongHanhChinh(d), sauDonVi = !x.ten && tenSauDonVi(x.chu); ra.push({ chu: x.chu, ten: x.ten || sauDonVi, cum: sauDonVi ? x.cum : null }); continue; }
    const canhTen = ra.some((x) => x.ten) || (doan[i + 1] !== undefined && !HANH_CHINH.test(doan[i + 1]));
    // «A45, đường Lê Lợi»: mã đứng riêng ngay trước một đoạn mở đầu bằng «đường» là số nhà.
    if (MA_RIENG.test(moRa(d, kho)) && /^(?:đường|phố)(?!\p{L})/iu.test(moRa(doan[i + 1] ?? "", kho))) { ngaySau = i + 1; continue; }
    const { con, truoc, sau } = CUM_MA_TRON.test(d) && canhTen ? { con: "", truoc: loaiCum(d), sau: null } : boCum(boDau(d));
    const chu = boSoNha(con);
    if (!/[\p{L}\d]/u.test(chu) || /^(?:đường|phố|số)$/iu.test(chu)) {
      // Đoạn chỉ có cụm: chữ của cụm thuộc về tên đường đoạn kế, không có thì đoạn trước.
      const cum = truoc ?? sau, ten = ra.filter((x) => x.ten).at(-1);
      ngaySau = i + 1;
      if (cum && ten) ten.cum ??= cum; else if (cum) choTruoc = cum;
      continue;
    }
    if (HANH_CHINH.test(chu) && !TO_TRUOC_DUONG.test(chu)) {
      const { chu: conLai, ten } = boTrongHanhChinh(chu);
      ra.push({ chu: conLai, ten: ten || DON_VI_ROI_TEN.test(conLai) || tenSauDonVi(conLai), cum: null });
      continue;
    }
    // Sau phường, quận thì đoạn không mở đầu bằng chữ chỉ đường là tên tỉnh («…, Thủ Dầu Một, Bình Dương»), không phải tên đường.
    // Đoạn vừa bỏ số nhà hay số cụm thì vẫn là tên đường («Phường 5, 45 Lê Lợi»); đoạn kẹp giữa tổ, ấp và phường cũng vậy
    // («12, tổ 5, Lê Lợi, Phường 3»), còn sau tổ, ấp mà không có phường theo sau thì là tên phường viết trống («Tổ 28, Trung Mỹ Tây»).
    const sauHanhChinh = ra.some((x) => !x.ten), sauDonViNho = !ra.some((x) => !x.ten && !DON_VI_NHO.test(x.chu));
    const kep = sauDonViNho && !/^[pq]\.\s?\p{L}/iu.test(chu) && HANH_CHINH.test(doan[i + 1] ?? "") && !DON_VI_NHO.test(doan[i + 1]);
    const ten = !sauHanhChinh || kep || ngaySau === i || CO_CHU_DUONG.test(chu) || chot(chu) !== gonCho(dGoc);
    ra.push({ chu, ten, cum: ten ? truoc ?? choTruoc ?? sau : null });
    if (ten) choTruoc = null;
  }
  for (const x of ra) x.chu = chot(x.chu).replace(/\s*\($/, "");
  const ket = ra.filter((x) => /[\p{L}\d]/u.test(x.chu) && !/^(?:đường|phố|số|thửa đất|tờ bản đồ)$/iu.test(x.chu)).map((x) => themCum(x.chu, x.cum)).join(", ");
  if (!ket || (ket !== goc && !ra.some((x) => x.ten || x.chu.split(/\s[–-]\s/).some(conTenDuong)))) return null;
  return moRa(ket, kho);
}
