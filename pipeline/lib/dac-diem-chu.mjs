// dac-diem-chu.mjs — CG12 huong-view-noi-that (AC-3): đọc view, nội thất, pháp lý, hướng ban công từ chữ bài bằng LUẬT XÁC ĐỊNH
// (Hỏi-3 Mạnh 02/12: không model — luật 7). Hàm thuần. Mỗi phát biểu {field, value, rule_id, evidence: {trich}}; trich ≤ 120 ký
// tự quanh chỗ khớp, cắt từ chữ gốc. Chữ không dấu và chữ hoa khớp như có dấu: mẫu viết bằng lớp ký tự «có dấu hoặc không»
// ([oồ] cho «hồ») thay vì bỏ dấu cả bài — bỏ dấu cả bài làm «căn hộ» thành «can ho» và khớp nhầm view hồ.
import { ASSERTION_FIELD, DOCUMENTS_AVAILABLE as D, FURNISHED as F, FURNISHED_LEVEL as FL } from "./vocab.generated.mjs";

const TRAN_TRICH = 120;
/** Mẫu viết «đ» nhận cả «d» (chữ không dấu); «đỏ» giữ nguyên dấu thanh nên vẫn tách khỏi «đồ», «độ». */
const dd = (mau) => mau.replace(/đ/g, "[dđ]");
const L = "\\p{L}\\p{N}"; // ký tự chữ, số — biên từ có dấu
const truoc = `(?<![${L}])`;
const sau = `(?![${L}])`;

/** Đích view theo thứ tự xét (đích dài, cụ thể đứng trước: «hồ bơi» là bể bơi, không phải hồ). */
const DICH_VIEW = [
  ["pool", "b[eể] b[oơ]i|h[oồ] b[oơ]i"],
  ["park_greenbelt", "c[oô]ng vi[eê]n|cv"],
  ["garden", "v[uư][oờ]n|n[oộ]i khu|c[aâ]y xanh"],
  ["lake", "h[oồ]"],
  ["river", "s[oô]ng"],
  ["city", "th[aà]nh ph[oố]|city|landmark|ph[oố]"],
  ["panoramic", "to[aà]n c[aả]nh|panorama|360"],
  ["other", "bi[eể]n"],
];
/** Lời mở view: «view», «hướng nhìn», «nhìn ra», «tầm nhìn» — kèm vài chữ nối trước đích. */
const MO_VIEW = `(?:view|h[uư][oớ]ng nh[iì]n|t[aầ]m nh[iì]n|nh[iì]n ra|nh[iì]n th[aẳ]ng)`;
const NOI_VIEW = `(?:\\s+(?:ra|th[aẳ]ng|tr[uự]c di[eệ]n|nh[iì]n|v[eề]|h[uư][oớ]ng|tr[oọ]n|to[aà]n b[oộ]))*`;
const KHEN = `(?:đ[eẹ]p|d[eẹ]p|tho[aá]ng|r[oộ]ng|x[iị]n|đ[iỉ]nh|dinh|si[eê]u)`;
/** Phủ định ngay trước lời mở view (cùng mệnh đề): «không có view», «bị chắn view», «mất view». */
const PHU_DINH = new RegExp(dd(`(?:kh[oô]ng|ko|kh[oô]ng c[oó]|ch[aắ]n|b[iị] ch[aắ]n|m[aấ]t)\\s*(?:c[oó]\\s*)?$`), "iu");

// Nội thất ghi theo trục furnished_level của TS1 (169, năm chữ nguồn S06) — một trục cho mọi nguồn (GS phán 08/12). Mỗi mã thuộc
// một mức lọc của trục furnished (bảng gần nhất TS1 khai ở mappings.yaml): bài nêu hai mức khác nhau thì không đoán; cùng mức thì
// lấy mã đứng trước trong danh sách (cụ thể hơn: «full nội thất cao cấp» → cao cấp).
const NT = `(?:n[oộ]i th[aấ]t|nt)`;
const NOI_THAT = [
  [FL.noi_that_cao_cap, F.furnished, `(?:(?:cao c[aấ]p|x[iị]n)\\s+(?:${NT}|đ[oồ])|${NT}\\s+(?:cao c[aấ]p|x[iị]n|sang))`],
  [FL.noi_that_day_du, F.furnished, `(?:(?:full|đ[aầ]y đ[uủ]|day du|đ[uủ])\\s+(?:${NT}|đ[oồ])|${NT}\\s+(?:full|đ[aầ]y đ[uủ]|day du|đ[uủ]))`],
  [FL.hoan_thien_co_ban, F.partially, `(?:${NT}\\s+c[oơ] b[aả]n|c[oơ] b[aả]n\\s+${NT}|ho[aà]n thi[eệ]n c[oơ] b[aả]n)`],
  [FL.ban_giao_tho, F.unfurnished, `(?:b[aà]n giao th[oô]|nh[aà] th[oô])`],
  [FL.nha_trong, F.unfurnished, `(?:nh[aà] tr[oố]ng|kh[oô]ng ${NT}|ko ${NT})`],
];

