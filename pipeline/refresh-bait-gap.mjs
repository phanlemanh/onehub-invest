// refresh-bait-gap.mjs — P4: thước P2 + bait_gap_pct + broker scoring.
//
// Kiến trúc "vải công khai + tín hiệu riêng + khoá SĐT"
// (docs/research/investment-pipeline-4-stages.md):
//   RULER   = median price/m² theo phường, tính từ vải Chợ Tốt S06
//            (kind='sale', perm2 5tr–500tr chống dữ liệu rác, n≥5/phường).
//   GAP     = bait_gap_pct trên offer P1 (S03/S05): % dưới thước công khai
//            của cùng phường — dương = tin nội bộ rẻ hơn rao công khai.
//   SELLERS = VIEW (060, SD3) trên bí danh `sdt` + tin — tự đúng, script
//            này chỉ đếm, không ghi.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { dungNguoi } from "./lib/danh-ba-nguoi.mjs";
import { dungLienLac } from "./lib/lien-lac-nguoi.mjs";
import { ghiLienLacHoSo } from "./lib/lien-lac-ho-so.mjs";
import { ganSdtQuaNguoi } from "./lib/gan-sdt-qua-nguoi.mjs";
import { implausibleReason } from "./lib/deal-plausibility.mjs";
import { buocVatTheDem } from "./danh-ba-vat-the.mjs";
import { buocTongHopNguoi } from "./lib/tong-hop-nguoi.mjs";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/** Khoá advisory chung của bước bait gap + danh bạ Người (theo tên, cùng kiểu KHOA_CO_VAN của danh-ba-vat-the). */
export const KHOA_BAIT_GAP = "SELECT pg_advisory_xact_lock(hashtext('refresh-bait-gap'))";

/**
 * Thân bước bait gap + sellers — chạy được trong transaction của người gọi (thước dư lượng, test).
 * @param {import("pg").Client} c
 */
export async function refreshBaitGap(c) {
  // ---- 1. Ruler: median perm2 theo phường × loại hình (CG8: v_ruler_p2 — một căn một phiếu, chỉ bán, n≥5) ----
  // Không dùng thước cả phường (v_ruler_p2_area): gộp mọi loại hình làm căn hộ đúng giá hiện «rẻ ~35%» (đo 12/11).
  const ruler = await c.query(`
    SELECT property_type, count(*)::int AS so_phuong, max(n)::int AS max_n
      FROM v_ruler_p2 WHERE property_type IS NOT NULL AND property_type <> 'unknown'
     GROUP BY property_type ORDER BY property_type`);
  console.log(`ruler: ${ruler.rows.map((r) => `${r.property_type}=${r.so_phuong} phường`).join(", ") || "0 phường"} (phường × loại, n≥5)`);

  // ---- 2. bait_gap_pct trên offers P1: chỉ tin bán, có loại đã biết, có thước CÙNG phường × loại; không lùi thước (Hỏi-2) ----
  await c.query(`UPDATE sale_offers SET bait_gap_pct = NULL WHERE price_tier = 'P1'`);
  const gap = await c.query(`
    WITH r AS (SELECT area_id, property_type, m FROM v_ruler_p2
                WHERE property_type IS NOT NULL AND property_type <> 'unknown')
    UPDATE sale_offers o
    SET bait_gap_pct = ROUND((1 - o.price_perm2::numeric / r.m::numeric) * 100, 1)
    FROM r
    WHERE r.area_id = o.area_id AND r.property_type = o.property_type
      AND o.price_tier = 'P1' AND o.kind = 'sale' AND o.price_perm2 > 0`);
  console.log(`bait_gap_pct: cập nhật ${gap.rowCount} offers P1`);
  // Tin P1 bán có giá/m² mà không chấm, theo lý do — cùng hai lý do trang một căn ghi (lyDoRoi).
  const kc = (await c.query(`
    SELECT count(*) FILTER (WHERE property_type IS NULL OR property_type = 'unknown')::int AS chua_ro_loai,
           count(*) FILTER (WHERE property_type IS NOT NULL AND property_type <> 'unknown')::int AS thieu_thuoc_cung_loai
      FROM sale_offers
     WHERE price_tier = 'P1' AND kind = 'sale' AND price_perm2 > 0 AND bait_gap_pct IS NULL`)).rows[0];
  const khongCham = { chua_ro_loai: kc.chua_ro_loai, thieu_thuoc_cung_loai: kc.thieu_thuoc_cung_loai };
  console.log(`không chấm: chua-ro-loai=${khongCham.chua_ro_loai} thieu-thuoc-cung-loai=${khongCham.thieu_thuoc_cung_loai}`);

  // ---- 3. Người bán: từ SD3 (060) `sellers` là VIEW trên bí danh `sdt` của danh bạ + tin — tự đúng, bước này chỉ đếm.
  // Không còn ghi/xoá sellers và không còn audit bait-gap:sellers-orphan (view không có dòng mồ côi để dọn). ----
  const remaining = Number((await c.query(`SELECT count(*) AS n FROM sellers`)).rows[0].n);
  console.log(`sellers (view): ${remaining} người bán`);

  // ---- 5. Loại tin phi lý khỏi Căn giá tốt (ON11) — SAU bước người bán: registry giữ tín hiệu rao mồi ----
  const cand = await c.query(`
    SELECT offer_id, area_m2, bedrooms FROM sale_offers
    WHERE price_tier = 'P1' AND kind = 'sale' AND bait_gap_pct IS NOT NULL`);
  const loai = await loaiTinPhiLy(c, cand.rows);
  console.log(`loại tin phi lý: ${loai.total} tin ${JSON.stringify(loai.by_reason)}`);

  const top = await c.query(`
    SELECT name, n_ads, flags->>'median_gap_pct' med, flags->>'multi_channel' multi
    FROM sellers WHERE flags->>'median_gap_pct' IS NOT NULL
    ORDER BY (flags->>'median_gap_pct')::numeric DESC LIMIT 3`);
  for (const r of top.rows) {
    console.log(`  broker: ${r.name ?? "?"} — ${r.n_ads} tin, gap giữa ${r.med}%, đa kênh=${r.multi}`);
  }
  return {
    gap: gap.rowCount,
    sellersRemaining: remaining,
    loaiPhiLy: loai.total,
    khongCham,
  };
}

