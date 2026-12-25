// danh-ba-nguoi-len-cloud.test.tsx — hồ sơ _acceptance/danh-ba-nguoi-len-cloud (NG5), E6, ca «NG5-AC-6/*». Hai lược đồ tạm cùng dòng cấy:
// M khuôn máy thu (055, 177, 060 phần 1, 079 phần 1 + 4, 151 áp thật; sale_offer_records, offer_project là bảng như các test NG2, NG3);
// C khuôn cloud (tệp DDL cloud thật của NG5; sale_offers và offer_registry_link là bảng; KHÔNG có sale_offer_records, offer_project,
// registry_events, registry_aliases; areas, asset_nodes là view trỏ M). Dòng của C chép từ M theo đúng CLOUD_ALLOW, LOCAL_ONLY_ROWS và
// bộ che bí danh tên (cheBiDanhTen) của pipeline/sync-cloud.mjs — không viết tay. Trang dựng bằng prerender của react-dom/static trên
// pool của app trỏ C với VERCEL=1; câu đọc máy thu chạy bằng client trỏ M. Mỗi phép đo có chiều đỏ trên cùng fixture, thông điệp ghim.
// Mọi SĐT là số bịa; tên nguồn giả chỉ nằm trong source_registry của M. Chạy trên DB của riêng lượt (M5 hoặc khi giữ khoá s4).
import React, { isValidElement, type ReactElement, type ReactNode } from "react"
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"
import { prerender } from "react-dom/static"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { buocTongHopNguoi } from "../../pipeline/lib/tong-hop-nguoi.mjs"
import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs"
import { BANG_NGUOI, CLOUD_ALLOW, DDL_NGUOI, LOCAL_ONLY_ROWS, cheBiDanhTen } from "../../pipeline/sync-cloud.mjs"
import type { User } from "../src/lib/auth"

const M = `ng5m_${process.pid}`
const C = `ng5c_${process.pid}`
process.env.DATABASE_URL = schemaUrl(C) // pool của app đọc lúc import — đặt TRƯỚC mọi import động: trang chạy trên khuôn cloud

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = resolve(APP, "..")
/** Mã trước vòng NG5 sửa câu đọc (đầu nhánh khi Task 5 bắt đầu; ba tệp people*.ts ở đây bằng bản trên main). */
const GOC = "6056cc462903b02ef88823e04c23c67d487c47b7"
const BA_TEP = ["people.ts", "people-loc.ts", "people-ho-so.ts"] as const
const admin = new pg.Client({ connectionString: localDbUrl() })
const sm = new pg.Client({ connectionString: schemaUrl(M) })
const sc = new pg.Client({ connectionString: schemaUrl(C) })
const AS_OF = "2026-12-16"

const K = (n: number) => `pty_${String(n).padStart(26, "0")}`
/** A: S03 đủ tên, SĐT, tài khoản, hồ sơ chat, sự kiện gộp · Mg: đã gộp vào A · B: S06, tên mang tên nguồn (cloud về NULL) · Cn: S06 số
 * suy ra từ tin · D: S05 không tin · Z: S03 chỉ tin nghỉ. */
const P = { A: K(1), Mg: K(2), B: K(3), Cn: K(4), D: K(5), Z: K(6) } as const
const SO = { a: "+84911500001", lh: "+84911500002", b: "+84911500003", c: "+84911500004" }
const TEN = { a: "Chị Năm Ngũ", cu: "Tên Cũ Ngũ", b: "Nguon Gia Ngu Bán Nhà", d: "Không Tin Ngũ" }
const KHU = { M1: "vn-ng5-m1", X: "vn-ng5-x", Y: "vn-ng5-y" }
const SDT_BAM = { gia: "abcdef0123456789abcdef0123456789", thay: "2026-07-07", nghi: "2026-07-08" }

const vn = (ngay: string, gio = "03:00:00") => `${ngay}T${gio}Z`
const nguoi = (key: string, source: string, status = "active", mergedInto: string | null = null) =>
  sm.query(`INSERT INTO parties (party_key, status, merged_into, source) VALUES ($1, $2, $3, $4)`, [key, status, mergedInto, source])
const biDanh = async (key: string, kind: string, value: string, source: string, thay = "2026-10-01") =>
  (await sm.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [key, kind, value, source, vn(thay)])).rows[0].id as number
const lienLac = (key: string, kind: string, value: string, rule: string) =>
  sm.query(
    `INSERT INTO party_contacts (party_key, kind, value, evidence_tier, method, rule_id, run_id) VALUES ($1, $2, $3, 'observed', 'parser', $4, 'ng5-thu')`,
    [key, kind, value, rule],
  )
let soTin = 0
async function tin(key: string, source: string, t: { khu?: string | null; nghi?: boolean; sdt?: string | null; kind?: string } = {}): Promise<string> {
  const id = `ng5-${++soTin}`
  await sm.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, offer_status, retired_at, retired_reason,
                                     first_seen, last_seen, source, originating_system_key, seller_phone)
     VALUES ($1, $2, 'apartment', 3000000000, 60, $3, 'active', CASE WHEN $4::boolean THEN now() END, CASE WHEN $4::boolean THEN 'het_trong_luot' END,
             $5, $5, $6, $1, $7)`,
    [id, t.kind ?? "sale", t.khu ?? null, t.nghi ?? false, vn("2026-12-10"), source, t.sdt ?? null],
  )
  await sm.query(
    `INSERT INTO party_roles (party_key, role, subject_key, evidence_tier, method, run_id) VALUES ($1, 'nguoi_dang', $2, 'fact', 'source_field', 'ng5-thu')`,
    [key, `${source}:${id}`],
  )
  return id
}
const khu = (id: string, ten: string, loai: string, cha: string | null) =>
  sm.query(
    `INSERT INTO areas (id, region_type, name, country_code, parent_id, geom) VALUES ($1, $2, $3, 'VN', $4,
       public.ST_GeomFromText('MULTIPOLYGON(((105.8 21.0,105.81 21.0,105.81 21.01,105.8 21.0)))', 4326))`,
    [id, loai, ten, cha],
  )
const duAn = async (ten: string) =>
  Number((await sm.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $1) RETURNING id`, [ten])).rows[0].id)
