// Định dạng số theo vi-VN (dấu chấm ngăn nghìn, phẩy thập phân).
const LOCALE = "vi-VN";

export function fmtMoney(v: number | null, currency: string, compact = false): string {
  if (v === null || Number.isNaN(v)) return "—";
  if (compact) return fmtMoneyCompact(v, currency);
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(v);
}

/**
 * Rút gọn tiền theo "tỷ / tr / k" cho MỌI loại tiền: compact của vi-VN in "T"
 * cho tỷ, dễ đọc nhầm thành triệu.
 */
export function fmtMoneyCompact(v: number, currency: string): string {
  const symbol =
    new Intl.NumberFormat(LOCALE, { style: "currency", currency, currencyDisplay: "narrowSymbol" })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency;
  const abs = Math.abs(v);
  const num = (x: number) =>
    new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(x);
  if (abs >= 1e9) return `${num(v / 1e9)} tỷ ${symbol}`;
  if (abs >= 1e6) return `${num(v / 1e6)} tr ${symbol}`;
  if (abs >= 1e3) return `${num(v / 1e3)}k ${symbol}`;
  return `${num(v)} ${symbol}`;
}

/** Rút gọn số không kèm đơn vị tiền ("1,5 tỷ", "500 tr") — cho nhãn trục. */
export function fmtCompact(v: number): string {
  const abs = Math.abs(v);
  const num = (x: number) =>
    new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(x);
  if (abs >= 1e9) return `${num(v / 1e9)} tỷ`;
  if (abs >= 1e6) return `${num(v / 1e6)} tr`;
  if (abs >= 1e3) return `${num(v / 1e3)}k`;
  return num(v);
}

/** Như `fmtCompact` nhưng hàng tỷ giữ hai số lẻ ("2,37 tỷ") — khi các giá sát nhau đứng cạnh nhau để so. */
export function fmtCompactFine(v: number): string {
  if (Math.abs(v) < 1e9) return fmtCompact(v);
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(v / 1e9)} tỷ`;
}

export function fmtPct(v: number | null, digits = 1): string {
  if (v === null || Number.isNaN(v)) return "—";
  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);
}

/** Số tiền USD, luôn hai số lẻ; `digits` cho phép giữ thêm số lẻ của khoản rất nhỏ. Không kèm đơn vị. */
export function fmtUsdAmount(v: number, digits = 2): string {
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(v);
}

export function fmtInt(v: number | null): string {
  if (v === null || Number.isNaN(v)) return "—";
  return new Intl.NumberFormat(LOCALE).format(Math.round(v));
}

// ---------- Diện tích · suy ra (GC2/GC3, CG16) — thuật ngữ ở CONTEXT.md ----------

/** Dải diện tích suy ra: «≈ 51–64 m² · suy ra» (hai đầu làm tròn m²). */
export function chuDienTichSuyRa(d: { low: number; high: number }): string {
  return `≈ ${Math.round(d.low)}–${Math.round(d.high)} m² · suy ra`;
}

/** Mức của dải trên trang tin: dải dựng từ tin có số cùng trục, toà hay phân khu × số phòng ngủ. */
export const MUC_DAI_VI = { truc: "theo trục", toa: "theo toà", phan_khu: "theo phân khu" } as const;

/** Khoảng giá/m² từ giá và dải m²: giá ÷ cận trên … giá ÷ cận dưới. */
export function khoangGiaM2TuDai(priceVnd: number, d: { low: number; high: number }): { low: number; high: number } {
  return { low: priceVnd / d.high, high: priceVnd / d.low };
}

/** Một đầu của Khoảng giá/m²: tròn triệu «tr»; dưới một triệu (giá thuê) «nghìn». */
const dauKhoang = (v: number, nghin: boolean): string => (nghin ? fmtInt(v / 1e3) : fmtInt(v / 1e6));
/** Khoảng giá/m² suy ra: «45–60 tr/m² · suy ra»; đầu đắt dưới một triệu thì cả khoảng ghi «nghìn/m²». */
export function chuKhoangGiaM2(k: { low: number; high: number }): string {
  const nghin = k.high < 1e6;
  return `${dauKhoang(k.low, nghin)}–${dauKhoang(k.high, nghin)} ${nghin ? "nghìn/m²" : "tr/m²"} · suy ra`;
}

// ---------- Mốc thời gian theo giờ Việt Nam (ON8) ----------
// Múi ghi tường minh: máy local, Vercel (UTC) và trình duyệt cho cùng một chuỗi, không phụ thuộc múi máy.

export const VN_TZ = "Asia/Ho_Chi_Minh";

const VN_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: VN_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Chuỗi phải mang múi (Z hoặc ±HH[:MM]) sau phần giờ; chuỗi không ghi múi không đoán theo múi máy. */
const CO_MUI = /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}(:?\d{2})?)$/i;

function toInstant(v: string | Date | number | null | undefined): Date | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  if (typeof v === "number") return Number.isFinite(v) ? new Date(v) : null;
  // `::text` của Postgres: "2026-10-23 12:13:45.123+00" → "2026-10-23T12:13:45.123+00:00"
  const s = String(v).trim().replace(" ", "T");
  if (!CO_MUI.test(s)) return null;
  const t = Date.parse(s.replace(/([+-]\d{2})$/, "$1:00"));
  return Number.isNaN(t) ? null : new Date(t);
}

function vnParts(d: Date): Record<string, string> {
  return Object.fromEntries(VN_PARTS.formatToParts(d).map((p) => [p.type, p.value]));
}

/** Mốc giờ theo giờ VN: "2026-10-23 19:13 (GMT+7)"; không đọc được hoặc không ghi múi → "—". */
export function fmtVnDateTime(v: string | Date | number | null | undefined): string {
  const d = toInstant(v);
  if (!d) return "—";
  const p = vnParts(d);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} (GMT+7)`;
}

/**
 * Chỉ giờ phút, mặc định giờ VN: "10:05" (dòng tiến trình lệnh TV4b); không đọc được hoặc không ghi múi → "—".
 * `tz` chỉ để ca đối chứng của test chạy được với múi khác.
 */
export function fmtVnClock(v: string | Date | number | null | undefined, tz: string = VN_TZ): string {
  const d = toInstant(v);
  if (!d) return "—";
  const f = tz === VN_TZ ? VN_PARTS : new Intl.DateTimeFormat("en-CA", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute}`;
}

/** Mốc chỉ có ngày, theo ngày VN: "2026-10-24"; không đọc được → "—". */
export function fmtVnDate(v: string | Date | number | null | undefined): string {
  const d = toInstant(v);
  return d ? vnDayKey(d) : "—";
}

/** Khoá ngày VN "YYYY-MM-DD" của một thời điểm — dùng gom số theo ngày. */
export function vnDayKey(v: Date | number): string {
  const p = vnParts(typeof v === "number" ? new Date(v) : v);
  return `${p.year}-${p.month}-${p.day}`;
}

/** 00:00 giờ VN của ngày `key` (VN không có giờ mùa hè). */
export function vnDayStart(key: string): Date {
  return new Date(`${key}T00:00:00+07:00`);
}

/** "2026-10-01" → "T10/2026". */
export function fmtMonth(iso: string): string {
  const [y, m] = iso.slice(0, 10).split("-");
  return `T${Number(m)}/${y}`;
}
