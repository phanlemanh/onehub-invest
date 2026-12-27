import { pool } from "./db";
import {
  type CungTieuChi,
  type DealChiTiet,
  type DealHang,
  type DongSo,
  type KhoangSuyRa,
  type MatBang,
  type NutViTri,
  type TabTrang,
  type ThamSoDeal,
  type TrangDeal,
  type TrangThaiSuyRa,
  type DacDiemTrang,
  type PhuDacDiem,
  type TrucDacDiem,
  LOC_DAC_DIEM,
  MA_DAC_DIEM,
  MUC_NOI_THAT,
  cauChungMinh,
  locCungTieuChi,
  lyDoRoi,
  moTaCungTieuChi,
  NGAY_TOI_DA,
  NGHI_NGO_PCT,
  NGUONG_LOAI_PCT,
  NGUONG_VAO_PCT,
  repostLabel,
  SO_CUNG_TOI_DA,
  tabCua,
  tenCan,
  thieuGi,
  CO_TRANG_DEAL,
  NHAN_SUY_RA,
  THUOC_SUY_RA, type KetQuaTinCungCan, type TabDeal, type TinCungCan } from "./deals-chi-tiet";
import { cheChu } from "./che-chu-bai";
import { maskSourceNames, type SourceNameEntry } from "./mask-source-names";
import { fmtPhone, telHref } from "./ops/people";
import { tenTin } from "./ten-tin";
import { buildMediaImages, loadOfferMedia } from "./ops/review-media";
import { docSourceNameEntries } from "./source-roles";
import { ASSERTION_FIELD, KIND } from "./vocab.generated";

export { NGHI_NGO_PCT, repostLabel };

/** Số căn trang danh sách tải; căn ngoài số này mở bằng trang một căn (phân trang: CG2). */
export const SO_CAN_DANH_SACH = 30;

/**
 * G2/P4 — Deals v2: căn giá tốt từ tín hiệu riêng P1 (Zalo S03 + Facebook
 * S05), đo bằng THƯỚC VẢI CÔNG KHAI P2 (median price/m² theo phường từ
 * Chợ Tốt S06, n≥5). Đây là hiện thực hoá "bait gap" của kiến trúc 3 tầng:
 * discount = % dưới giá rao công khai cùng phường (docs/research/
 * investment-pipeline-4-stages.md).
 *
 * Người bán trên tin rao là tầng C (ADR-0007 mục 9), tên và SĐT đã lên cloud (02/11). Bản cloud (`dealsSql({ cloud: true })`)
 * chỉ đọc cột trong CLOUD_ALLOW; ảnh và chữ bài ở lại máy thu (hồ sơ can-gia-tot-biet-can, Hỏi-2, Hỏi-6).
 */
export type DealRow = DealChiTiet;

/**
 * Bỏ trường theo vai trước khi đưa vào trang, để trường cấm không có mặt trong dữ liệu trang: `lienHe` = tên, nhóm, số;
 * `noiDung` = ảnh, chữ bài và địa chỉ dưới phường. Cả hai từ vai Vận hành trở lên (`xemNoiDungTin`; Hỏi-4, Hỏi-5).
 */
export function dealTheoVai(d: DealRow, vai: { lienHe: boolean; noiDung: boolean }): DealRow {
  const lienHe = vai.lienHe ? {} : { sellerName: null, sellerPhone: null, groupName: null, brokerNAds: null, brokerMedianGap: null };
  const noiDung = vai.noiDung
    ? {}
    : { images: [], postTextFull: null, block: null, floor: null, unit: null, streetNumber: null, street: null, district: null };
  return { ...d, ...lienHe, ...noiDung };
}

/** Một hàng của bảng: các chữ cần `lib/ops/people` (mang pg) tính ở đây; `d` đã qua `dealTheoVai`. */
export function dealHang(d: DealRow, vai: { xemNoiDung: boolean; mayThu: boolean }): DealHang {
  return {
    ...d,
    ten: tenCan(d),
    thieu: thieuGi(d, vai),
    cau: cauChungMinh(d),
    xemAnh: vai.xemNoiDung && vai.mayThu,
    sdt: d.sellerPhone ? fmtPhone(d.sellerPhone) : null,
    tel: d.sellerPhone ? telHref("sdt", d.sellerPhone, vai.xemNoiDung) : null,
  };
}

/**
 * Thước của Căn giá tốt (CG8): trung vị giá/m² theo phường × loại hình (`v_ruler_p2`), đúng thước `refresh-bait-gap` dùng tính
 * `bait_gap_pct` — trung vị và số căn in trên thẻ là của chính thước đó. Loại chưa rõ không có thước.
 */
export const THUOC_CUNG_LOAI = `SELECT area_id, property_type, m, n FROM v_ruler_p2
  WHERE property_type IS NOT NULL AND property_type <> 'unknown'`;

/**
 * Cột của một tin. `cloud`: không đọc cột ngoài CLOUD_ALLOW; `unit_number`, `street_number` ở lại máy thu. `coBang` (CG9): số
 * chứng minh lấy từ hạng tính sẵn `offer_price_rank` (bí danh `h`) thay thước CG8 (bí danh `r`, `bait_gap_pct`).
 */
/** Dùng chung với lib/deals-toa.ts (CG11). */
export const cotTin = (cloud: boolean, coBang = false) => `o.offer_id, o.source, o.price_vnd, o.area_m2, o.price_perm2, o.bedrooms,
              o.confidence, o.first_seen::text, o.last_seen::text, o.n_reposts,
              o.area_id, o.post_ids, o.seller_name, o.seller_phone,
              o.property_type, o.block_raw, o.floor_raw, o.street_raw, o.district_raw,
              ${cloud ? "NULL AS unit_number, NULL AS street_number" : "o.unit_number, o.street_number"},
              a.name AS phuong,
              ${coBang ? COT_HANG : `r.m AS median_perm2, r.n AS ruler_n,
              o.bait_gap_pct AS discount_pct,
              o.bait_gap_pct > ${NGHI_NGO_PCT} AS suspect,`}
              o.last_seen < now() - interval '${NGAY_TOI_DA} days' AS qua_han,
              sel.n_ads AS broker_n_ads,
              sel.flags->>'median_gap_pct' AS broker_med_gap`;

/** Cột hạng giá (CG9) — trung vị in như «giá/m²» chỉ khi thước giá/m²; tin thuê theo tháng không có thước giá/m². */
const COT_HANG = `CASE WHEN h.thuoc = 'gia-m2' THEN h.trung_vi END AS median_perm2, h.n AS ruler_n,
              h.duoi_trung_vi_pct AS discount_pct,
              coalesce(h.can_xac_minh, false) AS suspect,
              h.n AS rank_n, h.trung_vi AS rank_median, h.p20 AS rank_p20, h.hang_pct AS rank_pct,
              h.duoi_trung_vi_pct AS rank_below, h.nhan AS rank_label, coalesce(h.can_xac_minh, false) AS rank_cxm,
              h.pn_nhom AS rank_pn, h.ly_do AS rank_reason, h.thuoc AS rank_metric, (h.offer_id IS NOT NULL) AS co_hang,
              h.cap AS rank_level, h.nut AS rank_node, pn.name AS rank_node_name,`;

/** Tên dự án của nhóm so sánh cấp dự án (CG10): asset_nodes đã sync cloud; không đọc view offer_project (chỉ máy thu). */
export const NOI_TEN_DU_AN = "LEFT JOIN asset_nodes pn ON h.cap = 'du_an' AND pn.id::text = h.nut";

/**
 * Khoá căn của một tin (CG10): `property_id` nhỏ nhất trong property_offers, chưa gắn căn thì mã nhóm tin cùng căn (GT19), rồi chính `offer_id`. CG19: gom
 * property_offers MỘT lượt rồi nối, không câu con theo từng tin — cloud thiếu chỉ mục property_offers(offer_id) (migration 027
 * chỉ ở máy thu) nên câu con quét khoá chính mỗi tin, trang tải 60–100 giây. Câu tra một tin vẫn chỉ đọc dòng của tin ấy: điều
 * kiện offer_id đẩy xuống qua cột gom.
 */
const NOI_KHOA_CAN = (a: string) =>
  `LEFT JOIN (SELECT offer_id, min(property_id)::text AS pid FROM property_offers GROUP BY offer_id) pk ON pk.offer_id = ${a}.offer_id`;
/** Bản cho tập tin `t0` của đọc nhẹ, cây vị trí: chỉ gom dòng property_offers của tin trong tập (nửa nối) — máy thu đi chỉ mục 027,
 * cloud quét bảng một lượt; gom trọn bảng làm câu cây vị trí ở máy thu chậm 1,6 lần (đo CG19 S3). */
const NOI_KHOA_CAN_TAP = `LEFT JOIN (SELECT po.offer_id, min(po.property_id)::text AS pid FROM property_offers po
                  WHERE po.offer_id IN (SELECT offer_id FROM t0) GROUP BY po.offer_id) pk ON pk.offer_id = t0.offer_id`;
/**
 * GT19: mã nhóm tin S03 cùng căn (cột 189 của `offer_price_rank`, bí danh `h`), trống khi tin đứng một mình. Đọc qua to_jsonb để DB
 * chưa có cột (cloud trước khi thêm, máy thu sau khi lùi) ra trống thay vì lỗi. Dùng chung với lib/deals-toa.ts.
 */
