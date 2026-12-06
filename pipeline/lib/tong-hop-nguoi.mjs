// tong-hop-nguoi.mjs — NG1 tong-hop-theo-nguoi: ghi bảng tổng hợp theo Người cuối (party_activity_stats) và bảng theo tuần
// (party_activity_weeks) của migration 151, từ hai câu SELECT thuần của pipeline/sql/430_party_activity_stats.sql.
// docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md «Đường chạy» · _acceptance/tong-hop-theo-nguoi/contract.md.
// Một giao dịch có khoá tư vấn hashtext('tong-hop-nguoi'): DELETE trọn hai bảng rồi INSERT … SELECT — lỗi giữa chừng thì lùi trọn,
// người đọc không bao giờ thấy bảng rỗng. DB chưa áp 151 → in CHUA-AP-151, không ghi, trả { chuaAp: true } (CLI thoát 0).
// Luật nằm ở 430; tệp này chỉ lo giao dịch, khoá, tách câu và CLI.
//   node pipeline/lib/tong-hop-nguoi.mjs [--thu] [--as-of YYYY-MM-DD]   (--thu: chạy rồi ROLLBACK)
import { randomUUID } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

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

/** CLI: chạy bước (mặc định ghi); --thu chạy trong giao dịch rồi ROLLBACK; --as-of đặt mốc (mặc định ngày VN hôm nay). */
async function main(argv) {
  let thu = false;
  let asOf;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--thu") thu = true;
    else if (argv[i] === "--as-of") asOf = argv[++i];
    else {
      console.error(`tong-hop-nguoi: cờ lạ ${argv[i]} — dùng [--thu] [--as-of YYYY-MM-DD]`);
      return 2;
    }
  }
  if (asOf !== undefined && !MOC_NGAY.test(asOf)) {
    console.error("tong-hop-nguoi: --as-of phải dạng YYYY-MM-DD");
    return 2;
  }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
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
