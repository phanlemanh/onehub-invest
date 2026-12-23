// do-gia-mot-dem.mjs — HT76: đo giá một đêm S01 trên DB, CHỈ ĐỌC. Chạy trước khi viết mã (số nền), trên bản thử, và sau khi áp.
//   DATABASE_URL=postgres://… node _acceptance/gia-mot-dem-s01/do/do-gia-mot-dem.mjs [--json <tệp>] [--kiem-truoc | --kiem-sau [--so-ap <ap.md>]]
// --kiem-truoc: thoát 1 khi không còn căn nào mang tổng của kỳ (bản chép đã áp, hay không có gì để sửa).
// --kiem-sau: câu SQL riêng (không dùng hàm của transform) tính giá mong đợi từ bản thu cuối; thoát 1 kèm «CON TONG KY» khi còn căn
//   mang tổng chưa chia, «LECH BAN THO» khi giá căn lệch giá tính từ bản thô, «DEM KHAC GIA CAN» khi đêm khác giá căn;
//   có --so-ap thì so ADR, RevPAR ba thị trường với mục 2 của ap.md từng đồng («LECH SO CHAY THU»).
// Không có mặc định: thiếu DATABASE_URL thì dừng, không rơi về DB máy thu.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { soChayThu, THI_TRUONG } from "../ap-may-thu/so-ap.mjs";
const pg = createRequire(process.env.PG_TU ?? new URL("../../../app/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL;
if (!url) { console.error("thiếu DATABASE_URL"); process.exit(2); }
const c = new pg.Client({ connectionString: url, options: "-c default_transaction_read_only=on -c statement_timeout=170000" });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const kq = {};
try {
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  kq.db = (await q("select current_database() db, now() luc"))[0];
  // Bản thu mới nhất của từng căn theo thị trường — đúng câu của transform-airbnb.mjs.
  const tho = await q(`
    WITH cuoi AS (
      SELECT DISTINCT ON (split_part(snapshot_id,'__',1), listing_id) split_part(snapshot_id,'__',1) tp, listing_id, snapshot_id
        FROM stg_abnb_listings ORDER BY split_part(snapshot_id,'__',1), listing_id, snapshot_id DESC)
    SELECT c.tp, c.listing_id, c.snapshot_id,
           COALESCE(jsonb_path_query_first(s.payload, '$.pdpBookIt.data.node.pdpPresentation.bookIt.structuredDisplayPrice.primaryLine ? (@.type() == "object")'),
                    jsonb_path_query_first(s.payload, '$.pdpSections.data.presentation.stayProductDetailPage.sections.sections[*].section.structuredDisplayPrice.primaryLine')) dong,
           jsonb_path_query_first(s.payload, '$.pdpSections.data.presentation.stayProductDetailPage.sections.sections[*].section.structuredDisplayPrice.explanationData.priceDetails[*].items[*].description ? (@ like_regex "[0-9]+ đêm x ")') #>> '{}' don_gia,
           s.payload ? 'pdpBookIt' co_dat_phong
      FROM cuoi c JOIN stg_abnb_listings s USING (listing_id, snapshot_id)`);
  const so = (s) => { const d = String(s ?? "").replace(/[^\d]/g, ""); return d ? Number(d) : null; };
  const nhan = new Map();
  for (const r of tho) {
    const d = r.dong; const gia = d ? so(d.discountedPrice ?? d.price) : null;
    const m = String(d?.qualifier ?? "").match(/cho\s+(\d+)\s+đêm/);
    const dg = String(r.don_gia ?? "").match(/(\d+)\s*đêm x\s*([\d.]+)/);
    const truoc = dg ? Math.max(Number(dg[1]) * so(dg[2]), so(d?.originalPrice) ?? 0) : null;
    const hinh = gia === null ? "không có ô giá" : [d.discountedPrice ? "ô giá sau giảm" : "một ô giá", !dg ? "không đơn giá" : Math.abs(Number(dg[1]) * so(dg[2]) - gia) <= Number(dg[1]) ? "bằng đơn giá × đêm" : "thấp hơn đơn giá × đêm", dg && m && dg[1] !== m[1] ? "LỆCH SỐ ĐÊM" : "", /₫/.test(String(d.discountedPrice ?? d.price)) ? "" : "KHÔNG CÓ ₫"].filter(Boolean).join(" · ");
    nhan.set("abnb_" + r.listing_id, { tp: r.tp, gia, truoc, hinh, dat_phong: r.co_dat_phong, n: gia === null ? null : m ? Number(m[1]) : 0 });
  }
  const can = await q(`
    SELECT l.id, l.price_listed::float8 gia, COALESCE(p.id, a.id) tt, a.id phuong
      FROM listings l JOIN areas a ON a.id = l.area_id LEFT JOIN areas p ON p.id = a.parent_id AND p.region_type = 'market'
     WHERE l.id LIKE 'abnb_%'`);
  const bang = {}, hinh = {};
  const ids = [], n = [], gocDem = [];
  for (const r of can) {
    const x = nhan.get(r.id); const b = (bang[r.tt] ??= { can: 0, co_gia: 0, tong_2_dem: 0, mot_dem: 0, khac: 0, co_gia_khong_nhan: 0, lech_ban_tho: 0 });
    b.can++;
    if (x?.hinh) { const k = x.hinh + (x.n ? ` · cho ${x.n} đêm` : x.gia === null ? "" : " · KHÔNG NHÃN"); hinh[k] = (hinh[k] ?? 0) + 1; }
    if (x?.dat_phong) b.co_khoi_dat_phong = (b.co_khoi_dat_phong ?? 0) + 1;
    if (r.gia === null) continue;
    b.co_gia++;
    if (!x || x.n === null || x.n === 0) b.co_gia_khong_nhan++;
    else if (x.n === 2) b.tong_2_dem++; else if (x.n === 1) b.mot_dem++; else b.khac++;
    if (x?.gia !== r.gia) b.lech_ban_tho++;
    ids.push(r.id); n.push(x?.n || 1); gocDem.push(Math.round((x?.truoc ?? r.gia) / (x?.n || 1)));
  }
  kq.can = bang; kq.hinh_gia = hinh;
  // giá đêm trong bảng nights so với giá niêm yết của căn
  kq.gia_dem = await q(`
    SELECT COALESCE(p.id, a.id) tt, count(*)::int dem, count(*) FILTER (WHERE n.price IS NULL)::int trong,
           count(*) FILTER (WHERE n.price = l.price_listed)::int bang_niem_yet,
           count(*) FILTER (WHERE n.price IS NOT NULL AND l.price_listed IS NOT NULL AND n.price <> l.price_listed)::int khac_niem_yet,
           count(DISTINCT l.id) FILTER (WHERE n.price IS NOT NULL AND l.price_listed IS NOT NULL AND n.price <> l.price_listed)::int can_khac,
           count(*) FILTER (WHERE n.price IS NOT NULL AND l.price_listed IS NULL)::int co_gia_can_trong
      FROM nights n JOIN listings l ON l.id = n.listing_id JOIN areas a ON a.id = l.area_id
      LEFT JOIN areas p ON p.id = a.parent_id AND p.region_type = 'market'
     WHERE l.id LIKE 'abnb_%' GROUP BY 1 ORDER BY 1`);
  // hiện nay so với «chia số đêm»: đúng công thức 300 và 410, giá đêm mới = giá niêm yết mới của căn
  const tinh = await q(`
    WITH he AS (SELECT * FROM unnest($1::text[], $2::int[], $3::numeric[]) t(id, n, truoc_giam)),
    d AS (
      SELECT l.id, COALESCE(p.id, a.id) tt, a.id phuong, l.price_listed gia, round(l.price_listed / he.n) gia_moi, he.truoc_giam,
             count(*) dem, count(*) FILTER (WHERE NOT n.available) dat,
             COALESCE(sum(COALESCE(n.price, l.price_listed)) FILTER (WHERE NOT n.available), 0) dt
        FROM nights n JOIN listings l ON l.id = n.listing_id JOIN he ON he.id = l.id JOIN areas a ON a.id = l.area_id
        LEFT JOIN areas p ON p.id = a.parent_id AND p.region_type = 'market'
       WHERE l.price_listed IS NOT NULL GROUP BY 1,2,3,4,5,6)
    SELECT tt, count(*)::int can_vao_mau, sum(dat)::int dem_dat,
           round(sum(dt)/NULLIF(sum(dat),0))::float8 adr_nay, round(sum(gia_moi*dat)/NULLIF(sum(dat),0))::float8 adr_moi, round(sum(truoc_giam*dat)/NULLIF(sum(dat),0))::float8 adr_moi_truoc_giam, count(*) FILTER (WHERE truoc_giam > gia_moi)::int can_co_giam,
           sum(dem) FILTER (WHERE gia_moi <> gia)::int dem_doi_gia,
           round(sum(dt)/NULLIF(sum(dem),0))::float8 revpar_nay, round(sum(gia_moi*dat)/NULLIF(sum(dem),0))::float8 revpar_moi,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY gia)::float8 gia_tv_nay, percentile_cont(0.5) WITHIN GROUP (ORDER BY gia_moi)::float8 gia_tv_moi,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY dt)::float8 dt_tv_nay, percentile_cont(0.5) WITHIN GROUP (ORDER BY gia_moi*dat)::float8 dt_tv_moi
      FROM d GROUP BY tt ORDER BY tt`, [ids, n, gocDem]);
  kq.so_truoc_sau = tinh;
  // số đang phục vụ trên màn (bảng precompute) để đối chiếu công thức
  kq.dang_hien = await q(`SELECT area_id, round(sum(revenue)/NULLIF(sum(booked_nights),0))::float8 adr, round(sum(revenue)/NULLIF(sum(booked_nights)+sum(available_nights),0))::float8 revpar
      FROM market_metrics WHERE area_id IN ('vn-hanoi','vn-hcmc','vn-hai-phong') GROUP BY 1 ORDER BY 1`);
  kq.dang_hien_can = await q(`SELECT COALESCE(p.id,a.id) tt, count(*)::int can, percentile_cont(0.5) WITHIN GROUP (ORDER BY s.revenue)::float8 dt_tv
      FROM listing_stats s JOIN listings l ON l.id = s.listing_id JOIN areas a ON a.id = l.area_id LEFT JOIN areas p ON p.id = a.parent_id AND p.region_type='market'
     WHERE l.id LIKE 'abnb_%' GROUP BY 1 ORDER BY 1`);
  // căn không phải S01 (bộ dữ liệu Bangkok): phải không đổi
  kq.ngoai_s01 = await q(`SELECT split_part(l.id,'_',1) dau, count(*)::int can, sum(l.price_listed)::text tong FROM listings l WHERE l.id NOT LIKE 'abnb_%' GROUP BY 1 ORDER BY 2 DESC LIMIT 5`);
  kq.cot_dem_s01 = (await q(`SELECT string_agg(column_name, ',' ORDER BY ordinal_position) c FROM information_schema.columns WHERE table_name='stg_abnb_nights'`))[0].c;
  if (process.argv.includes("--kiem-truoc") || process.argv.includes("--kiem-sau")) kq.kiem = await kiemGia();
  await c.query("COMMIT");
} finally { await c.end(); }
/**
 * Giá mong đợi tính bằng SQL riêng: bản thu cuối của căn theo thứ tự lệnh áp (hanoi thắng hcmc thắng vn), ô giá đầu tiên có ₫ và
 * nhãn «N đêm» (khối đặt phòng trước, rồi từng section), giá = round(tổng / N). Không gọi lib/s01-gia.mjs.
 */
async function kiemGia() {
  const theo = await q(`
    WITH cuoi AS (
      SELECT DISTINCT ON (listing_id) listing_id, split_part(snapshot_id, '__', 1) tp, payload
        FROM stg_abnb_listings WHERE split_part(snapshot_id, '__', 1) IN ('hanoi', 'hcmc', 'vn')
       ORDER BY listing_id, CASE split_part(snapshot_id, '__', 1) WHEN 'hanoi' THEN 1 WHEN 'hcmc' THEN 2 ELSE 3 END, snapshot_id DESC),
    o AS (
      SELECT c.listing_id, 0::bigint ord, c.payload #> '{pdpBookIt,data,node,pdpPresentation,bookIt,structuredDisplayPrice,primaryLine}' line FROM cuoi c
      UNION ALL
      SELECT c.listing_id, e.i, e.s #> '{section,structuredDisplayPrice,primaryLine}'
        FROM cuoi c, jsonb_array_elements(CASE WHEN jsonb_typeof(c.payload #> '{pdpSections,data,presentation,stayProductDetailPage,sections,sections}') = 'array'
             THEN c.payload #> '{pdpSections,data,presentation,stayProductDetailPage,sections,sections}' ELSE '[]'::jsonb END) WITH ORDINALITY e(s, i)),
    t AS (
      SELECT listing_id, ord, COALESCE(line->>'discountedPrice', line->>'price', line->>'priceString') tien,
             (regexp_match(translate(COALESCE(line->>'qualifier', ''), E'\u00a0', ' '), '([0-9]+) *đêm', 'i'))[1]::int n
        FROM o WHERE jsonb_typeof(line) = 'object'),
    hop AS (
      SELECT DISTINCT ON (listing_id) listing_id, regexp_replace(tien, '[^0-9]', '', 'g')::numeric tong, n
        FROM t WHERE tien LIKE '%₫%' AND regexp_replace(tien, '[^0-9]', '', 'g') ~ '[1-9]' AND n >= 1
       ORDER BY listing_id, ord)
    SELECT COALESCE(p.id, a.id) tt, c.tp, count(*)::int can,
           count(h.listing_id)::int doc_duoc, count(l.price_listed)::int co_gia,
           count(*) FILTER (WHERE l.price_listed IS DISTINCT FROM round(h.tong / h.n))::int lech,
           count(*) FILTER (WHERE h.n > 1 AND l.price_listed = h.tong)::int con_tong_ky,
           count(*) FILTER (WHERE h.listing_id IS NULL AND l.price_listed IS NOT NULL)::int co_gia_ban_tho_khong,
           count(*) FILTER (WHERE h.n = 2)::int hai_dem,
           count(*) FILTER (WHERE NOT (c.payload ? 'pdpSections'))::int khong_pdp
      FROM listings l JOIN cuoi c ON 'abnb_' || c.listing_id = l.id LEFT JOIN hop h ON h.listing_id = c.listing_id
      JOIN areas a ON a.id = l.area_id LEFT JOIN areas p ON p.id = a.parent_id AND p.region_type = 'market'
     GROUP BY 1, 2 ORDER BY 1, 2`);
  const [khongBanTho] = await q(`SELECT count(*)::int n FROM listings l WHERE l.id LIKE 'abnb\\_%'
      AND NOT EXISTS (SELECT 1 FROM stg_abnb_listings s WHERE 'abnb_' || s.listing_id = l.id AND split_part(s.snapshot_id, '__', 1) IN ('hanoi', 'hcmc', 'vn'))`);
  const [dem] = await q(`SELECT count(*) FILTER (WHERE n.price IS DISTINCT FROM l.price_listed)::int khac_gia_can, count(*)::int dem
      FROM nights n JOIN listing_records l ON l.id = n.listing_id WHERE l.id LIKE 'abnb\\_%'`);
  const tong = (k) => theo.reduce((s, r) => s + r[k], 0);
  return { theo, khong_ban_tho: khongBanTho.n, dem, con_tong_ky: tong("con_tong_ky"), lech: tong("lech"), co_gia: tong("co_gia"), doc_duoc: tong("doc_duoc") };
}

const loi = [];
if (process.argv.includes("--kiem-truoc")) {
  if (!(kq.kiem.con_tong_ky > 0)) loi.push(`KHONG CON TONG KY DE SUA: 0 căn mang tổng của kỳ — bản chép đã áp, hay sai DB`);
  console.error(`kiểm trước: ${kq.kiem.con_tong_ky} căn mang tổng của kỳ chưa chia (2 đêm trở lên)`);
}
if (process.argv.includes("--kiem-sau")) {
  const k = kq.kiem;
  if (k.con_tong_ky > 0) loi.push(`CON TONG KY: ${k.con_tong_ky} căn vẫn mang tổng của kỳ`);
  if (k.lech > 0) loi.push(`LECH BAN THO: ${k.lech} căn có giá khác giá tính từ bản thô (trống khi bản thô có giá cũng tính)`);
  if (k.co_gia !== k.doc_duoc) loi.push(`LECH BAN THO: ${k.co_gia} căn có giá nhưng ${k.doc_duoc} căn đọc được từ bản thô`);
  if (k.dem.khac_gia_can > 0) loi.push(`DEM KHAC GIA CAN: ${k.dem.khac_gia_can} đêm khác giá căn`);
  const i = process.argv.indexOf("--so-ap");
  if (i > 0) {
    const mong = soChayThu(process.argv[i + 1]);
    for (const tt of THI_TRUONG) {
      const r = kq.dang_hien.find((x) => x.area_id === tt);
      for (const chi of ["adr", "revpar"]) {
        if (r?.[chi] !== mong[chi][tt]) loi.push(`LECH SO CHAY THU: ${chi} ${tt} = ${r?.[chi]}, ap.md mục 2 ghi ${mong[chi][tt]}`);
      }
    }
  }
  console.error(`kiểm sau: ${k.co_gia} căn có giá · ${k.doc_duoc} đọc được từ bản thô · lệch ${k.lech} · còn tổng của kỳ ${k.con_tong_ky} · đêm khác giá căn ${k.dem.khac_gia_can}/${k.dem.dem} · căn không có bản thô ${k.khong_ban_tho}`);
}
for (const x of loi) console.error(x);
if (loi.length) process.exitCode = 1;

const i = process.argv.indexOf("--json");
if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(kq, null, 1) + "\n");
console.log(JSON.stringify(kq, null, 1));