export const COT_NHOM = (h: string) => `to_jsonb(${h}) ->> 'same_home_group'`;
/** Khoá căn: căn đã nối nhà, rồi nhóm tin cùng căn (`h`: dòng hạng của tin; tin suy ra không có), rồi chính tin. */
const COT_KHOA_CAN = (a: string, h?: string) => `coalesce(pk.pid, ${h ? `${COT_NHOM(h)}, ` : ""}${a}.offer_id) AS can_key`;
/** Người rao của tin `o` — cùng khoá người với `DEAL_GROUP` ở cổng Invest. */
export const COT_NGUOI_RAO = `coalesce(o.seller_phone_hash, NULLIF(o.seller_ref, ''), o.offer_id) AS nguoi_rao`;
/**
 * Số người rao của nhóm tin cùng căn chứa dòng `a`; trống ở căn đã nối nhà và ở tin đứng một mình. Đếm khác nhau bằng hai lượt xếp hạng
 * vì count(DISTINCT) không chạy trong cửa sổ, và để tập tin chỉ bị đọc một lần (thêm một bảng đếm riêng thì Postgres đổi kế hoạch).
 */
export const SO_NGUOI = (a: string) => `CASE WHEN ${a}.can_key = ${a}.nhom THEN (dense_rank() OVER (PARTITION BY ${a}.can_key ORDER BY ${a}.nguoi_rao)
                + dense_rank() OVER (PARTITION BY ${a}.can_key ORDER BY ${a}.nguoi_rao DESC) - 1)::int END AS so_nguoi`;

/** Bài gốc mới nhất của tin; bản cloud không có `stg_zalo_posts` (Hỏi-6). */
export const noiBai = (cloud: boolean) => (cloud
  ? { cot: "NULL AS sender_name, NULL AS group_name, NULL AS post_text_full", join: "/* cloud: không có stg_zalo_posts */" }
  : {
      cot: "z.sender_name, z.group_name, z.text AS post_text_full",
      join: `LEFT JOIN LATERAL (
       SELECT sender_name, group_name, text
       FROM stg_zalo_posts z
       WHERE z.post_id = ANY(b.post_ids)
       ORDER BY z.captured_at DESC
       LIMIT 1
     ) z ON TRUE`,
    });

/**
 * Câu SQL của danh sách Căn giá tốt. Số giảm là `bait_gap_pct` pipeline đã tính sẵn (refresh-bait-gap, luật 10) —
 * tin phi lý đã bị pipeline gạt số giảm về NULL (ON11) nên không lọt vào đây. Thứ tự: tin thường trước tin cần xác
 * minh, mỗi nhóm giảm dần — sắp TRƯỚC LIMIT, không thì 30 thẻ vẫn toàn tin sát trần.
 */
export function dealsSql({ cloud = false, coBang = false, duAn = false, chiXacMinh = false }:
  { cloud?: boolean; coBang?: boolean; duAn?: boolean; chiXacMinh?: boolean } = {}): string {
  const bai = noiBai(cloud);
  if (coBang) {
    // CG9: danh sách = tin bán có nhãn hạng (P1 và P2 — gánh CG2), xếp tin cần xác minh sau rồi % dưới trung vị giảm dần;
    // trần 50% và hạn 45 ngày giữ như cũ (Hỏi-2). CG10: mỗi căn một dòng (căn S06 nhỏ nhất trong property_offers, nhóm tin cùng căn GT19, hay chính
    // tin) — tin thấy sau cùng làm đại diện, `so_tin` = số tin của căn qua điều kiện; `duAn` thêm $3 = id nút dự án, chỉ tin
    // cấp dự án của nút đó; `chiXacMinh` chỉ tin cần xác minh (tab đếm trên toàn tập, Hỏi-3) kèm `tong` = số căn của tập.
    return `WITH loc AS (
       SELECT ${cotTin(cloud, true)},
              ${COT_KHOA_CAN('o', 'h')}, ${COT_NHOM('h')} AS nhom, ${COT_NGUOI_RAO},
              o.last_seen AS thay_cuoi
       FROM offer_price_rank h
       JOIN sale_offers o ON o.offer_id = h.offer_id
       ${NOI_TEN_DU_AN}
       ${NOI_KHOA_CAN('o')}
       LEFT JOIN areas a ON a.id = o.area_id
       LEFT JOIN sellers sel ON sel.phone_hash = o.seller_phone_hash
       WHERE h.kind = 'sale'
         AND h.nhan IS NOT NULL
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
         AND h.duoi_trung_vi_pct >= $1
         AND h.duoi_trung_vi_pct <= ${NGUONG_LOAI_PCT}${duAn ? `
         AND h.cap = 'du_an' AND h.nut = $3` : ""}
     ), gom AS (
       SELECT DISTINCT ON (l.can_key) l.*, count(*) OVER (PARTITION BY l.can_key) AS so_tin,
              ${SO_NGUOI("l")}
       FROM loc l
       ORDER BY l.can_key, l.thay_cuoi DESC, l.offer_id
     ), base AS (
       SELECT g.*, count(*) OVER () AS tong
       FROM gom g${chiXacMinh ? `
       WHERE g.suspect` : ""}
       ORDER BY g.suspect, g.discount_pct DESC, g.offer_id
       LIMIT $2
     )
     SELECT b.*, ${bai.cot}
     FROM base b
     ${bai.join}
     ORDER BY b.suspect, b.discount_pct DESC, b.offer_id`;
  }
  return `WITH ruler AS (${THUOC_CUNG_LOAI}), base AS (
       SELECT ${cotTin(cloud)}
       FROM sale_offers o
       JOIN ruler r ON r.area_id = o.area_id AND r.property_type = o.property_type
       LEFT JOIN areas a ON a.id = o.area_id
       LEFT JOIN sellers sel ON sel.phone_hash = o.seller_phone_hash
       WHERE o.price_tier = 'P1'
         AND o.kind = 'sale'
         AND o.bait_gap_pct IS NOT NULL
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
         AND o.bait_gap_pct >= $1
         AND o.bait_gap_pct <= ${NGUONG_LOAI_PCT} -- guard thước mỏng
       ORDER BY suspect, discount_pct DESC, o.offer_id
       LIMIT $2
     )
     SELECT b.*, ${bai.cot}
     FROM base b
     ${bai.join}
     ORDER BY b.suspect, b.discount_pct DESC, b.offer_id`;
}

/**
 * Một tin bán theo mã, không lọc theo mức giảm: căn rời danh sách vẫn mở, kèm lý do (Hỏi-1). `coBang` (CG9): mọi tin bán
 * (P1 và P2) kèm hạng tính sẵn — và tin thuê (CG10: trang một căn thuê đọc hạng giá tháng × PN; danh sách vẫn chỉ tin bán, Hỏi-2);
 * không bảng thì chỉ tin bán P1 với thước CG8 như cũ.
 */
export function dealSql({ cloud = false, coBang = false }: { cloud?: boolean; coBang?: boolean } = {}): string {
  const bai = noiBai(cloud);
  const thuoc = coBang
    ? `LEFT JOIN offer_price_rank h ON h.offer_id = o.offer_id ${NOI_TEN_DU_AN}`
    : `LEFT JOIN (${THUOC_CUNG_LOAI}) r ON r.area_id = o.area_id AND r.property_type = o.property_type`;
  return `WITH b AS (
       SELECT ${cotTin(cloud, coBang)}
       FROM sale_offers o
       ${thuoc}
       LEFT JOIN areas a ON a.id = o.area_id
       LEFT JOIN sellers sel ON sel.phone_hash = o.seller_phone_hash
       WHERE o.offer_id = $1 AND ${coBang ? "o.kind IN ('sale', 'rent_lt')" : "o.kind = 'sale' AND o.price_tier = 'P1'"}
     )
     SELECT b.*, ${bai.cot}
     FROM b
     ${bai.join}`;
}

type DealSqlRow = Record<string, unknown>;

/** Hàng SQL → DealRow (dùng chung cho trang và test). */
export function toDealRow(r: DealSqlRow): DealRow {
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  const ten = (v: unknown) => tenTin((v as string | null) ?? null);
  const areaId = (r.area_id as string | null) ?? null;
  return {
    offerId: r.offer_id as string,
    source: r.source as string,
    priceVnd: num(r.price_vnd),
    areaM2: num(r.area_m2),
    pricePerm2: num(r.price_perm2),
    bedrooms: (r.bedrooms as number | null) ?? null,
    phuong: (r.phuong as string | null) ?? null,
    areaPath: areaId ? `/${areaId.split("-")[0]}/${areaId.split("-").slice(1).join("-")}` : null,
    medianPerm2: num(r.median_perm2),
    rulerN: num(r.ruler_n),
    discountPct: num(r.discount_pct),
    suspect: r.suspect === true,
    confidence: r.confidence as string,
    firstSeen: r.first_seen as string,
    lastSeen: r.last_seen as string,
    nReposts: Number(r.n_reposts ?? 1),
    sellerName: ten(r.seller_name) ?? ten(r.sender_name),
    sellerPhone: (r.seller_phone as string | null) ?? null,
    groupName: (r.group_name as string | null) ?? null,
    propertyType: (r.property_type as string | null) ?? null,
    block: (r.block_raw as string | null) ?? null,
    floor: (r.floor_raw as string | null) ?? null,
    unit: (r.unit_number as string | null) ?? null,
    streetNumber: (r.street_number as string | null) ?? null,
    street: (r.street_raw as string | null) ?? null,
    district: (r.district_raw as string | null) ?? null,
    images: [],
    postTextFull: (r.post_text_full as string | null) ?? null,
    roiDanhSach: null,
    brokerNAds: num(r.broker_n_ads),
    brokerMedianGap: num(r.broker_med_gap),
    soTin: Number(r.so_tin ?? 1),
    ...(r.so_nguoi == null ? {} : { soNguoi: Number(r.so_nguoi) }),
    rank: r.co_hang === true
      ? {
          n: num(r.rank_n),
          median: num(r.rank_median),
          p20: num(r.rank_p20),
          pct: num(r.rank_pct),
          below: num(r.rank_below),
          label: (r.rank_label as string | null) ?? null,
          needsVerification: r.rank_cxm === true,
          bedroomsGroup: num(r.rank_pn),
          reason: (r.rank_reason as string | null) ?? null,
          metric: (r.rank_metric as string | null) ?? null,
          level: (r.rank_level as string | null) ?? null,
          node: (r.rank_node as string | null) ?? null,
          nodeName: (r.rank_node_name as string | null) ?? null,
        }
      : null,
  };
}

