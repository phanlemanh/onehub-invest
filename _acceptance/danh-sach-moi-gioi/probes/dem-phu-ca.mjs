// dem-phu-ca.mjs — đếm lại bảng phủ ca của NG3 (hồ sơ _acceptance/danh-sach-moi-gioi) sau NG0, trên bảng NG1 thật.
// Chỉ chạy trên DB của riêng lượt `oneinvest_suite_*` (db/db-thu.sh --chay dựng và xoá); từ chối mọi tên khác (thoát 2).
// Bước 1 chạy tổng hợp NG1 trên DB lượt (để NG1 mới hơn lượt nạp cuối của bản chép); bước 2 đếm trong giao dịch chỉ đọc.
// In con số, mã nguồn S0x, mốc giờ. Không in tên, số điện thoại, khoá người hay mã tin.
// Chạy (M5): bash db/db-thu.sh oneinvest_suite_ng3dem --chay node _acceptance/danh-sach-moi-gioi/probes/dem-phu-ca.mjs
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")
const pg = createRequire(join(ROOT, "app/package.json"))("pg")
const MOI_GIOI_TU = 5 // cùng ngưỡng với pipeline/lib/tong-hop-nguoi.mjs
const CAN = ["parties", "party_roles", "registry_aliases", "registry_events", "party_contacts", "sale_offer_records", "areas", "asset_nodes", "offer_project"]

function dung(msg, ma) {
  console.error(msg)
  process.exit(ma)
}

const url = process.env.DATABASE_URL
if (!url) dung("NG3 đếm: thiếu DATABASE_URL", 2)
const ten = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""))
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(ten)) dung(`NG3 đếm: chỉ chạy trên DB lượt oneinvest_suite_* (đang trỏ ${ten})`, 2)

const c = new pg.Client({ connectionString: url })
await c.connect()
const q = async (sql, p = []) => (await c.query(sql, p)).rows

