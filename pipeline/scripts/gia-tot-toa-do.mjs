// gia-tot-toa-do.mjs — hồ sơ gia-tot-cap-toa (CG11), AC-9: đo hạng cấp toà/phân khu trên DB thử chép từ DB máy thu
// (gia-tot-toa-db.sh do). Áp 147, chạy bước chấm thật hai lần, rồi đếm độc lập bằng SQL viết riêng (không dùng 424):
//   · lech = dòng cấp toà/phân khu có n hay trung vị khác nhóm dựng lại (thành viên đọc thẳng offer_building, v_toa_nut_vung,
//     asset_nodes; phiếu dựng lại từ sale_offers + property_offers);
//   · sai_khoa = dòng cấp toà mà nút khác toà của tin, dòng cấp phân khu mà nút không phải tổ tiên subzone của tin;
//   · nhan_nhom_duoi_10; lan_hai_khac; opr_doi (offer_price_rank khác lượt không có bước 424);
//   · ô 1 = tin S03 căn hộ đang rao có offer_building gan; ô 2 = building_ranked của CHÍNH câu 600 (chayLamTuoi);
//     ngoai_o1 = tin được đếm ở ô 2 mà không thuộc ô 1 (phải 0); o2_duoi_50 khi ô 2 < 50% ô 1.
// In bảng đếm cấp × kind × thước × ô và mẫu số; ghi .acceptance-runs/gia-tot-cap-toa/do-may-thu.md. DB phải là oneinvest_<…> (thoát 2).
// Đối chứng (thoát 0 khi đỏ đúng): --doi-chung-khoa «mọi tin một toà» → sai_khoa > 0; --doi-chung-phieu «mỗi tin một phiếu» → lech > 0.
// Dữ liệu thật không có căn S03 gắn toà nào nhiều tin (M5 02/12, F1: 0/5198 tin có property_offers), nên đối chứng phiếu CẤY một căn
// hai tin vào DB thử (hai tin gia-m2 cùng toà × loại × bán/thuê của nhóm đông nhất) trước khi chấm — không thì đột biến mù.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { SQL_424, xepHangGia } from "../xep-hang-gia.mjs";
import { execFileSync } from "node:child_process";

const MIG_147 = new URL("../../db/migrations/147_offer_price_rank_toa.sql", import.meta.url);
// Ô 2 đi qua CHÍNH bộ chạy làm tươi (lệnh của lượt đêm), không chạy 600 trần (luật DF6-AC-4).
const LAM_TUOI = [fileURLToPath(new URL("../refresh-data-flow.mjs", import.meta.url)), fileURLToPath(new URL("../sql/600_data_flow.sql", import.meta.url))];
const RA = new URL("../../.acceptance-runs/gia-tot-cap-toa/", import.meta.url);
const DOT_HONG = ["coalesce((SELECT 'p:' || min(po.property_id) FROM property_offers po WHERE po.offer_id = t.offer_id),\n                  'o:' || t.offer_id)",
  "'o:' || t.offer_id"];
const DOT_KHOA = ["SELECT b.offer_id, b.building_key,", "SELECT b.offer_id, (SELECT min(x.building_key) FROM buildings x) AS building_key,"];