// Mã Postgres khi DB không có lược đồ riêng của máy thu: 42P01 thiếu bảng, 42703 thiếu cột.
const THIEU_LUOC_DO_MAY_THU = new Set(["42P01", "42703"]);
const thieuLuocDo = (e: unknown) => THIEU_LUOC_DO_MAY_THU.has((e as { code?: string }).code ?? "");

/**
 * Cloud không có `stg_zalo_posts`, `unit_number` (nơi chạy, không phải lỗi): chỉ hai mã thiếu lược đồ mới rơi về bản
 * cloud. Lỗi khác (deadlock, khoá, mất kết nối) ở máy thu ném tiếp cho khối lỗi có Thử lại: nuốt nó thì trang vẫn đủ căn
 * nhưng nói sai «chỉ có ở máy thu» (S4 r1 E12 của people-hien-so-goc).
 */
export async function truyVan(
  sql: (o: { cloud?: boolean; coBang?: boolean }) => string,
  values: unknown[],
): Promise<{ rows: DealSqlRow[]; mayThu: boolean }> {
  const coBang = await coBangHang();
  try {
    const { rows } = await pool.query(sql({ coBang }), values);
    return { rows, mayThu: true };
  } catch (e) {
    if (!thieuLuocDo(e)) throw e;
    const { rows } = await pool.query(sql({ cloud: true, coBang }), values);
    return { rows, mayThu: false };
  }
}

/**
 * CG9 Hỏi-5: bảng hạng giá có và đã có dòng chưa. Cloud trước khi Mạnh áp DDL, máy thu trước lượt chấm đầu → false, ba đường
 * đọc theo thước CG8 như cũ, không lỗi. Hai câu riêng: hỏi EXISTS trên bảng chưa có là lỗi phân tích câu.
 * Dò theo search_path (không ghi `public.`) — cùng chỗ câu đọc tìm bảng; lược đồ cloud trong test không có bảng thì phải ra false.
 */
export async function coBangHang(): Promise<boolean> {
  const { rows } = await pool.query(`SELECT to_regclass('offer_price_rank') IS NOT NULL AS co`);
  if (!rows[0]?.co) return false;
  const { rows: r2 } = await pool.query(`SELECT EXISTS (SELECT 1 FROM offer_price_rank) AS co`);
  return r2[0]?.co === true;
}

/**
 * CG12: sale_offers của DB đang đọc có đủ bốn cột đặc điểm (ba cột TS1 169 + view 170) chưa. Cloud trước khi Mạnh áp DDL → false: câu đọc không nhắc
 * bốn cột, trang ẩn bốn ô và hiện dòng «chỉ ở máy thu». Dò theo search_path như coBangHang.
 */
