// so-thu-dong.mjs — dòng thử của khối «Số thu theo ngày» (BT34). Bốn ô dựng bằng CHÍNH hàm xét của BT21 và C2 với tệp mức chuẩn thật, dòng đóng bằng
// `dungDong` của C2, nên khuôn C2 đổi là ca thử đổi theo. Chỉ số đo là số giả.
import { readFileSync } from "node:fs";
import { dungDong } from "../../../scripts/chuan-dau-ra/dong-ngay.mjs";
import { xetDu, xetKhuon, xetNhip, xetTuoi } from "../../../scripts/chuan-dau-ra/xet.mjs";

export const MUC_THAT = JSON.parse(readFileSync(new URL("../../../scripts/chuan-dau-ra/muc-chuan.json", import.meta.url), "utf8"));
export const BAY_NGUON = ["S01", "S02", "S03", "S06", "S08", "S09", "S10"];
export const congNgay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const H = 3600e3;
const HAN = { S01: 192, S02: 36, S03: 72, S06: 36, S08: 192, S09: 192, S10: 192 };
/** Số đo «đủ» mặc định của mỗi nguồn: đạt mức thật. */
const DU = { S01: 1400, S02: 40, S03: 320, S06: 28000, S08: 960, S09: 500, S10: 60 };

function soDo(code, v, run_at) {
  const d = (measure, value, them = {}) => ({ code, measure, value, run_at, total: null, ...them });
  const truoc = (measure, goc) => [1, 2, 3].map((k) => ({ ...d(measure, goc), run_at: new Date(Date.parse(run_at) - k * 7 * 24 * H).toISOString() }));
  switch (code) {
    case "S01": return [d("listings_seen_35d", v)];
    case "S02": return [d("markets_updated_8d", v)];
    case "S03": return [d("new_offers_per_day_7d", v)];
    case "S06": return [d("regions_36h", 5), d("sale_ads_36h", v)];
    case "S08": return [d("units_per_run", v), ...truoc("units_per_run", 1000)];
    case "S09": return [d("units_vs_published", v, { total: 500 })];
    case "S10": return [d("projects_per_run", v), ...truoc("projects_per_run", 50)];
    default: return [d(`thuoc_la_${code.toLowerCase()}`, v)];
  }
}

/** Một nguồn ở một lượt đo. Mọi trường có mặc định «đạt»: `du` số đo đủ (null = không có), `tuoiDo` tuổi của số đo ấy, giờ; `tuoi` tuổi lần thu mới nhất, giờ;
 *  `han` hạn tươi, giờ (null = sổ chưa khai); `hong` số bản lệch khuôn; `thu` số thu ngày trước { runs, items, snapshots, unreadable }; `muc` khối mức chuẩn. */