/** Đếm độc lập: phân khu của tin bằng chuỗi tổ tiên đầy đủ (khác cách đi lên của 424), nhóm dựng lại theo khoá có trong bảng. */
export const SQL_DO = `
WITH RECURSIVE ob AS (
  SELECT b.offer_id, b.muc, b.building_key, CASE WHEN b.muc = 'toa' THEN v.region_node_id ELSE b.subzone_node_id END AS goc
    FROM offer_building b LEFT JOIN v_toa_nut_vung v ON v.building_key = b.building_key WHERE b.status = 'gan'
), cay AS (
  SELECT id AS goc, id AS anc, node_type, 0 AS d FROM asset_nodes
  UNION ALL
  SELECT c.goc, n.parent_id, p.node_type, c.d + 1 FROM cay c JOIN asset_nodes n ON n.id = c.anc JOIN asset_nodes p ON p.id = n.parent_id
   WHERE c.d < 16 AND c.node_type <> 'subzone'
), pk AS (
  SELECT DISTINCT ON (ob.offer_id) ob.offer_id, c.anc AS pk FROM ob JOIN cay c ON c.goc = ob.goc WHERE c.node_type = 'subzone' ORDER BY ob.offer_id, c.d
), tin AS (
  SELECT o.offer_id, o.kind, o.property_type, o.bedrooms, o.last_seen, o.price_perm2, o.price_vnd, ob.building_key AS bk, pk.pk::text AS pk,
         r.thuoc AS thuoc_tin,
         coalesce((SELECT 'p:' || min(po.property_id) FROM property_offers po WHERE po.offer_id = o.offer_id), 'o:' || o.offer_id) AS phieu
    FROM sale_offers o JOIN ob ON ob.offer_id = o.offer_id LEFT JOIN pk ON pk.offer_id = o.offer_id
    JOIN offer_price_rank_toa r ON r.offer_id = o.offer_id
), khoa AS (
  SELECT DISTINCT cap, thuoc, nut, property_type, kind, pn_nhom FROM offer_price_rank_toa WHERE cap IS NOT NULL
), tv AS (
  SELECT k.*, t.phieu, t.last_seen, t.offer_id, CASE k.thuoc WHEN 'gia-m2' THEN t.price_perm2::numeric ELSE t.price_vnd::numeric END AS v
    FROM khoa k JOIN tin t ON t.property_type = k.property_type AND (CASE k.cap WHEN 'toa' THEN t.bk ELSE t.pk END) = k.nut
   WHERE (k.thuoc = 'gia-m2' AND t.thuoc_tin = 'gia-m2' AND t.kind = k.kind AND (k.pn_nhom IS NULL OR t.bedrooms = k.pn_nhom))
      OR (k.thuoc = 'gia-thang-pn' AND t.kind = 'rent_lt' AND t.bedrooms = k.pn_nhom AND t.price_vnd BETWEEN 1000000 AND 500000000)
), phieu AS (
  SELECT DISTINCT ON (cap, thuoc, nut, property_type, kind, pn_nhom, phieu) * FROM tv
   ORDER BY cap, thuoc, nut, property_type, kind, pn_nhom, phieu, last_seen DESC NULLS LAST, offer_id
), st AS (
  SELECT cap, thuoc, nut, property_type, kind, pn_nhom, count(*)::int AS n, percentile_cont(0.5) WITHIN GROUP (ORDER BY v) AS tv
    FROM phieu GROUP BY 1, 2, 3, 4, 5, 6
)
SELECT
  (SELECT count(*) FROM offer_price_rank_toa r JOIN st ON st.cap = r.cap AND st.thuoc = r.thuoc AND st.nut = r.nut
      AND st.property_type = r.property_type AND st.kind = r.kind AND st.pn_nhom IS NOT DISTINCT FROM r.pn_nhom
    WHERE r.n IS DISTINCT FROM st.n OR abs(r.trung_vi - st.tv) > 0.5)::int
  + (SELECT count(*) FROM offer_price_rank_toa r WHERE r.cap IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM st WHERE st.cap = r.cap AND st.thuoc = r.thuoc AND st.nut = r.nut AND st.property_type = r.property_type
        AND st.kind = r.kind AND st.pn_nhom IS NOT DISTINCT FROM r.pn_nhom))::int AS lech,
  (SELECT count(*) FROM offer_price_rank_toa r JOIN ob ON ob.offer_id = r.offer_id LEFT JOIN pk ON pk.offer_id = r.offer_id
    WHERE (r.cap = 'toa' AND r.nut IS DISTINCT FROM ob.building_key) OR (r.cap = 'phan_khu' AND r.nut IS DISTINCT FROM pk.pk::text))::int AS sai_khoa,
  (SELECT count(*) FROM offer_price_rank_toa WHERE nhan IS NOT NULL AND n < 10)::int AS nhan_nhom_duoi_10`;

