// api-that.mts — DA83 E6(b): trên bảng chiếu dựng từ bản chép DB máy thu, gọi /v1/properties cho MỌI toà bằng mã của nhánh và bằng mã
// data-api của main trước vòng (có PB42), rồi so từng trường. Chạy với thư mục hiện tại là data-api/:
//   bash _acceptance/phan-khu-thay-cum/rang/chay.sh api
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, rmSync, symlinkSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"
import { after, before, test } from "node:test"

/** main ngay trước vòng này, đã có PB42 — bản đang chạy ở vnre.io (0.3.1). */
const TRUOC = "fb8ab42d52b461ad686eb92d3d701ccd1650746e"
const GOC = join(import.meta.dirname, "../../..")
const CU = join(GOC, ".acceptance-runs/phan-khu-thay-cum", `cu-${process.pid}`)
if (!(process.env.DATABASE_URL ?? "").split("?")[0].split("/").pop()!.startsWith("oneinvest_suite_")) throw new Error("DA83 từ chối chạy: cần DB của riêng lượt oneinvest_suite_*")
delete process.env.DATA_API_KEYS
Object.assign(process.env, { NODE_ENV: "test" })

/** Toà cấy của bộ test data-api: khoá thật là bld_ + ULID sinh từ 2026 (đầu 01K trở đi), khoá cấy ghép mã hồ sơ ngay sau «01». */
const SQL_CAY = `SELECT b.building_key || ' ở ' || n.name AS dong FROM public.buildings b LEFT JOIN public.asset_nodes n ON n.id = b.region_node_id
  WHERE b.building_key !~ '^bld_01[K-Z][0-9A-Z]{23}$' OR n.slug ~ '^(da83|pb[0-9]+|dn[0-9]+[a-z]?)-' ORDER BY 1`
const URL_LUOT = process.env.DATABASE_URL!
type Toa = Record<string, unknown> & { complexName: string | null }
const pg = createRequire(join(GOC, "data-api/package.json"))("pg") as typeof import("pg")
type App = { request(duong: string): Promise<Response> }
const don: (() => Promise<void>)[] = []
let moi: Map<string, Toa>, cu: Map<string, Toa>, loai: Map<string, { loai: string; ten: string }>

before(async () => {
  const { datKhoaThu, dungDbBanChieu } = await import(join(GOC, "data-api/test/ban-chieu-db.ts"))
  datKhoaThu()
  const { BANG_PROPERTIES } = await import(join(GOC, "data-api/src/contract/ban-chieu.ts"))
  const db = await dungDbBanChieu(BANG_PROPERTIES)
  don.push(db.don)
  process.env.DATABASE_URL = db.url
  mkdirSync(CU, { recursive: true })
  don.push(async () => rmSync(CU, { recursive: true, force: true }))
  execFileSync("tar", ["-x", "-C", CU], { input: execFileSync("git", ["archive", TRUOC, "data-api/src", "data-api/package.json", "data-api/tsconfig.json"], { cwd: GOC, maxBuffer: 1 << 28 }) })
  symlinkSync(join(GOC, "data-api/node_modules"), join(CU, "data-api/node_modules"))
  const nap = async (goc: string) => {
    const { pool } = await import(join(goc, "data-api/src/db/client.ts"))
    don.unshift(() => pool.end())
    return { pool, app: (await import(join(goc, "data-api/src/app.ts"))).default as App }
  }
  const a = await nap(GOC), b = await nap(CU)
  const { rows } = await a.pool.query(`SELECT b.building_key AS k, b.universal_property_id AS upi, n.node_type AS loai, n.name AS ten
    FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id`)
  loai = new Map(rows.map((r: { k: string; loai: string; ten: string }) => [r.k, r]))
  const doc = async (app: App) => {
    const ra = new Map<string, Toa>()
    const hang = [...rows]
    await Promise.all(Array.from({ length: 5 }, async () => {
      for (let t = hang.pop(); t; t = hang.pop()) {
        const r = await app.request(`/v1/properties/${encodeURIComponent(t.upi)}`)
        assert.equal(r.status, 200, `toà ${t.k} trả ${r.status}`)
        ra.set(t.k, ((await r.json()) as { data: Toa }).data)
      }
    }))
    return ra
  }
  ;[moi, cu] = await Promise.all([doc(a.app), doc(b.app)])
})
after(async () => { for (const f of don) await f() })

test("DA83-api-that/db-sach: bộ ca tự cấy vừa chạy trước mà DB đếm không có toà cấy nào; cấy một toà thì đỏ gọi tên", async () => {
  const c = new pg.Client({ connectionString: URL_LUOT })
  await c.connect()
  try {
    const soat = async () => (await c.query(SQL_CAY)).rows.map((r: { dong: string }) => r.dong)
    assert.deepEqual(await soat(), [], "DA83 DB đếm có toà cấy")
    await c.query("BEGIN")
    const { rows } = await c.query(`INSERT INTO public.asset_nodes (node_type, name, slug, aliases, meta, catalog_tier) VALUES ('subzone', 'TMDV', 'da83-thu-1', '{}', '{}', 'xac_minh') RETURNING id`)
    const k = "bld_01DA8300000000000000000001"
    await c.query("INSERT INTO public.buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')", [k, rows[0].id, `urn:vnre:upi:1:VN:VN-HN:${k}`])
    assert.deepEqual(await soat(), [`${k} ở TMDV`], "DA83 chiều đỏ: toà cấy không bị thấy")
  } finally {
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
  }
})

test("DA83-api-that/33-toa: đúng 33 toà đổi complexName so với PB42, đều từ tên cụm hay loại hàng sang null", (t) => {
  assert.ok(moi.size > 500 && moi.size === cu.size, `mới ${moi.size}, cũ ${cu.size} toà`)
  const doi = [...moi].filter(([k, d]) => d.complexName !== cu.get(k)!.complexName)
  const dem = Object.entries(Object.groupBy(doi, ([k]) => String(cu.get(k)!.complexName))).map(([ten, ds]) => `${ten} ${ds!.length}`).join(" · ")
  t.diagnostic(`${moi.size} toà, ${doi.length} toà đổi: ${dem}`)
  assert.equal(doi.length, 33)
  assert.deepEqual(doi.filter(([, d]) => d.complexName !== null).map(([k]) => k), [], "toà đổi sang một tên khác thay vì null")
})

test("DA83-api-that/truong-khac: mọi trường khác của mọi toà bằng nhau", () => {
  const lech = [...moi].flatMap(([k, d]) => Object.keys({ ...d, ...cu.get(k) }).filter((x) => x !== "complexName" && JSON.stringify(d[x]) !== JSON.stringify(cu.get(k)![x])).map((x) => `${k}.${x}`))
  assert.deepEqual(lech.slice(0, 10), [])
})

test("DA83-api-that/nut-building: toà ở ba nút building của Grand Park vẫn không có complexName", (t) => {
  const ds = [...moi].filter(([k]) => loai.get(k)!.loai === "building")
  t.diagnostic(`${ds.length} toà ở nút building`)
  assert.ok(ds.length > 0)
  assert.deepEqual(ds.filter(([, d]) => d.complexName !== null).map(([k]) => k), [])
})
