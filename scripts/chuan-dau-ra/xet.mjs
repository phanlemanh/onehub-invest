// xet.mjs — BT21 lệnh kiểm chuẩn đầu ra từng nguồn: luật xét bốn ô, hàm THUẦN (số đo + mức → kết luận).
// Không đọc đĩa, không nối DB, không viết cứng mức nào: mức ở muc-chuan.json, hạn tươi ở sổ nguồn.
// Một ô là { verdict, reasons, note, measures }: `reasons` có chữ khi ô không đạt, luôn mang số đo và mức; `note` là số đo của ô đạt.
// `measures` là cùng các số ấy ở dạng máy đọc (C2, khuôn ở docs/superpowers/specs/2026-12-26-chuan-dau-ra-moi-dem-design.md): không có số thì
// `value` null, chưa có mức thì `limit` null, không bao giờ 0; gộp `verdict` của chúng bằng gopKetLuan ra đúng `verdict` của ô.
// Hồ sơ: _acceptance/chuan-dau-ra-cua-nguon/.
import { AN_HAN_GIO, describe, isBad } from "../lib/freshness.mjs";

export const KET_LUAN = { DAT: "dat", LECH: "lech", CHUA_KHAI: "chua-khai", KHONG_DO: "khong-do-duoc" };
export const NHAN = { dat: "đạt", lech: "lệch", "chua-khai": "chưa khai chuẩn", "khong-do-duoc": "không đo được" };
/** Bốn ô, theo thứ tự in. */
export const O = { shape: "đúng khuôn", freshness: "tươi", completeness: "đủ", pacing: "nhịp và trần" };
export const NHAN_TRANG_THAI = { paused: "tạm dừng", draft: "nháp", completed: "đã xong", retired: "ngừng hẳn" };

export const LOAI_THUOC = ["published_total", "recent_best", "floor"];
/** Lượt so trước đó của recent_best. */
export const SO_LUOT_SO = 4;
/** Hai bản cách nhau không quá ngần này là một lượt. */
export const MOT_LUOT_MS = 60 * 60e3;
/** Bộ canh S03 im quá ngần này phút thì không tin số lần dừng khẩn. */
export const CANH_IM_PHUT = 30;

/** Kênh thu của từng mã, mỗi kênh một dòng trần. Mã không có ở đây chỉ có kho quét. */
const KENH = { S06: ["scan", "tail", "seller"], S03: ["watchdog"] };
export const kenhCua = (code) => KENH[code] ?? ["scan"];
export const NHAN_KENH = { scan: "quét đủ", tail: "đuôi", seller: "số người bán", watchdog: "bộ canh" };
const TRAN = {
  max_days_per_week: "ngày thu trong bảy ngày",
  max_runs_per_day: "lượt",
  max_items_per_day: "mục",
  max_snapshots_per_day: "bản",
  max_emergency_stops_7d: "lần dừng khẩn trong bảy ngày",
};

/** Ngày lịch giờ VN của một mốc (ms). */
export const ngayVn = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
export const so = (n) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n);
const gioIso = (x) => (x == null ? null : new Date(x).toISOString());
const ngayNgan = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const laSo = (x) => typeof x === "number" && Number.isFinite(x);
const daDuyet = (k) => typeof k.approved === "string" && k.approved.trim() !== "";

/** Kết luận của nhiều phần: thiếu mức đứng trên lệch, để «được phán» không đếm ô còn thiếu mức; lệch đứng trên không đo được. */
export function gopKetLuan(ds) {
  for (const k of [KET_LUAN.CHUA_KHAI, KET_LUAN.LECH, KET_LUAN.KHONG_DO]) if (ds.includes(k)) return k;
  return ds.length ? KET_LUAN.DAT : KET_LUAN.KHONG_DO;
}
/** Một phần đo của ô. */
const phanDo = (measure, { key = null, value, limit, bound = "max", unit = "count", verdict, as_of = null, numerator, denominator }) => ({
  measure, key, value: laSo(value) ? value : null, limit: laSo(limit) ? limit : null, bound, unit, verdict, as_of,
  numerator: laSo(numerator) ? numerator : null, denominator: laSo(denominator) ? denominator : null });
