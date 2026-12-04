// do-may-thu.mts — hien-toa-phan-khu-nguyen-van E9 (AC-9): trên bản chép DB máy thu ở M5, mọi thay đổi trong MỘT giao dịch và
// ROLLBACK ở cuối (không lượt nào ghi lại được bản chép). Trong giao dịch: áp migration 159 và view VT1 (148) khi vắng, chạy bước
// điền của PL37 (docDauVao + tinhNguyenVan thật, cập nhật sale_offer_records), rồi:
//  (1) đếm tin S03 căn hộ hiện công khai có dòng toà hoặc phân khu trước (dòng VT0) và sau, theo Bán/Cho thuê, qua loader thật
//      (getPublicOffer + offerFacts; pool của app trỏ vào giao dịch này), so từng tin với câu tính độc lập probes/dem.sql; tách phần
//      toà đọc bài, phân khu và tên Danh bạ;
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
const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
const body = await import(join(GOC, "app/src/components/listing/offer-body.tsx"))
const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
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

  // Chụp hai view gắn của VT1 thành bảng tạm cùng tên một lần (pg_temp đứng trước public trong search_path): view đệ quy tính lại
  // cho mỗi câu, và loader hỏi nó cho từng tin — vòng 3 quá trần 20′ vì đây. Bước điền không đổi dữ liệu gắn nên bản chụp đúng.
  await c.query(`CREATE TEMP TABLE offer_registry_link ON COMMIT DROP AS SELECT * FROM public.offer_registry_link`)
  await c.query(`CREATE INDEX ON offer_registry_link (offer_id)`)
  await c.query(`CREATE TEMP TABLE registry_buildings ON COMMIT DROP AS SELECT * FROM public.registry_buildings`)
  // Bước điền thật (không gọi buocNguyenVan vì cần cả kết quả tính cho đối chứng): đọc, tính, cập nhật trong giao dịch này.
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

  // (1) đếm qua loader thật: getPublicOffer + offerFacts của Trang tin, mọi câu của loader chạy trong chính giao dịch này (pool.query
  // trỏ vào client của probe — thấy được bước điền chưa commit). Tin loader trả null (không hiện công khai) không tính.
  pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof pool.query
  const doc = new Map((await c.query(readFileSync(join(import.meta.dirname, "dem.sql"), "utf8"))).rows.map((r) => [r.offer_id as string, r]))
  const NHAN_THEO_TIN = new Set([OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL])
  const dem: Record<string, { tong: number; truoc: number; sau: number; ganConNhan: number; ganGiuTheoTin: number }> = {}
  type Dong = { label: string; value: string }
  // Vi phạm: tin đã gắn, Danh bạ CÓ tên ở dòng nào mà dòng ấy vẫn mang nhãn theo tin đăng — toà hay phân khu.
  const conNhan = (dong: Dong[], r: { linked: boolean; block: string | null; subzone: string | null } | undefined) =>
    r?.linked === true && dong.some((f) => (f.label === OFFER_BLOCK_LABEL && !!r.block) || (f.label === OFFER_SUBZONE_LABEL && !!r.subzone))
  // Đối chứng dương: bản hỏng của Trang tin bỏ qua việc tin đã gắn; tin thật có tên Danh bạ phải bị bộ đếm bắt, riêng từng dòng.
  let dcToa = 0, dcPk = 0, dcSotToa = 0, dcSotPk = 0
  let khongHien = 0, lech = 0, tangToa = 0, tangPk = 0, tangDanhBa = 0
  for (const [id, x] of doc) {
    const d = await offers.getPublicOffer(id)
    if (!d) { khongHien++; continue }
    const dong = (body.offerFacts(d) as { label: string; value: string }[]).filter((f) => f.label === "Toà" || f.label === "Phân khu" || NHAN_THEO_TIN.has(f.label))
    const k = (dem[x.kind] ??= { tong: 0, truoc: 0, sau: 0, ganConNhan: 0, ganGiuTheoTin: 0 })
    k.tong++
    const truoc = d.block != null, sau = dong.length > 0
    if (truoc) k.truoc++
    if (sau) k.sau++
    if (truoc !== x.truoc || sau !== x.sau) { lech++; if (lech <= 5) console.log(`lệch ${id}: loader ${truoc}/${sau} · độc lập ${x.truoc}/${x.sau}`) }
    const linked = d.registry?.linked === true
    if (conNhan(dong, d.registry)) k.ganConNhan++
    if (linked) {
      const hongBo = { ...d, registry: undefined }
      if (d.registry!.block) { if (conNhan(body.offerFacts({ ...hongBo, block: d.block ?? "THỬ" }), { ...d.registry!, subzone: null })) dcToa++; else dcSotToa++ }
      if (d.registry!.subzone) { if (conNhan(body.offerFacts({ ...hongBo, subzonePost: "THỬ" }), { ...d.registry!, block: null })) dcPk++; else dcSotPk++ }
    }
    // Danh bạ chưa có tên ở dòng nào thì dòng ấy giữ theo tin đăng (GS 02/12) — đếm riêng, không phải vi phạm.
    if (linked && dong.some((f) => (f.label === OFFER_BLOCK_LABEL && !d.registry!.block) || (f.label === OFFER_SUBZONE_LABEL && !d.registry!.subzone))) k.ganGiuTheoTin++
    if (!truoc && sau) {
      if (linked && dong.some((f) => !NHAN_THEO_TIN.has(f.label))) tangDanhBa++
      else if (d.blockPost) tangToa++
      else if (d.subzonePost) tangPk++
    }
  }
  for (const [k, d] of Object.entries(dem)) console.log(`${k}: tổng hiện ${d.tong} · trước ${d.truoc} · sau ${d.sau} · gắn còn nhãn ${d.ganConNhan} · gắn giữ theo tin (Danh bạ chưa tên) ${d.ganGiuTheoTin}`)
  const truoc = Object.values(dem).reduce((a, d) => a + d.truoc, 0)
  const sau = Object.values(dem).reduce((a, d) => a + d.sau, 0)
  const ganConNhan = Object.values(dem).reduce((a, d) => a + d.ganConNhan, 0)
  console.log(`TỔNG trước ${truoc} · sau ${sau} (+${sau - truoc}) · toà đọc bài +${tangToa} · phân khu +${tangPk} · tên Danh bạ +${tangDanhBa} · không hiện ${khongHien} · lệch ${lech}`)

  const dcDat = dcToa > 0 && dcPk > 0 && dcSotToa === 0 && dcSotPk === 0
  console.log(`đối chứng dương «còn nhãn»: bắt toà ${dcToa} (sót ${dcSotToa}) · phân khu ${dcPk} (sót ${dcSotPk}) · ${dcDat ? "đạt" : "KHÔNG đạt"}`)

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
  ma = lech === 0 && tangToa > 0 && tangPk > 0 && ganConNhan === 0 && dcDat && mauSo === 40 && mauHong === 0 && hong > daDien ? 0 : 1
  void luat
} finally {
  await c.query("ROLLBACK").catch(() => {})
  await c.end()
}
process.exit(ma)
