// tong-hop-nguoi.mjs — NG1 tong-hop-theo-nguoi: ghi bảng tổng hợp theo Người cuối (party_activity_stats) và bảng theo tuần
// (party_activity_weeks) của migration 151, từ hai câu SELECT thuần của pipeline/sql/430_party_activity_stats.sql.
// docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md «Đường chạy» · _acceptance/tong-hop-theo-nguoi/contract.md.
// Một giao dịch có khoá tư vấn hashtext('tong-hop-nguoi'): DELETE trọn hai bảng rồi INSERT … SELECT — lỗi giữa chừng thì lùi trọn,
// người đọc không bao giờ thấy bảng rỗng. DB chưa áp 151 → in CHUA-AP-151, không ghi, trả { chuaAp: true } (CLI thoát 0).
// Luật nằm ở 430; tệp này chỉ lo giao dịch, khoá, tách câu, đối chiếu và CLI.
//   node pipeline/lib/tong-hop-nguoi.mjs [--thu] [--as-of YYYY-MM-DD]   (--thu: chạy rồi ROLLBACK)
//   node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu [--bang] [--thu-pha] [--as-of YYYY-MM-DD]   (AC-9, E9: chỉ đọc, luôn ROLLBACK)
import { randomUUID } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { ASSERTION_METHOD, EVIDENCE_TIER, REGISTRY_STATUS } from "./vocab.generated.mjs";

const SQL_430 = readFileSync(new URL("../sql/430_party_activity_stats.sql", import.meta.url), "utf8");

/**
 * Tách một tệp SQL nhiều câu theo dòng đánh dấu `-- @cau <tên>`: trả { <tên>: câu } (bỏ phần đầu tệp trước dấu đầu tiên, bỏ dấu
 * chấm phẩy cuối). Dùng cho 430 và cho phép đếm độc lập của hồ sơ (cùng khuôn dấu).
 * @param {string} sql @returns {Record<string, string>}
 */
export function tachCau(sql) {
  const phan = sql.split(/^-- @cau ([a-z_]+)[ \t]*$/m);
  const kq = {};
  for (let i = 1; i < phan.length; i += 2) {
    if (kq[phan[i]] !== undefined) throw new Error(`tong-hop-nguoi: dấu «-- @cau ${phan[i]}» lặp`);
    kq[phan[i]] = phan[i + 1].trim().replace(/;\s*$/, "");
  }
  return kq;
}

const CAU = tachCau(SQL_430);
if (!CAU.stats || !CAU.weeks) throw new Error("tong-hop-nguoi: 430 thiếu câu stats hoặc weeks");

/** Câu SELECT một dòng mỗi người cuối; tham số $1::date = as_of. */
export const SQL_430_STATS = CAU.stats;
/** Câu SELECT một dòng mỗi (người cuối, tuần VN có tin mới); không dùng tham số, người gọi bọc thêm $1::date. */
export const SQL_430_WEEKS = CAU.weeks;
/** Khoá tư vấn của bước (trong giao dịch) — hai lượt chạy chồng thì xếp hàng. */
export const KHOA_TONG_HOP = "SELECT pg_advisory_xact_lock(hashtext('tong-hop-nguoi'))";

/** Cột do 430 sinh, theo thứ tự cột của bảng (thêm as_of, run_id khi ghi). */
export const COT_STATS = Object.freeze([
  "party_key", "source", "n_offers_active", "n_offers_unknown", "n_offers_retired", "n_sale_active", "n_rent_active",
  "n_offers_new_30d", "first_seen", "last_seen", "main_area_id", "main_area_offers", "n_areas", "main_project_node_id",
  "main_project_offers", "n_projects", "sale_price_p25", "sale_price_p50", "sale_price_p75", "rent_price_p25", "rent_price_p50",
  "rent_price_p75", "active_weeks_13", "contact_level", "potential_score", "potential_evidence",
]);
export const COT_WEEKS = Object.freeze(["party_key", "week_start", "n_new_offers", "n_new_sale", "n_new_rent"]);

const MOC_NGAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Ngày VN ('YYYY-MM-DD') của một thời điểm. VN không đổi giờ mùa hè: cộng 7 giờ rồi lấy ngày UTC.
 * @param {Date|string|number} d
 */