const ganDuAn = (offerId: string, node: number) =>
  sm.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, 'S03', $2, 'mot_du_an')`, [offerId, node])

let DA: { mot: number; hai: number } = { mot: 0, hai: 0 }
const TIN_SONG: Record<string, number> = {}

/** Chép M → C như lượt sync: cột CLOUD_ALLOW, dòng theo LOCAL_ONLY_ROWS, bí danh tên qua cheBiDanhTen; tin sống; nơi gắn dự án. */
async function chepLenCloud() {
  for (const t of BANG_NGUOI) {
    const cot = (CLOUD_ALLOW as Record<string, string[]>)[t].map((c) => `"${c}"`).join(", ")
    const loc = (LOCAL_ONLY_ROWS as Record<string, string>)[t]
    await admin.query(`TRUNCATE "${C}".${t}`)
    await admin.query(`INSERT INTO "${C}".${t} (${cot}) SELECT ${cot} FROM "${M}".${t}${loc ? ` WHERE ${loc}` : ""}`)
  }
  const entries = await docSourceNameEntries(sm)
  const { rows } = await admin.query<{ j: string }>(`SELECT row_to_json(a)::text AS j FROM "${C}".party_aliases a WHERE kind = 'ten' ORDER BY id`)
  const js = rows.map((r) => r.j)
  cheBiDanhTen(js, entries)
  for (const j of js) {
    const o = JSON.parse(j) as { id: number; value: string | null }
    if (o.value === null) await admin.query(`UPDATE "${C}".party_aliases SET value = NULL WHERE id = $1`, [o.id])
  }
  const cotCloud = (await admin.query<{ c: string }>(`SELECT column_name c FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'sale_offers'`, [C])).rows.map((r) => r.c)
  const cotMay = new Set((await admin.query<{ c: string }>(`SELECT column_name c FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'sale_offer_records'`, [M])).rows.map((r) => r.c))
  const chung = cotCloud.filter((c) => cotMay.has(c)).map((c) => `"${c}"`).join(", ")
  await admin.query(`TRUNCATE "${C}".sale_offers, "${C}".offer_registry_link`)
  await admin.query(`INSERT INTO "${C}".sale_offers (${chung}) SELECT ${chung} FROM "${M}".sale_offer_records WHERE retired_at IS NULL`)
  await admin.query(
    `INSERT INTO "${C}".offer_registry_link (offer_id, muc, project_node_id, xung_dot)
     SELECT offer_id, 'du_an', project_node_id, false FROM "${M}".offer_project WHERE status = 'mot_du_an'`,
  )
}

before(async () => {
  await admin.connect()
  for (const s of [M, C]) {
    await admin.query(`DROP SCHEMA IF EXISTS "${s}" CASCADE`)
    await admin.query(`CREATE SCHEMA "${s}"`)
    await admin.query(`CREATE FUNCTION "${s}".st_asgeojson(g public.geometry) RETURNS text LANGUAGE sql AS 'SELECT public.ST_AsGeoJSON(g)'`)
    await admin.query(
      `CREATE FUNCTION "${s}".st_simplifypreservetopology(g public.geometry, t float8) RETURNS public.geometry LANGUAGE sql
       AS 'SELECT public.ST_SimplifyPreserveTopology(g, t)'`,
    )
  }
  // ---- M: khuôn máy thu ----
  await admin.query(`CREATE TABLE "${M}".ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`)
  await admin.query(`CREATE TABLE "${M}".ref_field_lookup (LIKE public.ref_field_lookup INCLUDING ALL)`)
  await admin.query(`INSERT INTO "${M}".ref_lookup SELECT * FROM public.ref_lookup WHERE lookup_name IN ('assertion_method', 'evidence_tier', 'kind', 'property_type')`)
  await admin.query(`CREATE TABLE "${M}".source_registry (code text PRIMARY KEY, real_name text, source_ids text[])`)
  await admin.query(`INSERT INTO "${M}".source_registry VALUES ('S03', NULL), ('S05', NULL), ('S06', NULL), ('S07', 'Nguon Gia Ngu')`)
  for (const b of ["sale_offer_records", "areas", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${M}".${b} (LIKE public.${b} INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`)
  }
  await admin.query(`CREATE TABLE "${M}".offer_project (offer_id text, source text, project_node_id bigint, status text)`)
  await sm.connect()
  await sm.query(readFileSync(join(ROOT, "db/migrations/055_danh_ba_nguoi.sql"), "utf8"))
  await sm.query(readFileSync(join(ROOT, "db/migrations/177_party_aliases.sql"), "utf8"))
  const m060 = readFileSync(join(ROOT, "db/migrations/060_sdt_e164.sql"), "utf8")
  await sm.query(m060.slice(m060.indexOf("-- ---- 1."), m060.indexOf("-- ---- 2.")))
  const m079 = readFileSync(join(ROOT, "db/migrations/079_lien_lac_nguoi.sql"), "utf8")
  await sm.query(m079.slice(m079.indexOf("-- ---- 1."), m079.indexOf("-- ---- 2.")))
  await sm.query(m079.slice(m079.indexOf("-- ---- 4.")))
  await sm.query(`ALTER TABLE party_contacts DROP CONSTRAINT IF EXISTS party_contacts_rule_id_check`)
  await sm.query(`ALTER TABLE party_contacts ADD CONSTRAINT party_contacts_rule_id_check CHECK (rule_id IN ('so_tren_tin', 'so_trong_bai', 's03_ho_so_theo_tai_khoan'))`)
  await sm.query(readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8"))
  await sm.query(
    `INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order)
     VALUES ('contact_rule', 's03_ho_so_theo_tai_khoan', NULL, 'Hồ sơ chat theo mã tài khoản', true, 3) ON CONFLICT DO NOTHING`,
  )

  await khu(KHU.M1, "Thị Trường Ngũ", "market", null)
  await khu(KHU.X, "Phường Ngũ X", "submarket", KHU.M1)
  await khu(KHU.Y, "Phường Ngũ Y", "submarket", KHU.M1)
  DA = { mot: await duAn("Dự Án Ngũ Một"), hai: await duAn("Dự Án Ngũ Hai") }

  await nguoi(P.A, "S03")
  await biDanh(P.A, "ten", TEN.a, "S03", "2026-11-01")
  await sm.query(`UPDATE registry_aliases SET retired_at = $2 WHERE id = $1`, [await biDanh(P.A, "ten", TEN.cu, "S03", "2026-08-01"), vn("2026-11-20")])
  await biDanh(P.A, "tai_khoan_nguon", "acc-a3", "S03")
  await biDanh(P.A, "sdt", SO.a, "S03")
  // Số băm đời trước (SD3): khác biệt duy nhất có chủ đích giữa câu cũ (registry_aliases) và câu mới (party_aliases) ở máy thu.
  await sm.query(`UPDATE registry_aliases SET retired_at = $2 WHERE id = $1`, [await biDanh(P.A, "sdt_bam", SDT_BAM.gia, "S03", SDT_BAM.thay), vn(SDT_BAM.nghi)])
  await lienLac(P.A, "sdt", SO.lh, "so_tren_tin")
  await lienLac(P.A, "chat_profile", "chat-a3", "s03_ho_so_theo_tai_khoan")
  const aTin = [await tin(P.A, "S03", { khu: KHU.X }), await tin(P.A, "S03", { khu: KHU.X }), await tin(P.A, "S03", { khu: KHU.Y })]
  await tin(P.A, "S03", { khu: KHU.X, nghi: true })
  for (const o of aTin.slice(0, 2)) await ganDuAn(o, DA.mot)
  await nguoi(P.Mg, "S03", "merged", P.A)
  await biDanh(P.Mg, "tai_khoan_nguon", "acc-m3", "S03")
  await sm.query(
    `INSERT INTO registry_events (object_key, kind, related_keys, reason, changed_by, at) VALUES ($1, 'gop', ARRAY[$1, $2], 'thu', 'ng5-thu', $3)`,
    [P.Mg, P.A, vn("2026-11-10", "17:00:00")],
  )

  await nguoi(P.B, "S06")
  await biDanh(P.B, "ten", TEN.b, "S06")
  await biDanh(P.B, "tai_khoan_nguon", "acc-b6", "S06")
  await biDanh(P.B, "sdt", SO.b, "S06")
  for (let i = 0; i < 4; i++) await ganDuAn(await tin(P.B, "S06", { khu: KHU.Y, kind: i === 3 ? "rent_lt" : "sale" }), DA.hai)

  await nguoi(P.Cn, "S06")
  for (let i = 0; i < 2; i++) await tin(P.Cn, "S06", { khu: KHU.X, sdt: SO.c })
  await tin(P.Cn, "S06", { khu: KHU.X, nghi: true, sdt: SO.c })

  await nguoi(P.D, "S05")
  await biDanh(P.D, "ten", TEN.d, "S05")
  await nguoi(P.Z, "S03")
  await tin(P.Z, "S03", { nghi: true })
  Object.assign(TIN_SONG, { [P.A]: 3, [P.B]: 4, [P.Cn]: 2, [P.D]: 0, [P.Z]: 0 })

  await buocTongHopNguoi(sm, { asOf: AS_OF, runId: "ng5-thu", log: () => {} })

  // ---- C: khuôn cloud ----
  await admin.query(`CREATE TABLE "${C}".ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`)
  await admin.query(`INSERT INTO "${C}".ref_lookup SELECT * FROM "${M}".ref_lookup`)
  for (const v of ["areas", "asset_nodes"]) await admin.query(`CREATE VIEW "${C}".${v} AS SELECT * FROM "${M}".${v}`)
  const cotTin = (CLOUD_ALLOW as Record<string, string[]>).sale_offers.filter((x) => x !== "originating_system_key").map((x) => `"${x}"`).join(", ")
  await admin.query(`CREATE TABLE "${C}".sale_offers AS SELECT ${cotTin} FROM public.sale_offers LIMIT 0`)
  await admin.query(`CREATE TABLE "${C}".offer_registry_link (offer_id text PRIMARY KEY, muc text, project_node_id bigint, xung_dot boolean)`)
  await sc.connect()
  // Tệp DDL cloud thật. Vai anon, authenticated là vai toàn cụm: không dựng ở đây (E5 đo REVOKE trong giao dịch lùi) — thiếu thì bỏ
  // đúng câu REVOKE, mọi câu khác chạy nguyên.
  const coVai = (await admin.query(`SELECT count(*)::int n FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`)).rows[0].n === 2
  const ddl = readFileSync(join(ROOT, DDL_NGUOI), "utf8")
  await sc.query(coVai ? ddl : ddl.replace(/^REVOKE[^;]*;/gm, ""))
  await chepLenCloud()
})