const gop = (phan) => ({
  verdict: gopKetLuan(phan.map((p) => p.verdict)),
  reasons: phan.filter((p) => p.verdict !== KET_LUAN.DAT).map((p) => p.text),
  note: phan.filter((p) => p.verdict === KET_LUAN.DAT).map((p) => p.text).join("; "),
  measures: phan.flatMap((p) => p.measures),
});

// ---------- tệp mức chuẩn ----------

/** Soát khuôn tệp mức chuẩn. Trả { muc, loi }: `loi` nêu mã và trường; mục sai khuôn bị bỏ khỏi `muc` nên ô thành «chưa khai chuẩn». */
export function kiemMucChuan(json, maTrongSo) {
  const loi = [];
  const muc = {};
  const bao = (code, field, text) => loi.push({ code, field, text });
  for (const [code, khoi] of Object.entries(json)) {
    if (!maTrongSo.includes(code)) { bao(code, "(mã)", "không có trong sổ nguồn"); continue; }
    if (khoi === null || typeof khoi !== "object" || Array.isArray(khoi)) { bao(code, "(khối)", "phải là một đối tượng"); continue; }
    for (const k of Object.keys(khoi)) if (k !== "completeness" && k !== "pacing") bao(code, k, "khoá lạ");
    const ds = (k) => {
      if (khoi[k] === undefined) return [];
      if (!Array.isArray(khoi[k])) { bao(code, k, "phải là một danh sách"); return []; }
      return khoi[k].filter((e, i) => {
        const truoc = loi.length;
        const tai = `${k}[${i}]`;
        if (e === null || typeof e !== "object" || Array.isArray(e)) bao(code, tai, "phải là một đối tượng");
        else (k === "completeness" ? soatDu : soatNhip)(code, e, tai, bao);
        return loi.length === truoc;
      });
    };
    muc[code] = { completeness: ds("completeness"), pacing: ds("pacing") };
    for (const [k, khoa] of [["completeness", "measure"], ["pacing", "channel"]]) {
      const ten = muc[code][k].map((e) => e[khoa]);
      for (const t of new Set(ten.filter((x, i) => ten.indexOf(x) !== i))) bao(code, `${k}.${khoa}`, `«${t}» khai hai lần`);
    }
  }
  return { muc, loi };
}
function soatDu(code, e, tai, bao) {
  for (const k of Object.keys(e)) if (!["measure", "kind", "min", "approved"].includes(k)) bao(code, `${tai}.${k}`, "khoá lạ");
  if (typeof e.measure !== "string" || e.measure === "") bao(code, `${tai}.measure`, "thiếu tên thước");
  if (!LOAI_THUOC.includes(e.kind)) bao(code, `${tai}.kind`, `phải là một trong ${LOAI_THUOC.join(", ")}`);
  else if (THUOC[e.measure] && THUOC[e.measure][1] !== e.kind) bao(code, `${tai}.kind`, `thước ${e.measure} chỉ nhận ${THUOC[e.measure][1]}`);
  if (e.min === undefined) bao(code, `${tai}.min`, "thiếu mức");
  else if (!laSo(e.min) || e.min <= 0) bao(code, `${tai}.min`, "phải là số lớn hơn 0");
  else if (e.kind !== "floor" && e.min > 100) bao(code, `${tai}.min`, "là phần trăm, không quá 100");
}
function soatNhip(code, e, tai, bao) {
  for (const k of Object.keys(e)) if (!["channel", "approved", ...Object.keys(TRAN)].includes(k)) bao(code, `${tai}.${k}`, "khoá lạ");
  if (!kenhCua(code).includes(e.channel)) bao(code, `${tai}.channel`, `phải là một trong ${kenhCua(code).join(", ")}`);
  for (const k of Object.keys(TRAN)) {
    if (e[k] === undefined) continue;
    if (!Number.isInteger(e[k]) || e[k] < 0) bao(code, `${tai}.${k}`, "phải là số nguyên từ 0");
    else if ((k === "max_emergency_stops_7d") !== (e.channel === "watchdog")) bao(code, `${tai}.${k}`, "không dùng cho kênh này");
  }
}

// ---------- ô đủ ----------