export function ngayVN(d) {
  const t = new Date(d).getTime();
  if (!Number.isFinite(t)) throw new Error(`tong-hop-nguoi: thời điểm không hợp lệ (${d})`);
  return new Date(t + 7 * 3600_000).toISOString().slice(0, 10);
}

/**
 * Bước tổng hợp theo người. Một giao dịch: khoá, DELETE trọn hai bảng, INSERT … SELECT từ 430.
 * `savepoint: true` khi người gọi đã mở giao dịch (test, --thu): chỉ mở SAVEPOINT, khoá giữ tới khi giao dịch ngoài kết thúc.
 * `tiemLoi` CHỈ cho test: gọi giữa DELETE và INSERT. `sqlStats`, `sqlWeeks` CHỈ cho ca đột biến của test.
 * @param {import("pg").Client} c
 * @param {{ asOf?: string, runId?: string, tiemLoi?: (c: import("pg").Client) => Promise<void>|void, savepoint?: boolean,
 *   log?: (s: string) => void, sqlStats?: string, sqlWeeks?: string }} [o]
 * @returns {Promise<{ stats: number, weeks: number } | { chuaAp: true }>}
 */
export async function buocTongHopNguoi(c, { asOf = ngayVN(Date.now()), runId = `thn-${randomUUID()}`, tiemLoi, savepoint = false,
  log = console.log, sqlStats = SQL_430_STATS, sqlWeeks = SQL_430_WEEKS } = {}) {
  if (!MOC_NGAY.test(String(asOf))) throw new Error(`tong-hop-nguoi: as_of phải dạng YYYY-MM-DD (${asOf})`);
  // Dò bảng trước giao dịch, không bắt lỗi (lỗi SELECT làm hỏng giao dịch của người gọi).
  const co = (await c.query(`SELECT to_regclass('party_activity_stats') IS NOT NULL AND to_regclass('party_activity_weeks') IS NOT NULL
                               AS co`)).rows[0].co;
  if (!co) {
    log("CHUA-AP-151 tong-hop-nguoi: DB chưa áp 151 (thiếu party_activity_stats / party_activity_weeks) — bỏ qua, không ghi");
    return { chuaAp: true };
  }
  const [mo, xong, lui] = savepoint
    ? ["SAVEPOINT tong_hop_nguoi", "RELEASE SAVEPOINT tong_hop_nguoi", "ROLLBACK TO SAVEPOINT tong_hop_nguoi"]
    : ["BEGIN", "COMMIT", "ROLLBACK"];
  const cotS = COT_STATS.join(", ");
  const cotW = COT_WEEKS.join(", ");
  await c.query(mo);
  try {
    await c.query(KHOA_TONG_HOP);
    await c.query("DELETE FROM party_activity_weeks");
    await c.query("DELETE FROM party_activity_stats");
    if (tiemLoi) await tiemLoi(c);
    const stats = (await c.query(
      `INSERT INTO party_activity_stats (${cotS}, as_of, run_id) SELECT ${cotS}, $1::date, $2::text FROM (${sqlStats}) s`,
      [asOf, runId])).rowCount;
    const weeks = (await c.query(
      `INSERT INTO party_activity_weeks (${cotW}, as_of, run_id) SELECT ${cotW}, $1::date, $2::text FROM (${sqlWeeks}) w`,
      [asOf, runId])).rowCount;
    await c.query(xong);
    log(`tong-hop-nguoi: ${stats} người cuối · ${weeks} dòng tuần (as_of ${asOf}, run ${runId})`);
    return { stats, weeks };
  } catch (e) {
    await c.query(lui).catch(() => {});
    throw e;
  }
}