// Pháp lý ghi theo trục documents_available của TS1 (169, chín chữ nguồn S06). Thứ tự ưu tiên khi một bài nêu nhiều tình trạng sổ:
// chờ sổ và sổ chung là tình trạng hiện tại của căn, thắng lời «sổ hồng» chung chung; sổ thắng hợp đồng mua bán (căn đã có sổ thì
// HĐMB chỉ là giấy tờ kèm). «sổ hồng riêng», «SHR» là mã riêng; «sổ hồng», «sổ đỏ» không nói riêng là «Đã có sổ».
const PHAP_LY = [
  [D.dang_cho_so, `(?:(?:ch[oờ]|chờ\\s+(?:c[aấ]p|nh[aậ]n|ra|l[aấ]y))\\s+s[oổ]|đang l[aà]m s[oổ]|s[aắ]p c[oó] s[oổ])`],
  [D.so_chung_vi_bang, `(?:s[oổ] chung|vi b[aằ]ng)`],
  [D.giay_to_viet_tay, `(?:gi[aấ]y tay)`],
  [D.khong_co_so, `(?:kh[oô]ng s[oổ]|ko s[oổ])`],
  [D.so_hong_rieng, `(?:s[oổ] (?:h[oồ]ng|đỏ) ri[eê]ng|shr)`],
  [D.da_co_so, `(?:s[oổ] (?:h[oồ]ng|đỏ)|sđcc)`],  // «so do» không dấu bỏ: trùng «sơ đồ»
  [D.hop_dong_mua_ban, `(?:hđmb|hdmb|h[oợ]p đ[oồ]ng mua b[aá]n)`],
];
/** Mã pháp lý nói căn ĐÃ có sổ: bỏ chỗ khớp mà chữ quanh nói chưa có sổ. */
const MA_CO_SO = new Set([D.so_hong_rieng, D.da_co_so]);

/**
 * Chữ quanh «sổ hồng», «sổ đỏ», «SHR» cho thấy căn CHƯA có sổ riêng hoặc câu chỉ nhắc sổ như chuyện sau này («chưa có sổ», «khi nhận sổ»,
 * «phí lấy sổ», «chưa ra được sổ», «thông báo cấp sổ»): chỗ khớp ấy không thành phát biểu nào — không đoán ra không sổ (GS phán 03/12).
 */
const SO_CHUA_CO_TRUOC = new RegExp(dd([
  "ch[uư]a(?:\\s+(?:c[oó]|ra|nh[aậ]n|l[aà]m|l[aấ]y|c[aấ]p|đ[uư][oợ]c)){0,3}",
  "(?:kh[oô]ng|ko)\\s+(?:c[oó]|ra|nh[aậ]n|đ[uư][oợ]c)",
  "(?:khi|l[uú]c|đ[eể]|chờ|đ[oợ]i)\\s+(?:nh[aậ]n|ra|c[oó]|l[aấ]y|c[aấ]p|l[aà]m)",
  "(?:ph[ií]|ti[eề]n)\\s+(?:l[aấ]y|l[aà]m|ra|c[aấ]p|nh[aậ]n)",
  "th[oô]ng b[aá]o\\s+(?:c[aấ]p|c[aá]p|ra)",
].map((x) => `(?:${truoc}${x})`).join("|").replace(/^/, "(?:").concat(")\\s*$")), "iu");
const SO_CHUA_CO_SAU = new RegExp(dd("^\\s*(?:ri[eê]ng\\s*)?(?:hi[eệ]n\\s*)?(?:ch[uư]a\\s+(?:c[oó]|ra|l[aà]m)|đang\\s+(?:chờ|l[aà]m))"), "iu");

const HUONG = [
  ["southeast", "đ[oô]ng nam"], ["northeast", "đ[oô]ng b[aắ]c"], ["southwest", "t[aâ]y nam"], ["northwest", "t[aâ]y b[aắ]c"],
  ["east", "đ[oô]ng"], ["west", "t[aâ]y"], ["south", "nam"], ["north", "b[aắ]c"],
];
const RE_HUONG_BC = new RegExp(dd(
  `${truoc}(?:ban c[oô]ng(?:\\s+h[uư][oớ]ng)?|h[uư][oớ]ng ban c[oô]ng|bc)\\s*:?\\s*(${HUONG.map(([, m]) => m).join("|")})${sau}`), "giu");

