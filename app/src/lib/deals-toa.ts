// deals-toa.ts — CG11 gia-tot-cap-toa: đọc hạng cấp toà / phân khu (bảng offer_price_rank_toa, migration 147 — chỉ máy thu).
// Tách khỏi deals.ts: deals.ts là đường đọc chung với cổng Invest và chỉ được đọc nút dự án (NPS-AC-6); tệp này chỉ cho Ops và đọc cả
// nút phân khu, toà. Bảng vắng (cloud) → rỗng, không ném.
import { pool } from "./db";
import { COT_NGUOI_RAO, COT_NHOM, cotTin, docTinCungCan, ganMatBang, hoanTat, NOI_TEN_DU_AN, noiBai, SO_CAN_DU_AN, SO_NGUOI, toDealRow, truyVan, type DealRow } from "./deals";
import { NGAY_TOI_DA, type HangToa, type KetQuaTinCungCan } from "./deals-chi-tiet";


const KHOA_TOA = /^bld_[0-9A-HJKMNP-TV-Z]{26}$/;

/** Bảng hạng cấp toà có trên search_path không (cloud, máy thu chưa áp 147 → false; đọc trả rỗng, không ném). */
async function coBangToa(): Promise<boolean> {
  const { rows } = await pool.query(`SELECT to_regclass('offer_price_rank_toa') IS NOT NULL AS co`);
  return rows[0]?.co === true;
}

/** Tên toà (bí danh «ten» của danh bạ), tên phân khu, tên dự án tổ tiên — chung cho trang một căn và danh sách. */
const TEN_NUT = `
  ten_toa AS (SELECT min(a.value) AS ten FROM registry_aliases a WHERE a.object_key = $1 AND a.kind = 'ten' AND a.retired_at IS NULL),
  goc AS (SELECT coalesce($2::bigint, (SELECT v.region_node_id FROM v_toa_nut_vung v WHERE v.building_key = $1)) AS id),
  len AS (
    SELECT n.id, n.parent_id, n.node_type, n.name, 0 AS sau FROM goc JOIN asset_nodes n ON n.id = goc.id
    UNION ALL
    SELECT n.id, n.parent_id, n.node_type, n.name, l.sau + 1 FROM len l JOIN asset_nodes n ON n.id = l.parent_id
     WHERE l.node_type <> 'project' AND l.sau < 16
  ),
  ten_du_an AS (SELECT id::text AS id, name AS ten FROM len WHERE node_type = 'project' ORDER BY sau LIMIT 1),
  pk_gan AS (SELECT id::text AS id, name AS ten FROM len WHERE node_type = 'subzone' ORDER BY sau LIMIT 1),
  ten_pk AS (SELECT name AS ten FROM asset_nodes WHERE id = $2::bigint AND node_type = 'subzone')`;

/** Hạng cấp toà / phân khu của một tin; bảng vắng hay tin không có dòng → null. */
export async function getHangToa(offerId: string): Promise<HangToa | null> {
  if (!(await coBangToa())) return null;
  const { rows: [h] } = await pool.query(
    `SELECT cap, building_key, subzone_node_id::text AS subzone_id, n, pn_nhom, thuoc, nhan, ly_do, hang_pct
       FROM offer_price_rank_toa WHERE offer_id = $1`, [offerId]);
  if (!h) return null;
  const { rows: [t] } = await pool.query(
    `WITH RECURSIVE ${TEN_NUT}
     SELECT (SELECT ten FROM ten_toa) AS ten_toa, (SELECT ten FROM ten_pk) AS ten_pk, (SELECT ten FROM ten_du_an) AS ten_du_an`,
    [h.building_key, h.subzone_id]);
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    cap: h.cap ?? null, buildingKey: h.building_key ?? null, tenToa: t?.ten_toa ?? null, subzoneId: h.subzone_id ?? null,
    tenPhanKhu: t?.ten_pk ?? null, tenDuAn: t?.ten_du_an ?? null, n: num(h.n), pnNhom: num(h.pn_nhom), thuoc: h.thuoc ?? null,
    nhan: h.nhan ?? null, lyDo: h.ly_do ?? null, hangPct: num(h.hang_pct),
  };
}