// ---- Đối chiếu toàn DB (AC-9, E9) ----
// So câu SELECT của 430 (hoặc hai bảng đã ghi, --bang) với phép đếm độc lập probes/dem-doc-lap.sql: FULL JOIN theo party_key (bảng
// tuần theo (party_key, week_start)), đếm ô lệch theo cột ngay trong SQL (numeric so sau round 3), neo số dòng vào số người cuối đếm
// thẳng từ parties, tỉ lệ khoá vai sống nối được bản ghi tin. Không cần hai bảng 151 khi không --bang: chỉ đọc parties, party_roles,
// sale_offer_records, offer_project, registry_aliases — chạy được trên DB máy thu TRƯỚC khi áp 151.
// Chỉ in mã nguồn S0x, mức liên hệ và số đếm: không SĐT, không tên, không khoá người.

/** Ngưỡng tỉ lệ khoá vai sống nối được tin (AC-9). */
export const NGUONG_NOI = 0.995;
/** Trần thời gian một lượt đối chiếu (giây, AC-9). */
export const TRAN_GIAY = 60;
/** Trần mỗi câu trong giao dịch đối chiếu của CLI: không để snapshot dài trên DB máy thu khi câu treo. */
const TRAN_CAU = "180s";
/** Ngưỡng «môi giới» của bảng in: ≥ 5 tin sống (contract, bảng phủ ca). */
const MOI_GIOI_TU = 5;

const SO_LE = new Set(["sale_price_p25", "sale_price_p50", "sale_price_p75", "rent_price_p25", "rent_price_p50", "rent_price_p75",
  "potential_score"]);
const COT_TUAN_SO = Object.freeze(["n_new_offers", "n_new_sale", "n_new_rent"]);

/** Bước đệ quy của chuỗi gộp trong 430 (cả hai câu) — chỗ `--thu-pha` cắt. */
const BUOC_CHUOI = "SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'";

/**
 * Đột biến của `--thu-pha`: 430 bỏ chuỗi gộp (bước đệ quy không ra dòng — người merged không dồn tin, bí danh về người cuối).
 * Bước phải có đúng một lần trong câu, không thì ném (đột biến lệch mã — thước tự mù).
 * @param {string} sql @returns {string}
 */
export function boChuoiGop(sql) {
  const n = sql.split(BUOC_CHUOI).length - 1;
  if (n !== 1) throw new Error(`tong-hop-nguoi --thu-pha: bước đệ quy chuỗi gộp có ${n} lần trong câu 430 (cần đúng 1) — đột biến lệch mã`);
  return sql.replace(BUOC_CHUOI, () => `${BUOC_CHUOI} AND false`);
}

/**
 * Phép so từng cột của bảng người: [tên cột lệch, biểu thức đúng khi ô lệch] trên `a` (430 / bảng) và `b` (đếm độc lập).
 * Mọi cột của COT_STATS trừ party_key (khoá nối) và potential_evidence (so theo thành phần); `bang` thêm as_of = $1.
 * @param {{ bang?: boolean, cot?: readonly string[] }} [o] @returns {[string, string][]}
 */
export function cotSoStats({ bang = false, cot = COT_STATS } = {}) {
  const ra = cot.filter((x) => x !== "party_key" && x !== "potential_evidence").map((x) => [x, SO_LE.has(x)
    ? `round(a.${x}::numeric, 3) IS DISTINCT FROM round(b.${x}::numeric, 3)`
    : `a.${x} IS DISTINCT FROM b.${x}`]);
  const ev = (k) => `a.potential_evidence->>'${k}'`;
  ra.push(
    ["potential_evidence.khung", `(${ev("luat")}, ${ev("evidence_tier")}, ${ev("method")}) IS DISTINCT FROM `
      + `('tiem-nang-v1'::text, '${EVIDENCE_TIER.inferred}'::text, '${ASSERTION_METHOD.e1_rule}'::text)`],
    ["potential_evidence.hoat_dong", `round((${ev("hoat_dong")})::numeric, 3) IS DISTINCT FROM round(b.hoat_dong::numeric, 3)`],
    ["potential_evidence.lien_he", `round((${ev("lien_he")})::numeric, 3) IS DISTINCT FROM round(b.lien_he::numeric, 3)`],
    ["potential_evidence.n_offers_new_30d", `(${ev("n_offers_new_30d")})::int IS DISTINCT FROM b.n_offers_new_30d`],
    ["potential_evidence.active_weeks_13", `(${ev("active_weeks_13")})::int IS DISTINCT FROM b.active_weeks_13`],
    ["potential_evidence.contact_level", `${ev("contact_level")} IS DISTINCT FROM b.contact_level`],
  );
  if (bang) ra.push(["as_of", "a.as_of IS DISTINCT FROM $1::date"]);
  return ra;
}