/**
 * Chấm từng tin bằng implausibleReason; tin trượt mất bait_gap_pct (không còn là căn giá tốt) và cả lượt ghi
 * MỘT dòng ops_audit nêu lý do. Không tin nào trượt thì không ghi gì.
 * @param {import("pg").Client} c
 * @param {{ offer_id: string, area_m2: unknown, bedrooms: unknown }[]} rows
 * @returns {Promise<{ total: number, by_reason: Record<string, number>, offer_ids: string[] }>}
 */
export async function loaiTinPhiLy(c, rows) {
  const by_reason = {};
  const offer_ids = [];
  for (const r of rows) {
    const why = implausibleReason({ areaM2: r.area_m2, bedrooms: r.bedrooms });
    if (!why) continue;
    by_reason[why] = (by_reason[why] ?? 0) + 1;
    offer_ids.push(r.offer_id);
  }
  if (offer_ids.length === 0) return { total: 0, by_reason, offer_ids };
  await c.query(`UPDATE sale_offers SET bait_gap_pct = NULL WHERE offer_id = ANY($1::text[])`, [offer_ids]);
  const detail = { total: offer_ids.length, by_reason, offer_ids };
  await c.query(
    `INSERT INTO ops_audit (actor, action, env, detail) VALUES ('refresh-bait-gap', 'bait-gap:loai-phi-ly', 'local', $1)`,
    [detail],
  );
  return detail;
}

/**
 * Bước đêm: bait gap + sellers (tự-commit như trước), rồi danh bạ Người (DB2b) trong giao dịch RIÊNG — bộ dựng lỗi
 * không kéo lùi bait gap/sellers, và lỗi được ném lại (không nuốt). `savepoint: true` khi người gọi đã mở giao dịch
 * (test, thước nạp lại). DB chưa áp 055 (chưa có bảng parties) → bỏ qua bộ dựng, in một dòng. Bộ dựng đọc công tắc gộp
 * ops_audit (mặc định tắt); `dung` thay bộ dựng CHỈ cho đối chứng của thước — job đêm không truyền. Sau bộ dựng: sổ liên lạc của
 * Người và gán số qua người đăng (enrich-nguoi-s03), cùng giao dịch.
 * @param {import("pg").Client} c
 */