/** Mỗi thước của câu 470: tên in ra và loại mức nó nhận. Sai cặp (95 «phần trăm» thành 95 căn) là lỗi của tệp mức chuẩn. */
const THUOC = {
  listings_seen_35d: ["căn thấy trong 35 ngày", "floor"],
  markets_updated_8d: ["thị trường cập nhật trong 8 ngày", "floor"],
  new_offers_per_day_7d: ["tin mới một ngày, trung bình bảy ngày", "floor"],
  regions_36h: ["vùng có tin trong 36 giờ", "floor"],
  sale_ads_36h: ["tin bán trong 36 giờ", "floor"],
  units_per_run: ["căn ở lượt mới nhất", "recent_best"],
  units_vs_published: ["căn so với số nguồn công bố", "published_total"],
  projects_per_run: ["dự án có hàng ở lượt mới nhất", "recent_best"],
};
const tenThuoc = (m) => THUOC[m]?.[0] ?? "thước không có câu đếm";

/** Một mức «đủ» với các dòng số đo của đúng thước ấy (mới nhất trước). */
function xetMotThuoc(e, dong, { now, hanGio }) {
  const ten = `${tenThuoc(e.measure)} (${e.measure})`;
  const d = dong[0];
  let goc = null, chuGoc = "";
  if (e.kind === "published_total") { goc = d?.total; chuGoc = "nguồn công bố"; }
  if (e.kind === "recent_best") {
    const truoc = dong.slice(1, 1 + SO_LUOT_SO).map((x) => x.value);
    goc = truoc.length ? Math.max(...truoc) : null;
    chuGoc = `cao nhất ${truoc.length} lượt trước`;
  }
  const soDuoc = laSo(d?.value) && laSo(goc) && goc > 0;
  // làm tròn xuống khi in và khi lưu: 94,96% không được thành 95%
  const phanTram = soDuoc ? Math.floor((d.value * 1000) / goc) / 10 : null;
  const soThuoc = e.kind === "floor" ? { value: d?.value, unit: "count" } : { value: phanTram, unit: "percent", numerator: d?.value, denominator: goc };
  const ra = (verdict, text) => ({ verdict, text, measures: [phanDo(e.measure, { ...soThuoc, limit: e.min, bound: "min", verdict, as_of: gioIso(d?.run_at) })] });
  if (!daDuyet(e)) return ra(KET_LUAN.CHUA_KHAI, `${laSo(d?.value) ? so(d.value) : "không có số đo"} ${ten}; mức ${so(e.min)} chưa ghi ai duyệt`);
  if (!d || !laSo(d.value)) return ra(KET_LUAN.KHONG_DO, `${ten}: không có số đo, mức từ ${so(e.min)}`);
  // Ô tươi đo mọi loại bản thu của nguồn; loại mang số này có thể đã đứng từ lâu.
  const tuoi = d.run_at && now !== undefined ? Math.floor((now - new Date(d.run_at)) / 3600e3) : null;
  if (tuoi !== null && laSo(hanGio) && tuoi > hanGio) return ra(KET_LUAN.KHONG_DO, `${so(d.value)} ${ten}: số đo đã ${so(tuoi)} giờ, mức tươi ${so(hanGio)} giờ`);
  if (e.kind === "floor")
    return ra(d.value < e.min ? KET_LUAN.LECH : KET_LUAN.DAT, `${so(d.value)} ${ten}, mức từ ${so(e.min)}`);
  if (!soDuoc) return ra(KET_LUAN.KHONG_DO, `${so(d.value)} ${ten}: chưa có ${e.kind === "recent_best" ? "lượt trước" : "tổng nguồn công bố"} để so, mức từ ${so(e.min)}%`);
  // nhân chéo khi xét
  return ra(d.value * 100 < e.min * goc ? KET_LUAN.LECH : KET_LUAN.DAT,
    `${so(d.value)} trên ${so(goc)} (${chuGoc}) = ${so(phanTram)}% ${ten}, mức từ ${so(e.min)}%`);
}