/** @param {[string, string][]} cot */
const demLech = (cot) => cot.map(([ten, bt]) => `count(*) FILTER (WHERE a.k IS NOT NULL AND b.k IS NOT NULL AND (${bt}))::int AS "${ten}"`)
  .join(",\n         ");

let probeDoc;
/** Đếm độc lập của hồ sơ (đọc lúc cần, không lúc nạp module). */
function docProbe() {
  if (!probeDoc) {
    probeDoc = tachCau(readFileSync(new URL("../../_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql", import.meta.url), "utf8"));
    if (!probeDoc.nguoi || !probeDoc.tuan) throw new Error("tong-hop-nguoi: dem-doc-lap.sql thiếu câu nguoi hoặc tuan");
  }
  return probeDoc;
}

/**
 * Đối chiếu bảng tổng hợp với phép đếm độc lập trên toàn DB, chỉ đọc. Không `trongGiaoDich`: tự mở
 * `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` và luôn ROLLBACK. `trongGiaoDich: true` khi người gọi đã mở giao dịch (CLI chạy
 * lượt lành + lượt phá trong một snapshot; test trong BEGIN…ROLLBACK của ca). `bang`: so hai bảng đã ghi thay cho câu 430
 * (DB chưa áp 151 → ném CHUA-AP-151); asOf mặc định lấy từ cột as_of của bảng. `thuPha`: câu 430 bỏ chuỗi gộp (chiều đỏ).
 * @param {import("pg").Client} c
 * @param {{ asOf?: string, bang?: boolean, thuPha?: boolean, trongGiaoDich?: boolean }} [o]
 * @returns {Promise<{ lech: Record<string, number>, thieu: number, dong: number, nguoiCuoi: number, tiLeNoi: number|null,
 *   giay: number, asOf: string, nguon: string, thieuChiTiet: Record<string, number>, dongDem: number, dongTuan: number,
 *   dongTuanDem: number, vai: { tong: number, noi: number }, phan: { source: string, contact_level: string, moi_gioi: boolean, n: number }[] }>}
 */
