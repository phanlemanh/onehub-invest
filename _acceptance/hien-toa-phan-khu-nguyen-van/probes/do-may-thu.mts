// do-may-thu.mts — hien-toa-phan-khu-nguyen-van E9 (AC-9): trên bản chép DB máy thu ở M5, mọi thay đổi trong MỘT giao dịch và
// ROLLBACK ở cuối (không lượt nào ghi lại được bản chép). Trong giao dịch: áp migration 159 và view VT1 (148) khi vắng, chạy bước
// điền của PL37 (docDauVao + tinhNguyenVan thật, cập nhật sale_offer_records), rồi:
//  (1) đếm tin S03 căn hộ hiện toà hoặc phân khu trước (chỉ block_raw — VT0) và sau, theo Bán/Cho thuê, qua toaPhanKhuRows thật của
//      Trang tin trên từng tin, so câu đếm độc lập probes/dem.sql; tách phần đọc bài (toà, phân khu) và phần tên Danh bạ;
//  (2) số tin đã gắn nút còn mang nhãn «theo tin đăng» (phải 0);
//  (3) 20 giá trị điền mẫu mỗi cột: kiểm bằng SQL độc lập giá trị ⊂ câu trích ⊂ chữ bài;
//  (4) dải ngưỡng của ô cơ hội (sống ≥ 1.000 · iterate · chết < 500) — chỉ báo, không quyết mã thoát.
// Đối chứng đỏ trong cùng lệnh: luật bỏ điều kiện giá-trị-trong-trích phải điền nhiều tin hơn (phép đo phân biệt được điều kiện ấy).
// Thoát 0 chỉ khi lệch 0, tăng toà > 0, tăng phân khu > 0, tin gắn nút còn nhãn = 0, 40 mẫu đều đạt và đối chứng đỏ lệch.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const COSO = process.env.PL37_DB_URL ?? process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu"
const ghi = await import(join(GOC, "pipeline/lib/nguyen-van-theo-tin-ghi.mjs"))
const luat = await import(join(GOC, "pipeline/lib/nguyen-van-theo-tin.mjs"))
const body = await import(join(GOC, "app/src/components/listing/offer-body.tsx"))
const OFFER_BLOCK_LABEL: string = (await import(join(GOC, "app/src/lib/offers-filters.ts"))).OFFER_BLOCK_LABEL
const OFFER_SUBZONE_LABEL: string = (await import(join(GOC, "app/src/lib/offers-filters.ts"))).OFFER_SUBZONE_LABEL