/** Ô «đủ». `soDo`: mọi dòng của câu 470 thuộc mã này; `hanGio`: hạn tươi của mã trong sổ. Thước có câu đếm mà không có mức là chưa khai. */
export function xetDu(khoi, soDo, { now, hanGio } = {}) {
  const ds = khoi?.completeness ?? [];
  const dong = (m) => soDo.filter((d) => d.measure === m).sort((a, b) => new Date(b.run_at ?? 0) - new Date(a.run_at ?? 0));
  const thieu = [...new Set(soDo.map((d) => d.measure))].filter((m) => !ds.some((e) => e.measure === m)).map((m) => {
    const v = dong(m)[0].value;
    return { verdict: KET_LUAN.CHUA_KHAI, text: `số đo: ${laSo(v) ? so(v) : "không có"} ${tenThuoc(m)} (${m}); mức: chưa duyệt`,
      measures: [phanDo("completeness.limit", { key: m, value: v, bound: "min", verdict: KET_LUAN.CHUA_KHAI, as_of: gioIso(dong(m)[0].run_at) })] };
  });
  if (!ds.length && !thieu.length) thieu.push({ verdict: KET_LUAN.CHUA_KHAI, text: "số đo: không có; mức: chưa duyệt",
    measures: [phanDo("completeness.limit", { bound: "min", verdict: KET_LUAN.CHUA_KHAI })] });
  return gop([...thieu, ...ds.map((e) => xetMotThuoc(e, dong(e.measure), { now, hanGio }))]);
}

// ---------- ô nhịp và trần ----------

/** Số đo nhịp của một kênh, để ô chưa có mức vẫn nói nguồn đang chạy thế nào. */
function chuNhip(k) {
  if (k?.days) {
    const cao = (c) => so(Math.max(...k.days.map((d) => d[c])));
    return `${so(k.days.filter((d) => d.snapshots > 0).length)} ngày thu, cao nhất ${cao("runs")} lượt, ${cao("items")} mục, ${cao("snapshots")} bản một ngày`;
  }
  return k && !k.missing && k.stops !== undefined ? `${so(k.stops)} lần dừng khẩn trong bảy ngày` : "không có";
}

const COT = { max_runs_per_day: "runs", max_items_per_day: "items", max_snapshots_per_day: "snapshots" };