export async function doiChieu(c, { asOf, bang = false, thuPha = false, trongGiaoDich = false } = {}) {
  if (bang && thuPha) throw new Error("tong-hop-nguoi doi-chieu: thuPha đột biến câu 430, không đi cùng bang");
  if (asOf !== undefined && !MOC_NGAY.test(String(asOf))) throw new Error(`tong-hop-nguoi: as_of phải dạng YYYY-MM-DD (${asOf})`);
  const P = docProbe();
  const t0 = performance.now();
  if (!trongGiaoDich) {
    await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await c.query(`SET LOCAL statement_timeout = '${TRAN_CAU}'`);
  }
  try {
    let mocNgay = asOf;
    if (bang) {
      const co = (await c.query(`SELECT to_regclass('party_activity_stats') IS NOT NULL AND to_regclass('party_activity_weeks') IS NOT NULL
                                   AS co`)).rows[0].co;
      if (!co) throw new Error("CHUA-AP-151 tong-hop-nguoi doi-chieu --bang: DB chưa áp 151 (thiếu party_activity_stats / party_activity_weeks)");
      if (mocNgay === undefined) {
        const moc = (await c.query(`SELECT DISTINCT as_of::text AS d FROM party_activity_stats`)).rows.map((r) => r.d);
        if (moc.length > 1) throw new Error(`tong-hop-nguoi doi-chieu --bang: bảng mang ${moc.length} mốc as_of — truyền --as-of`);
        mocNgay = moc[0];
      }
    }
    mocNgay ??= ngayVN(Date.now());
    await c.query(`SELECT set_config('ng1.as_of', $1, true)`, [mocNgay]);
    const stats430 = thuPha ? boChuoiGop(SQL_430_STATS) : SQL_430_STATS;
    const weeks430 = thuPha ? boChuoiGop(SQL_430_WEEKS) : SQL_430_WEEKS;
    const nguon = bang ? "bảng đã ghi" : thuPha ? "430 bỏ chuỗi gộp (thu-pha)" : "SELECT 430";

    // Bảng người: 430 lấy $1 = as_of; bảng đã ghi so as_of với $1. Đếm độc lập đọc ng1.as_of.
    const cotS = cotSoStats({ bang });
    const r = (await c.query(`
      WITH a AS MATERIALIZED (SELECT *, party_key AS k FROM ${bang ? "party_activity_stats" : `(${stats430}) a0`}),
           b AS MATERIALIZED (SELECT *, party_key AS k FROM (${P.nguoi}) b0),
           so AS (
             SELECT count(*) FILTER (WHERE b.k IS NULL)::int AS chi_a,
                    count(*) FILTER (WHERE a.k IS NULL)::int AS chi_b,
                    ${demLech(cotS)}
               FROM a FULL JOIN b ON b.k = a.k),
           phan AS (
             SELECT source, contact_level, (n_offers_active + n_offers_unknown) >= ${MOI_GIOI_TU} AS moi_gioi, count(*)::int AS n
               FROM a GROUP BY 1, 2, 3)
      SELECT so.*,
             (SELECT count(*)::int FROM a) AS dong,
             (SELECT count(*)::int FROM b) AS dong_dem,
             (SELECT count(*)::int FROM parties WHERE status <> '${REGISTRY_STATUS.merged}') AS nguoi_cuoi,
             (SELECT coalesce(jsonb_agg(to_jsonb(phan) ORDER BY source, contact_level, moi_gioi), '[]'::jsonb) FROM phan) AS phan
        FROM so`, [mocNgay])).rows[0];

    // Bảng tuần: so trọn (party_key, week_start); 430 câu weeks không tham số.
    const cotW = COT_TUAN_SO.map((x) => [`weeks.${x}`, `a.${x} IS DISTINCT FROM b.${x}`]);
    if (bang) cotW.push(["weeks.as_of", "a.as_of IS DISTINCT FROM $1::date"]);
    const w = (await c.query(`
      WITH a AS MATERIALIZED (SELECT *, party_key AS k FROM ${bang ? "party_activity_weeks" : `(${weeks430}) a0`}),
           b AS MATERIALIZED (SELECT *, party_key AS k FROM (${P.tuan}) b0)
      SELECT count(*) FILTER (WHERE b.k IS NULL)::int AS chi_a,
             count(*) FILTER (WHERE a.k IS NULL)::int AS chi_b,
             ${demLech(cotW)},
             (SELECT count(*)::int FROM a) AS dong,
             (SELECT count(*)::int FROM b) AS dong_dem
        FROM a FULL JOIN b ON b.k = a.k AND b.week_start = a.week_start`, bang ? [mocNgay] : [])).rows[0];

    // Khoá vai sống (khoá tin <S0x>:<khoá gốc>) nối được bản ghi tin — mọi khoá, kể cả của người đã gộp.
    const v = (await c.query(`
      SELECT count(*)::int AS tong,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM sale_offer_records o
                                             WHERE o.source = left(r.subject_key, 3)
                                               AND o.originating_system_key = substr(r.subject_key, 5)))::int AS noi
        FROM (SELECT DISTINCT subject_key FROM party_roles WHERE retracted_at IS NULL) r`)).rows[0];

    const lech = {};
    for (const [ten] of [...cotS, ...cotW]) {
      const n = ten in r ? r[ten] : w[ten];
      if (n > 0) lech[ten] = n;
    }
    const thieuChiTiet = { stats_chi_bang: r.chi_a, stats_chi_dem: r.chi_b, weeks_chi_bang: w.chi_a, weeks_chi_dem: w.chi_b };
    return {
      lech,
      thieu: r.chi_a + r.chi_b + w.chi_a + w.chi_b,
      dong: r.dong,
      nguoiCuoi: r.nguoi_cuoi,
      tiLeNoi: v.tong ? v.noi / v.tong : null,
      giay: (performance.now() - t0) / 1000,
      asOf: mocNgay,
      nguon,
      thieuChiTiet,
      dongDem: r.dong_dem,
      dongTuan: w.dong,
      dongTuanDem: w.dong_dem,
      vai: { tong: v.tong, noi: v.noi },
      phan: r.phan,
    };
  } finally {
    if (!trongGiaoDich) await c.query("ROLLBACK").catch(() => {});
  }
}