const BANG_DEM = `
SELECT coalesce(cap, '-') AS cap, kind, coalesce(thuoc, '-') AS thuoc,
       CASE WHEN nhan IS NOT NULL THEN 'nhan:' || nhan WHEN hang_pct IS NOT NULL THEN 'chi-so' ELSE 'lui:' || coalesce(ly_do, '-') END AS o,
       count(*)::int AS n
  FROM offer_price_rank_toa GROUP BY 1, 2, 3, 4 ORDER BY 1, 2, 3, 4`;
const ANH_TOA = `SELECT md5(coalesce(string_agg(row(offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, building_key,
  subzone_node_id, pn_nhom, pn_lui, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, ly_do, tang, tang_nguon)::text, '|' ORDER BY offer_id), '')) AS h
  FROM offer_price_rank_toa`;
const ANH_OPR = `SELECT md5(coalesce(string_agg(row(offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, pn_nhom, n, trung_vi,
  p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do)::text, '|' ORDER BY offer_id), '')) AS h FROM offer_price_rank`;
const O1 = `SELECT o.offer_id FROM sale_offers o JOIN offer_building b ON b.offer_id = o.offer_id
             WHERE o.source = 'S03' AND o.property_type = 'apartment' AND b.status = 'gan'`;

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("?")[0].split("/").pop();
  if (!/^oneinvest_[a-z0-9_]+$/.test(ten ?? "")) {
    console.error(`gia-tot-toa-do: chỉ chạy trên DB thử oneinvest_<…>, không phải «${ten}»`);
    return 2;
  }
  const hong = process.argv.includes("--doi-chung-phieu");
  const khoa = process.argv.includes("--doi-chung-khoa");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query(readFileSync(MIG_147, "utf8"));
    if (hong) {
      const { rows: cap } = await c.query(`
        WITH ung AS (
          SELECT o.offer_id, b.building_key, o.property_type, o.kind
            FROM sale_offers o JOIN offer_building b ON b.offer_id = o.offer_id AND b.status = 'gan' AND b.muc = 'toa'
           WHERE o.area_m2 > 0 AND o.price_perm2 > 0 AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
             AND NOT EXISTS (SELECT 1 FROM property_offers po WHERE po.offer_id = o.offer_id)
        ), nhom AS (
          SELECT building_key, property_type, kind FROM ung GROUP BY 1, 2, 3 HAVING count(*) >= 12 ORDER BY count(*) DESC, 1, 2, 3 LIMIT 1
        )
        SELECT u.offer_id FROM ung u JOIN nhom USING (building_key, property_type, kind) ORDER BY u.offer_id LIMIT 2`);
      if (cap.length !== 2) throw new Error("đối chứng phiếu: không tìm được hai tin cùng toà để cấy một căn hai tin");
      const { rows: [p] } = await c.query(`INSERT INTO properties DEFAULT VALUES RETURNING id`);
      for (const r of cap) await c.query(`INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)`, [p.id, r.offer_id]);
      console.log("đối chứng phiếu: cấy một căn hai tin cùng toà vào DB thử");
    }
    const dot = hong ? DOT_HONG : khoa ? DOT_KHOA : null;
    const sql424 = dot ? SQL_424.split(dot[0]).join(dot[1]) : SQL_424;
    if (dot && sql424 === SQL_424) throw new Error("đột biến rỗng — không thấy chuỗi cần thay trong 424");
    await xepHangGia(c, { log: () => {}, tenViewToa: "khong_co_view_nay" });
    const oprTruoc = (await c.query(ANH_OPR)).rows[0].h;
    const t0 = Date.now();
    await xepHangGia(c, { sql424, log: () => {} });
    const giay = (Date.now() - t0) / 1000;
    const anh1 = (await c.query(ANH_TOA)).rows[0].h;
    const oprSau = (await c.query(ANH_OPR)).rows[0].h;
    await xepHangGia(c, { sql424, log: () => {} });
    const anh2 = (await c.query(ANH_TOA)).rows[0].h;
    await c.query("SELECT set_config('enable_nestloop', 'off', false)");
    const d = (await c.query(SQL_DO)).rows[0];
    const bang = (await c.query(BANG_DEM)).rows;
    const mauSo = (await c.query(`SELECT kind, count(*)::int AS n FROM sale_offers WHERE source = 'S03' GROUP BY 1 ORDER BY 1`)).rows;
    execFileSync(process.execPath, LAM_TUOI, { env: { ...process.env, DATABASE_URL: url }, stdio: ["ignore", "ignore", "inherit"] });
    const moc = (await c.query(`SELECT detail FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1`)).rows[0];
    const o2 = moc ? JSON.parse(moc.detail).building_ranked : -1;
    const o1 = (await c.query(`SELECT count(*)::int AS n FROM (${O1}) x`)).rows[0].n;
    const ngoai = (await c.query(`SELECT count(*)::int AS n FROM offer_price_rank_toa r JOIN sale_offers o ON o.offer_id = r.offer_id
       WHERE r.hang_pct IS NOT NULL AND o.source = 'S03' AND o.property_type = 'apartment' AND r.offer_id NOT IN (${O1})`)).rows[0].n;
    const tang = (await c.query(`SELECT coalesce(tang_nguon, '-') AS ng, count(*)::int AS n FROM offer_price_rank_toa GROUP BY 1 ORDER BY 1`)).rows;
    const dong = [
      `mẫu số (tin S03 đang rao): ${mauSo.map((r) => `${r.kind}=${r.n}`).join(" · ")}`,
      `bước chấm (có 424): ${giay.toFixed(1)} giây/lượt`,
      "bảng đếm offer_price_rank_toa (cấp · kind · thước · ô · số tin):",
      ...bang.map((r) => `  ${r.cap} · ${r.kind} · ${r.thuoc} · ${r.o} · ${r.n}`),
      `tầng theo nguồn: ${tang.map((r) => `${r.ng}=${r.n}`).join(" · ")}`,
      `ô 1 (tin S03 căn hộ gắn toà hay phân khu) = ${o1}`,
      `ô 2 (building_ranked của 600) = ${o2} · tỉ lệ ${o1 ? ((100 * o2) / o1).toFixed(1) : "—"}%`,
    ];
    const dk = {
      lech: d.lech, sai_khoa: d.sai_khoa, nhan_nhom_duoi_10: d.nhan_nhom_duoi_10, lan_hai_khac: anh1 === anh2 ? 0 : 1,
      opr_doi: oprTruoc === oprSau ? 0 : 1, ngoai_o1: ngoai, o2_duoi_50: o2 >= 0 && 2 * o2 >= o1 ? 0 : 1,
    };
    for (const [k, v] of Object.entries(dk)) dong.push(`${k}=${v}`);
    const sai = Object.entries(dk).filter(([, v]) => v !== 0).map(([k]) => k);
    for (const l of dong) console.log(l);
    if (dot) {
      const can = hong ? "lech" : "sai_khoa";
      console.log(sai.includes(can) ? `đối chứng ${hong ? "hỏng" : "khoá"}: đỏ đúng (${can} > 0)` : `đối chứng ${hong ? "hỏng" : "khoá"}: KHÔNG đỏ`);
      return sai.includes(can) ? 0 : 1;
    }
    dong.push(sai.length ? `KẾT: hỏng — ${sai.join(", ")}` : "KẾT: đạt");
    console.log(dong.at(-1));
    mkdirSync(RA, { recursive: true });
    writeFileSync(new URL("do-may-thu.md", RA), `# CG11 — số đo trên bản chép DB máy thu (${new Date().toISOString()})\n\n${dong.map((l) => `- ${l}`).join("\n")}\n`);
    return sai.length ? 1 : 0;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e); process.exit(2); });
}
