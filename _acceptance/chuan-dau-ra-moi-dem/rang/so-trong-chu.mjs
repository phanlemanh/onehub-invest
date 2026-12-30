// so-trong-chu.mjs — E12: đọc lại từng số đo và mức từ CHỖ CỦA NÓ trong câu chữ của ô (đúng thước, đúng kênh, đúng vai số đo hay mức).
// Khuôn câu viết riêng ở đây, không nhập gì của scripts/chuan-dau-ra: hoán số đo với mức hay gán số của kênh khác là lệch.
const S = String.raw`(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)`;
const doc = (x) => Number(x.replaceAll(".", "").replace(",", "."));
const KENH = { scan: "quét đủ", tail: "đuôi", seller: "số người bán", watchdog: "bộ canh" };
const DON_VI = { max_days_per_week: "ngày thu trong bảy ngày", max_runs_per_day: "lượt", max_items_per_day: "mục", max_snapshots_per_day: "bản", max_emergency_stops_7d: "lần dừng khẩn trong bảy ngày" };
/** Thước mà câu chữ chỉ nói một phần: luôn đối chiếu thêm bằng đường riêng, kể cả khi có in. */
export const LUON_TINH_RIENG = new Set(["bad_snapshots", "watchdog.silent_minutes", "newest_age_hours", "oldest_age_hours"]);

/** Số mà câu chữ của ô nói cho `m[t]` (t: "value" hay "limit"); undefined khi câu chữ không nói tới số ấy. */
export function soCuaChu(o, m, t) {
  const cau = [...o.reasons, ...o.note.split("; ")];
  const mot = (mau, ds = cau) => { for (const c of ds) { const x = new RegExp(mau).exec(c); if (x) return doc(x[1]); } };
  if (o.ten === "completeness") {
    const cua = cau.filter((c) => c.includes(`(${m.measure === "completeness.limit" ? m.key : m.measure})`));
    if (t === "limit") return mot(`mức từ ${S}`, cua) ?? mot(`; mức ${S} chưa ghi ai duyệt`, cua);
    return m.unit === "percent" ? mot(` = ${S}% `, cua) : mot(`^(?:số đo: )?${S} `, cua);
  }
  if (m.measure === "bad_snapshots") return t === "value" ? mot(`^${S} trên ${S} bản lệch khuôn`) : mot(`, mức ${S} \\(`);
  if (m.measure === "watchdog.silent_minutes") return t === "value" ? mot(`(?:im|còn chạy) ${S} phút`) : mot(`im ${S} phút, mức ${S} phút`) === undefined ? undefined : mot(`phút, mức ${S} phút`);
  const [kenh, k] = m.measure.split(".");
  if (KENH[kenh] && DON_VI[k]) {
    const so = cau.filter((c) => c.startsWith(`${KENH[kenh]}: `)).flatMap((c) => [...c.matchAll(new RegExp(`${S}/${S} ${DON_VI[k]}(?=[ ,]|$)`, "g"))]);
    return so.length ? Math.max(...so.map((x) => doc(x[t === "value" ? 1 : 2]))) : undefined;
  }
  return undefined; // ô tươi: câu chữ chỉ nói phần già nhất, số nào cũng tính riêng
}
/** Đúng khi câu chữ (nếu có nói) và số tính riêng (nếu cần) đều khớp; không có đường nào để so là sai. `rieng`: { ten, n } hay null. */
export function xetSo(x, n, rieng) {
  const chu = soCuaChu(x.o, x.m, x.t);
  if (chu !== undefined && chu !== n && chu !== Math.round(n * 10) / 10) return false;
  return chu !== undefined && !LUON_TINH_RIENG.has(x.m.measure) ? true : !!rieng && rieng.n === n;
}