const c = new pg.Client({ connectionString: COSO })
await c.connect()
let ma = 1
try {
  await c.query("BEGIN")
  await c.query("SET LOCAL statement_timeout = '900s'")
  const co = async (sql: string) => (await c.query(sql)).rows[0]?.co === true
  if (!(await co(`SELECT count(*) = 2 AS co FROM information_schema.columns WHERE table_name = 'sale_offer_records' AND column_name IN ('building_name_post', 'subdivision_name_post')`)))
    await c.query(readFileSync(join(GOC, "db/migrations/159_nguyen_van_theo_tin.sql"), "utf8"))
  if (!(await co(`SELECT to_regclass('offer_registry_link') IS NOT NULL AND to_regclass('registry_buildings') IS NOT NULL AS co`)))
    await c.query(readFileSync(join(GOC, "db/migrations/148_gan_tin_len_cloud.sql"), "utf8"))

  // Bước điền thật (không gọi buocNguyenVan vì nó tự COMMIT): đọc, tính, cập nhật trong giao dịch này.
  const vao = await ghi.docDauVao(c)
  const ra = ghi.tinhNguyenVan(vao) as { offer_id: string; toa: string | null; pk: string | null }[]
  await c.query(`UPDATE sale_offer_records o SET building_name_post = x.toa, subdivision_name_post = x.pk
                   FROM jsonb_to_recordset($1::jsonb) AS x(offer_id text, toa text, pk text) WHERE o.offer_id = x.offer_id`, [JSON.stringify(ra)])
  // Đối chứng đỏ: luật bỏ điều kiện giá-trị-trong-trích.
  const oDatHong = (o: { v?: unknown; cc?: unknown; trich?: unknown; trich_ok?: unknown } | null, chu: string) =>
    !!o && typeof o.v === "string" && !!o.v.trim() && o.cc === "chu_bai" && o.trich_ok === true
    && String(chu).replace(/\s+/g, " ").toLowerCase().includes(String(o.trich).replace(/\s+/g, " ").trim().toLowerCase())
  let hong = 0
  for (const t of vao.tin as { post_ids: string[] }[]) {
    const ds = (t.post_ids ?? []).map((id: string) => vao.bai.get(id)).filter(Boolean)
    if (ds.some((b: { o: { building?: object }; chu: string }) => oDatHong(b.o?.building as never, b.chu))) hong++
  }
  const daDien = ra.filter((x) => x.toa).length
  console.log(`điền: toà ${daDien} · phân khu ${ra.filter((x) => x.pk).length} · luật hỏng (bỏ giá-trị-trong-trích) toà ≥ ${hong}`)

  // (1) đếm qua toaPhanKhuRows thật trên từng tin
  const { rows: tin } = await c.query(
    `SELECT o.offer_id, o.kind, nullif(btrim(o.block_raw), '') AS block, o.building_name_post, o.subdivision_name_post,
            l.muc, rb.building_name, n.name AS subzone_name
       FROM sale_offers o LEFT JOIN offer_registry_link l ON l.offer_id = o.offer_id
       LEFT JOIN registry_buildings rb ON rb.building_key = l.building_key LEFT JOIN asset_nodes n ON n.id = l.subzone_node_id
      WHERE o.source = 'S03' AND o.property_type = 'apartment'`)
  const GAN = ["toa", "truc", "can", "phan_khu"]
  const dem: Record<string, { tong: number; truoc: number; sau: number; sauBai: number; ganConNhan: number }> = {}
  let tangToa = 0, tangPk = 0
  for (const r of tin) {
    const d = (dem[r.kind] ??= { tong: 0, truoc: 0, sau: 0, sauBai: 0, ganConNhan: 0 })
    const linked = GAN.includes(r.muc ?? "")
    const o = { block: r.block, blockPost: r.building_name_post, subzonePost: r.subdivision_name_post,
      registry: { linked, block: r.building_name, subzone: r.subzone_name } }
    const dong = (body.toaPhanKhuRows(o) as [string, string | null][]).filter(([, v]) => v)
    const dongBai = (body.toaPhanKhuRows({ ...o, registry: { linked: false, block: null, subzone: null } }) as [string, string | null][]).filter(([, v]) => v)
    d.tong++
    if (r.block) d.truoc++
    if (dong.length) d.sau++
    if (dongBai.length) d.sauBai++
    if (linked && dong.some(([k]) => k === OFFER_BLOCK_LABEL || k === OFFER_SUBZONE_LABEL)) d.ganConNhan++
    if (!r.block && !linked && r.building_name_post) tangToa++
    if (!r.block && !linked && !r.building_name_post && r.subdivision_name_post) tangPk++
  }
  const sql = readFileSync(join(import.meta.dirname, "dem.sql"), "utf8")
  const doc = Object.fromEntries((await c.query(sql, [false])).rows.map((r) => [r.kind, r]))
  const docBai = Object.fromEntries((await c.query(sql, [true])).rows.map((r) => [r.kind, r]))
  let lech = 0
  for (const [k, d] of Object.entries(dem)) {
    const x = doc[k], y = docBai[k]
    const l = [d.tong - x.tong, d.truoc - x.truoc, d.sau - x.sau, d.sauBai - y.sau].filter((v) => v !== 0).length
    lech += l
    console.log(`${k}: tổng ${d.tong} · trước ${d.truoc} · sau ${d.sau} (đọc bài ${d.sauBai}) · độc lập ${x.truoc}/${x.sau}/${y.sau} · gắn còn nhãn ${d.ganConNhan} · lệch ${l}`)
  }
  const truoc = Object.values(dem).reduce((a, d) => a + d.truoc, 0)
  const sau = Object.values(dem).reduce((a, d) => a + d.sau, 0)
  const sauBai = Object.values(dem).reduce((a, d) => a + d.sauBai, 0)
  const ganConNhan = Object.values(dem).reduce((a, d) => a + d.ganConNhan, 0)
  console.log(`TỔNG trước ${truoc} · sau ${sau} (+${sau - truoc}) · phần đọc bài +${sauBai - truoc} (toà +${tangToa}, phân khu +${tangPk}) · phần tên Danh bạ +${sau - sauBai}`)

  // (3) 20 mẫu mỗi cột: SQL độc lập giá trị ⊂ trích ⊂ chữ bài (chuẩn khoảng trắng, không phân biệt hoa thường)
  let mauHong = 0, mauSo = 0
  for (const [cot, o] of [["building_name_post", "building"], ["subdivision_name_post", "subzone"]] as const) {
    const { rows } = await c.query(
      `WITH m AS (SELECT offer_id, post_ids, ${cot} AS v FROM sale_offers WHERE ${cot} IS NOT NULL ORDER BY md5(offer_id) LIMIT 20)
       SELECT m.offer_id, bool_or(lower(regexp_replace(l.probabilities -> 'o' -> '${o}' ->> 'trich', '\\s+', ' ', 'g')) LIKE '%' || lower(m.v) || '%'
                 AND lower(regexp_replace(z.text, '\\s+', ' ', 'g')) LIKE '%' || lower(btrim(regexp_replace(l.probabilities -> 'o' -> '${o}' ->> 'trich', '\\s+', ' ', 'g'))) || '%') AS dat
         FROM m CROSS JOIN LATERAL unnest(m.post_ids) p(id)
         JOIN stg_zalo_posts z ON z.post_id = p.id JOIN silver_labels l ON l.post_id = p.id AND l.source_code = 'S03'
          AND l.prompt_version = 'dg3-s03-v3' AND l.probabilities ->> 'nguon' = 'doc-gop' AND l.json_ok
        GROUP BY m.offer_id`)
    for (const r of rows) { mauSo++; if (!r.dat) { mauHong++; console.log(`mẫu trượt ${cot}: ${r.offer_id}`) } }
  }
  const tang = sau - truoc
  const dai = tang >= 1000 ? "SỐNG (≥ 1.000)" : tang < 500 ? "CHẾT (< 500)" : "ITERATE (500–999)"
  console.log(`mẫu ${mauSo - mauHong}/${mauSo} đạt · dải ngưỡng: ${dai} · đối chứng đỏ ${hong > daDien ? "lệch (đúng)" : "KHÔNG lệch"}`)
  ma = lech === 0 && tangToa > 0 && tangPk > 0 && ganConNhan === 0 && mauSo === 40 && mauHong === 0 && hong > daDien ? 0 : 1
  void luat
} finally {
  await c.query("ROLLBACK").catch(() => {})
  await c.end()
}
process.exit(ma)