after(async () => {
  for (const c of [sm, sc]) await c.end().catch(() => {})
  for (const s of [C, M]) await admin.query(`DROP SCHEMA IF EXISTS "${s}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  rmSync(join(APP, "tests", `.ng5-cu-${process.pid}`), { recursive: true, force: true })
})

// ---- Đếm lỗi «quan hệ không tồn tại» (42P01) trên mọi câu của pool app và client cloud ----

let loi42 = 0
const bat42 = (e: unknown) => {
  if ((e as { code?: string })?.code === "42P01") loi42++
  throw e
}
type Q = Pick<pg.Client, "query">
/** Client cloud có đếm 42P01. */
const qc: Q = { query: ((...a: unknown[]) => (sc.query as (...x: unknown[]) => Promise<unknown>)(...a).catch(bat42)) as Q["query"] }
before(async () => {
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool) as (...x: unknown[]) => Promise<unknown>
  ;(pool as unknown as { query: unknown }).query = (...a: unknown[]) => goc(...a).catch(bat42)
})

// ---- Dựng ----

async function dung(el: ReactNode): Promise<string> {
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  const { prelude } = await prerender(<AppRouterContext.Provider value={router as never}>{el}</AppRouterContext.Provider>, {
    onError: () => {},
    progressiveChunkSize: Infinity,
  })
  let s = ""
  const dec = new TextDecoder()
  for await (const c of prelude as unknown as AsyncIterable<Uint8Array>) s += dec.decode(c, { stream: true })
  return s + dec.decode()
}
const chu = (h: string) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ")
function vung(h: string, ma: string): string {
  const i = h.indexOf(`data-ho-so-vung="${ma}"`)
  if (i < 0) return ""
  const j = h.indexOf("data-ho-so-vung=", i + 20)
  return h.slice(i, j < 0 ? undefined : j)
}
const user = (role: string | null): User | null => (role ? ({ id: `usr_${role}`, email: `${role}@local.test`, plan: "free", role } as User) : null)
const ADMIN = user("admin") as User

async function trangDs(u: User, loc: Record<string, unknown> = {}) {
  const { PeopleContent } = await import("../src/components/ops/people/people-content")
  const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
  return dung(await PeopleContent({ user: u, loc: { ...LOC_TRONG, ...loc } as never }))
}
async function trangNguoi(u: User, partyKey: string, sp: { tt?: string } = {}) {
  const { PersonContent } = await import("../src/components/ops/people/person-content")
  return dung(await PersonContent({ user: u, partyKey, ...sp }))
}

/** Bản chép một tệp của app vào app/tests/.ng5-cu-<pid>/ (để «@/» còn giải), đổi các chỗ trong `doi`. */
let soBanChep = 0
async function banChep<T>(rel: string, doi: [string, string][]): Promise<T> {
  let src = readFileSync(join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `bản chép không áp được: ${tu}`)
    src = src.replace(tu, () => thanh)
  }
  const thuMuc = join(APP, "tests", `.ng5-cu-${process.pid}`)
  mkdirSync(thuMuc, { recursive: true })
  src = src.replace(/from "\.\/([\w-]+)"/g, (_m, ten: string) => {
    const p = join(APP, dirname(rel), ten)
    let duoi = ".tsx"
    try {
      readFileSync(`${p}.tsx`)
    } catch {
      duoi = ".ts"
    }
    return `from "${pathToFileURL(p).href}${duoi}"`
  })
  const f = join(thuMuc, `ban-${++soBanChep}.tsx`)
  writeFileSync(f, src.startsWith(`"use client"`) ? src.replace(`"use client"`, `"use client"\nimport React from "react"`) : `import React from "react"\n${src}`)
  return import(pathToFileURL(f).href) as Promise<T>
}

type PeopleMod = typeof import("../src/lib/ops/people")
type LocMod = typeof import("../src/lib/ops/people-loc")
type HoSoMod = typeof import("../src/lib/ops/people-ho-so")
type Bo = { people: PeopleMod; loc: LocMod; hoSo: HoSoMod }
const REACT = pathToFileURL(createRequire(join(APP, "package.json")).resolve("react")).href

/**
 * Bộ ba (hoặc bốn) tệp câu đọc chép sang thư mục tạm: `ngu` là nội dung từng tệp theo tên. Import «../x» và «./people-loc-url» trỏ
 * tuyệt đối về bản thật; «./people», «./people-loc», «./people-nguon», «./people-ho-so» trỏ bản chép cạnh nhau.
 */
async function napBo(ngu: Record<string, string>): Promise<Bo> {
  const thuMuc = mkdtempSync(join(tmpdir(), "ng5-bo-"))
  for (const [ten, src] of Object.entries(ngu)) {
    const ra = src
      .replace(/from "\.\.\/([\w.-]+)"/g, (_m, t: string) => `from "${pathToFileURL(join(APP, `src/lib/${t}.ts`)).href}"`)
      .replace(/from "\.\/(people-loc-url)"/g, (_m, t: string) => `from "${pathToFileURL(join(APP, `src/lib/ops/${t}.ts`)).href}"`)
      .replace(`from "react"`, `from "${REACT}"`)
    writeFileSync(join(thuMuc, ten), ra)
  }
  const nap = (t: string) => import(pathToFileURL(join(thuMuc, t)).href)
  return { people: await nap("people.ts"), loc: await nap("people-loc.ts"), hoSo: await nap("people-ho-so.ts") }
}
const tepMoi = (ten: string) => readFileSync(join(APP, "src/lib/ops", ten), "utf8")
/** Bản câu cũ: ba tệp ở commit GOC (trước vòng NG5 sửa), đọc thẳng từ git. */
const boCu = () => napBo(Object.fromEntries(BA_TEP.map((t) => [t, execFileSync("git", ["show", `${GOC}:app/src/lib/ops/${t}`], { cwd: ROOT, encoding: "utf8" })])))
/** Bản đột biến của bốn tệp hiện tại: `doi` = [tệp, từ, thành]. */
function boDot(doi: [string, string, string][]): Promise<Bo> {
  const ngu: Record<string, string> = Object.fromEntries([...BA_TEP, "people-nguon.ts"].map((t) => [t, tepMoi(t)]))
  for (const [t, tu, thanh] of doi) {
    assert.equal(ngu[t].split(tu).length, 2, `đột biến lệch mã: ${tu}`)
    ngu[t] = ngu[t].replace(tu, () => thanh)
  }
  return napBo(ngu)
}
async function boMoi(): Promise<Bo> {
  return {
    people: await import("../src/lib/ops/people"),
    loc: await import("../src/lib/ops/people-loc"),
    hoSo: await import("../src/lib/ops/people-ho-so"),
  }
}

const LOC_DS = async () => {
  const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
  return [
    LOC_TRONG,
    { ...LOC_TRONG, project: String(DA.mot) },
    { ...LOC_TRONG, project: String(DA.hai) },
    { ...LOC_TRONG, area: KHU.X },
    { ...LOC_TRONG, area: KHU.M1 },
    { ...LOC_TRONG, area: "unknown" },
    { ...LOC_TRONG, area: KHU.Y, project: String(DA.hai) },
    { ...LOC_TRONG, contact: "verified" as const },
    { ...LOC_TRONG, empty: true },
    { ...LOC_TRONG, source: "S06" },
    { ...LOC_TRONG, q: TEN.a },
    { ...LOC_TRONG, q: "0911 500 003" },
  ]
}
const KHOA = Object.values(P)

/** Mọi câu đọc của ba tệp trên một client; `bo` chọn bản mã. Kết quả gom một đối tượng để so sâu. */
async function chayHet(bo: Bo, q: Q) {
  const ra: Record<string, unknown> = {}
  ra.tongQuan = await bo.people.danhBaTongQuan(q as never)
  for (const [i, loc] of [{ source: null, q: "", page: 1 }, { source: "S06", q: "", page: 1 }, { source: null, q: TEN.a, page: 1 }, { source: null, q: "0911500001", page: 1 }].entries())
    ra[`nguoi${i}`] = await bo.people.danhSachNguoi(loc, q as never)
  ra.coNg1 = await bo.loc.coNg1(q as never)
  ra.mucKhu = await bo.loc.mucLocKhu(q as never)
  ra.mucDuAn = await bo.loc.mucLocDuAn(q as never)
  for (const [i, loc] of (await LOC_DS()).entries())
    for (const xem of [true, false]) {
      const lc = await bo.loc.chuanHoaLoc(loc, xem, q as never)
      ra[`hangSo${i}${xem}`] = await bo.loc.hangSo(lc, q as never)
      ra[`ds${i}${xem}`] = await bo.loc.danhSachMoiGioi(lc, xem, q as never)
    }
  for (const k of KHOA) {
    ra[`mot${k}`] = await bo.people.motNguoi(k, q as never)
    ra[`dau${k}`] = await bo.hoSo.hoSoDau(k, q as never)
    const ng1 = await bo.hoSo.docNg1(k, q as never)
    ra[`ng1${k}`] = ng1
    ra[`lienHe${k}`] = await bo.hoSo.docLienHe(k, q as never)
    ra[`phanRa${k}`] = await bo.hoSo.docPhanRa(k, q as never)
    ra[`vung${k}`] = await bo.hoSo.docVungHoatDong(k, q as never)
    for (const tt of ["tat-ca", "dang-rao", "da-nghi"] as const) ra[`tin${k}${tt}`] = await bo.hoSo.docTin(k, { tt, trang: 1 }, q as never)
    ra[`lichSu${k}`] = await bo.hoSo.docLichSu(k, ng1, q as never)
    ra[`bangChung${k}`] = await bo.hoSo.docBangChung(k, q as never)
  }
  return ra
}

/**
 * Kết quả câu cũ → hình của câu mới trên máy thu: chỉ hai kiểu trả về mới (lịch sử, danh sách tin mang cờ `chiMayThu: false`). Bí danh
 * `sdt_bam` vẫn có ở máy thu (GS phán lối a 20/12: people-nguon.ts cộng nó vào view 177), nên mọi giá trị khác bằng y nguyên.
 */
function hinhMoi(cu: Record<string, unknown>): Record<string, unknown> {
  const ra = structuredClone(cu)
  for (const k of KHOA) {
    ra[`lichSu${k}`] = { suKien: ra[`lichSu${k}`], chiMayThu: false }
    for (const tt of ["tat-ca", "dang-rao", "da-nghi"]) ra[`tin${k}${tt}`] = { ...(ra[`tin${k}${tt}`] as object), chiMayThu: false }
  }
  return ra
}

// ---- Ca ----

test("NG5-AC-6/danh-sach: /ops/people trên khuôn cloud đọc danh bạ, bộ lọc ra đúng tập như máy thu", async () => {
  process.env.VERCEL = "1"
  try {
    const h = await trangDs(ADMIN)
    assert.doesNotMatch(h, /Chỉ ở máy thu/, "NG5-AC-6 cloud vẫn chặn danh bạ")
    for (const k of [P.A, P.B, P.Cn]) assert.ok(h.includes(k), `NG5-AC-6 danh sách thiếu người ${k}`)
    // Lọc dự án qua offer_registry_link (Hỏi-7): Dự Án Ngũ Một chỉ có tin của A, Dự Án Ngũ Hai chỉ có tin của B.
    for (const [da, ai] of [[DA.mot, P.A], [DA.hai, P.B]] as const) {
      const hd = await trangDs(ADMIN, { project: String(da) })
      assert.ok(hd.includes(ai) && KHOA.filter((k) => k !== ai).every((k) => !hd.includes(`/ops/people/${k}`)), "NG5-AC-6 lọc dự án trên cloud lệch")
    }
    const hx = await trangDs(ADMIN, { area: KHU.X })
    assert.ok(hx.includes(P.A) && hx.includes(P.Cn) && !hx.includes(`/ops/people/${P.B}`), "NG5-AC-6 lọc khu trên cloud lệch")
    const hs = await trangDs(ADMIN, { contact: "verified" })
    assert.ok(hs.includes(P.A) && hs.includes(P.B) && !hs.includes(`/ops/people/${P.Cn}`), "NG5-AC-6 lọc Sẵn sàng gọi trên cloud lệch")
  } finally {
    delete process.env.VERCEL
  }
  // Hàm đọc hai phía trên mọi bộ lọc: cloud = máy thu, trừ tên mang tên nguồn (NULL) và mã tài khoản S03 (ở lại máy thu).
  const bo = await boMoi()
  for (const loc of await LOC_DS()) {
    const lm = await bo.loc.chuanHoaLoc(loc, true, sm)
    const lc = await bo.loc.chuanHoaLoc(loc, true, qc)
    assert.deepEqual(lc, lm)
    assert.deepEqual(await bo.loc.hangSo(lc, qc), await bo.loc.hangSo(lm, sm), "NG5-AC-6 hàng số cloud lệch máy thu")
    const [dc, dm] = [await bo.loc.danhSachMoiGioi(lc, true, qc), await bo.loc.danhSachMoiGioi(lm, true, sm)]
    const bo2 = (r: { rows: Record<string, unknown>[] }) => ({ ...r, rows: r.rows.map(({ ten: _t, taiKhoan: _k, ...x }) => x) })
    assert.deepEqual(bo2(dc), bo2(dm), `NG5-AC-6 danh sách cloud lệch máy thu (${JSON.stringify(loc)})`)
    for (const r of dc.rows) {
      const m = dm.rows.find((x) => x.partyKey === r.partyKey)!
      assert.equal(r.ten, m.ten === TEN.b ? null : m.ten, "NG5-AC-6 tên trên cloud")
      assert.equal(r.taiKhoan, r.source === "S03" ? null : m.taiKhoan, "NG5-AC-6 tài khoản trên cloud")
    }
  }
  assert.deepEqual(await bo.loc.mucLocKhu(qc), await bo.loc.mucLocKhu(sm), "NG5-AC-6 mục lọc khu lệch")
  assert.deepEqual(await bo.loc.mucLocDuAn(qc), await bo.loc.mucLocDuAn(sm), "NG5-AC-6 mục lọc dự án lệch")
  // Chiều đỏ 1: giữ vế VERCEL như trước vòng → trang cloud vẫn «Chỉ ở máy thu».
  const giu = await banChep<{ PeopleContent: (p: unknown) => Promise<ReactElement> }>("src/components/ops/people/people-content.tsx", [
    [`if (await localOnlyTable("parties"))`, `if (process.env.VERCEL === "1" || (await localOnlyTable("parties")))`],
  ])
  process.env.VERCEL = "1"
  try {
    const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
    const h = await dung(await giu.PeopleContent({ user: ADMIN, loc: LOC_TRONG }))
    assert.throws(() => assert.doesNotMatch(h, /Chỉ ở máy thu/, "NG5-AC-6 cloud vẫn chặn danh bạ"), /NG5-AC-6 cloud vẫn chặn danh bạ/)
  } finally {
    delete process.env.VERCEL
  }
  // Chiều đỏ 2: quan hệ dự án trên cloud sai trạng thái → lọc dự án rỗng.
  const dot = await boDot([["people-nguon.ts", `'mot_du_an'::text AS status`, `'khac'::text AS status`]])
  const lc = await dot.loc.chuanHoaLoc({ ...(await LOC_DS())[1] }, true, qc)
  const rong = await dot.loc.danhSachMoiGioi(lc, true, qc)
  assert.throws(() => assert.deepEqual(rong.rows.map((r) => r.partyKey), [P.A], "NG5-AC-6 lọc dự án trên cloud lệch"), /NG5-AC-6 lọc dự án trên cloud lệch/)
})

test("NG5-AC-6/ho-so: hồ sơ một người trên khuôn cloud đủ bảy vùng; lịch sử gộp và tin đã nghỉ hiện «Chỉ ở máy thu»", async () => {
  process.env.VERCEL = "1"
  try {
    const h = await trangNguoi(ADMIN, P.A)
    assert.doesNotMatch(chu(h).slice(0, 400), /Chỉ ở máy thu/, "NG5-AC-6 cloud vẫn chặn hồ sơ")
    for (const v of ["lien-he", "hang-so", "vung-hoat-dong", "danh-sach-tin", "lich-su", "chan-dung", "bang-chung"]) {
      const x = vung(h, v)
      assert.ok(x, `NG5-AC-6 thiếu vùng ${v}`)
      assert.ok(!x.includes("data-ho-so-loi"), `NG5-AC-6 vùng ${v} lỗi`)
    }
    assert.ok(vung(h, "lich-su").includes(`data-ho-so-chi-may-thu="su-kien"`), "NG5-AC-6 lịch sử gộp không báo «Chỉ ở máy thu»")
    assert.ok(chu(vung(h, "vung-hoat-dong")).includes("Dự Án Ngũ Một"), "NG5-AC-6 dự án của người thiếu")
    assert.match(chu(vung(h, "bang-chung")), /Sự kiện danh bạ chỉ ở máy thu/)
    const nghi = await trangNguoi(ADMIN, P.A, { tt: "da-nghi" })
    assert.ok(vung(nghi, "danh-sach-tin").includes(`data-ho-so-chi-may-thu="tin-nghi"`), "NG5-AC-6 tin nghỉ không báo «Chỉ ở máy thu»")
  } finally {
    delete process.env.VERCEL
  }
  const bo = await boMoi()
  for (const k of KHOA) {
    const t = await bo.hoSo.docTin(k, { tt: "tat-ca", trang: 1 }, qc)
    assert.equal(t.tong, TIN_SONG[k] ?? 0, `NG5-AC-6 số tin của ${k} lệch số cấy trên sale_offers`)
    assert.equal(t.dem.daNghi, null)
    assert.deepEqual(await bo.hoSo.docPhanRa(k, qc), await bo.hoSo.docPhanRa(k, sm), "NG5-AC-6 phân rã cloud lệch máy thu")
    assert.deepEqual(await bo.hoSo.docNg1(k, qc), await bo.hoSo.docNg1(k, sm), "NG5-AC-6 số NG1 cloud lệch máy thu")
  }
  const pr = await bo.hoSo.docPhanRa(P.A, qc)
  assert.deepEqual(pr.duAn.map((d) => [d.nodeId, d.soTin]), [[String(DA.mot), 2]], "NG5-AC-6 dự án của người lệch offer_registry_link")
  assert.equal((await bo.hoSo.docLichSu(P.A, null, qc)).chiMayThu, true)
  assert.equal((await bo.hoSo.docBangChung(P.A, qc)).soSuKien, null)
  // Chiều đỏ: vùng tin bỏ nhánh «Chỉ ở máy thu» → lọc Đã nghỉ thành bảng rỗng câm.
  const { VungTin } = await banChep<typeof import("../src/components/ops/people/person-tin")>("src/components/ops/people/person-tin.tsx", [
    ["{chiMayThu ? (", "{false ? ("],
  ])
  const cam = await dung(await VungTin({ partyKey: P.A, loc: { tt: "da-nghi", trang: 1 } }))
  assert.throws(() => assert.ok(cam.includes(`data-ho-so-chi-may-thu="tin-nghi"`), "NG5-AC-6 tin nghỉ không báo «Chỉ ở máy thu»"), /NG5-AC-6 tin nghỉ không báo/)
})

test("NG5-AC-6/khong-42p01: mọi trang, mọi bộ lọc, mọi vùng trên khuôn cloud — 0 lỗi quan hệ không tồn tại", async () => {
  loi42 = 0
  process.env.VERCEL = "1"
  try {
    for (const loc of await LOC_DS()) await trangDs(ADMIN, loc)
    for (const k of KHOA) for (const tt of [undefined, "dang-rao", "da-nghi"]) await trangNguoi(ADMIN, k, tt ? { tt } : {})
  } finally {
    delete process.env.VERCEL
  }
  await chayHet(await boMoi(), qc)
  assert.equal(loi42, 0, "NG5-AC-6 lỗi 42P01 trên cloud")
  // Chiều đỏ: tin của người nối thẳng bảng bản ghi máy thu → 42P01 trên cloud.
  const dot = await boDot([["people-ho-so.ts", "JOIN ${bangTin(n)} o ON o.source = left(r.subject_key, 3)", "JOIN sale_offer_records o ON o.source = left(r.subject_key, 3)"]])
  await dot.hoSo.docTin(P.A, { tt: "tat-ca", trang: 1 }, qc).catch(() => {})
  assert.throws(() => assert.equal(loi42, 0, "NG5-AC-6 lỗi 42P01 trên cloud"), /NG5-AC-6 lỗi 42P01 trên cloud/)
})

type PageMod = { default: (p: unknown) => Promise<ReactNode> }
const g = globalThis as unknown as { __NG5_NGUOI: User | null }
const STUB: [string, string] = [
  `import { getSessionUser } from "@/lib/auth"`,
  `const getSessionUser = async () => (globalThis as unknown as { __NG5_NGUOI: unknown }).__NG5_NGUOI as never`,
]
function timPhanTu(node: ReactNode, loai: unknown): ReactElement<Record<string, unknown>> | null {
  if (!isValidElement(node)) {
    if (Array.isArray(node)) for (const c of node) {
      const r = timPhanTu(c, loai)
      if (r) return r
    }
    return null
  }
  if (node.type === loai) return node as ReactElement<Record<string, unknown>>
  return timPhanTu((node.props as { children?: ReactNode }).children, loai)
}
/** Page thật (cổng vai của page) rồi nội dung async mà page trao. */
async function quaPage(rel: string, loai: unknown, role: string | null, props: Record<string, unknown>) {
  const mod = await banChep<PageMod>(rel, [STUB])
  g.__NG5_NGUOI = user(role)
  const cay = await mod.default(props)
  const el = timPhanTu(cay, loai)
  return el ? dung(await (loai as (p: unknown) => Promise<ReactNode>)(el.props)) : dung(cay)
}

test("NG5-AC-6/vai: owner, admin, ops thấy giá trị bí danh trên cloud; Người xem thấy số đếm và mã, không thấy tên, SĐT, tài khoản", async () => {
  const { PeopleContent } = await import("../src/components/ops/people/people-content")
  const { PersonContent } = await import("../src/components/ops/people/person-content")
  const ds = (role: string | null) => quaPage("src/app/ops/people/page.tsx", PeopleContent, role, { searchParams: Promise.resolve({}) })
  const mot = (role: string | null, k: string) =>
    quaPage("src/app/ops/people/[partyKey]/page.tsx", PersonContent, role, { params: Promise.resolve({ partyKey: k }), searchParams: Promise.resolve({}) })
  process.env.VERCEL = "1"
  try {
    for (const role of ["owner", "admin", "ops"]) {
      // Bảng môi giới hiện tên và «Số chính»; tài khoản chỉ hiện ở thẻ liên hệ của hồ sơ.
      const h = chu(await ds(role))
      assert.ok(h.includes(TEN.a), `NG5-AC-6 ${role} không thấy bí danh ${TEN.a} trên cloud`)
      assert.match(h, /0911\s?500\s?00[1-4]/, `NG5-AC-6 ${role} không thấy số trên cloud`)
      const hb = chu(await mot(role, P.B))
      assert.ok(hb.includes("acc-b6"), `NG5-AC-6 ${role} không thấy bí danh acc-b6 trên cloud`)
      assert.ok(!hb.includes("Nguon Gia"), "NG5-AC-6 tên mang tên nguồn lọt lên trang")
      assert.ok(chu(await mot(role, P.A)).includes(TEN.a), `NG5-AC-6 ${role} không thấy tên trong hồ sơ`)
    }
    const v = (await ds("viewer")) + (await mot("viewer", P.A)) + (await mot("viewer", P.B))
    assert.ok(v.includes(P.A), "NG5-AC-6 Người xem không thấy mã người")
    for (const x of [TEN.a, TEN.cu, "acc-a3", "acc-b6", "chat-a3", "0911 500 00", "911500"]) assert.ok(!chu(v).includes(x), `NG5-AC-6 Người xem thấy ${x}`)
    assert.match(chu(await ds(null)), /Cần đăng nhập ops/)
    assert.match(chu(await mot(null, P.A)), /Cần đăng nhập ops/)
    // Chiều đỏ 1: chỗ che dùng canAccessOps → Người xem thấy bí danh.
    const lo = await banChep<{ PeopleContent: (p: unknown) => Promise<ReactElement> }>("src/components/ops/people/people-content.tsx", [
      [`import { xemNoiDungTin } from "@/lib/ops-access"`, `import { canAccessOps as xemNoiDungTin } from "@/lib/ops-access"`],
    ])
    const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
    const hlo = chu(await dung(await lo.PeopleContent({ user: user("viewer"), loc: LOC_TRONG })))
    assert.throws(() => assert.ok(!hlo.includes(TEN.a), "NG5-AC-6 Người xem thấy bí danh"), /NG5-AC-6 Người xem thấy bí danh/)
    // Chiều đỏ 2: cloud dùng sổ tên nguồn rỗng (đóng chặt) thay dấu «đã che ở sync» → vai ops chỉ thấy «—».
    const dong = await banChep<{ PeopleContent: (p: unknown) => Promise<ReactElement> }>("src/components/ops/people/people-content.tsx", [
      [`xem ? soCheBiDanh() : Promise.resolve([]),\n  ])\n  return (\n    <PeopleView\n      mode="local"`, `Promise.resolve([]),\n  ])\n  return (\n    <PeopleView\n      mode="local"`],
      [`xem ? soCheBiDanh() : Promise.resolve([]),`, `Promise.resolve([]),`],
    ])
    const hdong = chu(await dung(await dong.PeopleContent({ user: user("ops"), loc: LOC_TRONG })))
    assert.throws(() => assert.ok(hdong.includes(TEN.a), "NG5-AC-6 ops không thấy bí danh trên cloud"), /NG5-AC-6 ops không thấy bí danh trên cloud/)
  } finally {
    delete process.env.VERCEL
  }
})

test("NG5-AC-6/khong-parties: DB không có bảng parties → «Chỉ ở máy thu» ở cấp trang, 0 truy vấn tới danh bạ", async () => {
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool) as (...x: unknown[]) => Promise<unknown>
  let soTruyVan = 0
  ;(pool as unknown as { query: unknown }).query = (text: string, ...rest: unknown[]) => {
    if (typeof text === "string" && /\b(parties|party_roles|party_aliases|party_contacts|party_activity_\w+)\b/.test(text) && !/to_regclass/.test(text)) soTruyVan++
    return goc(text, ...rest)
  }
  process.env.VERCEL = "1"
  await sc.query(`ALTER TABLE parties RENAME TO parties_vang`)
  try {
    for (const h of [await trangDs(ADMIN), await trangNguoi(ADMIN, P.A)]) assert.match(h, /Chỉ ở máy thu/, "NG5-AC-6 thiếu bảng mà không báo")
    assert.equal(soTruyVan, 0, "NG5-AC-6 thiếu bảng vẫn truy vấn")
    // Chiều đỏ: bỏ chốt thiếu bảng → trang truy vấn danh bạ.
    const dot = await banChep<{ PeopleContent: (p: unknown) => Promise<ReactElement> }>("src/components/ops/people/people-content.tsx", [
      [`if (await localOnlyTable("parties"))`, `if (false)`],
    ])
    const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
    await dot.PeopleContent({ user: ADMIN, loc: LOC_TRONG }).then((el) => dung(el)).catch(() => "")
    assert.throws(() => assert.equal(soTruyVan, 0, "NG5-AC-6 thiếu bảng vẫn truy vấn"), /NG5-AC-6 thiếu bảng vẫn truy vấn/)
  } finally {
    await sc.query(`ALTER TABLE parties_vang RENAME TO parties`)
    delete process.env.VERCEL
    ;(pool as unknown as { query: unknown }).query = goc
  }
})

test("NG5-AC-6/may-thu: trên khuôn máy thu mọi câu đọc ra đúng kết quả của câu trước vòng (kể cả bí danh sdt_bam); cả khi chưa áp 177", async () => {
  const cu = await chayHet(await boCu(), sm)
  const mong = hinhMoi(cu)
  const moi = await chayHet(await boMoi(), sm)
  assert.deepEqual(moi, mong, "NG5-AC-6 máy thu lệch câu cũ")
  // Chưa áp 177 (khoảng giữa gộp và áp, hay bản chép DB máy thu cũ): lối dự phòng đọc bảng khung với đúng bộ lọc của view.
  await sm.query("BEGIN")
  try {
    await sm.query("DROP VIEW party_aliases")
    assert.deepEqual(await chayHet(await boMoi(), sm), mong, "NG5-AC-6 máy thu chưa áp 177 lệch câu cũ")
  } finally {
    await sm.query("ROLLBACK")
  }
  const thuMuc = join(ROOT, ".acceptance-runs/danh-ba-nguoi-len-cloud")
  mkdirSync(thuMuc, { recursive: true })
  writeFileSync(
    join(thuMuc, "e6-may-thu.json"),
    JSON.stringify({ goc: GOC, so_ket_qua: Object.keys(mong).length, giu_sdt_bam: true, khop: true }, null, 2),
  )
  // Chiều đỏ: vị từ tin sống ở máy thu thành TRUE → tin nghỉ lọt, lệch câu cũ.
  const dot = await boDot([["people-nguon.ts", "return n.cloud ? \"TRUE\" : `${o}.retired_at IS NULL`", "return \"TRUE\""]])
  const lech = await chayHet(dot, sm)
  assert.throws(() => assert.deepEqual(lech, mong, "NG5-AC-6 máy thu lệch câu cũ"), /NG5-AC-6 máy thu lệch câu cũ/)
})

test("NG5-AC-6/khong-sdt-bam: đường cloud không chở bí danh sdt_bam (Hỏi-1); máy thu vẫn hiện nó", async () => {
  const ngoai = `kind NOT IN ('ten', 'tai_khoan_nguon', 'sdt')`
  assert.equal((await sc.query(`SELECT count(*)::int AS n FROM party_aliases WHERE ${ngoai}`)).rows[0].n, 0, "NG5-AC-6 sdt_bam lọt lên cloud")
  assert.equal((await sm.query(`SELECT count(*)::int AS n FROM party_aliases WHERE ${ngoai}`)).rows[0].n, 0, "NG5-AC-6 view 177 chở sdt_bam")
  const bo = await boMoi()
  const kinds = (m: { aliases: { kind: string }[] } | null) => (m?.aliases ?? []).map((a) => a.kind)
  assert.ok(!kinds(await bo.people.motNguoi(P.A, qc as never)).includes("sdt_bam"), "NG5-AC-6 cloud đọc ra sdt_bam")
  assert.ok(kinds(await bo.people.motNguoi(P.A, sm as never)).includes("sdt_bam"), "NG5-AC-6 máy thu mất sdt_bam")
  const { bangBiDanh } = await import("../src/lib/ops/people-nguon")
  assert.equal(bangBiDanh({ cloud: true, coBiDanh: true }), "party_aliases", "NG5-AC-6 cloud không đọc đúng bảng party_aliases")
  assert.equal(bangBiDanh({ cloud: true, coBiDanh: false }), "party_aliases", "NG5-AC-6 cloud không đọc đúng bảng party_aliases")
  // Chiều đỏ: bỏ nhánh cloud → cloud dùng phần cộng của máy thu, đọc registry_aliases (vắng trên cloud) → câu đọc hỏng.
  const dot = await boDot([["people-nguon.ts", `  if (n.cloud) return "party_aliases"\n`, ""]])
  await assert.rejects(dot.people.motNguoi(P.A, qc as never), /registry_aliases/, "NG5-AC-6 bản bỏ nhánh cloud vẫn chạy")
})

test("NG5-AC-6/ten-bang: people.ts, people-ho-so.ts, people-loc.ts không còn chuỗi registry_aliases", () => {
  const dem = (s: string) => s.split("registry_aliases").length - 1
  for (const t of BA_TEP) assert.equal(dem(tepMoi(t)), 0, `NG5-AC-6 ${t} còn đọc registry_aliases`)
  // Chiều đỏ: cùng bộ đếm trên bản có một chỗ đọc bảng cũ.
  assert.throws(() => assert.equal(dem(tepMoi("people.ts").replace("FROM ${BD} a", "FROM registry_aliases a")), 0, "NG5-AC-6 people.ts còn đọc registry_aliases"), /còn đọc registry_aliases/)
})
