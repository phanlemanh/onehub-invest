// tin-that.mts — DA83 E7(b): trên bản chép DB máy thu, mọi tin công khai có liên kết Danh bạ, ở mọi mức gắn, đọc bằng bộ nạp thật của
// trang tin và toaPhanKhuRows thật, rồi so với bản cũ của bộ nạp (in thẳng tên nút). Chỉ in số đếm và mã tin.
// Chạy: bash _acceptance/phan-khu-thay-cum/rang/chay.sh tin
import assert from "node:assert/strict"
import { after, before, test } from "node:test"

import { banSaoApp, chayDongThoi, dungBangNhuCloud, laLoaiHang, LA_MA, pg, URL_LUOT } from "./chung.mts"

type Offers = typeof import("../../../app/src/lib/offers-public")
type Dong = { toa: string; pk: string; pkDanhBa: string | null }
type Tin = { id: string; muc: string; nut: string | null; nutToa: string | null; truoc: Dong; sau: Dong }
const c = new pg.Client({ connectionString: URL_LUOT })
let pool: { end(): Promise<void> }
const tin: Tin[] = []

before(async () => {
  await c.connect()
  process.env.DATABASE_URL = await dungBangNhuCloud()
  const moi = await import("../../../app/src/lib/offers-public")
  const cu = await banSaoApp<Offers>("offers-public.ts", "return tenPhanKhuTrangTin(nodeId, rows);", "return rows.find((r) => String(r.id) === nodeId)?.name ?? null;")
  const { toaPhanKhuRows } = await import("../../../app/src/components/listing/offer-body")
  pool = (await import("../../../app/src/lib/db")).pool
  const doc = async (ban: Offers, id: string): Promise<Dong | null> => {
    const o = await ban.getPublicOffer(id)
    if (!o) return null
    const [toa, pk] = toaPhanKhuRows(o)
    return { toa: toa.join(": "), pk: pk.join(": "), pkDanhBa: pk[0] === "Phân khu" ? pk[1] : null }
  }
  const { rows } = await c.query(`SELECT l.offer_id AS id, coalesce(l.muc, 'khong') AS muc, n.name AS nut, t.name AS nut_toa
      FROM da83t.offer_registry_link l LEFT JOIN asset_nodes n ON n.id = l.subzone_node_id
      LEFT JOIN da83t.registry_buildings b ON b.building_key = l.building_key LEFT JOIN asset_nodes t ON t.id = b.region_node_id AND t.node_type = 'subzone'`)
  await chayDongThoi(rows, 5, async (r) => {
    const sau = await doc(moi, r.id)
    if (!sau) return
    tin.push({ id: r.id, muc: r.muc, nut: r.nut, nutToa: r.nut_toa, sau, truoc: (await doc(cu, r.id))! })
  })
})
after(async () => {
  await pool?.end()
  await c.end()
})

const maTin = (ds: Tin[]) => ds.slice(0, 5).map((x) => x.id)

test("DA83-tin-that/khong-cum: 0 tin công khai ở mọi mức gắn hiện tên dạng mã hay loại hàng lấy từ Danh bạ; bản cũ thì có", (t) => {
  const theoMuc = Object.entries(Object.groupBy(tin, (x) => x.muc)).map(([m, ds]) => `${m} ${ds!.length}`).join(" · ")
  const oCum = tin.filter((x) => x.nut !== null && LA_MA.test(x.nut.trim()))
  const toaCum = tin.filter((x) => x.nutToa !== null && LA_MA.test(x.nutToa.trim()))
  const sai = (k: "truoc" | "sau") => tin.filter((x) => x[k].pkDanhBa !== null && (LA_MA.test(x[k].pkDanhBa!.trim()) || laLoaiHang(x[k].pkDanhBa!)))
  t.diagnostic(`${tin.length} tin công khai có liên kết: ${theoMuc} · gắn thẳng cụm ${oCum.length} · gắn toà dưới cụm ${toaCum.length} · bản cũ in tên cụm ${sai("truoc").length}`)
  assert.ok(oCum.length > 0 && toaCum.length > 0, "tiền đề: bản chép không có tin gắn cụm hay gắn toà dưới cụm")
  assert.deepEqual(maTin(sai("sau")), [])
  assert.ok(sai("truoc").length > 0, "chiều đỏ: bản cũ của bộ nạp phải in tên cụm")
})

test("DA83-tin-that/toa-y-nguyen: dòng «Toà» của mọi tin y như trước", () => {
  assert.deepEqual(maTin(tin.filter((x) => x.truoc.toa !== x.sau.toa)), [])
})

test("DA83-tin-that/chi-tin-gan-nut-doi: dòng «Phân khu» chỉ đổi ở tin gắn thẳng một nút phân khu; tin gắn toà y như trước", (t) => {
  const doi = tin.filter((x) => x.truoc.pk !== x.sau.pk)
  t.diagnostic(`${doi.length} tin đổi dòng «Phân khu»`)
  assert.deepEqual(maTin(doi.filter((x) => x.nut === null)), [])
  assert.deepEqual(maTin(doi.filter((x) => ["toa", "truc", "can"].includes(x.muc))), [])
  assert.ok(doi.length > 0)
})
