// that.mts — DA83 E4, E5: trên bản chép DB máy thu, tên phân khu ở trang của mọi dự án và số trong sổ dự án. Bốn dự án được so với
// danh sách người duyệt chốt (ten-da-duyet.json). Chạy: bash _acceptance/phan-khu-thay-cum/rang/chay.sh that
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { after, before, test } from "node:test"

import { banSaoApp, banSaoSo, chayDongThoi, dungBangNhuCloud, DUYET, GOC, laLoaiHang, LA_MA, lamTuoi, pg, soThat, URL_LUOT } from "./chung.mts"

type Projects = typeof import("../../../app/src/lib/projects-public")
const CO_TRANG = [1, 2, 4, 16] // bốn dự án có phân khu và có trang; dự án 3 có phân khu mà chưa có trang
const xep = (a: readonly string[]) => [...a].sort()
const c = new pg.Client({ connectionString: URL_LUOT })
let projects: Projects
let pool: { end(): Promise<void> }
let slug: [number, string][] = []
const tren = new Map<number, string[]>() // dự án có trang → tên ở dòng «Phân khu»

const tenTrang = async (ban: Projects, id: number) => {
  const p = await ban.getPublicProject(slug.find(([x]) => x === id)![1])
  assert.ok(p, `không đọc được trang dự án ${id}`)
  return p.subzones
}

before(async () => {
  await c.connect()
  if ((await c.query("SELECT to_regclass('danh_ba_so_du_an') IS NULL AS thieu")).rows[0].thieu) await c.query(readFileSync(join(GOC, "db/migrations/180_so_du_an_cong_khai.sql"), "utf8"))
  process.env.DATABASE_URL = await dungBangNhuCloud()
  projects = await import("../../../app/src/lib/projects-public")
  pool = (await import("../../../app/src/lib/db")).pool
  slug = (await c.query("SELECT project_node_id, slug FROM da83t.project_public_profiles ORDER BY 1")).rows.map((r) => [Number(r.project_node_id), r.slug])
  await chayDongThoi(slug, 5, async ([id, s]) => {
    const p = await projects.getPublicProject(s)
    if (p) tren.set(id, p.subzones)
  })
})
after(async () => {
  await pool?.end()
  await c.end()
})

test("DA83-that/du-an: bốn dự án ra đúng danh sách đã duyệt, mọi dự án khác rỗng", (t) => {
  t.diagnostic(`đã đọc ${tren.size} trang dự án trên ${slug.length} hồ sơ`)
  assert.ok(tren.size >= 500, `chỉ đọc được ${tren.size} trang dự án`)
  for (const id of CO_TRANG) assert.deepEqual(xep(tren.get(id) ?? []), xep(DUYET[id]), `dự án ${id}`)
  assert.deepEqual([...tren].filter(([id, ten]) => !CO_TRANG.includes(id) && ten.length).map(([id]) => id), [], "dự án ngoài danh sách có phân khu")
  assert.ok(!tren.has(3), "dự án 3 đã có trang: hợp đồng ghi chưa có, đọc lại bảng «Tên trả ra»")
})

test("DA83-that/khong-ten-la: 0 tên dạng mã, 0 loại hàng, 0 tên nút nghỉ mà không còn nút sống cùng tên", async () => {
  const { rows } = await c.query(`SELECT name, bool_and(COALESCE((meta ->> 'nghi')::boolean, false)) AS het FROM asset_nodes WHERE node_type = 'subzone' GROUP BY name`)
  const nghi = new Set(rows.filter((r) => r.het).map((r) => r.name as string))
  assert.ok(nghi.size > 0, "tiền đề: bản chép không có tên nào chỉ còn ở nút nghỉ")
  const moi = [...tren.values()].flat()
  assert.deepEqual(moi.filter((x) => LA_MA.test(x.trim())), [])
  assert.deepEqual(moi.filter(laLoaiHang), [])
  assert.deepEqual(moi.filter((x) => nghi.has(x)), [])
})

test("DA83-that/chieu-do-trang: câu cũ, in thẳng mọi nút, ra 25, 13, 11, 23 tên", async (t) => {
  const cu = await banSaoApp<Projects>("projects-public.ts", "return tenPhanKhuCuaDuAn(rows);", "return rows.map((r) => r.name);")
  const so: number[] = []
  for (const id of CO_TRANG) so.push((await tenTrang(cu, id)).length)
  t.diagnostic(`câu cũ: ${so.join(", ")} tên`)
  // Danh bạ có 24 nút ở Grand Park; cụm «S10» trùng dạng mã nguồn nên bộ lọc chữ của trang đã giấu sẵn (evidence/dot-mot.md).
  assert.deepEqual(so, [25, 13, 11, 23])
})