/**
 * Kết luận một lượt đối chiếu: danh sách lý do đỏ (rỗng = xanh). Lượt lành đỏ khi có ô lệch, dòng thiếu, số dòng khác số người
 * cuối, tỉ lệ nối < 99,5 % (hay không có khoá vai nào), quá 60 giây. Lượt phá (`thuPha`) ngược lại: PHẢI có lệch, không thì thước mù.
 * @param {{ lech: Record<string, number>, thieu: number, dong: number, nguoiCuoi: number, tiLeNoi: number|null, giay: number }} kq
 * @param {{ thuPha?: boolean }} [o] @returns {string[]}
 */
export function ketLuan(kq, { thuPha = false } = {}) {
  const lechCot = Object.entries(kq.lech).filter(([, n]) => n > 0);
  if (thuPha) {
    return lechCot.length || kq.thieu > 0 ? []
      : ["thu-pha: 430 bỏ chuỗi gộp mà 0 ô lệch, 0 dòng thiếu — phép đối chiếu không bắt được chuỗi gộp (thước mù)"];
  }
  const ly = lechCot.map(([cot, n]) => `lệch ${cot}=${n}`);
  if (kq.thieu > 0) ly.push(`thiếu ${kq.thieu} dòng ở một phía`);
  if (kq.dong !== kq.nguoiCuoi) ly.push(`số dòng ${kq.dong} khác số người cuối ${kq.nguoiCuoi}`);
  if (kq.tiLeNoi === null) ly.push("không có khoá vai sống nào — không đo được tỉ lệ nối tin");
  else if (kq.tiLeNoi < NGUONG_NOI) ly.push(`tỉ lệ khoá vai nối tin ${(kq.tiLeNoi * 100).toFixed(3)} % dưới 99,5 %`);
  if (kq.giay > TRAN_GIAY) ly.push(`chạy ${kq.giay.toFixed(1)} s quá ${TRAN_GIAY} s`);
  return ly;
}

/** In một lượt đối chiếu: chỉ số đếm, mã nguồn, mức liên hệ — không khoá người, không SĐT, không tên. */
function inDoiChieu(kq, log = console.log) {
  log(`tong-hop-nguoi doi-chieu [${kq.nguon}] as_of ${kq.asOf} · ${kq.giay.toFixed(1)} s`);
  log(`  người: dòng ${kq.dong} · đếm độc lập ${kq.dongDem} · người cuối (parties) ${kq.nguoiCuoi}`);
  log(`  tuần: dòng ${kq.dongTuan} · đếm độc lập ${kq.dongTuanDem}`);
  const t = kq.thieuChiTiet;
  log(`  thiếu: ${kq.thieu} (người chỉ-bên-bảng ${t.stats_chi_bang} · chỉ-bên-đếm ${t.stats_chi_dem}; `
    + `tuần chỉ-bên-bảng ${t.weeks_chi_bang} · chỉ-bên-đếm ${t.weeks_chi_dem})`);
  const lech = Object.entries(kq.lech);
  log(`  ô lệch: ${lech.length ? lech.map(([k, n]) => `${k}=${n}`).join(" · ") : "0"}`);
  log(`  khoá vai sống nối tin: ${kq.vai.noi}/${kq.vai.tong}${kq.tiLeNoi === null ? "" : ` (${(kq.tiLeNoi * 100).toFixed(3)} %)`}`);
  log("  nguồn × liên hệ × môi giới (≥ 5 tin sống):");
  for (const p of kq.phan) log(`    ${p.source}  ${p.contact_level.padEnd(8)}  ${p.moi_gioi ? "moi_gioi" : "khac    "}  ${p.n}`);
}

/**
 * CLI đối chiếu: một giao dịch REPEATABLE READ READ ONLY cho lượt lành (+ lượt phá khi `thuPha`), luôn ROLLBACK.
 * Thoát 1 khi lượt lành đỏ hoặc lượt phá không đỏ; 0 khi lành xanh (và phá đỏ như mong đợi).
 */