const thieu = (await q(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NULL`, [CAN])).map((r) => r.t)
if (thieu.length) dung(`NG3 đếm: bản chép thiếu bảng ${thieu.join(", ")} — báo GS`, 2)

// ---- Bước 1: NG1 trên DB lượt ----
if (!(await q(`SELECT to_regclass('party_activity_stats') IS NOT NULL AS co`))[0].co) {
  await c.query(readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8"))
  console.log("NG3 đếm: bản chép chưa có 151 — đã áp 151 lên DB lượt")
}
const [moc] = await q(`SELECT to_char(max(last_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') AS cuoi,
                              to_char(max(last_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay FROM sale_offer_records`)
if (!moc.ngay) dung("NG3 đếm: bản chép không có tin nào", 2)
const { buocTongHopNguoi } = await import(join(ROOT, "pipeline/lib/tong-hop-nguoi.mjs"))
const t0 = Date.now()
await buocTongHopNguoi(c, { asOf: moc.ngay, runId: `ng3-dem-${process.pid}`, log: () => {} })
console.log(`NG3 đếm: DB ${ten} · lượt nạp cuối (giờ VN) ${moc.cuoi} · NG1 as_of ${moc.ngay} · NG1 chạy ${((Date.now() - t0) / 1000).toFixed(1)} s`)

// ---- Bước 2: đếm, chỉ đọc ----
await c.query("BEGIN READ ONLY")
await c.query("SET LOCAL statement_timeout = '60s'")
const MG = `(s.n_offers_active + s.n_offers_unknown) >= ${MOI_GIOI_TU}`
const GOI = `s.contact_level IN ('xac_minh', 'suy_ra')`
const bang = async (nhan, sql, p = []) => {
  const t = Date.now()
  const r = await q(sql, p)
  console.log(`\n## ${nhan} (${Date.now() - t} ms)`)
  console.table(r)
  return r
}

await bang("Liên hệ × môi giới, theo nguồn", `
  SELECT s.source, s.contact_level, ${MG} AS moi_gioi, count(*)::int AS nguoi
    FROM party_activity_stats s GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`)

await bang("Người 0 tin (người cuối không có tin nào, kể cả tin nghỉ), theo nguồn", `
  SELECT p.source,
         count(*) FILTER (WHERE s.party_key IS NULL)::int AS khong_dong_ng1,
         count(*) FILTER (WHERE s.party_key IS NOT NULL AND s.n_offers_active + s.n_offers_unknown + s.n_offers_retired = 0)::int AS dong_ng1_0_tin
    FROM parties p LEFT JOIN party_activity_stats s ON s.party_key = p.party_key
   WHERE p.status = 'active' GROUP BY 1 ORDER BY 1`)

await bang("Hoạt động: môi giới có tin mới 30 ngày / môi giới", `
  SELECT s.source, count(*) FILTER (WHERE s.n_offers_new_30d >= 1)::int AS co_tin_moi_30d, count(*)::int AS moi_gioi
    FROM party_activity_stats s WHERE ${MG} GROUP BY 1 ORDER BY 1`)

await bang("Khu chính của môi giới: cấp phường, cấp thị trường, không khu", `
  SELECT s.source, coalesce(a.region_type, 'khong_khu') AS cap, count(*)::int AS moi_gioi,
         count(*) FILTER (WHERE ${GOI})::int AS goi_duoc
    FROM party_activity_stats s LEFT JOIN areas a ON a.id = s.main_area_id
   WHERE ${MG} GROUP BY 1, 2 ORDER BY 1, 2`)

await bang("Phường, dự án có môi giới gọi được (theo khu chính, dự án chính)", `
  SELECT s.source,
         count(DISTINCT s.main_area_id) FILTER (WHERE a.region_type = 'submarket')::int AS phuong,
         count(DISTINCT s.main_project_node_id)::int AS du_an
    FROM party_activity_stats s LEFT JOIN areas a ON a.id = s.main_area_id
   WHERE ${MG} AND ${GOI} GROUP BY 1 ORDER BY 1`)

// Lọc phường theo AC-3 (Hỏi-1): người có ít nhất một tin sống ở phường. Tin nối về người cuối qua chuỗi gộp.
const NGUOI_TIN = `WITH RECURSIVE cuoi (k, goc, d) AS (
    SELECT party_key, party_key, 0 FROM parties WHERE merged_into IS NULL
    UNION ALL
    SELECT p.party_key, cuoi.goc, cuoi.d + 1 FROM parties p JOIN cuoi ON p.merged_into = cuoi.k WHERE cuoi.d < 32
  ),
  tin AS (
    SELECT DISTINCT cuoi.goc AS nguoi, o.offer_id, o.area_id
      FROM party_roles r JOIN cuoi ON cuoi.k = r.party_key
      JOIN sale_offer_records o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
     WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL AND o.retired_at IS NULL
  )`
const [top] = await bang("Phường nhiều tin sống nhất (lọc phường theo mọi phường có tin sống)", `${NGUOI_TIN}
  SELECT t.area_id AS phuong, count(DISTINCT t.offer_id)::int AS tin_song, count(DISTINCT t.nguoi)::int AS nguoi,
         count(DISTINCT t.nguoi) FILTER (WHERE ${MG.replaceAll("s.", "s2.")})::int AS moi_gioi
    FROM tin t JOIN areas a ON a.id = t.area_id AND a.region_type = 'submarket'
    LEFT JOIN party_activity_stats s2 ON s2.party_key = t.nguoi
   GROUP BY t.area_id ORDER BY tin_song DESC LIMIT 1`)

await bang("Người có tin sống ở nhiều phường; người có tin sống mà không phường nào («chưa biết khu»)", `${NGUOI_TIN}
  SELECT (SELECT count(*)::int FROM (SELECT nguoi FROM tin t JOIN areas a ON a.id = t.area_id AND a.region_type = 'submarket'
                                     GROUP BY nguoi HAVING count(DISTINCT t.area_id) > 1) x) AS nhieu_phuong,
         (SELECT count(*)::int FROM (SELECT nguoi FROM tin t LEFT JOIN areas a ON a.id = t.area_id
                                     GROUP BY nguoi HAVING count(*) FILTER (WHERE a.region_type = 'submarket') = 0) y) AS chua_biet_khu`)

if (top) console.log(`\nNG3 đếm: phường nhiều tin nhất có ${top.tin_song} tin sống, ${top.nguoi} người`)
await c.query("ROLLBACK")
await c.end()