export async function coCotDacDiem(): Promise<boolean> {
  // Đúng quan hệ mà tên `sale_offers` trỏ tới theo search_path (lược đồ giả lập cloud đứng trước public trong test).
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM pg_attribute
      WHERE attrelid = to_regclass('sale_offers') AND attname = ANY ($1::text[]) AND NOT attisdropped`,
    [[...COT_DAC_DIEM]]);
  return rows[0]?.n === COT_DAC_DIEM.length;
}

/** Số phủ của bốn ô trên các dòng của phạm vi (mỗi căn một dòng, chưa áp bốn ô lọc). Hàm thuần. */
export function demPhuDacDiem(rows: Record<string, unknown>[]): Record<TrucDacDiem, PhuDacDiem> {
  const phu = Object.fromEntries(LOC_DAC_DIEM.map(({ truc }) => [truc, { x: 0, y: rows.length, theoGiaTri: Object.fromEntries(MA_DAC_DIEM[truc].map((m) => [m, 0])) }])) as Record<TrucDacDiem, PhuDacDiem>;
  for (const r of rows) {
    for (const { truc } of LOC_DAC_DIEM) {
      const v = r[truc];
      const ma = Array.isArray(v) ? v as string[] : v === null || v === undefined ? [] : [String(v)];
      if (!ma.length) continue;
      phu[truc].x += 1;
      for (const m of ma) if (m in phu[truc].theoGiaTri) phu[truc].theoGiaTri[m] += 1;
    }
  }
  return phu;
}

/** Tab của một dòng đọc nhẹ, theo `thieuGi`, `tabCua` của danh sách — cùng hàm cho danh sách và số căn theo tab. */
function tabCuaDong(r: Record<string, unknown>, mayThu: boolean): TabDeal {
  return tabCua({
    suspect: r.suspect === true,
    thieu: thieuGi({
      propertyType: (r.property_type as string | null) ?? null,
      areaM2: r.area_m2 === null ? null : Number(r.area_m2),
      block: (r.block_raw as string | null) ?? null,
      street: (r.street_raw as string | null) ?? null,
      medianPerm2: r.thuoc === "gia-m2" && r.trung_vi !== null ? Number(r.trung_vi) : null,
      rank: { metric: (r.thuoc as string | null) ?? null, median: r.trung_vi === null ? null : Number(r.trung_vi) } as DealRow["rank"],
      postTextFull: r.co_chu === true ? "co" : null,
      sellerPhone: (r.seller_phone as string | null) ?? null,
      images: r.co_anh === true ? [1] : [],
    }, { xemNoiDung: true, mayThu }),
  });
}

/** Dòng của `dealsSoCanSql` → số căn theo ô, theo mã; mã không có dòng là 0. Hàm thuần. */
export function gomSoCan(rows: Record<string, unknown>[]): Record<TrucDacDiem, Record<string, number>> {
  const ra = Object.fromEntries(LOC_DAC_DIEM.map(({ truc }) => [truc, Object.fromEntries(MA_DAC_DIEM[truc].map((m) => [m, 0]))])) as Record<TrucDacDiem, Record<string, number>>;
  for (const r of rows) {
    const o = ra[r.truc as TrucDacDiem];
    if (o && (r.ma as string) in o) o[r.ma as string] = Number(r.n);
  }
  return ra;
}

/** Dòng của `dealsSoCanTabSql` → số căn của từng lựa chọn rơi vào đúng tab `tab`. Hàm thuần. */
export function gomSoCanTab(rows: Record<string, unknown>[], tab: TabDeal, mayThu: boolean): Record<TrucDacDiem, Record<string, number>> {
  const ra = gomSoCan([]);
  for (const r of rows) {
    if (tabCuaDong(r, mayThu) !== tab) continue;
    for (const k of r.chon as string[]) {
      const [truc, ma] = k.split(":") as [TrucDacDiem, string];
      if (ma in ra[truc]) ra[truc][ma] += 1;
    }
  }
  return ra;
}

/** Bốn tham số đặc điểm của tập nhẹ ($6–$9), theo thứ tự cột của điều kiện trong `dealsNheSql`. */
const thamSoDacDiem = (t: ThamSoDeal) => [t.direction ?? null, t.view ?? null, t.furnished ?? null, t.legal ?? null];
const coLocDacDiem = (t: ThamSoDeal) => thamSoDacDiem(t).some((v) => v !== null);

/**
 * CG12: số phủ bốn ô trong phạm vi kind + vị trí + loại hình của `thamSo` (không áp bốn ô lọc). null khi DB chưa có bốn cột hay
 * chưa có bảng hạng. Dùng ở thanh lọc và ở lệnh đo AC-9 (deals-dac-diem-that.test.tsx).
 */
export async function soPhuDacDiem(thamSo: ThamSoDeal, minPct = NGUONG_VAO_PCT): Promise<Record<TrucDacDiem, PhuDacDiem> | null> {
  if (!(await coBangHang()) || !(await coCotDacDiem())) return null;
  const suyRa = await coBangSuyRa();
  const { rows } = await truyVan((o) => dealsNheSql({ ...o, suyRa, dacDiem: true }),
    [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project, null, null, null, null]);
  return demPhuDacDiem(rows);
}

/** Ở máy thu: gắn ảnh qua khoá (URL gốc không xuống trình duyệt) và che tên nguồn thật trong chữ của người đăng (HT95: cả
 * toà, tầng, đường, khu vực theo tin). Số nhà và mã căn giữ nguyên: chỗ khớp ở đó là một mẩu địa chỉ, che là hỏng số nhà thật. */
export async function hoanTat(rows: DealRow[], mayThu: boolean): Promise<{ rows: DealRow[]; mayThu: boolean }> {
  if (!mayThu || rows.length === 0) return { rows, mayThu };
  // Lỗi hạ tầng ném tiếp cho khối lỗi: nuốt nó thì bộ che trả null và trang báo sai là căn thiếu tên, thiếu chữ bài.
  let entries: SourceNameEntry[] = [];
  try {
    entries = await docSourceNameEntries();
  } catch (e) {
    if (!thieuLuocDo(e)) throw e;
  }
  let media = null;
  try {
    media = await loadOfferMedia(rows.map((d) => d.offerId));
  } catch (e) {
    if (!thieuLuocDo(e)) throw e;
  }
  return {
    // Thiếu bảng media: coi như bản cloud, chữ bài không được đi tiếp vì trang nói máy chủ không giữ nó.
    mayThu: media !== null,
    rows: rows.map((d) => ({
      ...d,
      images: media ? buildMediaImages(media.get(d.offerId) ?? []) : [],
      sellerName: maskSourceNames(d.sellerName, entries),
      groupName: maskSourceNames(d.groupName, entries),
      block: cheChu(d.block, entries),
      floor: cheChu(d.floor, entries),
      street: cheChu(d.street, entries),
      district: cheChu(d.district, entries),
      postTextFull: media ? maskSourceNames(d.postTextFull, entries) : null,
    })),
  };
}

/**
 * Mặt bằng S03 so S06 (CG15, project_source_baseline — chỉ máy thu) của các tin S03 cấp dự án trong `ids`: một câu, khớp khoá
 * nhóm của dòng hạng. Bảng vắng (cloud, máy thu chưa áp 107) → `{}`, không lỗi; lỗi khác ném tiếp cho khối lỗi.
 */
export async function matBangCho(ids: string[]): Promise<Record<string, MatBang>> {
  if (ids.length === 0) return {};
  const { rows: co } = await pool.query(`SELECT to_regclass('project_source_baseline') IS NOT NULL AS co`);
  if (!co[0]?.co) return {};
  const { rows } = await pool.query(
    `SELECT h.offer_id, b.n_s03, b.trung_vi_s03, b.n_s06, b.trung_vi_s06, b.lech_pct, b.trang_thai
       FROM offer_price_rank h
       JOIN sale_offers o ON o.offer_id = h.offer_id AND o.source = 'S03'
       JOIN project_source_baseline b
         ON b.nut = h.nut AND b.kind = h.kind AND b.property_type = h.property_type AND b.thuoc = h.thuoc
        AND coalesce(b.pn_nhom, -1) = coalesce(h.pn_nhom, -1)
      WHERE h.cap = 'du_an' AND h.offer_id = ANY($1::text[])`, [ids]);
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return Object.fromEntries(rows.map((r) => [r.offer_id as string, {
    nS03: Number(r.n_s03), medianS03: num(r.trung_vi_s03), nS06: Number(r.n_s06), medianS06: num(r.trung_vi_s06),
    lechPct: num(r.lech_pct), trangThai: r.trang_thai as MatBang["trangThai"],
  }]));
}
/** Gắn `matBang` vào từng dòng (null khi tin không có mặt bằng). */
export async function ganMatBang(rows: DealRow[]): Promise<DealRow[]> {
  const mb = await matBangCho(rows.filter((d) => d.source === "S03" && d.rank?.level === "du_an").map((d) => d.offerId));
  return rows.map((d) => ({ ...d, matBang: mb[d.offerId] ?? null }));
}

/** Bảng khoảng giá/m² suy ra (CG16, migration 121 — chỉ máy thu) có mặt không. Dò theo search_path như `coBangHang`. */
export async function coBangSuyRa(): Promise<boolean> {
  // Bảng 121 dựng từ dải dự án × PN của bảng 106: thiếu 106 thì dòng 121 là số cũ, không đọc (ca CG10-AC-6 «không có bảng 106 thì không dải»).
  const { rows } = await pool.query(
    `SELECT to_regclass('offer_inferred_price_range') IS NOT NULL AND to_regclass('project_area_band') IS NOT NULL AS co`);
  return rows[0]?.co === true;
}

/**
 * Khoảng giá/m² suy ra (CG16) của các tin trong `ids`. Bảng vắng (cloud, máy thu chưa áp 121) → `{}`, không lỗi; lỗi khác (khoá,
 * deadlock, mất kết nối) ném tiếp cho khối lỗi có «Thử lại» — nuốt nó thì trang nói sai rằng căn không có khoảng.
 */
export async function khoangSuyRaCho(ids: string[]): Promise<Record<string, KhoangSuyRa>> {
  if (ids.length === 0) return {};
  let rows: DealSqlRow[];
  try {
    if (!(await coBangSuyRa())) return {};
    ({ rows } = await pool.query(
      `SELECT r.offer_id, r.kind, r.bedrooms, r.area_p10, r.area_p90, r.area_n, r.price_perm2_low, r.price_perm2_high, r.pn_nhom, r.n,
              r.trung_vi, r.p20, r.duoi_trung_vi_pct, r.nhan, r.can_xac_minh, r.ly_do, pn.name AS ten_du_an
         FROM offer_inferred_price_range r LEFT JOIN asset_nodes pn ON pn.id = r.project_node_id AND pn.node_type = 'project'
        WHERE r.offer_id = ANY($1::text[])`, [ids]));
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return {};
    throw e;
  }
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return Object.fromEntries(rows.map((r) => [r.offer_id as string, {
    low: Number(r.price_perm2_low), high: Number(r.price_perm2_high),
    areaP10: Number(r.area_p10), areaP90: Number(r.area_p90), areaN: Number(r.area_n),
    pnNhom: num(r.pn_nhom), n: num(r.n), trungVi: num(r.trung_vi), p20: num(r.p20), duoiPct: num(r.duoi_trung_vi_pct),
    nhan: (r.nhan as string | null) ?? null, lyDo: (r.ly_do as string | null) ?? null, canXacMinh: r.can_xac_minh === true,
    bedrooms: num(r.bedrooms), kind: (r.kind as string | null) ?? null, tenDuAn: (r.ten_du_an as string | null) ?? null,
  } satisfies KhoangSuyRa]));
}

/** Dòng kiểm ngược mới nhất (CG16, inferred_label_backtest): bảng vắng hay chưa có lượt → null; lỗi khác ném tiếp. */
export async function trangThaiSuyRa(): Promise<TrangThaiSuyRa | null> {
  const { rows: co } = await pool.query(`SELECT to_regclass('inferred_label_backtest') IS NOT NULL AS co`);
  if (!co[0]?.co) return null;
  const { rows } = await pool.query(`SELECT bat, do_dung_pct, n_gan, at::text AS at FROM inferred_label_backtest ORDER BY at DESC, run_id DESC LIMIT 1`);
  if (!rows[0]) return null;
  return { bat: rows[0].bat === true, doDungPct: rows[0].do_dung_pct === null ? null : Number(rows[0].do_dung_pct), nGan: Number(rows[0].n_gan), at: rows[0].at as string };
}

/**
 * Gắn `khoangSuyRa` vào từng dòng (CG16). Tin mang nhãn suy ra: số chứng minh của dòng là mức dưới trung vị ở ĐẦU ĐẮT của khoảng và cờ
 * cần xác minh của bảng mới; hạng thật (tin thiếu m² không có) giữ nguyên. Tin có m² thật không bao giờ có dòng trong bảng mới.
 */
async function ganKhoangSuyRa(rows: DealRow[]): Promise<DealRow[]> {
  const k = await khoangSuyRaCho(rows.filter((d) => !d.areaM2).map((d) => d.offerId));
  return rows.map((d) => {
    const x = k[d.offerId];
    if (!x) return d;
    return x.nhan === NHAN_SUY_RA
      ? { ...d, khoangSuyRa: x, discountPct: x.duoiPct, suspect: x.canXacMinh === true, daiM2: d.daiM2 ?? { p10: x.areaP10, p90: x.areaP90 } }
      : { ...d, khoangSuyRa: x, daiM2: d.daiM2 ?? { p10: x.areaP10, p90: x.areaP90 } };
  });
}

/** Giới hạn danh sách khi lọc một dự án (CG10): không cắt 30 — Ocean Park 1 có 140 căn. */
export const SO_CAN_DU_AN = 300;

/**
 * Mọi tin đủ điều kiện của danh sách theo trang, chưa gộp căn: nguồn chung của bước đọc nhẹ và cây vị trí. `suyRa` (CG16, chỉ máy thu
 * có bảng 121): hợp thêm tin bán thiếu m² mang «Giá tốt · suy ra» — thước riêng, không hạng phần trăm, mức giảm ở đầu đắt của khoảng.
 */
/** CG12: bốn cột đặc điểm của tin (169 TS1: hướng, nội thất, pháp lý; 170: view) — chỉ đọc khi DB đang dùng có cột (`coCotDacDiem`). */
const COT_DAC_DIEM = [ASSERTION_FIELD.direction_faces, ASSERTION_FIELD.furnished, ASSERTION_FIELD.documents_available, ASSERTION_FIELD.view] as const;
/** Mức lọc nội thất của cột `furnished` (năm chữ nguồn) theo bảng `MUC_NOI_THAT`; mã ngoài bảng → NULL. Mã là hằng sổ từ vựng. */
const mucNoiThatSql = (a: string) =>
  `CASE ${a}.furnished ${Object.entries(MUC_NOI_THAT).map(([nguon, muc]) => `WHEN '${nguon}' THEN '${muc}'`).join(" ")} END`;
/** Điều kiện của từng ô lọc đặc điểm: MỘT nguồn cho danh sách (`dealsNheSql`) và cho số căn cạnh lựa chọn (`dealsSoCanSql`). */
/** Có ảnh, có chữ bài của dòng `g` (hai đầu vào của `thieuGi`). */
function coAnhChuSql(cloud: boolean): { coAnh: string; coChu: string } {
  const coAnh = cloud ? "false" : `EXISTS (SELECT 1 FROM media m WHERE m.resource_record_key = g.offer_id AND (m.local_file IS NOT NULL OR m.media_url IS NOT NULL))`;
  const coChu = cloud ? "false" : `coalesce((SELECT z.text IS NOT NULL FROM stg_zalo_posts z WHERE z.post_id = ANY(g.post_ids) ORDER BY z.captured_at DESC LIMIT 1), false)`;
  return { coAnh, coChu };
}
/** Thứ tự chọn tin đại diện của một căn (dòng `l`): tin có hạng thật trước tin suy ra, thấy sau cùng trước. */
const daiDienSql = (coSuyRa: boolean) => `${coSuyRa ? `(l.thuoc = '${THUOC_SUY_RA}'), ` : ""}l.thay_cuoi DESC, l.offer_id`;
const DK_DAC_DIEM: Record<TrucDacDiem, string> = {
  [ASSERTION_FIELD.direction_faces]: `($6::text IS NULL OR dd.direction_faces = $6)`,
  [ASSERTION_FIELD.view]: `($7::text IS NULL OR $7 = ANY (dd."view"))`,
  [ASSERTION_FIELD.furnished]: `($8::text IS NULL OR ${mucNoiThatSql("dd")} = $8)`,
  [ASSERTION_FIELD.documents_available]: `($9::text IS NULL OR dd.documents_available = $9)`,
};
/** Cột `furnished` của tập lọc là MỨC lọc (không phải chữ nguồn): số phủ và số căn đếm theo mức. */
const COT_DAC_DIEM_SQL = `, dd.direction_faces, ${mucNoiThatSql("dd")} AS furnished, dd.documents_available, dd."view",`;

const tinNheSql = ({ suyRa = false }: { suyRa?: boolean } = {}) => `WITH t0 AS (
       SELECT o.offer_id, o.area_id, o.post_ids, o.property_type, o.area_m2, o.block_raw, o.street_raw, o.seller_phone,
              h.thuoc, h.trung_vi, coalesce(h.can_xac_minh, false) AS suspect, h.cap, h.nut, h.hang_pct,
              h.duoi_trung_vi_pct AS discount_pct, pn.name AS ten_du_an, o.last_seen AS thay_cuoi, kv.parent_id AS cha,
              CASE WHEN o.source = 'S03' THEN ${COT_NHOM("h")} END AS nhom, ${COT_NGUOI_RAO}
       FROM offer_price_rank h
       JOIN sale_offers o ON o.offer_id = h.offer_id
       ${NOI_TEN_DU_AN}
       LEFT JOIN areas kv ON kv.id = o.area_id
       WHERE h.kind = $1 AND h.nhan IS NOT NULL
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
         AND h.duoi_trung_vi_pct >= $2
         AND h.duoi_trung_vi_pct <= ${NGUONG_LOAI_PCT}
         AND ($3::text IS NULL OR o.property_type = $3)${suyRa ? `
       UNION ALL
       SELECT o.offer_id, o.area_id, o.post_ids, o.property_type, o.area_m2, o.block_raw, o.street_raw, o.seller_phone,
              '${THUOC_SUY_RA}' AS thuoc, r.trung_vi, r.can_xac_minh AS suspect, 'du_an' AS cap, r.project_node_id::text AS nut,
              NULL::numeric AS hang_pct, r.duoi_trung_vi_pct AS discount_pct, pn.name AS ten_du_an, o.last_seen AS thay_cuoi,
              kv.parent_id AS cha, NULL::text AS nhom, ${COT_NGUOI_RAO}
       FROM offer_inferred_price_range r
       JOIN sale_offers o ON o.offer_id = r.offer_id
       LEFT JOIN asset_nodes pn ON pn.id = r.project_node_id AND pn.node_type = 'project'
       LEFT JOIN areas kv ON kv.id = o.area_id
       WHERE r.kind = $1 AND r.nhan = '${NHAN_SUY_RA}'
         AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days'
         AND r.duoi_trung_vi_pct >= $2
         AND r.duoi_trung_vi_pct <= ${NGUONG_LOAI_PCT}
         AND ($3::text IS NULL OR o.property_type = $3)` : ""}
     )
     SELECT t0.*, coalesce(pk.pid, t0.nhom, t0.offer_id) AS can_key
     FROM t0
     ${NOI_KHOA_CAN_TAP}`;

/**
 * Bước đọc nhẹ của danh sách theo trang (CG3): tập đã lọc vị trí, gộp mỗi căn một dòng, đã sắp thứ tự, mang đủ đầu vào của `thieuGi`.
 * Lọc vị trí chạy trước khi gộp: căn có một tin thuộc nút đang chọn vẫn hiện, dù tin thấy sau cùng của căn nằm ở nút khác.
 * Thứ tự: căn không cần xác minh trước, cấp dự án trước cấp phường, hạng phần trăm tăng dần, mức dưới trung vị giảm dần, mã tin.
 * CG16 (`suyRa`, chỉ khi không `cloud`): căn chỉ có tin «Giá tốt · suy ra» đứng sau mọi căn có hạng thật; căn có cả tin hạng thật lẫn
 * tin suy ra lấy tin hạng thật làm đại diện (tin suy ra không đẩy căn có hạng thật ra), `so_tin` đếm cả hai.
 * GT19: `so_tin`, `so_nguoi` đếm trước khi lọc vị trí và đặc điểm, nên lọc làm rơi một tin thì dòng vẫn ghi đủ.
 */
export function dealsNheSql({ cloud = false, suyRa = false, dacDiem = false }: { cloud?: boolean; coBang?: boolean; suyRa?: boolean; dacDiem?: boolean } = {}): string {
  const { coAnh, coChu } = coAnhChuSql(cloud);
  const coSuyRa = suyRa && !cloud;
  return `WITH tin AS (
       ${tinNheSql({ suyRa: coSuyRa })}
     ), dem AS (
       SELECT t.*, count(*) OVER (PARTITION BY t.can_key) AS so_tin,
              ${SO_NGUOI("t")}
       FROM tin t
     ), loc AS (
       SELECT d.*${dacDiem ? COT_DAC_DIEM_SQL.replace(/,$/, "") : ""} FROM dem d${dacDiem ? `
       LEFT JOIN sale_offers dd ON dd.offer_id = d.offer_id` : ""}
       WHERE ($4::text IS NULL OR d.area_id = $4 OR d.cha = $4)
         AND ($5::text IS NULL OR (d.cap = 'du_an' AND d.nut = $5))${dacDiem ? `
         AND ${DK_DAC_DIEM[ASSERTION_FIELD.direction_faces]}
         AND ${DK_DAC_DIEM[ASSERTION_FIELD.view]}
         AND ${DK_DAC_DIEM[ASSERTION_FIELD.furnished]}
         AND ${DK_DAC_DIEM[ASSERTION_FIELD.documents_available]}` : ""}
     ), gom AS (
       SELECT DISTINCT ON (l.can_key) l.*
       FROM loc l
       ORDER BY l.can_key, ${daiDienSql(coSuyRa)}
     )
     SELECT g.*, a.name AS phuong, a.parent_id, pa.name AS ten_tinh, ${coAnh} AS co_anh, ${coChu} AS co_chu
     FROM gom g
     LEFT JOIN areas a ON a.id = g.area_id
     LEFT JOIN areas pa ON pa.id = a.parent_id
     ORDER BY ${coSuyRa ? `(g.thuoc = '${THUOC_SUY_RA}'), ` : ""}g.suspect, (g.cap = 'du_an') DESC, g.hang_pct ASC NULLS LAST, g.discount_pct DESC, g.offer_id`;
}

/**
 * Số căn danh sách sẽ hiện khi chọn từng giá trị của từng ô (CG12): cùng tập tin, vị trí và điều kiện với `dealsNheSql`; ô đang xét bỏ
 * điều kiện của chính nó, ba ô kia giữ. Một câu gộp cho mọi lựa chọn. Cùng chín tham số với danh sách.
 */
export function dealsSoCanSql({ cloud = false, suyRa = false }: { cloud?: boolean; coBang?: boolean; suyRa?: boolean } = {}): string {
  return `WITH tin AS (
       ${tinNheSql({ suyRa: suyRa && !cloud })}
     ), loc AS (
       ${locDacDiemSql()}
     ), v AS (
       ${chonSql()}
     )
     SELECT l.truc, l.ma, count(DISTINCT l.can_key)::int AS n
     FROM v l
     GROUP BY 1, 2`;
}

/** Tin trong phạm vi vị trí, kèm bốn cột và cờ khớp từng ô (`ok_<ô>`); bảng `tin` đứng trước trong cùng câu. */
const locDacDiemSql = () => `SELECT d.*${COT_DAC_DIEM_SQL.replace(/,$/, "")},
              ${LOC_DAC_DIEM.map((o) => `${DK_DAC_DIEM[o.truc]} AS ok_${o.truc}`).join(",\n              ")}
       FROM tin d
       JOIN sale_offers dd ON dd.offer_id = d.offer_id
       WHERE ($4::text IS NULL OR d.area_id = $4 OR d.cha = $4)
         AND ($5::text IS NULL OR (d.cap = 'du_an' AND d.nut = $5))`;
/**
 * Mỗi tin ra một dòng cho mỗi giá trị của mỗi ô; ô đang xét bỏ điều kiện của chính nó, ba ô kia giữ. Bốn nhánh đọc thẳng `loc` thay cho
 * một phép nối LATERAL: cùng kết quả, nhưng bộ lập kế hoạch ước chi phí thấp hơn nên không bật biên dịch JIT đắt (thuê: thêm ~0,4 s).
 */
const chonSql = () => LOC_DAC_DIEM.map((o) => `SELECT '${o.truc}' AS truc, ${o.truc === "view" ? "x.ma" : `k.${o.truc}`} AS ma, k.*
       FROM loc k${o.truc === "view" ? ` CROSS JOIN LATERAL unnest(k."view") AS x(ma)` : ""}
       WHERE ${[...LOC_DAC_DIEM.filter((q) => q.truc !== o.truc).map((q) => `k.ok_${q.truc}`), `${o.truc === "view" ? "x.ma" : `k.${o.truc}`} IS NOT NULL`].join(" AND ")}`).join("\n       UNION ALL ");

/** Số căn của từng lựa chọn khi mở tab khác «Tất cả»: mỗi dòng là một căn đại diện của một lựa chọn (cùng thứ tự đại diện với danh sách),
 * gộp theo tin; mã nguồn xếp tab bằng đúng `tabCuaDong` của danh sách. `chon` là các «ô:mã» mà tin này đại diện. */
export function dealsSoCanTabSql({ cloud = false, suyRa = false }: { cloud?: boolean; coBang?: boolean; suyRa?: boolean } = {}): string {
  const coSuyRa = suyRa && !cloud;
  const { coAnh, coChu } = coAnhChuSql(cloud);
  return `WITH tin AS (
       ${tinNheSql({ suyRa: coSuyRa })}
     ), loc AS (
       ${locDacDiemSql()}
     ), v AS (
       ${chonSql()}
     ), rep AS (
       SELECT DISTINCT ON (l.truc, l.ma, l.can_key) l.truc, l.ma, l.offer_id, l.suspect, l.property_type, l.area_m2, l.block_raw, l.street_raw,
              l.thuoc, l.trung_vi, l.seller_phone, l.post_ids
       FROM v l
       ORDER BY l.truc, l.ma, l.can_key, ${daiDienSql(coSuyRa)}
     ), g AS (
       SELECT offer_id, suspect, property_type, area_m2, block_raw, street_raw, thuoc, trung_vi, seller_phone, post_ids,
              array_agg(truc || ':' || ma) AS chon
       FROM rep GROUP BY 1, 2, 3, 4, 5, 6, 7, 8, 9, 10
     )
     SELECT g.*, ${coAnh} AS co_anh, ${coChu} AS co_chu FROM g`;
}

/** Vị trí của từng căn cho cây vị trí: một dòng cho mỗi nơi căn có tin, theo `kind`, `type` đang chọn. */
export function dealsCaySql({ cloud = false, suyRa = false }: { cloud?: boolean; coBang?: boolean; suyRa?: boolean } = {}): string {
  return `WITH tin AS (
       ${tinNheSql({ suyRa: suyRa && !cloud })}
     )
     SELECT DISTINCT t.can_key, t.area_id, t.cha AS parent_id, a.name AS phuong, pa.name AS ten_tinh, t.cap, t.nut, t.ten_du_an
     FROM tin t
     LEFT JOIN areas a ON a.id = t.area_id
     LEFT JOIN areas pa ON pa.id = t.cha`;
}

/** Bước đọc đầy đủ của danh sách theo trang: chỉ các mã của trang đang xem. */
export function dealsTheoMaSql({ cloud = false, dacDiem = false }: { cloud?: boolean; coBang?: boolean; dacDiem?: boolean } = {}): string {
  const bai = noiBai(cloud);
  return `WITH b AS (
       SELECT ${cotTin(cloud, true)}${dacDiem ? `, o.direction_faces, o."view", o.furnished, o.documents_available` : ""}
       FROM offer_price_rank h
       JOIN sale_offers o ON o.offer_id = h.offer_id
       ${NOI_TEN_DU_AN}
       LEFT JOIN areas a ON a.id = o.area_id
       LEFT JOIN sellers sel ON sel.phone_hash = o.seller_phone_hash
       WHERE o.offer_id = ANY($1::text[])
     )
     SELECT b.*, ${bai.cot}
     FROM b
     ${bai.join}`;
}

type DongNhe = Record<string, unknown>;

/** Cây vị trí dựng từ vị trí của từng căn: tỉnh, dưới tỉnh hai nhánh Phường và Dự án; số trên mục là số căn khi chọn mục đó. */
export function dungCayViTri(rows: DongNhe[]): NutViTri[] {
  type Dem = { ten: string; can: Set<string> };
  const tinh = new Map<string, Dem & { phuong: Map<string, Dem>; duAn: Map<string, Dem>; canPhuong: Set<string>; canDuAn: Set<string> }>();
  const cong = (m: Map<string, Dem>, k: string, ten: string, can: string) => {
    const x = m.get(k) ?? { ten, can: new Set<string>() };
    x.can.add(can);
    m.set(k, x);
  };
  for (const r of rows) {
    const area = r.area_id as string | null;
    if (!area) continue;
    const can = r.can_key as string;
    const cha = (r.parent_id as string | null) ?? null;
    const ma = cha ?? area;
    const t = tinh.get(ma) ?? { ten: ((cha ? r.ten_tinh : r.phuong) as string | null) ?? ma, can: new Set<string>(), phuong: new Map(), duAn: new Map(), canPhuong: new Set<string>(), canDuAn: new Set<string>() };
    t.can.add(can);
    if (cha) { cong(t.phuong, area, (r.phuong as string | null) ?? area, can); t.canPhuong.add(can); }
    if (r.cap === "du_an" && r.nut) { cong(t.duAn, r.nut as string, (r.ten_du_an as string | null) ?? (r.nut as string), can); t.canDuAn.add(can); }
    tinh.set(ma, t);
  }
  const muc = (m: Map<string, Dem>, tien: string): NutViTri[] =>
    [...m.entries()].sort((a, b) => b[1].can.size - a[1].can.size || a[1].ten.localeCompare(b[1].ten, "vi"))
      .map(([k, v]) => ({ value: `${tien}:${k}`, label: v.ten, count: v.can.size }));
  return [...tinh.entries()].sort((a, b) => b[1].can.size - a[1].can.size).map(([ma, t]) => {
    const phuong = muc(t.phuong, "area"), duAn = muc(t.duAn, "project");
    return {
      value: `area:${ma}`, label: t.ten, count: t.can.size,
      children: [
        ...(duAn.length ? [{ value: `nhom:du-an:${ma}`, label: "Dự án", count: t.canDuAn.size, children: duAn }] : []),
        ...(phuong.length ? [{ value: `nhom:phuong:${ma}`, label: "Phường", count: t.canPhuong.size, children: phuong }] : []),
      ],
    };
  });
}

/** Ba tham số đầu của tập nhẹ: bán hay thuê, sàn mức giảm, loại hình. */
const dieuKienTap = (thamSo: Pick<ThamSoDeal, "kind" | "type">, minPct = NGUONG_VAO_PCT) =>
  [thamSo.kind === "rent" ? KIND.rent_lt : KIND.sale, minPct, thamSo.type];

/** Một dòng đọc nhẹ thành một căn để so (CG17). */
function dongSo(r: DongNhe): DongSo {
  return {
    offerId: r.offer_id as string,
    canKey: r.can_key as string,
    areaId: (r.area_id as string | null) ?? null,
    propertyType: (r.property_type as string | null) ?? null,
    areaM2: r.area_m2 === null || r.area_m2 === undefined ? null : Number(r.area_m2),
    suspect: r.suspect === true,
    discountPct: r.discount_pct === null || r.discount_pct === undefined ? null : Number(r.discount_pct),
  };
}

/**
 * Danh sách «Căn cùng tiêu chí» của một căn trên toàn tập đã lọc theo `kind`, `type`, `location`, `project` (CG17): tổng, và tối đa
 * SO_CUNG_TOI_DA căn đầu đọc đầy đủ. Tập là tập của bước đếm trên dòng (CG22: kể cả tin suy ra). `null` khi chưa có bảng hạng (sheet so trong danh sách đã tải như cũ). Căn không còn trong tập →
 * tổng 0. Chưa lọc theo vai: người gọi lọc bằng `dealTheoVai`.
 */
export async function getCanCungTieuChi(offerId: string, thamSo: ThamSoDeal, chiPhuong = false, minPct = NGUONG_VAO_PCT):
  Promise<{ moTa: string[]; bo: string[]; tong: number; rows: DealRow[]; mayThu: boolean } | null> {
  if (!(await coBangHang())) return null;
  // CG22: cùng tập với số trên dòng của getDealsTrang — máy thu có bảng 121 thì hợp tin «Giá tốt · suy ra»; cloud, chưa áp 121 như cũ.
  const suyRa = await coBangSuyRa();
  const { rows: nhe, mayThu } = await truyVan((o) => dealsNheSql({ ...o, suyRa }), [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);
  const goc = nhe.find((r) => r.offer_id === offerId);
  if (!goc) return { moTa: [], bo: [], tong: 0, rows: [], mayThu };
  const { moTa, bo } = moTaCungTieuChi({ phuong: (goc.phuong as string | null) ?? null, propertyType: (goc.property_type as string | null) ?? null, areaM2: goc.area_m2 === null ? null : Number(goc.area_m2) }, chiPhuong);
  const theoMaCan = new Map(nhe.map((r) => [r.offer_id as string, r]));
  const can = locCungTieuChi(dongSo(goc), nhe.map(dongSo), chiPhuong);
  const cua = can.slice(0, SO_CUNG_TOI_DA);
  if (cua.length === 0) return { moTa, bo, tong: can.length, rows: [], mayThu };
  const { rows: day } = await truyVan(dealsTheoMaSql, [cua.map((r) => r.offerId)]);
  const theoMa = new Map(day.map((r) => [r.offer_id as string, r]));
  const rows = cua.flatMap((r) => { const d = theoMa.get(r.offerId); return d ? [toDealRow({ ...d, so_tin: theoMaCan.get(r.offerId)?.so_tin, so_nguoi: theoMaCan.get(r.offerId)?.so_nguoi })] : []; });
  // CG22: dòng suy ra mang khoảng giá/m² và mức ở đầu đắt như dòng cùng mã ở bảng.
  const xong = await hoanTat(await ganKhoangSuyRa(await ganMatBang(rows)), mayThu);
  return { moTa, bo, tong: can.length, rows: xong.rows, mayThu: xong.mayThu };
}

/** Khoá căn và `kind` của một tin có nhãn hạng — câu đầu của `trangCuaCan` (CG19: đo riêng ở probe). */
export const khoaCanTinSql = () => `SELECT h.kind, ${COT_KHOA_CAN('h', 'h')}
       FROM offer_price_rank h ${NOI_KHOA_CAN('h')} WHERE h.offer_id = $1 AND h.nhan IS NOT NULL`;
/** Như trên cho tin «Giá tốt · suy ra» (CG16, bảng 121 chỉ máy thu). */
export const khoaCanTinSuyRaSql = () => `SELECT r.kind, ${COT_KHOA_CAN('r')}
         FROM offer_inferred_price_range r ${NOI_KHOA_CAN('r')} WHERE r.offer_id = $1 AND r.nhan = '${NHAN_SUY_RA}'`;

/** Khoá căn và danh sách (bán, thuê) của một tin; null khi tin không có nhãn nào. */
async function khoaCuaTin(offerId: string, suyRa: boolean): Promise<{ kind: "sale" | "rent"; canKey: string } | null> {
  const { rows: k } = await pool.query(
    khoaCanTinSql(), [offerId]);
  if (!k[0] && suyRa) {
    // CG16: tin thiếu m² mang «Giá tốt · suy ra» không có nhãn trong bảng hạng nhưng vẫn ở danh sách bán.
    const { rows: s } = await pool.query(
      khoaCanTinSuyRaSql(), [offerId]);
    if (s[0]) k.push(s[0]);
  }
  return k[0] ? { kind: k[0].kind === KIND.rent_lt ? "rent" : "sale", canKey: k[0].can_key as string } : null;
}

/** Các tin của một căn (`$4`) trong đúng tập tin mà danh sách đếm `so_tin`, nên mục «Tin cùng căn» luôn đủ số ghi trên dòng (GT19). */
export const tinCungCanSql = ({ suyRa = false }: { suyRa?: boolean } = {}) => `WITH tin AS (
       ${tinNheSql({ suyRa })}
     )
     SELECT t.offer_id, t.can_key = t.nhom AS tu_gom FROM tin t WHERE t.can_key = $4`;

/** Đọc giá, ngày thấy, tên đã che tên nguồn của các tin cùng căn; `null` khi chỉ còn một tin. */
export async function docTinCungCan(ma: DealSqlRow[], offerId: string): Promise<KetQuaTinCungCan | null> {
  if (ma.length < 2 || !ma.some((r) => r.offer_id === offerId)) return null;
  const { rows, mayThu } = await truyVan(dealsTheoMaSql, [ma.map((r) => r.offer_id)]);
  const tin = (await hoanTat(rows.map(toDealRow), mayThu)).rows
    .map((d): TinCungCan => ({ offerId: d.offerId, priceVnd: d.priceVnd, lastSeen: d.lastSeen, sellerName: d.sellerName, dangXem: d.offerId === offerId }))
    .sort((a, b) => (a.priceVnd ?? Infinity) - (b.priceVnd ?? Infinity) || new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime() || a.offerId.localeCompare(b.offerId));
  return { nguon: ma.some((r) => r.tu_gom) ? "nhom" : "nha", tin };
}

/** Mục «Tin cùng căn» của sheet (GT19): mọi tin đứng sau một dòng của danh sách. `null` khi căn chỉ có một tin hay đã rời danh sách. */
export async function getTinCungCan(offerId: string): Promise<KetQuaTinCungCan | null> {
  if (!(await coBangHang())) return null;
  const suyRa = await coBangSuyRa();
  const k = await khoaCuaTin(offerId, suyRa);
  if (!k) return null;
  const { rows } = await truyVan(({ cloud }) => tinCungCanSql({ suyRa: suyRa && !cloud }), [...dieuKienTap({ kind: k.kind, type: null }), k.canKey]);
  return docTinCungCan(rows, offerId);
}

/**
 * Trang của danh sách chứa một căn, theo `kind` của căn, không lọc, cỡ mặc định (CG17 AC-10): crumb ở trang một căn về đúng chỗ thay vì
 * dò 30 căn đầu của danh sách cũ. `null` khi căn không còn trong tập; `undefined` khi chưa có bảng hạng (người gọi lùi về cách cũ).
 */
export async function trangCuaCan(offerId: string): Promise<{ kind: "sale" | "rent"; page: number; can: string } | null | undefined> {
  if (!(await coBangHang())) return undefined;
  const suyRa = await coBangSuyRa();
  const k = await khoaCuaTin(offerId, suyRa);
  if (!k) return null;
  const { kind } = k;
  const { rows: nhe } = await truyVan((o) => dealsNheSql({ ...o, suyRa }), [...dieuKienTap({ kind, type: null }), null, null]);
  const i = nhe.findIndex((r) => r.can_key === k.canKey);
  if (i < 0) return null;
  return { kind, page: Math.floor(i / CO_TRANG_DEAL[0]) + 1, can: nhe[i].offer_id as string };
}

/**
 * Danh sách theo trang (CG3): đọc nhẹ tập đã lọc vị trí → xếp từng căn vào tab bằng đúng `thieuGi`, `tabCua`, luật đầy đủ ở mọi vai → lọc tab rồi mới cắt
 * trang trên danh sách mã → đọc đầy đủ các mã của trang. Chưa có bảng hạng → null, trang lùi về danh sách cũ.
 */
export async function getDealsTrang(thamSo: ThamSoDeal, minPct = NGUONG_VAO_PCT):
  Promise<{ rows: DealRow[]; mayThu: boolean; trang: TrangDeal } | null> {
  if (!(await coBangHang())) return null;
  const dieuKien = dieuKienTap(thamSo, minPct);
  // CG16: máy thu có bảng 121 thì hợp tin «Giá tốt · suy ra»; cloud, máy thu chưa áp 121 → như cũ, không lỗi.
  const suyRa = await coBangSuyRa();
  // CG12: bốn ô lọc ở máy chủ khi DB có bốn cột; số phủ đếm trên phạm vi chưa áp bốn ô (một câu nữa chỉ khi đang lọc).
  const dacDiem = await coCotDacDiem();
  const viTri = [thamSo.location, thamSo.project];
  const [{ rows: nhe, mayThu }, { rows: viTriCan }, trangThai, phamVi, soCan] = await Promise.all([
    truyVan((o) => dealsNheSql({ ...o, suyRa, dacDiem }), [...dieuKien, ...viTri, ...(dacDiem ? thamSoDacDiem(thamSo) : [])]),
    truyVan((o) => dealsCaySql({ ...o, suyRa }), dieuKien),
    suyRa ? trangThaiSuyRa() : Promise.resolve(null),
    dacDiem && coLocDacDiem(thamSo)
      ? truyVan((o) => dealsNheSql({ ...o, suyRa, dacDiem }), [...dieuKien, ...viTri, null, null, null, null])
      : Promise.resolve(null),
    dacDiem
      ? truyVan((o) => (thamSo.tab === "all" ? dealsSoCanSql : dealsSoCanTabSql)({ ...o, suyRa }), [...dieuKien, ...viTri, ...thamSoDacDiem(thamSo)])
      : Promise.resolve(null),
  ]);
  const dacDiemTrang: DacDiemTrang = { co: dacDiem, phu: dacDiem ? demPhuDacDiem((phamVi ?? { rows: nhe }).rows) : null,
    ...(soCan ? { soCan: thamSo.tab === "all" ? gomSoCan(soCan.rows) : gomSoCanTab(soCan.rows, thamSo.tab, mayThu) } : {}) };
  const tabOf = (r: DongNhe) => tabCuaDong(r, mayThu);
  const dem: Record<TabTrang, number> = { all: nhe.length, du: 0, "xac-minh": 0, thieu: 0 };
  const theoTab = nhe.map((r) => ({ r, tab: tabOf(r) }));
  for (const { tab } of theoTab) dem[tab] += 1;
  const chon = thamSo.tab === "all" ? nhe : theoTab.filter((x) => x.tab === thamSo.tab).map((x) => x.r);
  const page = Math.min(thamSo.page, Math.max(1, Math.ceil(chon.length / thamSo.size)));
  const cua = chon.slice((page - 1) * thamSo.size, page * thamSo.size);
  const tabTheoMa = new Map(theoTab.map((x) => [x.r.offer_id as string, x.tab]));
  const tabDong = Object.fromEntries(cua.map((r) => [r.offer_id as string, tabTheoMa.get(r.offer_id as string)!]));
  // Số «Căn cùng tiêu chí» của từng căn trên trang, đếm trên toàn tập đã lọc, mọi tab (CG17 Hỏi-2); không thêm câu SQL.
  const tapSo = nhe.map(dongSo);
  const cungTieuChi: Record<string, CungTieuChi> = Object.fromEntries(cua.map((r) => {
    const d = dongSo(r);
    return [d.offerId, { tieuChi: locCungTieuChi(d, tapSo).length, phuong: locCungTieuChi(d, tapSo, true).length }];
  }));
  const trang: TrangDeal = { thamSo: { ...thamSo, page }, dem, tong: chon.length, page, cay: dungCayViTri(viTriCan), tabDong, cungTieuChi,
    suyRa: trangThai, dacDiem: dacDiemTrang };
  if (cua.length === 0) return { rows: [], mayThu, trang };
  const { rows: day } = await truyVan((o) => dealsTheoMaSql({ ...o, dacDiem }), [cua.map((r) => r.offer_id)]);
  const theoMa = new Map(day.map((r) => [r.offer_id as string, r]));
  const rows = cua.flatMap((r) => { const d = theoMa.get(r.offer_id as string); return d ? [toDealRow({ ...d, so_tin: r.so_tin, so_nguoi: r.so_nguoi })] : []; });
  // CG12: bốn đặc điểm của tin trên trang đi riêng, dòng danh sách giữ nguyên hình dạng (CG19 so từng dòng với bản trước).
  if (dacDiem) trang.dacDiemTin = Object.fromEntries(day.map((r) => [r.offer_id as string, {
    direction_faces: (r.direction_faces as string | null) ?? null, view: (r.view as string[] | null) ?? null,
    furnished: (r.furnished as string | null) ?? null, documents_available: (r.documents_available as string | null) ?? null,
  }]));
  const xong = await hoanTat(await ganKhoangSuyRa(await ganMatBang(rows)), mayThu);
  return { ...xong, trang };
}

/**
 * `project` (id nút dự án, đã qua `parseProject`) → chỉ tin cấp dự án của nút đó, giới hạn mặc định SO_CAN_DU_AN.
 * `thamSo` (CG3) → đọc theo trang ở máy chủ, kết quả mang `trang`; chưa có bảng hạng thì đọc như cũ, không có `trang`.
 */
export async function getDeals(limit?: number, minDiscountPct = NGUONG_VAO_PCT, { project = null, thamSo }:
  { project?: string | null; thamSo?: ThamSoDeal } = {}):
  Promise<{ rows: DealRow[]; mayThu: boolean; trang?: TrangDeal }> {
  if (thamSo) {
    const theoTrang = await getDealsTrang(thamSo, minDiscountPct);
    if (theoTrang) return theoTrang;
  }
  const lim = limit ?? (project ? SO_CAN_DU_AN : SO_CAN_DANH_SACH);
  const sql = (o: { cloud?: boolean; coBang?: boolean }) => dealsSql({ ...o, duAn: Boolean(project) && o.coBang === true });
  // Không có bảng hạng thì không có cấp dự án: lọc dự án trả rỗng thay vì danh sách cả phường.
  if (project && !(await coBangHang())) return { rows: [], mayThu: true };
  const { rows, mayThu } = await truyVan(sql, project ? [minDiscountPct, lim, project] : [minDiscountPct, lim]);
  return hoanTat(await ganMatBang(rows.map(toDealRow)), mayThu);
}

/**
 * Tab «Cần xác minh» trên TOÀN tập (CG10 Hỏi-3): đếm và liệt kê tin cần xác minh qua cùng điều kiện danh sách, không chỉ trong
 * 30 dòng đã cắt. `null` khi chưa có bảng hạng (lối CG8: tab đếm trong danh sách như cũ).
 */
export async function getXacMinh({ project = null, limit = SO_CAN_DU_AN }: { project?: string | null; limit?: number } = {}):
  Promise<{ tong: number; rows: DealRow[]; mayThu: boolean } | null> {
  if (!(await coBangHang())) return null;
  const sql = (o: { cloud?: boolean; coBang?: boolean }) => dealsSql({ ...o, duAn: Boolean(project), chiXacMinh: true });
  const { rows, mayThu } = await truyVan(sql, project ? [NGUONG_VAO_PCT, limit, project] : [NGUONG_VAO_PCT, limit]);
  const xong = await hoanTat(await ganMatBang(rows.map(toDealRow)), mayThu);
  return { tong: Number(rows[0]?.tong ?? 0), rows: xong.rows, mayThu: xong.mayThu };
}

/** Id nút dự án từ tham số URL: chỉ chữ số, tối đa 18 ký tự (vừa bigint); sai khuôn → null. */
export function parseProject(v: string | string[] | undefined | null): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" && /^[0-9]{1,18}$/.test(s) ? s.replace(/^0+(?=\d)/, "") : null;
}

/** Nút dự án theo id (asset_nodes đã sync cloud); không có hay không phải dự án → null. */
export async function getDuAn(id: string): Promise<{ id: string; ten: string } | null> {
  const { rows } = await pool.query(`SELECT id::text AS id, name FROM asset_nodes WHERE id = $1::bigint AND node_type = 'project'`, [id]);
  return rows[0] ? { id: rows[0].id, ten: rows[0].name } : null;
}

/**
 * Căn có trong danh sách trang đang tải không, để crumb biết `?can=` mở được sheet hay sẽ chuyển về trang một căn.
 * Bọc chính `dealsSql` để thứ tự và giới hạn một nguồn; bản cloud không đọc bài gốc nên chạy được ở cả hai nơi.
 */
export async function dealTrongDanhSach(offerId: string): Promise<boolean> {
  const coBang = await coBangHang();
  const { rows } = await pool.query(`SELECT 1 FROM (${dealsSql({ cloud: true, coBang })}) ds WHERE ds.offer_id = $3`, [NGUONG_VAO_PCT, SO_CAN_DANH_SACH, offerId]);
  return rows.length > 0;
}

/**
 * Dải m² dự án × PN (CG10, project_area_band — chỉ máy thu) cho căn hộ cấp dự án thiếu diện tích có PN. Bảng vắng (cloud,
 * máy thu chưa áp 106) → null, không lỗi; lỗi khác ném tiếp cho khối lỗi.
 */
async function daiM2Cua(d: DealRow): Promise<{ p10: number; p90: number } | null> {
  if (d.rank?.level !== "du_an" || !d.rank.node || d.areaM2 || d.bedrooms == null || d.propertyType !== "apartment") return null;
  if (!/^\d+$/.test(d.rank.node)) return null;
  const { rows: co } = await pool.query(`SELECT to_regclass('project_area_band') IS NOT NULL AS co`);
  if (!co[0]?.co) return null;
  const { rows } = await pool.query(`SELECT p10, p90 FROM project_area_band WHERE project_node_id = $1 AND bedrooms = $2`,
    [d.rank.node, d.bedrooms]);
  return rows[0] ? { p10: Number(rows[0].p10), p90: Number(rows[0].p90) } : null;
}

/** Một căn theo mã; mã lạ hay tin không phải tin bán (không bảng hạng: không phải P1 bán) trả `deal: null`. */
export async function getDeal(offerId: string): Promise<{ deal: DealRow | null; mayThu: boolean; suyRa?: TrangThaiSuyRa | null }> {
  const { rows, mayThu } = await truyVan(dealSql, [offerId]);
  if (!rows[0]) return { deal: null, mayThu };
  const [d0] = await ganMatBang([toDealRow(rows[0])]);
  const [d] = await ganKhoangSuyRa([{ ...d0, daiM2: await daiM2Cua(d0) }]);
  // CG16: tin «Giá tốt · suy ra» trong ngưỡng ở lại danh sách — luật nằm trong lyDoRoi (đọc d.khoangSuyRa).
  const xong = await hoanTat([{ ...d, roiDanhSach: lyDoRoi(d, rows[0].qua_han === true) }], mayThu);
  return { deal: xong.rows[0], mayThu: xong.mayThu, suyRa: d.khoangSuyRa ? await trangThaiSuyRa() : null };
}