test("DA83-that/so-doi: từ sổ mang số cũ sang luật mới, đúng dự án 1, 2, 3, 4, 16 đổi, chỉ subzone_count và giờ", async (t) => {
  await c.query("TRUNCATE danh_ba_so_du_an, danh_ba_so_du_an_phien")
  const cuSo = await banSaoSo("phanKhu ? tenPhanKhuCuaDuAn(phanKhu).length : giuCuoi(\"subzone_count\")", "giuCuoi(\"subzone_count\")")
  const truoc = await lamTuoi(c, cuSo)
  const sau = await lamTuoi(c, soThat)
  assert.equal(sau.size, truoc.size)
  const doi = [...sau].flatMap(([id, d]) => {
    const cot = Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(truoc.get(id)?.[k])).sort()
    return cot.length ? [{ id, cot }] : []
  }).sort((a, b) => a.id - b.id)
  t.diagnostic(`${sau.size} dòng sổ; đổi: ${doi.map((d) => `dự án ${d.id} ${truoc.get(d.id)!.subzone_count} → ${sau.get(d.id)!.subzone_count}`).join(" · ")}`)
  assert.deepEqual(doi, [1, 2, 3, 4, 16].map((id) => ({ id, cot: ["modified_at", "subzone_count"] })))
  for (const id of CO_TRANG) assert.equal(sau.get(id)!.subzone_count, tren.get(id)!.length, `dự án ${id}: số trong sổ khác số tên trên trang`)
  assert.equal(sau.get(3)!.subzone_count, 8)
  // Đường lùi ở ap.md: chạy lại bằng mã cũ trên sổ đã mang số mới. Dự án 3 không có hồ sơ nên giữ 8, bốn dự án kia về số cũ.
  const lui = await lamTuoi(c, cuSo)
  assert.deepEqual([1, 2, 4, 16].map((id) => lui.get(id)!.subzone_count), [1, 2, 4, 16].map((id) => truoc.get(id)!.subzone_count))
  assert.deepEqual([truoc.get(3)!.subzone_count, lui.get(3)!.subzone_count], [null, 8])
  // Chiều đỏ: tắt luật ở bước sổ, đếm mọi nút.
  const hong = await lamTuoi(c, await banSaoSo("tenPhanKhuCuaDuAn(phanKhu).length", "phanKhu.length"))
  const lech = CO_TRANG.flatMap((id) => (hong.get(id)!.subzone_count === tren.get(id)!.length ? [] : [`dự án ${id}: ${hong.get(id)!.subzone_count}, chờ ${tren.get(id)!.length}`]))
  t.diagnostic(`tắt luật: ${lech.join(" · ")}`)
  assert.ok(lech.includes("dự án 1: 25, chờ 13"), lech.join(" · "))
})

/** Tệp có câu SQL đọc `subzone_count` của bảng hồ sơ (`r.` là cột của sổ). */
const docCotHoSo = (chu: string) => [...chu.matchAll(/`[^`]*`|"[^"\n]*"|'[^'\n]*'/g)].some(([s]) => /\bproject_public_profiles\b/.test(s) && /(?<!\br\.)\bsubzone_count\b/.test(s))
function* tepMa(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "tests", "data", "logs"].includes(e.name) || e.isSymbolicLink()) continue
    if (e.isDirectory()) yield* tepMa(join(dir, e.name))
    else if (/\.(ts|tsx|mjs|sql)$/.test(e.name) && !/\.(test|itest)\./.test(e.name)) yield join(dir, e.name)
  }
}
test("DA83-that/mot-cho-doc: chỉ bước làm tươi sổ đọc subzone_count của bảng hồ sơ", () => {
  const tep = ["app/src", "data-api/src", "pipeline"].flatMap((d) => [...tepMa(join(GOC, d))])
  assert.ok(tep.length > 200, `chỉ quét ${tep.length} tệp`)
  assert.deepEqual(tep.filter((f) => docCotHoSo(readFileSync(f, "utf8"))).map((f) => relative(GOC, f)), ["pipeline/lam-tuoi-so-du-an.mjs"])
  assert.equal(docCotHoSo("const q = `SELECT p.subzone_count FROM project_public_profiles p`"), true, "đối chứng dương không bị bắt")
  assert.equal(docCotHoSo("const q = `SELECT r.subzone_count FROM registry_projects r LEFT JOIN project_public_profiles p USING (id)`"), false)
})