/**
 * Danh sách căn theo toà hay phân khu (CG11): chỉ dòng có điểm của đúng cấp và nút, mỗi căn một dòng (tin thấy sau cùng làm đại
 * diện, `so_tin`; nhóm tin cùng căn GT19 đọc ở bảng hạng cấp dự án/phường), xếp hạng phần trăm tăng dần, giới hạn SO_CAN_DU_AN. `$1` cấp · `$2` nút · `$3`/`$4` dải tầng (NULL = không lọc)
 * · `$5` giới hạn. Tin chưa rõ tầng bị ẩn khi lọc tầng; `getDealsToa` đếm số căn ấy trên cùng tập gom.
 */
export function dealsToaSql({ cloud = false }: { cloud?: boolean; coBang?: boolean } = {}): string {
  const bai = noiBai(cloud);
  return `WITH loc AS (
       SELECT ${cotTin(cloud, true)}, h.tang,
              coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), ${COT_NHOM('nh')}, o.offer_id) AS can_key,
              ${COT_NHOM('nh')} AS nhom, ${COT_NGUOI_RAO},
              o.last_seen AS thay_cuoi
       FROM (SELECT t.*, false AS can_xac_minh FROM offer_price_rank_toa t) h
       JOIN sale_offers o ON o.offer_id = h.offer_id
       LEFT JOIN offer_price_rank nh ON nh.offer_id = h.offer_id
       ${NOI_TEN_DU_AN}
       LEFT JOIN areas a ON a.id = o.area_id
       LEFT JOIN sellers sel ON sel.phone_hash = o.seller_phone_hash
       WHERE h.cap = $1 AND h.nut = $2 AND h.hang_pct IS NOT NULL
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
     ), gom AS (
       SELECT DISTINCT ON (l.can_key) l.*, count(*) OVER (PARTITION BY l.can_key) AS so_tin,
              ${SO_NGUOI("l")}
       FROM loc l
       ORDER BY l.can_key, l.thay_cuoi DESC, l.offer_id
     ), base AS (
       SELECT g.*
       FROM gom g
       WHERE $3::int IS NULL OR g.tang BETWEEN $3::int AND $4::int
       ORDER BY g.rank_pct, g.offer_id
       LIMIT $5
     )
     SELECT b.*, ${bai.cot}
     FROM base b
     ${bai.join}
     ORDER BY b.rank_pct, b.offer_id`;
}

/** Các tin cùng căn với `$3` trong đúng tập tin mà `dealsToaSql` đếm `so_tin` (GT19): hạng cấp toà, phân khu gồm cả căn không rẻ. */
export const tinCungCanToaSql = () => `WITH tin AS (
       SELECT o.offer_id, ${COT_NHOM('nh')} AS nhom,
              coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), ${COT_NHOM('nh')}, o.offer_id) AS can_key
       FROM offer_price_rank_toa h
       JOIN sale_offers o ON o.offer_id = h.offer_id
       LEFT JOIN offer_price_rank nh ON nh.offer_id = h.offer_id
       WHERE h.cap = $1 AND h.nut = $2 AND h.hang_pct IS NOT NULL
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
     )
     SELECT t.offer_id, t.can_key = t.nhom AS tu_gom FROM tin t WHERE t.can_key = (SELECT can_key FROM tin WHERE offer_id = $3)`;

/** Mục «Tin cùng căn» khi sheet mở từ danh sách theo toà hay phân khu (GT19). */
export async function getTinCungCanToa(cap: "toa" | "phan_khu", nut: string, offerId: string): Promise<KetQuaTinCungCan | null> {
  if (!(await coBangToa())) return null;
  const { rows } = await truyVan(tinCungCanToaSql, [cap, nut, offerId]);
  return docTinCungCan(rows, offerId);
}

