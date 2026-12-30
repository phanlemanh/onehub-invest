// GT22 — đếm cho Cổng Phạm vi, chỉ trên DB dùng một lần (oneinvest_suite_*, db/db-thu.sh --chay): nạp 085 + luật nháp «chỉ S03, trừ
// quãng kênh đứt», chạy lệnh trạng thái chào thật, chấm hạng trước và sau khi bỏ tin ngừng rao, in số đếm. DB thử xoá sau lượt.
//   node do.mjs           in số đếm, một dòng JSON mỗi mục
//   node do.mjs --mau     in thêm 20 tin mẫu, chữ đã che SĐT, URL, tên nguồn (chỉ xem ở máy, không commit)
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const DAY = path.dirname(fileURLToPath(import.meta.url)), GOC = path.resolve(DAY, "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const { xepHangGia } = await import(path.join(GOC, "pipeline/xep-hang-gia.mjs"));
const url = new URL(process.env.DATABASE_URL ?? "postgres://khong/khong");
if (!/^\/oneinvest_suite_/.test(url.pathname)) { console.error("do: chỉ chạy trên DB oneinvest_suite_*"); process.exit(2); }

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const in1 = (ten, v) => console.log(`GT22 ${ten} ${JSON.stringify(v)}`);
const SONG = "source = 'S03' AND retired_at IS NULL";

in1("moc", (await q(`SELECT max(posted_at) AS bai_moi_nhat, count(*)::int AS bai, min(posted_at) AS bai_dau FROM stg_zalo_posts WHERE coalesce(agent_id,'') <> 'apify-facebook'`))[0]);
in1("trang_thai_truoc", await q(`SELECT source, offer_status, count(*)::int AS n FROM sale_offer_records WHERE retired_at IS NULL GROUP BY 1, 2 ORDER BY 1, 2`));

await c.query(readFileSync(path.join(GOC, "db/migrations/085_ngung_rao_khong_thay_lai.sql"), "utf8"));
await c.query("CREATE TABLE gt22_dut (tu timestamptz, den timestamptz)");
await c.query(readFileSync(path.join(DAY, "luat-nhap.sql"), "utf8"));
for (const gio of [3, 6, 12]) {
  await c.query("SELECT set_config('gt22.gio', $1, false)", [String(gio)]);
  in1(`dut_tu_${gio}_gio`, (await q(`SELECT count(*)::int AS quang, round((extract(epoch FROM sum(den - tu)) / 3600)::numeric, 1) AS tong_gio FROM s03_quang_dut()`))[0]);
}
await c.query("SELECT set_config('gt22.gio', '6', false)");
in1("dut_tung_quang", await q(`SELECT to_char(tu AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') AS tu, round((extract(epoch FROM den - tu) / 3600)::numeric, 1) AS gio FROM s03_quang_dut() ORDER BY s03_quang_dut.tu`));
await c.query("INSERT INTO gt22_dut SELECT * FROM s03_quang_dut()");

// Quãng im của từng tin theo mốc nhóm (085), có và không trừ kênh đứt.
await c.query(`CREATE TABLE gt22_im AS
  WITH nhom AS (SELECT group_name, max(posted_at) AS m FROM stg_zalo_posts WHERE group_name IS NOT NULL GROUP BY 1)
  SELECT r.offer_id, r.kind, r.last_seen, r.price_vnd, x.m AS moc,
         extract(epoch FROM x.m - r.last_seen) / 86400 AS im, extract(epoch FROM x.m - r.last_seen - s03_dut_trong(r.last_seen, x.m)) / 86400 AS im_tru
    FROM sale_offer_records r
    CROSS JOIN LATERAL (SELECT max(n.m) AS m FROM stg_zalo_posts p JOIN nhom n ON n.group_name = p.group_name WHERE p.post_id = ANY (r.post_ids)) x
   WHERE ${SONG}`);
in1("phan_bo_im", await q(`SELECT CASE WHEN im_tru <= 7 THEN 'a 0-7' WHEN im_tru <= 14 THEN 'b 8-14' WHEN im_tru <= 21 THEN 'c 15-21' WHEN im_tru <= 30 THEN 'd 22-30' WHEN im_tru <= 45 THEN 'e 31-45' WHEN im_tru IS NULL THEN 'z khong moc' ELSE 'f tren 45' END AS o,
    count(*)::int AS n, count(*) FILTER (WHERE kind = 'sale')::int AS ban, count(*) FILTER (WHERE kind = 'rent_lt')::int AS thue FROM gt22_im GROUP BY 1 ORDER BY 1`));
in1("theo_n", (await q(`SELECT count(*)::int AS song, ${[14, 21, 30, 45].flatMap((n) => [`count(*) FILTER (WHERE im > ${n})::int AS qua_${n}`, `count(*) FILTER (WHERE im_tru > ${n})::int AS qua_${n}_tru_dut`]).join(", ")} FROM gt22_im`))[0]);
in1("nhom_da_im", (await q(`SELECT count(*) FILTER (WHERE moc < (SELECT max(posted_at) FROM stg_zalo_posts) - interval '21 days')::int AS tin_o_nhom_im_qua_21_ngay FROM gt22_im`))[0]);

// Im rồi có đăng lại không: quãng giữa hai bài liền nhau của cùng một tin, cộng quãng đang im.
in1("quay_lai", (await q(`WITH b AS (
    SELECT r.offer_id, p.posted_at, lead(p.posted_at) OVER (PARTITION BY r.offer_id ORDER BY p.posted_at) AS sau
      FROM sale_offer_records r JOIN stg_zalo_posts p ON p.post_id = ANY (r.post_ids) WHERE r.source = 'S03' AND r.retired_at IS NULL)
  SELECT ${[14, 21, 30].flatMap((n) => [`count(*) FILTER (WHERE sau - posted_at - s03_dut_trong(posted_at, sau) > interval '${n} days')::int AS tro_lai_sau_${n}`]).join(", ")},
         count(DISTINCT offer_id)::int AS tin FROM b`))[0]);
// Mẫu số: tin từng im quá 21 ngày (đã trừ kênh đứt), gồm quãng giữa hai bài và quãng đang im. «du_theo_doi»: quãng im bắt đầu từ 42 ngày trở lên
// trước mốc của nhóm, để quãng nào cũng có ít nhất 21 ngày sau ngưỡng mà đăng lại.
in1("mau_so_quay_lai", (await q(`WITH b AS (
    SELECT r.offer_id, p.posted_at, lead(p.posted_at) OVER (PARTITION BY r.offer_id ORDER BY p.posted_at) AS sau
      FROM sale_offer_records r JOIN stg_zalo_posts p ON p.post_id = ANY (r.post_ids) WHERE r.source = 'S03' AND r.retired_at IS NULL),
  k AS (SELECT b.offer_id, b.posted_at, b.sau, i.moc,
      extract(epoch FROM coalesce(b.sau, i.moc) - b.posted_at - s03_dut_trong(b.posted_at, coalesce(b.sau, i.moc))) / 86400 AS im FROM b JOIN gt22_im i USING (offer_id))
  SELECT count(*) FILTER (WHERE im > 21)::int AS lan_im, count(*) FILTER (WHERE im > 21 AND sau IS NOT NULL)::int AS lan_dang_lai,
         count(DISTINCT offer_id) FILTER (WHERE im > 21)::int AS tin_tung_im, count(DISTINCT offer_id) FILTER (WHERE im > 21 AND sau IS NOT NULL)::int AS tin_dang_lai,
         count(*) FILTER (WHERE im > 21 AND posted_at <= moc - interval '42 days')::int AS lan_im_du_theo_doi,
         count(*) FILTER (WHERE im > 21 AND sau IS NOT NULL AND posted_at <= moc - interval '42 days')::int AS lan_dang_lai_du_theo_doi FROM k`))[0]);
in1("quang_vang_3_ngay_cuoi", await q(`WITH b AS (SELECT posted_at, lead(posted_at) OVER (ORDER BY posted_at) AS sau FROM stg_zalo_posts WHERE posted_at > (SELECT max(posted_at) FROM stg_zalo_posts) - interval '3 days')
  SELECT to_char(posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') AS tu, round(extract(epoch FROM sau - posted_at) / 60, 1) AS phut FROM b WHERE sau - posted_at > interval '10 minutes' ORDER BY sau - posted_at DESC LIMIT 12`));
if (process.argv.includes("--chi-quay-lai")) { await c.end(); process.exit(0); }

// Nhóm có bị đứt riêng không (kênh sống mà một nhóm mất bài lâu rồi có lại).
in1("nhom_dut_rieng", (await q(`WITH g AS (SELECT group_name, posted_at - lag(posted_at) OVER (PARTITION BY group_name ORDER BY posted_at) AS ho, lag(posted_at) OVER (PARTITION BY group_name ORDER BY posted_at) AS truoc, posted_at
      FROM stg_zalo_posts WHERE group_name IS NOT NULL AND coalesce(agent_id,'') <> 'apify-facebook'), d AS (SELECT group_name, count(*) AS bai FROM stg_zalo_posts GROUP BY 1)
  SELECT count(DISTINCT group_name)::int AS nhom, count(DISTINCT group_name) FILTER (WHERE ho - s03_dut_trong(truoc, posted_at) > interval '7 days')::int AS nhom_ho_qua_7_ngay,
         count(DISTINCT g.group_name) FILTER (WHERE ho - s03_dut_trong(truoc, posted_at) > interval '7 days' AND d.bai >= 300)::int AS trong_do_nhom_dong FROM g JOIN d USING (group_name)`))[0]);

const chup = async (ten) => {
  const v = {};
  v.nhan = await q(`SELECT CASE WHEN o.source = 'S03' THEN 'S03' ELSE 'khac' END AS nguon, h.kind, count(*)::int AS tin,
      count(*) FILTER (WHERE o.last_seen >= (SELECT max(posted_at) FROM stg_zalo_posts) - interval '45 days')::int AS trong_45_ngay,
      count(*) FILTER (WHERE h.can_xac_minh)::int AS can_xac_minh
    FROM offer_price_rank h JOIN public.sale_offers o USING (offer_id) WHERE h.nhan IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 2`);
  // Đúng bộ lọc của danh sách Căn giá tốt (app/src/lib/deals.ts tinNheSql): 45 ngày, dưới trung vị 5–50%, gồm tin giá tốt suy ra (chỉ máy thu).
  v.tren_trang = await q(`WITH x AS (SELECT offer_id, kind, duoi_trung_vi_pct AS d, false AS suy_ra FROM offer_price_rank WHERE nhan IS NOT NULL
      UNION ALL SELECT offer_id, kind, duoi_trung_vi_pct, true FROM offer_inferred_price_range WHERE nhan = 'gia-tot-suy-ra')
    SELECT CASE WHEN o.source = 'S03' THEN 'S03' ELSE 'khac' END AS nguon, x.kind, x.suy_ra, count(*)::int AS tin FROM x JOIN public.sale_offers o USING (offer_id)
     WHERE x.d BETWEEN 5 AND 50 AND o.last_seen >= (SELECT max(posted_at) FROM stg_zalo_posts) - interval '45 days' GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
  v.cham = await q(`SELECT cap, kind, count(*) FILTER (WHERE hang_pct IS NOT NULL)::int AS co_hang, count(DISTINCT nut || kind || property_type || coalesce(pn_nhom::text, '')) FILTER (WHERE n >= 10)::int AS nhom_du_10 FROM offer_price_rank WHERE cap IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 2`);
  v.nhan_toa = await q(`SELECT kind, count(*)::int AS tin FROM offer_price_rank_toa WHERE nhan IS NOT NULL GROUP BY 1 ORDER BY 1`);
  v.dong_toa = (await q(`SELECT count(*)::int AS n FROM offer_price_rank_toa`))[0].n; // chặn xoá quá nửa của đồng bộ cloud (HT85)
  v.dong_hang = (await q(`SELECT count(*)::int AS n FROM offer_price_rank`))[0].n;
  v.dai_m2 = (await q(`SELECT count(*)::int AS n FROM project_area_band`))[0].n;
  v.khoang_suy_ra = (await q(`SELECT count(*)::int AS n FROM offer_inferred_price_range`))[0].n;
  v.toa = (await q(`SELECT count(*)::int AS toa, coalesce(sum(active_listing_count), 0)::int AS tin FROM v_chieu_listing_counts`))[0]; // view tính của 175, 190; bảng registry_building_listing_counts là bản chép, chỉ mới sau lượt đồng bộ
  in1(`hang_${ten}`, v);
};
const lang = () => {};
await xepHangGia(c, { runId: "gt22-truoc", log: lang });
await c.query("CREATE TABLE gt22_truoc AS SELECT offer_id, nhan, cap, nut, trung_vi, duoi_trung_vi_pct FROM offer_price_rank");
await chup("truoc");

// Ghi luật nháp qua đúng lệnh thật: bản 085, chỉ thêm quãng đứt vào điều kiện.
const than085 = (await q(`SELECT pg_get_functiondef('bang_chung_khong_thay_lai(text[])'::regprocedure) AS d`))[0].d;
const moc = "x.moc > x.lan + make_interval(days => r.n)";
if (than085.split(moc).length !== 2) throw new Error("085 lệch chữ mốc");
await c.query(than085.replace(moc, `${moc} + s03_dut_trong(x.lan, x.moc)`));
// Từng bước của pipeline/trang-thai-chao.mjs, đo giờ riêng. Không gọi chay(): câu đếm cuối của nó chạy quá 5 phút ngay sau lượt ghi đầu
// (đo 30/12 trên M5), vì thống kê bảng phát biểu chưa có luật. Câu ấy đo riêng ở dưới, trước và sau ANALYZE, trần 60 giây.
const do1 = async (ten, s) => { const t = Date.now(); const r = await q(s); return { [ten]: { giay: (Date.now() - t) / 1000, kq: Object.values(r[0] ?? {})[0] ?? null } }; };
const luot = async () => {
  await c.query("BEGIN");
  const k = { ...(await do1("bang_chung_nguon", "SELECT ghi_bang_chung_chao(NULL)")), ...(await do1("luat", "SELECT ghi_khong_thay_lai(NULL)")),
    ...(await do1("phan_xu", "SELECT resolve_offer_status(NULL)::text")) };
  await c.query("COMMIT");
  return k;
};
const CAU_DEM = `SELECT count(DISTINCT r.offer_id)::int AS n FROM field_assertions fa JOIN sale_offer_records r ON fa.rule_id = 'khong-thay-lai:' || r.offer_id
  WHERE fa.field = 'offer_status' AND fa.retracted_at IS NULL AND fa.rule_id LIKE 'khong-thay-lai:%' AND r.retired_at IS NULL AND r.offer_status = 'withdrawn'`;
const demCoTran = async () => {
  await c.query("SET statement_timeout = '60s'");
  try { return await do1("dem", CAU_DEM); } catch (e) { return { dem: { giay: 60, kq: String(e.message).slice(0, 60) } }; } finally { await c.query("RESET statement_timeout"); }
};
in1("luot_1", await luot());
in1("dem_truoc_analyze", await demCoTran());
await c.query("ANALYZE field_assertions");
await c.query("ANALYZE sale_offer_records");
in1("dem_sau_analyze", await demCoTran());
in1("luot_2", await luot());
in1("trang_thai_sau", await q(`SELECT source, offer_status, count(*)::int AS n FROM sale_offer_records WHERE retired_at IS NULL GROUP BY 1, 2 ORDER BY 1, 2`));

// Mô phỏng đúng chỗ sẽ sửa: tin ngừng rao nhận ly_do 'ngung-rao' trong 422, 424 nên không bỏ phiếu, không có hạng; 425 bỏ nó. 421 giữ
// nguyên vì diện tích là của căn, không phụ thuộc còn rao hay không.
await c.query("CREATE TABLE gt22_ngung AS SELECT offer_id FROM sale_offers WHERE source = 'S03' AND offer_status = 'withdrawn'");
await c.query("ALTER TABLE gt22_ngung ADD PRIMARY KEY (offer_id)");
await c.query("ANALYZE gt22_ngung");
const thay = (tep, cu, moi) => {
  const s = readFileSync(path.join(GOC, "pipeline/sql", tep), "utf8");
  if (s.split(cu).length !== 2) throw new Error(`${tep}: không thấy đúng một chỗ «${cu}»`);
  return s.replace(cu, moi);
};
const CU = "WHEN t.property_type IS NULL OR t.property_type = 'unknown' THEN 'chua-ro-loai'";
const MOI = `WHEN t.offer_id IN (SELECT offer_id FROM gt22_ngung) THEN 'ngung-rao'\n           ${CU}`;
await xepHangGia(c, { runId: "gt22-sau", log: lang, sql: thay("422_price_rank_du_an.sql", CU, MOI), sql424: thay("424_offer-price-rank-toa.sql", CU, MOI),
  sql425: thay("425_khoang_gia_suy_ra.sql", "NOT IN ('chua-ro-loai', 'thieu-phuong')", "NOT IN ('chua-ro-loai', 'thieu-phuong', 'ngung-rao')") });
await chup("sau");
in1("nhan_doi", await q(`SELECT CASE WHEN o.source = 'S03' THEN 'S03' ELSE 'khac' END AS nguon, o.kind,
    count(*) FILTER (WHERE t.nhan IS NOT NULL AND o.offer_status = 'withdrawn')::int AS mat_vi_ngung_rao,
    count(*) FILTER (WHERE t.nhan IS NOT NULL AND h.nhan IS NULL AND o.offer_status <> 'withdrawn')::int AS mat_vi_nhom_doi,
    count(*) FILTER (WHERE t.nhan IS NULL AND h.nhan IS NOT NULL)::int AS moi_co_nhan
  FROM public.sale_offers o LEFT JOIN gt22_truoc t USING (offer_id) LEFT JOIN offer_price_rank h USING (offer_id) GROUP BY 1, 2 ORDER BY 1, 2`));
// Đúng điều kiện VISIBLE và chế độ «Chỉ căn giá tốt» của Invest (app/src/lib/offers-public.ts), S03 và nguồn khác; hang_truoc là bảng hạng trước khi áp.
const VIS = `o.kind IN ('sale','rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND o.area_id IS NOT NULL
  AND (o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))
  AND (o.kind <> 'sale' OR o.price_vnd >= 500000000) AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
  AND o.last_seen >= (SELECT max(posted_at) FROM stg_zalo_posts) - interval '30 days'`;
in1("hien_tren_invest", await q(`SELECT CASE WHEN o.source = 'S03' THEN 'S03' ELSE 'khac' END AS nguon, o.kind, count(*)::int AS truoc,
    count(*) FILTER (WHERE o.offer_status <> 'withdrawn')::int AS sau,
    count(*) FILTER (WHERE t.cap = 'du_an' AND t.nhan = 'gia-tot' AND t.duoi_trung_vi_pct <= 50)::int AS gia_tot_truoc,
    count(*) FILTER (WHERE h.cap = 'du_an' AND h.nhan = 'gia-tot' AND h.duoi_trung_vi_pct <= 50)::int AS gia_tot_sau
  FROM public.sale_offers o LEFT JOIN gt22_truoc t USING (offer_id) LEFT JOIN offer_price_rank h USING (offer_id) WHERE ${VIS} GROUP BY 1, 2 ORDER BY 1, 2`));
// Tin ngừng rao có ngày thấy cuối khác ngày bài mới nhất của chính nó không (phiên audit thấy số tồn nhảy 2.993 tin ngày 26/12).
in1("ngay_thay_cuoi", (await q(`SELECT count(*)::int AS tin, count(*) FILTER (WHERE p.moi IS NULL)::int AS khong_thay_bai,
    count(*) FILTER (WHERE p.moi > o.last_seen + interval '1 minute')::int AS bai_moi_hon, count(*) FILTER (WHERE p.moi < o.last_seen - interval '1 minute')::int AS bai_cu_hon
  FROM public.sale_offers o LEFT JOIN LATERAL (SELECT max(z.posted_at) AS moi FROM stg_zalo_posts z WHERE z.post_id = ANY (o.post_ids)) p ON true
 WHERE o.source = 'S03' AND o.offer_status = 'withdrawn'`))[0]);
in1("du_an_con_0_tin_tren_invest", (await q(`WITH m AS (SELECT max(posted_at) AS t FROM stg_zalo_posts), x AS (
    SELECT p.project_node_id AS pj, count(*) AS truoc, count(*) FILTER (WHERE o.offer_status <> 'withdrawn') AS sau
      FROM public.sale_offers o JOIN offer_project p USING (offer_id), m
     WHERE p.status = 'mot_du_an' AND o.last_seen >= m.t - interval '30 days' AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL GROUP BY 1)
  SELECT count(*)::int AS du_an, count(*) FILTER (WHERE sau = 0)::int AS con_0 FROM x`))[0]);
in1("moi_gioi", (await q(`WITH t AS (SELECT seller_phone_hash AS h, bool_or(offer_status = 'withdrawn') AS co, bool_or(offer_status = 'active') AS con FROM public.sale_offers WHERE source = 'S03' AND seller_phone_hash IS NOT NULL GROUP BY 1)
  SELECT count(*)::int AS nguoi_co_so, count(*) FILTER (WHERE co AND NOT con)::int AS het_tin_dang_chao FROM t`))[0]);
in1("du_an", (await q(`SELECT count(DISTINCT p.project_node_id) FILTER (WHERE true)::int AS du_an_co_tin_s03, count(DISTINCT p.project_node_id) FILTER (WHERE o.offer_status <> 'withdrawn')::int AS con_tin_dang_rao
  FROM public.sale_offers o JOIN offer_project p USING (offer_id) WHERE o.source = 'S03' AND p.status = 'mot_du_an'`))[0]);

if (process.argv.includes("--mau")) {
  const { cheChuThe } = await import(path.join(GOC, "pipeline/do-mot-can-nha.mjs"));
  const { docSourceNameEntries } = await import(path.join(GOC, "pipeline/lib/source-name-entries.mjs"));
  const e = await docSourceNameEntries(c);
  if (!e.length) throw new Error("sổ tên nguồn rỗng, không in mẫu");
  const mau = await q(`WITH u AS (SELECT o.offer_id, o.kind, o.price_vnd, o.area_m2, o.bedrooms, o.first_seen, o.last_seen, o.n_reposts, o.post_ids, i.im_tru, t.nhan IS NOT NULL AS gia_tot,
        row_number() OVER (PARTITION BY o.kind, t.nhan IS NOT NULL ORDER BY md5(o.offer_id || 'gt22')) AS k
      FROM public.sale_offers o JOIN gt22_im i USING (offer_id) LEFT JOIN gt22_truoc t USING (offer_id) WHERE o.source = 'S03' AND o.offer_status = 'withdrawn')
    SELECT u.*, (SELECT p.text FROM stg_zalo_posts p WHERE p.post_id = ANY (u.post_ids) ORDER BY p.posted_at DESC LIMIT 1) AS chu,
           (SELECT p.group_name FROM stg_zalo_posts p WHERE p.post_id = ANY (u.post_ids) ORDER BY p.posted_at DESC LIMIT 1) AS nhom
      FROM u WHERE k <= 5 ORDER BY gia_tot DESC, kind, k`);
  for (const m of mau) in1("mau", { ma: m.offer_id, loai: m.kind, gia_tot: m.gia_tot, gia: Number(m.price_vnd), m2: m.area_m2 && Number(m.area_m2), pn: m.bedrooms,
    dau: m.first_seen, cuoi: m.last_seen, so_lan: m.n_reposts, im_ngay: Math.round(m.im_tru * 10) / 10, nhom: cheChuThe(m.nhom, e), chu: cheChuThe(m.chu, e).slice(0, 420) });
}
// Cách lùi: S03 không còn N thì lượt kế tự rút mọi phát biểu của luật, tin về đang chào.
await c.query("CREATE OR REPLACE FUNCTION ngung_rao_sau_ngay(p_source text) RETURNS integer LANGUAGE sql IMMUTABLE AS $$ SELECT NULL::integer $$");
in1("lui", await luot());
in1("trang_thai_sau_lui", await q(`SELECT source, offer_status, count(*)::int AS n FROM sale_offer_records WHERE retired_at IS NULL GROUP BY 1, 2 ORDER BY 1, 2`));
await c.end();