export async function buocDem(c, { savepoint = false, runId, dung = dungNguoi } = {}) {
  // bait-gap-mot-giao-dich: phần bait gap (đặt rỗng rồi tính lại bait_gap_pct P1, loại tin phi lý) chạy trong MỘT giao
  // dịch mở bằng khoá chung — ba job gọi bước này (S03/S05, S06, FB) xếp hàng, lượt có lock_timeout chờ rồi lùi trọn,
  // người đọc không bao giờ thấy P1 rỗng giữa lượt. savepoint: người gọi đã mở giao dịch → chỉ lấy khoá (giữ tới khi nó
  // kết thúc), không mở/commit giao dịch riêng.
  let kq;
  if (!savepoint) await c.query("BEGIN"); // giao dịch: bait gap
  try {
    await c.query(KHOA_BAIT_GAP); // khoá: bait gap
    kq = await refreshBaitGap(c);
    if (!savepoint) await c.query("COMMIT"); // giao dịch: bait gap
  } catch (e) {
    if (!savepoint) await c.query("ROLLBACK").catch(() => {}); // giao dịch: bait gap
    throw e;
  }
  if (!(await c.query("SELECT to_regclass('public.parties') AS t")).rows[0].t) {
    console.log("danh-ba-nguoi: bỏ qua — DB chưa áp 055 (chưa có bảng parties)");
    return { ...kq, nguoi: null };
  }
  const [mo, xong, lui] = savepoint
    ? ["SAVEPOINT dung_nguoi", "RELEASE SAVEPOINT dung_nguoi", "ROLLBACK TO SAVEPOINT dung_nguoi"]
    : ["BEGIN", "COMMIT", "ROLLBACK"];
  await c.query(mo);
  try {
    await c.query(KHOA_BAIT_GAP); // khoá: danh bạ Người
    const nguoi = await dung(c, { runId });
    // enrich-nguoi-s03: sổ liên lạc dựng sau Người của cùng đêm, rồi tin S03 không số nhận số qua người đăng. Chưa áp 079 thì
    // hai bước in CHUA-AP-079 và không ghi; bộ dựng Người vẫn commit như hôm nay.
    const lienLac = await dungLienLac(c, { runId });
    // link-nguoi-ban-s03: liên lạc hồ sơ chat từ kết quả tra theo mã tài khoản; chưa áp 080 thì in CHUA-AP-080, không ghi.
    const hoSo = await ghiLienLacHoSo(c, { runId });
    const ganSo = await ganSdtQuaNguoi(c);
    await c.query(xong);
    return { ...kq, nguoi, lienLac, hoSo, ganSo };
  } catch (e) {
    await c.query(lui);
    throw e;
  }
}

/**
 * Job đêm. Các bước tiêm được chỉ để test (NG1-AC-8): `client` có sẵn thì không mở/đóng kết nối.
 */
export async function main({ client, dem = buocDem, tongHop = buocTongHopNguoi, vatThe = buocVatTheDem } = {}) {
  const c = client ?? new pg.Client({ connectionString: DB_URL });
  if (!client) await c.connect();
  try {
    await dem(c);
    // NG1 tong-hop-theo-nguoi: bảng tổng hợp theo Người tính lại trọn, giao dịch riêng SAU khi danh bạ Người đã commit — lỗi
    // ở đây không lùi Người, job đỏ gọi tên bước. Chưa áp 151 thì bước in CHUA-AP-151 và không ghi.
    try {
      await tongHop(c);
    } catch (e) {
      console.error(`tong-hop-nguoi: ${e.message}`);
      process.exitCode = 1;
    }
    // DB1b: danh bạ vật thể giữ tươi khu đã dựng tay, giao dịch riêng SAU khi bait gap + danh bạ Người đã commit — lỗi ở đây
    // không lùi Người, nhưng job vẫn đỏ gọi tên bước. Chưa áp 082 / chưa dựng lần đầu thì bước tự bỏ qua một dòng.
    try {
      await vatThe(c);
    } catch (e) {
      console.error(`danh-ba-vat-the: ${e.message}`);
      process.exitCode = 1;
    }
  } finally {
    if (!client) await c.end();
  }
}

const isMain =
  process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