async function chayDoiChieu(c, { asOf, bang, thuPha }) {
  const ly = [];
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    await c.query(`SET LOCAL statement_timeout = '${TRAN_CAU}'`);
    const kq = await doiChieu(c, { asOf, bang, trongGiaoDich: true });
    inDoiChieu(kq);
    ly.push(...ketLuan(kq));
    if (thuPha) {
      const pha = await doiChieu(c, { asOf: kq.asOf, thuPha: true, trongGiaoDich: true });
      inDoiChieu(pha);
      const lyPha = ketLuan(pha, { thuPha: true });
      if (lyPha.length) ly.push(...lyPha);
      else console.log(`  thu-pha: ĐỎ như mong đợi — ${ketLuan(pha).filter((s) => s.startsWith("lệch") || s.startsWith("thiếu")).join("; ")}`);
    }
  } finally {
    await c.query("ROLLBACK").catch(() => {});
  }
  console.log("tong-hop-nguoi doi-chieu: ROLLBACK — chỉ đọc, không ghi");
  if (ly.length) {
    console.error(`tong-hop-nguoi doi-chieu: ĐỎ — ${ly.join("; ")}`);
    return 1;
  }
  console.log(`tong-hop-nguoi doi-chieu: XANH — 0 ô lệch${thuPha ? "; thu-pha đỏ đúng" : ""}`);
  return 0;
}

/**
 * Đọc cờ CLI. Trả { loi } khi cờ sai (thoát 2, chưa kết nối DB).
 * @param {string[]} argv
 * @returns {{ thu: boolean, doiChieu: boolean, bang: boolean, thuPha: boolean, asOf?: string } | { loi: string }}
 */
export function docCo(argv) {
  const co = { thu: false, doiChieu: false, bang: false, thuPha: false, asOf: undefined };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--thu") co.thu = true;
    else if (argv[i] === "--doi-chieu") co.doiChieu = true;
    else if (argv[i] === "--bang") co.bang = true;
    else if (argv[i] === "--thu-pha") co.thuPha = true;
    else if (argv[i] === "--as-of") {
      co.asOf = argv[++i];
      if (co.asOf === undefined) return { loi: "--as-of thiếu ngày YYYY-MM-DD" };
    } else return { loi: `cờ lạ ${argv[i]} — dùng [--thu] [--as-of YYYY-MM-DD] hoặc --doi-chieu [--bang] [--thu-pha] [--as-of YYYY-MM-DD]` };
  }
  if (co.asOf !== undefined && !MOC_NGAY.test(co.asOf)) return { loi: "--as-of phải dạng YYYY-MM-DD" };
  if ((co.bang || co.thuPha) && !co.doiChieu) return { loi: "--bang, --thu-pha chỉ đi cùng --doi-chieu" };
  if (co.thu && co.doiChieu) return { loi: "--thu và --doi-chieu không đi cùng nhau (--doi-chieu đã chỉ đọc)" };
  return co;
}

/** CLI: chạy bước (mặc định ghi); --thu chạy trong giao dịch rồi ROLLBACK; --as-of đặt mốc (mặc định ngày VN hôm nay);
 * --doi-chieu đối chiếu chỉ đọc (xem chayDoiChieu). */
async function main(argv) {
  const co = docCo(argv);
  if ("loi" in co) {
    console.error(`tong-hop-nguoi: ${co.loi}`);
    return 2;
  }
  const { thu, asOf } = co;
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    if (co.doiChieu) return await chayDoiChieu(c, co);
    if (!thu) {
      await buocTongHopNguoi(c, asOf ? { asOf } : {});
      return 0;
    }
    await c.query("BEGIN");
    try {
      await buocTongHopNguoi(c, { ...(asOf ? { asOf } : {}), savepoint: true });
      console.log("tong-hop-nguoi: --thu — ROLLBACK, không ghi");
    } finally {
      await c.query("ROLLBACK").catch(() => {});
    }
    return 0;
  } finally {
    await c.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((e) => { console.error(e); process.exit(1); });
}