/** Ô «nhịp và trần». `kenh`: { scan: { days: [{day, runs, items, snapshots}] }, … } hoặc { watchdog: {...} } — đầu ra của ban-thu.mjs. */
export function xetNhip(code, khoi, kenh) {
  return gop(kenhCua(code).map((ch) => {
    const e = (khoi?.pacing ?? []).find((x) => x.channel === ch);
    const nhan = NHAN_KENH[ch];
    const tran = Object.keys(TRAN).filter((k) => e?.[k] !== undefined);
    const caTran = (verdict, gt) => tran.map((k) => phanDo(`${ch}.${k}`, { value: gt?.(k), limit: e[k], verdict }));
    const days = kenh[ch]?.days;
    const caoNhat = (k) => (k === "max_days_per_week" ? days.filter((d) => d.snapshots > 0).length : Math.max(...days.map((d) => d[COT[k]])));
    if (!e || !tran.length || !daDuyet(e))
      return { verdict: KET_LUAN.CHUA_KHAI, measures: !tran.length ? [phanDo(`${ch}.limit`, { verdict: KET_LUAN.CHUA_KHAI })]
        : ch === "watchdog" ? doBoCanh(e, kenh[ch], KET_LUAN.CHUA_KHAI) : caTran(KET_LUAN.CHUA_KHAI, days && caoNhat), text: `${nhan}: số đo ${chuNhip(kenh[ch])}; mức: ${e && tran.length ? "chưa ghi ai duyệt" : "chưa duyệt"}` };
    if (ch === "watchdog") return xetBoCanh(e, kenh[ch], nhan);
    // Nguồn nhiều kho mà một kho không có bản nào: kho đứng hay đã dời chỗ, «0 trên mức» không nói gì về nhịp thật.
    const trong7 = days && kenhCua(code).length > 1 && days.every((d) => d.snapshots === 0);
    if (!days || trong7) return { verdict: KET_LUAN.KHONG_DO, measures: caTran(KET_LUAN.KHONG_DO), text: `${nhan}: không có bản thu nào trong bảy ngày, mức ${tran.map((k) => `${so(e[k])} ${TRAN[k]}`).join(", ")}` };
    const qua = [], trong = [];
    const xet = (gt, k, khi) => (gt > e[k] ? qua : trong).push(`${so(gt)}/${so(e[k])} ${TRAN[k]}${khi}`);
    for (const k of tran) {
      if (k === "max_days_per_week") {
        // Đếm ngày CÓ BẢN, không đếm ngày bắt đầu lượt: thu rả rích cả tuần là một lượt dài, đếm lượt thì ra một ngày.
        const co = days.filter((d) => d.snapshots > 0);
        xet(co.length, k, co.length ? ` (${co.map((d) => ngayNgan(d.day)).join(", ")})` : "");
        continue;
      }
      const cot = COT[k];
      const vuot = days.filter((d) => d[cot] > e[k]);
      const cao = days.reduce((a, d) => (d[cot] > a[cot] ? d : a), days[0]);
      for (const d of vuot.length ? vuot : [cao]) xet(d[cot], k, ` ngày ${ngayNgan(d.day)}`);
    }
    return { verdict: qua.length ? KET_LUAN.LECH : KET_LUAN.DAT, text: `${nhan}: ${(qua.length ? qua : trong).join(", ")}`,
      measures: tran.map((k) => phanDo(`${ch}.${k}`, { value: caoNhat(k), limit: e[k], verdict: caoNhat(k) > e[k] ? KET_LUAN.LECH : KET_LUAN.DAT })) };
  }));
}
/** Hai phần đo của bộ canh: số lần dừng khẩn, và số phút im. Im quá hạn là «không đo được», không phải lệch: số lần dừng khẩn lúc ấy không tin được. */
function doBoCanh(e, c, verdict) {
  const im = c && !c.missing && c.lastOkMin !== null ? c.lastOkMin : null;
  const conChay = im !== null && im <= CANH_IM_PHUT;
  return [
    phanDo("watchdog.max_emergency_stops_7d", { value: c && !c.missing ? c.stops : null, limit: e.max_emergency_stops_7d, verdict }),
    phanDo("watchdog.silent_minutes", { value: im === null ? null : conChay ? Math.floor(im) : Math.ceil(im), limit: CANH_IM_PHUT, unit: "minutes",
      verdict: verdict === KET_LUAN.CHUA_KHAI ? verdict : conChay ? KET_LUAN.DAT : KET_LUAN.KHONG_DO }),
  ];
}
function xetBoCanh(e, c, nhan) {
  const muc = e.max_emergency_stops_7d;
  const ra = (verdict, chu) => ({ verdict, text: `${nhan}: ${chu}`, measures: doBoCanh(e, c, verdict) });
  if (c && c.stops > muc) return ra(KET_LUAN.LECH, `${so(c.stops)}/${so(muc)} ${TRAN.max_emergency_stops_7d}, lần cuối ${ngayNgan(c.lastStop)}`);
  if (!c || c.missing) return ra(KET_LUAN.KHONG_DO, `thiếu nhật ký, mức ${so(muc)} ${TRAN.max_emergency_stops_7d}`);
  if (c.unknown > 0) return ra(KET_LUAN.KHONG_DO, `${so(c.unknown)} dòng nhật ký không nhận dạng được, mức 0`);
  if (c.lastOkMin === null || c.lastOkMin > CANH_IM_PHUT)
    return ra(KET_LUAN.KHONG_DO, `bộ canh im ${c.lastOkMin === null ? "không rõ bao lâu" : `${so(Math.ceil(c.lastOkMin))} phút`}, mức ${CANH_IM_PHUT} phút`);
  return ra(KET_LUAN.DAT, `${so(c.stops)}/${so(muc)} ${TRAN.max_emergency_stops_7d}, còn chạy ${so(Math.floor(c.lastOkMin))} phút trước`);
}

// ---------- ô tươi ----------

/** Phần đo của một hàng tươi. Mã hai ngưỡng (S02) ra hai phần: lần thu mới nhất so nhịp, phần cũ nhất so hạn vòng quay (`hanQuay`). */
function doTuoi(r, hanQuay) {
  const mot = (measure, value, limit, as_of = null) => phanDo(measure, { key: r.city, value, limit, unit: "hours", as_of,
    verdict: r.status === "no-slo" ? KET_LUAN.CHUA_KHAI : !laSo(value) ? KET_LUAN.KHONG_DO : value > limit ? KET_LUAN.LECH : KET_LUAN.DAT });
  if (r.cadenceHours === undefined) return [mot("newest_age_hours", r.ageHours, r.sloHours, r.last)];
  return [mot("newest_age_hours", r.newestAgeHours, r.cadenceHours + AN_HAN_GIO, r.last), mot("oldest_age_hours", r.oldestAgeHours, hanQuay)];
}

