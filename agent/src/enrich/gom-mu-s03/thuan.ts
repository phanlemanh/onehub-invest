// thuan.ts — GT4 kiem-dinh-gop-trung: hàm thuần dùng chung của thước gom tuần — khoảng Wilson (cùng công thức
// pipeline/lib/do-hang-ngay.mjs, test ghim hai bản khớp), đếm nhãn audit, che SĐT/URL cho thẻ, tuần ISO theo giờ VN.

export type KhoangTiLe = { k: number; n: number; thap: number; cao: number };
export const NHAN = ["cung", "khac", "ro", "tim", "khong-biet", "khong-phai-tin"] as const;
export type Nhan = (typeof NHAN)[number];

const VN_MS = 7 * 3600e3;

/** Khoảng Wilson 95% của k/n; n = 0 → null (như bản pipeline). */
export function wilson(k: number, n: number, z = 1.96): { thap: number; cao: number } | null {
  if (!n) return null;
  const p = k / n, z2 = z * z, mau = 1 + z2 / n;
  const giua = (p + z2 / (2 * n)) / mau;
  const nua = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / mau;
  return { thap: Math.max(0, giua - nua), cao: Math.min(1, giua + nua) };
}

/** k/n kèm cận; n = 0 → cận [0, 0] để ghi sổ không có null. */
export function khoang(k: number, n: number): KhoangTiLe {
  const w = wilson(k, n) ?? { thap: 0, cao: 0 };
  return { k, n, ...w };
}

export function demNhan(nhan: readonly Nhan[]): Record<Nhan, number> {
  const d = Object.fromEntries(NHAN.map((x) => [x, 0])) as Record<Nhan, number>;
  for (const x of nhan) {
    if (!(x in d)) throw new Error(`nhãn lạ: ${x}`);
    d[x] += 1;
  }
  return d;
}

/** Số audit từ nhãn người: gộp nhầm = «khac» trên tin nhiều bản chữ; tách nhầm = «cung» trên cặp tin cùng người. */
export function tiLeNen(gop: readonly Nhan[], tach: readonly Nhan[]): { gopNham: KhoangTiLe; tachNham: KhoangTiLe } {
  return { gopNham: khoang(demNhan(gop).khac, gop.length), tachNham: khoang(demNhan(tach).cung, tach.length) };
}

const TACH = "[\\s.,\\-/()•·]{0,3}";
/** SĐT viết liền hay tách (cách, chấm, phẩy, gạch, «/», ngoặc): đầu +84 · 84 · 0; không cắt giữa dãy số. */
const SDT_RE = new RegExp(`(?<!\\d)(?:\\+84(?:${TACH}\\d){8,10}|84${TACH}[35789](?:${TACH}\\d){8}|0(?:${TACH}\\d){8,10})(?!\\d)`, "g");
/** Chín chữ số liền thiếu số 0 đầu («973034567»); tròn nghìn là giá, không phải SĐT. */
const SDT_THIEU_0 = /(?<![\d.,])[35789]\d{8}(?!\d)/g;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const NHOM_NGHIN = /^\d{3}(?:[.,]\d{3})+/;
/** Ngày có năm («02/12/2026»): tách ra TRƯỚC khi dò, để ngày không nuốt mấy số đầu của SĐT đứng sau. */
const NGAY = /((?<!\d)\d{1,2}[/-]\d{1,2}[/-]20\d{2}(?!\d))/;

const cheDoan = (chu: string): string =>
  chu.replace(SDT_RE, (m, i: number, t: string) =>
    (/\d[.,]$/.test(t.slice(0, i)) && NHOM_NGHIN.test(m)) || (m.startsWith("84") && m.endsWith("000")) ? m : "[SĐT]")
    .replace(SDT_THIEU_0, (m) => (m.endsWith("000") ? m : "[SĐT]"));

/** Che SĐT và URL trước khi chữ bài vào thẻ; giữ giá tiền («10.500.000.000») và ngày («02/12/2026»). */
export const cheSdt = (chu: string): string =>
  chu.replace(URL_RE, "[URL]").split(NGAY).map((x, i) => (i % 2 ? x : cheDoan(x))).join("");

/** Tuần ISO (giờ VN) của một mốc thời gian, dạng 2026-W49. */
export function tuanIso(t: Date): string {
  const v = new Date(t.getTime() + VN_MS);
  const d = new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  const thu = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - thu + 3);
  const nam = d.getUTCFullYear();
  const dau = new Date(Date.UTC(nam, 0, 4));
  const tuan = 1 + Math.round(((d.getTime() - dau.getTime()) / 86400e3 - 3 + ((dau.getUTCDay() + 6) % 7)) / 7);
  return `${nam}-W${String(tuan).padStart(2, "0")}`;
}

/** Khung [thứ Hai 00:00 VN, thứ Hai kế) của một tuần ISO. */
export function khungTuan(tuan: string): { tu: Date; den: Date } {
  const m = /^(\d{4})-W(\d{2})$/.exec(tuan);
  if (!m) throw new Error(`tuần sai khuôn: ${tuan}`);
  const nam = Number(m[1]), so = Number(m[2]);
  const jan4 = new Date(Date.UTC(nam, 0, 4));
  const thu2Tuan1 = jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400e3;
  const tu = new Date(thu2Tuan1 + (so - 1) * 7 * 86400e3 - VN_MS);
  return { tu, den: new Date(tu.getTime() + 7 * 86400e3) };
}

/** Tuần ISO vừa xong so với mốc (tuần chứa mốc − 7 ngày). */
export const tuanTruoc = (bayGio: Date): string => tuanIso(new Date(bayGio.getTime() - 7 * 86400e3));