/**
 * `/ops/deals?building=` hay `?subzone=` (CG11): `ten` null khi khoá lạ (trạng thái «Không tìm thấy»); toà, phân khu có thật mà
 * chưa có hạng → `ten` có, `rows` rỗng («chưa đủ căn»). Bảng 147 vắng (cloud) → rỗng, không ném.
 */
export async function getDealsToa({ building = null, subzone = null, floor = null }:
  { building?: string | null; subzone?: string | null; floor?: { tu: number; den: number } | null }):
  Promise<{ ten: string | null; tenDuAn: string | null; duAnId: string | null; phanKhu: { id: string; ten: string } | null;
    rows: DealRow[]; anVi: number; mayThu: boolean }> {
  const rong = { ten: null, tenDuAn: null, duAnId: null, phanKhu: null, rows: [], anVi: 0, mayThu: true };
  const bk = building && KHOA_TOA.test(building) ? building : null;
  const pk = subzone && /^[0-9]{1,18}$/.test(subzone) ? subzone : null;
  if (!bk && !pk) return rong;
  if (!(await coBangToa())) return rong;
  const coThat = bk
    ? (await pool.query(`SELECT 1 FROM buildings WHERE building_key = $1`, [bk])).rows.length > 0
    : (await pool.query(`SELECT 1 FROM asset_nodes WHERE id = $1::bigint AND node_type = 'subzone'`, [pk])).rows.length > 0;
  if (!coThat) return rong;
  const { rows: [t] } = await pool.query(
    `WITH RECURSIVE ${TEN_NUT}
     SELECT (SELECT ten FROM ten_toa) AS ten_toa, (SELECT ten FROM ten_pk) AS ten_pk, (SELECT ten FROM ten_du_an) AS ten_du_an,
            (SELECT id FROM ten_du_an) AS du_an_id, (SELECT id FROM pk_gan) AS pk_id, (SELECT ten FROM pk_gan) AS pk_ten`,
    [bk, pk]);
  const ten = (bk ? t?.ten_toa : t?.ten_pk) ?? (bk ?? pk);
  const { rows, mayThu } = await truyVan(dealsToaSql,
    [bk ? "toa" : "phan_khu", bk ?? pk, floor?.tu ?? null, floor?.den ?? null, SO_CAN_DU_AN]);
  // Tên nút của nhóm so sánh cho câu «So với N căn cùng toà/phân khu …» và nhãn thước (AC-6): danh sách chỉ có một nút.
  const tenNut = String(ten);
  const xong = await hoanTat(await ganMatBang(rows.map(toDealRow).map((d) => (d.rank ? { ...d, rank: { ...d.rank, nodeName: tenNut } } : d))), mayThu);
  let anVi = 0;
  if (floor) {
    // Đếm căn ẩn vì chưa rõ tầng trên cùng tập gom như danh sách — cả khi dải tầng không còn căn nào.
    const gom = dealsToaSql({ cloud: !mayThu }).split(", base AS (")[0];
    const { rows: [d] } = await pool.query(`${gom} SELECT count(*)::int AS n FROM gom WHERE tang IS NULL AND $3::int IS NOT NULL AND $4::int IS NOT NULL AND $5::int > 0`,
      [bk ? "toa" : "phan_khu", bk ?? pk, floor.tu, floor.den, SO_CAN_DU_AN]);
    anVi = Number(d?.n ?? 0);
  }
  const phanKhu = bk && t?.pk_id ? { id: String(t.pk_id), ten: String(t.pk_ten ?? t.pk_id) } : null;
  return { ten, tenDuAn: t?.ten_du_an ?? null, duAnId: t?.du_an_id ?? null, phanKhu, rows: xong.rows, anVi, mayThu: xong.mayThu };
}