/** Ô «tươi». `hang`: các hàng của readFreshness thuộc mã này; một thành phố xấu là cả nguồn xấu. `hanQuay`: `slo_hours` trong sổ. */
export function xetTuoi(hangGoc, { hanQuay } = {}) {
  // Bản thu nạp xong giữa giờ mốc và lúc đọc DB có tuổi âm: nó mới hơn giờ mốc, tuổi là 0.
  const khongAm = (x) => (laSo(x) ? Math.max(0, x) : x);
  const hang = hangGoc.map((r) => ({ ...r, ageHours: khongAm(r.ageHours), ...(r.cadenceHours === undefined ? {} : { newestAgeHours: khongAm(r.newestAgeHours), oldestAgeHours: khongAm(r.oldestAgeHours) }) }));
  if (!hang.length) return { verdict: KET_LUAN.KHONG_DO, reasons: ["bộ đo độ tươi không trả hàng nào"], note: "",
    measures: [phanDo("newest_age_hours", { unit: "hours", verdict: KET_LUAN.KHONG_DO })] };
  const LOAI = { stale: KET_LUAN.LECH, "no-slo": KET_LUAN.CHUA_KHAI, none: KET_LUAN.KHONG_DO };
  const xau = hang.filter(isBad);
  const cu = [...hang].sort((a, b) => (b.ageHours ?? 0) - (a.ageHours ?? 0))[0];
  return {
    verdict: xau.length ? gopKetLuan(xau.map((r) => LOAI[r.status] ?? KET_LUAN.KHONG_DO)) : KET_LUAN.DAT,
    reasons: xau.map((r) => r.status === "no-slo" ? "số đo: không có tuổi để so; mức: sổ nguồn chưa khai hạn tươi" : describe(r) + (r.status === "none" ? ` (SLO ${so(r.sloHours)} giờ)` : "")),
    note: xau.length ? "" : `${so(cu.ageHours)}/${so(cu.sloHours)} giờ`,
    measures: hang.flatMap((r) => doTuoi(r, hanQuay)),
  };
}

// ---------- ô đúng khuôn ----------

/** Ô «đúng khuôn». `kq`: [{ verdict: "dat"|"hong"|"mien"|"khong-ro", reasons }] của ban-thu.mjs; `pending`: thư mục chưa có tệp mô tả. */
export function xetKhuon({ results, pending = 0 }) {
  const dem = (v) => results.filter((r) => r.verdict === v).length;
  const dat = dem("dat"), hong = dem("hong"), khongRo = dem("khong-ro");
  const phu = pending ? `; ${so(pending)} thư mục chưa có tệp mô tả, không phán` : "";
  const cuaSo = "bản mới nhất mỗi loại và mọi bản trong 24 giờ";
  const measures = (verdict) => [phanDo("bad_snapshots", { value: dat + hong ? hong : null, limit: 0, verdict, numerator: hong, denominator: dat + hong + khongRo })];
  if (hong) {
    // gộp theo câu lệch: một lỗi khuôn thường lặp ở mọi bản
    const cau = new Map();
    for (const r of results) if (r.verdict === "hong") for (const c of new Set(r.reasons)) cau.set(c, (cau.get(c) ?? 0) + 1);
    const ds = [...cau].sort((a, b) => b[1] - a[1]);
    return {
      verdict: KET_LUAN.LECH, note: "", measures: measures(KET_LUAN.LECH),
      reasons: [`${so(hong)} trên ${so(dat + hong + khongRo)} bản lệch khuôn, mức 0 (${cuaSo})${phu}`,
        ...ds.slice(0, 5).map(([c, n]) => `${c} — ${so(n)} bản`), ...(ds.length > 5 ? [`và ${so(ds.length - 5)} kiểu lệch khác`] : [])],
    };
  }
  if (khongRo || !dat) return {
    verdict: KET_LUAN.KHONG_DO, note: "", measures: measures(KET_LUAN.KHONG_DO),
    reasons: [`${so(dat)} bản kiểm được, ${so(khongRo)} bản không kiểm được, mức 0 (${cuaSo})${phu}`,
      ...new Set(results.filter((r) => r.verdict === "khong-ro").flatMap((r) => r.reasons))],
  };
  return { verdict: KET_LUAN.DAT, reasons: [], note: `${so(dat)}/${so(dat)} bản (${cuaSo})${phu}`, measures: measures(KET_LUAN.DAT) };
}