// Cắt theo chỉ số UTF-16 có thể chẻ đôi một emoji (cặp thay thế) → chuỗi mồ côi, Postgres từ chối khi ghi evidence jsonb (S4 r2,
// bài S03 thật). Bỏ nửa cặp mồ côi ở hai mép, đếm trần theo ký tự trọn.
const MO_COI = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const trich = (goc, i, n) => {
  const bien = Math.max(0, Math.floor((TRAN_TRICH - n) / 2));
  const doan = goc.slice(Math.max(0, i - bien), i + n + bien).replace(MO_COI, "").replace(/\s+/g, " ").trim();
  return Array.from(doan).slice(0, TRAN_TRICH).join("");
};
/** Chữ thường NFC, đ giữ nguyên; «Đ» → «đ». Độ dài bằng chữ gốc NFC nên chỉ số dùng chung cho trích. */
const thuong = (s) => s.normalize("NFC").toLowerCase();

function docView(goc, t) {
  const ma = new Set();
  let dau = null;
  const re = new RegExp(dd(`${truoc}${MO_VIEW}${NOI_VIEW}\\s+(?:(${DICH_VIEW.map(([, m]) => m).join("|")})${sau}|(${KHEN})${sau})`), "giu");
  for (const m of t.matchAll(re)) {
    if (PHU_DINH.test(t.slice(Math.max(0, m.index - 14), m.index))) continue;
    const duoi = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
    if (/^\s*(?:kh[oô]ng|ko|ch[uư]a)?\s*\?/u.test(duoi)) continue; // «view đẹp không?» — câu hỏi, không phải lời rao
    let code = "other";
    if (m[1]) code = DICH_VIEW.find(([, mau]) => new RegExp(dd(`^(?:${mau})$`), "iu").test(m[1]))?.[0] ?? "other";
    ma.add(code);
    dau ??= m;
  }
  if (!ma.size) return [];
  return [{ field: ASSERTION_FIELD.view, value: [...ma].sort().join(","), rule_id: "chu-view",
    evidence: { trich: trich(goc, dau.index, dau[0].length) } }];
}

/** Pháp lý theo thứ tự ưu tiên của PHAP_LY; riêng các mã «đã có sổ» bỏ chỗ khớp mà chữ quanh nói chưa có sổ. */
function docPhapLy(goc, t) {
  for (const [code, mau] of PHAP_LY) {
    for (const m of t.matchAll(new RegExp(dd(`${truoc}${mau}${sau}`), "giu"))) {
      if (MA_CO_SO.has(code) && (SO_CHUA_CO_TRUOC.test(t.slice(Math.max(0, m.index - 30), m.index)) || SO_CHUA_CO_SAU.test(t.slice(m.index + m[0].length, m.index + m[0].length + 30)))) continue;
      return [{ field: ASSERTION_FIELD.documents_available, value: code, rule_id: `chu-phap-ly-${code}`, evidence: { trich: trich(goc, m.index, m[0].length) } }];
    }
  }
  return [];
}

function docNoiThat(goc, t) {
  const gap = NOI_THAT.map(([code, muc, mau]) => [code, muc, new RegExp(dd(`${truoc}${mau}${sau}`), "iu").exec(t)]).filter(([, , m]) => m);
  if (new Set(gap.map(([, muc]) => muc)).size !== 1) return []; // không nêu, hay nêu hai mức lọc khác nhau → không đoán
  const [code, , m] = gap[0];
  return [{ field: ASSERTION_FIELD.furnished, value: code, rule_id: `chu-noi-that-${code}`, evidence: { trich: trich(goc, m.index, m[0].length) } }];
}

function docHuongBanCong(goc, t) {
  const gap = [...t.matchAll(RE_HUONG_BC)];
  const codes = new Set(gap.map((m) => HUONG.find(([, mau]) => new RegExp(dd(`^(?:${mau})$`), "iu").test(m[1]))?.[0]));
  if (codes.size !== 1) return []; // hai hướng ban công khác nhau (căn góc) → không đoán ở luật chữ
  const m = gap[0];
  return [{ field: ASSERTION_FIELD.direction_faces, value: [...codes][0], rule_id: "chu-huong-ban-cong",
    evidence: { trich: trich(goc, m.index, m[0].length) } }];
}

/**
 * Phát biểu view, nội thất, pháp lý, hướng ban công từ một chữ bài.
 * @param {string|null|undefined} text chữ bài (S03 bài đầu của tin; S06 subject + body)
 * @returns {{field: string, value: string, rule_id: string, evidence: {trich: string}}[]}
 */
export function docDacDiemChu(text) {
  const goc = String(text ?? "").normalize("NFC");
  if (!goc.trim()) return [];
  const t = thuong(goc);
  return [
    ...docView(goc, t),
    ...docNoiThat(goc, t),
    ...docPhapLy(goc, t),
    ...docHuongBanCong(goc, t),
  ];
}