export function motNguon(code, day, { du = DU[code] ?? 7, tuoiDo = 2, tuoi = 3, han = HAN[code] ?? 48, hong = 0, thu = {}, muc = MUC_THAT[code], dungKhan = 0 } = {}) {
  const now = Date.parse(`${day}T11:00:00+07:00`);
  const s = { runs: 1, items: 100, snapshots: 1, unreadable: 0, ...thu };
  const hang = { city: "hanoi", ageHours: tuoi, sloHours: han, last: new Date(now - tuoi * H).toISOString(), status: han === null ? "no-slo" : tuoi > han ? "stale" : "fresh",
    ...(code === "S02" ? { cadenceHours: han - 12, newestAgeHours: tuoi, oldestAgeHours: 100 } : {}) };
  const ngay = Array.from({ length: 7 }, (_, k) => ({ day: congNgay(day, k - 6), runs: k === 5 ? s.runs : 0, items: k === 5 ? (s.items ?? 0) : 0, snapshots: k === 5 ? s.snapshots : 0 }));
  const kenh = { scan: { days: ngay }, ...(code === "S06" ? { tail: { days: ngay.map((d) => ({ ...d, items: 9 })) }, seller: { days: ngay.map((d) => ({ ...d, items: 8 })) } } : {}),
    ...(code === "S03" ? { watchdog: { stops: dungKhan, lastStop: dungKhan ? day : null, lastOkMin: 2, unknown: 0, missing: false } } : {}) };
  return { code, status: "active", statusLabel: "đang thu",
    cells: {
      shape: xetKhuon({ results: [...Array(hong).fill({ verdict: "hong", reasons: ["thiếu trường"] }), { verdict: "dat", reasons: [] }] }),
      freshness: xetTuoi([hang], { hanQuay: 192 }),
      completeness: xetDu(muc, du === null ? soDo(code, null, null).slice(0, 1) : soDo(code, du, new Date(now - tuoiDo * H).toISOString()), { now, hanGio: han ?? undefined }),
      pacing: xetNhip(code, muc, kenh),
    },
    volume: { day: congNgay(day, -1), channels: [{ channel: "scan", ...s }, ...(code === "S06" ? [{ channel: "tail", runs: 90, items: 424242, snapshots: 90, unreadable: 0 }] : [])] } };
}

/** Các dòng của một ngày đo, đúng cột của bảng. `ts`: mã → tham số của motNguon. */
export function dongNgay(day, ts) {
  const j = { now: new Date(`${day}T11:00:00+07:00`).toISOString(), sources: Object.entries(ts).map(([code, t]) => motNguon(code, day, t)) };
  return dungDong(j, Object.keys(ts)).map((d) => ({ checked_at: d.detail.measured_at, check_name: d.check_name, entity: d.entity, status: d.status, detail: JSON.stringify(d.detail) }));
}
/** Dòng số thu dựng lại. */
export const dongCu = (code, days, luc) => ({ checked_at: luc, check_name: "scorecard:so-thu-cu", entity: code, status: "pass", detail: JSON.stringify({ version: 1, days }) });
const ngayGhi = (d) => new Date(Date.parse(d.checked_at) + 7 * H).toISOString().slice(0, 10);
/** Như câu SQL trả về, cho ca thử không cần DB. `chi`: phạm vi của trang; ngày đo mới nhất vẫn lấy trên mọi nguồn. */
export const nhuSql = (dong, chi = (_code) => true) => {
  const ngay_moi = dong.filter((d) => d.check_name === "scorecard:chuan-dau-ra").map(ngayGhi).sort().at(-1) ?? null;
  return [...dong].filter((d) => chi(d.entity)).sort((a, b) => Date.parse(a.checked_at) - Date.parse(b.checked_at))
    .map((d) => ({ entity: d.entity, check_name: d.check_name, detail: d.detail, ngay_ghi: ngayGhi(d), ngay_moi }));
};

/** `soNgay` ngày đo liền nhau kết ở `cuoi`; mỗi số một giá trị riêng để lệch một ô là thấy. `sua(code, day, k)` trả tham số thêm; trả null thì bỏ dòng.
 * @param {string} cuoi @param {number} soNgay
 * @param {{ nguon?: string[], sua?: (code: string, day: string, k: number) => Record<string, any> | null }} [ts] */
export function nhieuNgay(cuoi, soNgay, { nguon = BAY_NGUON, sua = () => ({}) } = {}) {
  return Array.from({ length: soNgay }, (_, i) => soNgay - 1 - i).flatMap((k) => {
    const day = congNgay(cuoi, -k);
    const ts = Object.fromEntries(nguon.flatMap((code, j) => {
      const t = sua(code, day, k);
      return t === null ? [] : [[code, { du: (DU[code] ?? 7) + k, ...t, thu: { items: 70 * (j + 1) + k, runs: 1 + (k % 2), snapshots: 2, ...t.thu } }]];
    }));
    return Object.keys(ts).length ? dongNgay(day, ts) : [];
  });
}
