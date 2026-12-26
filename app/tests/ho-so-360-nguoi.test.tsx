// ho-so-360-nguoi.test.tsx — hồ sơ _acceptance/ho-so-360-nguoi (NG2), ca «HS-AC-n» ứng với E1–E8. Một lược đồ tạm có 055, 060
// (phần 1), 079 (phần 1), rào luật của 080 và 151 áp thật; bảng tin, phường, nút dự án chép khuôn public (LIKE), offer_project là bảng
// cùng cột với view thật. Dòng NG1 dựng bằng bước tổng hợp thật (buocTongHopNguoi) trên tin cấy — trừ ca NULL/0 của HS-AC-2 (UPDATE
// tay, ghi rõ). Trang dựng bằng prerender của react-dom/static (vùng là server component async); page thật qua bản chép thay
// getSessionUser. Mỗi phép đo có chiều đỏ trên cùng fixture: bản đột biến của mã hồ sơ (chép sang thư mục tạm, đổi đúng một chỗ),
// thông điệp ghim. Mọi SĐT là số bịa. Chạy trên DB của riêng lượt (M5 hoặc khi giữ khoá s4), không chạy trên DB chung.
import React, { isValidElement, type ReactElement, type ReactNode } from "react"
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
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
import type { User } from "../src/lib/auth"

const S = `hs360_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC mọi import động

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = resolve(APP, "..")
const HO_SO_TS = join(APP, "src/lib/ops/people-ho-so.ts")
const admin = new pg.Client({ connectionString: localDbUrl() })
const sc = new pg.Client({ connectionString: schemaUrl(S) })
const AS_OF = "2026-12-16"

const K = (n: number) => `pty_${String(n).padStart(26, "0")}`
/** A: người cuối đủ mọi vùng · M: đã gộp vào A · B: vùng hoạt động · C: 57 + 3 tin · D: 4 tin · E/E2: khuôn NG0 · F/F2: đối chứng chưa
 * gộp · G: 0 tin · N: dòng NG1 NULL/0 · H: chỉ bán · W: 0 phường. */
const P = { A: K(1), M: K(2), B: K(3), C: K(4), D: K(5), E: K(6), E2: K(7), F: K(8), F2: K(9), G: K(10), N: K(11), H: K(12), W: K(13) } as const
const SO = { tin: "+84911111111", bai: "+84911111112", bd: "+84911111113", rut: "+84911111114", ng0: "+84922222222", f: "+84933333333" }
const TEN_A = { cu: "Anh Ba Cũ", moi: "Anh Ba Mới" }
const CHUOI_AN = [TEN_A.cu, TEN_A.moi, "acc-a", "chat-a", "acc-m", "0911 111 111", "0911 111 112", "0911 111 113"]

const vn = (ngay: string, gio = "03:00:00") => `${ngay}T${gio}Z`
const nguoi = (key: string, source = "S03", status = "active", mergedInto: string | null = null) =>
  sc.query(`INSERT INTO parties (party_key, status, merged_into, source) VALUES ($1, $2, $3, $4)`, [key, status, mergedInto, source])
const biDanh = async (key: string, kind: string, value: string, source = "S03", thay = "2026-10-01") =>
  (await sc.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [key, kind, value, source, vn(thay)])).rows[0].id as number
const lienLac = (key: string, kind: string, value: string, rule: string, rut = false) =>
  sc.query(
    `INSERT INTO party_contacts (party_key, kind, value, evidence_tier, method, rule_id, run_id, retracted_at, retract_reason)
     VALUES ($1, $2, $3, 'observed', 'parser', $4, 'hs-thu', CASE WHEN $5::boolean THEN now() END, CASE WHEN $5::boolean THEN 'thu' END)`,
    [key, kind, value, rule, rut],
  )
type TinMau = { kind?: string; loai?: string | null; gia?: number | null; m2?: number | null; khu?: string | null; nghi?: boolean; dau?: string; source?: string }
let soTin = 0
/** Một tin + vai Người đăng của `key`. Khoá nguồn = offer_id, nên khoá tin trên vai là `<nguồn>:<offer_id>`. */
async function tin(key: string, t: TinMau = {}, rutVai = false): Promise<string> {
  const source = t.source ?? "S03"
  const id = `hs-${++soTin}`
  await sc.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, offer_status, retired_at, retired_reason,
                                     first_seen, last_seen, source, originating_system_key)
     VALUES ($1, $2, $3, $4, $5, $6, 'active', CASE WHEN $7::boolean THEN now() END, CASE WHEN $7::boolean THEN 'het_trong_luot' END,
             $8, $8, $9, $1)`,
    [id, t.kind ?? "sale", t.loai === undefined ? "apartment" : t.loai, t.gia === undefined ? 3_000_000_000 : t.gia, t.m2 === undefined ? 60 : t.m2,
      t.khu ?? null, t.nghi ?? false, vn(t.dau ?? "2026-12-10"), source],
  )
  await sc.query(
    `INSERT INTO party_roles (party_key, role, subject_key, evidence_tier, method, run_id, retracted_at, retract_reason)
     VALUES ($1, 'nguoi_dang', $2, 'fact', 'source_field', 'hs-thu', CASE WHEN $3::boolean THEN now() END, CASE WHEN $3::boolean THEN 'thu' END)`,
    [key, `${source}:${id}`, rutVai],
  )
  return id
}
const phuong = (id: string, ten: string, hinh: boolean) =>
  sc.query(
    `INSERT INTO areas (id, region_type, name, country_code, geom) VALUES ($1, 'ward', $2, 'VN',
       CASE WHEN $3::boolean THEN public.ST_GeomFromText('MULTIPOLYGON(((105.8 21.0,105.81 21.0,105.81 21.01,105.8 21.0)))', 4326) END)`,
    [id, ten, hinh],
  )
const duAn = async (ten: string) =>
  Number((await sc.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $1) RETURNING id`, [ten])).rows[0].id)
const ganDuAn = (offerId: string, node: number) =>
  sc.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, 'S03', $2, 'mot_du_an')`, [offerId, node])

const TIN_C: string[] = []
let DU_AN: number[] = []

before(async () => {
  await admin.connect()
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.query(`CREATE SCHEMA "${S}"`)
  await admin.query(`CREATE TABLE "${S}".ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`)
  await admin.query(`CREATE TABLE "${S}".ref_field_lookup (LIKE public.ref_field_lookup INCLUDING ALL)`)
  await admin.query(`INSERT INTO "${S}".ref_lookup SELECT * FROM public.ref_lookup WHERE lookup_name IN ('assertion_method', 'evidence_tier', 'kind', 'property_type')`)
  await admin.query(`CREATE TABLE "${S}".source_registry (code text PRIMARY KEY, real_name text, source_ids text[])`)
  await admin.query(`INSERT INTO "${S}".source_registry VALUES ('S03', NULL), ('S07', 'Nguon Gia Hs')`)
  for (const b of ["sale_offer_records", "areas", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${b} (LIKE public.${b} INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`)
  }
  await admin.query(`CREATE TABLE "${S}".offer_project (offer_id text, source text, project_node_id bigint, status text)`)
  // Lược đồ tạm chỉ có chính nó trong search_path: hai hàm PostGIS mà bản đồ dùng gọi sang public.
  await admin.query(`CREATE FUNCTION "${S}".st_asgeojson(g public.geometry) RETURNS text LANGUAGE sql AS 'SELECT public.ST_AsGeoJSON(g)'`)
  await admin.query(
    `CREATE FUNCTION "${S}".st_simplifypreservetopology(g public.geometry, t float8) RETURNS public.geometry LANGUAGE sql
     AS 'SELECT public.ST_SimplifyPreserveTopology(g, t)'`,
  )
  await sc.connect()
  await sc.query(readFileSync(join(ROOT, "db/migrations/055_danh_ba_nguoi.sql"), "utf8"))
  // NG5: view bí danh Người (177) — câu đọc của people*.ts đọc party_aliases.
  await sc.query(readFileSync(join(ROOT, "db/migrations/177_party_aliases.sql"), "utf8"))
  const m060 = readFileSync(join(ROOT, "db/migrations/060_sdt_e164.sql"), "utf8")
  await sc.query(m060.slice(m060.indexOf("-- ---- 1."), m060.indexOf("-- ---- 2.")))
  const m079 = readFileSync(join(ROOT, "db/migrations/079_lien_lac_nguoi.sql"), "utf8")
  await sc.query(m079.slice(m079.indexOf("-- ---- 1."), m079.indexOf("-- ---- 2.")))
  await sc.query(m079.slice(m079.indexOf("-- ---- 4.")))
  // Rào luật của 080 (luật hồ sơ chat theo tài khoản), phần đụng bảng của lược đồ tạm.
  await sc.query(`ALTER TABLE party_contacts DROP CONSTRAINT IF EXISTS party_contacts_rule_id_check`)
  await sc.query(`ALTER TABLE party_contacts ADD CONSTRAINT party_contacts_rule_id_check CHECK (rule_id IN ('so_tren_tin', 'so_trong_bai', 's03_ho_so_theo_tai_khoan'))`)
  await sc.query(readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8"))
  await sc.query(
    `INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order)
     VALUES ('contact_rule', 's03_ho_so_theo_tai_khoan', NULL, 'Hồ sơ chat theo mã tài khoản', true, 3) ON CONFLICT DO NOTHING`,
  )

  await phuong("vn-thu-p1", "Phường Một", true)
  await phuong("vn-thu-p2", "Phường Hai", true)
  await phuong("vn-thu-p3", "Phường Ba", false)
  await phuong("vn-thu-p4", "Phường Bốn", true)
  DU_AN = [await duAn("Dự Án Gió"), await duAn("Dự Án Mây")]

  // A — người cuối: hai tên, ba số (trên tin, trong bài, chỉ ở bí danh), một số đã rút, một hồ sơ chat; 4 bán + 2 thuê sống
  // (3 căn hộ, 2 nhà riêng, 1 unknown) + 1 tin nghỉ; M gộp vào A mang bí danh riêng; sự kiện gộp, tách, nghỉ.
  await nguoi(P.A)
  await biDanh(P.A, "ten", TEN_A.cu, "S03", "2026-09-01")
  await biDanh(P.A, "ten", TEN_A.moi, "S03", "2026-11-01")
  await biDanh(P.A, "tai_khoan_nguon", "acc-a")
  await biDanh(P.A, "sdt", SO.bd)
  const nghiBd = await biDanh(P.A, "ten", "Tên Nghỉ", "S03", "2026-08-01")
  await sc.query(`UPDATE registry_aliases SET retired_at = $2 WHERE id = $1`, [nghiBd, vn("2026-11-20")])
  await lienLac(P.A, "sdt", SO.tin, "so_tren_tin")
  await lienLac(P.A, "sdt", SO.bai, "so_trong_bai")
  await lienLac(P.A, "sdt", SO.rut, "so_trong_bai", true)
  await lienLac(P.A, "chat_profile", "chat-a", "s03_ho_so_theo_tai_khoan")
  await tin(P.A, { loai: "apartment", gia: 3_000_000_000, m2: 60, khu: "vn-thu-p1" })
  await tin(P.A, { loai: "apartment", gia: 4_000_000_000, m2: 80, khu: "vn-thu-p1" })
  await tin(P.A, { loai: "apartment", gia: 5_000_000_000, m2: 100, khu: "vn-thu-p1" })
  await tin(P.A, { loai: "house", gia: 6_000_000_000, m2: 50, khu: "vn-thu-p2" })
  await tin(P.A, { kind: "rent_lt", loai: "house", gia: 15_000_000, m2: 70, khu: "vn-thu-p1" })
  await tin(P.A, { kind: "rent_lt", loai: "unknown", gia: 20_000_000, m2: 90, khu: "vn-thu-p1" })
  await tin(P.A, { loai: "land", khu: "vn-thu-p1", nghi: true })
  await nguoi(P.M, "S03", "merged", P.A)
  await biDanh(P.M, "tai_khoan_nguon", "acc-m")
  await sc.query(
    `INSERT INTO registry_events (object_key, kind, related_keys, reason, changed_by, at) VALUES
       ($1, 'gop', ARRAY[$1, $2], 'thu', 'hs-thu', $3), ($2, 'tach', ARRAY[$2], 'thu', 'hs-thu', $4), ($2, 'nghi', ARRAY[$2], 'thu', 'hs-thu', $5)`,
    [P.M, P.A, vn("2026-11-10", "17:00:00"), vn("2026-11-12"), vn("2026-11-14")],
  )

  // B — vùng hoạt động: sống 5 · 3 · 1 tin ở P1, P2, P3 (P3 không hình), 2 tin không phường, 1 tin nghỉ ở P4; hai dự án.
  await nguoi(P.B)
  const bTin: string[] = []
  for (let i = 0; i < 5; i++) bTin.push(await tin(P.B, { khu: "vn-thu-p1" }))
  for (let i = 0; i < 3; i++) bTin.push(await tin(P.B, { khu: "vn-thu-p2" }))
  await tin(P.B, { khu: "vn-thu-p3" })
  await tin(P.B, { khu: null })
  await tin(P.B, { khu: null })
  await tin(P.B, { khu: "vn-thu-p4", nghi: true })
  for (const o of bTin.slice(0, 3)) await ganDuAn(o, DU_AN[0])
  await ganDuAn(bTin[5], DU_AN[1])

  // C — 57 sống (tin cuối thiếu giá và loại nhà) + 3 nghỉ + 1 vai rút.
  await nguoi(P.C)
  for (let i = 0; i < 57; i++) TIN_C.push(await tin(P.C, i === 56 ? { gia: null, loai: null } : {}))
  for (let i = 0; i < 3; i++) TIN_C.push(await tin(P.C, { nghi: true }))
  TIN_C.push(await tin(P.C, {}, true))

  await nguoi(P.D)
  for (let i = 0; i < 4; i++) await tin(P.D)
  // E — khuôn NG0: người đăng không bí danh số, khoá người mang số gộp vào họ. F — cùng cặp, chưa gộp.
  await nguoi(P.E, "S06")
  await biDanh(P.E, "tai_khoan_nguon", "acc-e", "S06")
  await tin(P.E, { source: "S06" })
  await nguoi(P.E2, "S06", "merged", P.E)
  await biDanh(P.E2, "sdt", SO.ng0, "S06")
  await nguoi(P.F, "S06")
  await tin(P.F, { source: "S06" })
  await nguoi(P.F2, "S06")
  await biDanh(P.F2, "sdt", SO.f, "S06")
  await nguoi(P.G)
  await biDanh(P.G, "ten", "Không Tin")
  await nguoi(P.N)
  await tin(P.N)
  await nguoi(P.H)
  for (let i = 0; i < 2; i++) await tin(P.H, { khu: "vn-thu-p1" })
  await nguoi(P.W)
  await tin(P.W, { khu: null })

  await buocTongHopNguoi(sc, { asOf: AS_OF, runId: "hs-thu", log: () => {} })
  // Ca NULL/0 của HS-AC-2: N có một tin không phường nên NG1 tự cho số phường, số dự án NULL; các ô đếm (NOT NULL ở 151) đặt tay
  // thành số lệch nhau và 0 — UPDATE tay đúng dòng của N (ghi rõ ở evals).
  await sc.query(
    `UPDATE party_activity_stats SET n_offers_active = 7, n_offers_unknown = 0, n_offers_new_30d = 0, n_offers_retired = 0, n_sale_active = 3,
       n_rent_active = 0, active_weeks_13 = 5 WHERE party_key = $1 AND n_areas IS NULL AND n_projects IS NULL`,
    [P.N],
  )
})

after(async () => {
  await sc.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  rmSync(join(APP, "tests", `.hs-cu-${process.pid}`), { recursive: true, force: true })
})

// ---- Dựng ----

/** prerender đợi mọi vùng async; trả HTML. progressiveChunkSize vô hạn: không thì vùng lớn hơn ~12,8 KB bị tách ra cuối trang
 * (khung chờ đứng tại chỗ, nội dung thật ở đoạn ẩn), và phép cắt vùng đọc nhầm khung chờ. */
async function dung(el: ReactNode): Promise<string> {
  const { prelude } = await prerender(el as ReactElement, { onError: () => {}, progressiveChunkSize: Infinity })
  let s = ""
  const dec = new TextDecoder()
  for await (const c of prelude as unknown as AsyncIterable<Uint8Array>) s += dec.decode(c, { stream: true })
  return s + dec.decode()
}
/** Chữ trơn: bỏ thẻ và dấu ngăn chữ của React. */
const chu = (h: string) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ")
/** HTML của một vùng (khung ngoài mang `data-ho-so-vung`), tới vùng kế. */
function vung(h: string, ma: string): string {
  const i = h.indexOf(`data-ho-so-vung="${ma}"`)
  if (i < 0) return ""
  const j = h.indexOf("data-ho-so-vung=", i + 20)
  return h.slice(i, j < 0 ? undefined : j)
}

const user = (role: string | null): User | null =>
  role ? ({ id: `usr_${role}`, email: `${role}@local.test`, plan: "free", role } as User) : null
const ADMIN = user("admin") as User

async function trang(u: User, partyKey: string, sp: { tt?: string; trang?: string } = {}) {
  const { PersonContent } = await import("../src/components/ops/people/person-content")
  return dung(await PersonContent({ user: u, partyKey, ...sp }))
}

/** Bản đột biến của people-ho-so.ts (thư mục tạm, đổi đúng một chỗ); import tương đối và `react` trỏ tuyệt đối về bản thật. */
async function banDot(tu: string, thanh: string): Promise<typeof import("../src/lib/ops/people-ho-so")> {
  const goc = readFileSync(HO_SO_TS, "utf8")
  assert.equal(goc.split(tu).length, 2, `HS đột biến lệch mã: ${tu}`)
  const dot = goc
    .replace(tu, () => thanh)
    .replace(/from "\.\.\/([\w.-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(APP, `src/lib/${ten}.ts`)).href}"`)
    .replace(/from "\.\/([\w.-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(APP, `src/lib/ops/${ten}.ts`)).href}"`)
    .replace(`from "react"`, `from "${pathToFileURL(createRequire(join(APP, "package.json")).resolve("react")).href}"`)
  const f = join(mkdtempSync(join(tmpdir(), "hs-dot-")), "people-ho-so.ts")
  writeFileSync(f, dot)
  return import(pathToFileURL(f).href)
}

/** Bản chép một tệp của app vào app/tests/.hs-cu-<pid>/ (để «@/» còn giải), đổi các chỗ trong `doi`. */
let soBanChep = 0
async function banChep<T>(rel: string, doi: [string, string][]): Promise<T> {
  let src = readFileSync(join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `bản chép không áp được: ${tu}`)
    src = src.replace(tu, () => thanh)
  }
  const thuMuc = join(APP, "tests", `.hs-cu-${process.pid}`)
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

type PageMod = { default: (p: unknown) => Promise<ReactNode> }
const g = globalThis as unknown as { __HS_NGUOI: User | null }
const STUB: [string, string] = [
  `import { getSessionUser } from "@/lib/auth"`,
  `const getSessionUser = async () => (globalThis as unknown as { __HS_NGUOI: unknown }).__HS_NGUOI as never`,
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
/** Page thật (gate của page), rồi nội dung async mà page đã trao. */
async function quaPage(role: string | null, partyKey: string, sp: Record<string, string> = {}) {
  const mod = await banChep<PageMod>("src/app/ops/people/[partyKey]/page.tsx", [STUB])
  const { PersonContent } = await import("../src/components/ops/people/person-content")
  g.__HS_NGUOI = user(role)
  const cay = await mod.default({ params: Promise.resolve({ partyKey }), searchParams: Promise.resolve(sp) })
  const el = timPhanTu(cay, PersonContent)
  if (!el) return dung(cay)
  return dung(await PersonContent(el.props as never))
}

// ---- Ca ----

test("HS-AC-1 thẻ liên hệ: tên chính mới nhất, ba số đúng căn cứ, gọi được, tài khoản là chữ, nhãn môi giới, lời giải điểm, chuỗi gộp NG0", async () => {
  const h = vung(await trang(ADMIN, P.A), "lien-he")
  const t = chu(h)
  assert.match(t, new RegExp(`Tên chính ${TEN_A.moi}`), "HS-AC-1 tên chính")
  assert.match(t, new RegExp(`Tên khác ${TEN_A.cu}`))
  assert.ok(!t.includes("Tên Nghỉ"), "HS-AC-1 tên nghỉ lọt")
  for (const [so, canCu] of [[SO.tin, "trên tin"], [SO.bai, "trong bài"], [SO.bd, "trong danh bạ"]] as const) {
    assert.ok(h.includes(`href="tel:${so}"`), `HS-AC-1 thiếu liên kết gọi ${so}`)
    const dong = h.slice(h.lastIndexOf("<li", h.indexOf(`tel:${so}`)), h.indexOf("</li>", h.indexOf(`tel:${so}`)))
    assert.ok(chu(dong).includes(canCu), "HS-AC-1 căn cứ số sai")
  }
  assert.ok(!h.includes(`tel:${SO.rut}`), "HS-AC-1 số đã rút lọt")
  assert.equal(h.split("tel:").length - 1, 3)
  assert.ok(t.includes("chat-a") && !/<a[^>]*>[^<]*chat-a/.test(h), "HS-AC-1 tài khoản không phải chữ")
  assert.match(t, /Có thể là môi giới · suy luận/)
  assert.doesNotMatch(chu(vung(await trang(ADMIN, P.D), "lien-he")), /Có thể là môi giới/, "HS-AC-1 nhãn ở 4 tin")
  const { rows: [ng] } = await sc.query(`SELECT potential_score, potential_evidence FROM party_activity_stats WHERE party_key = $1`, [P.A])
  const { loiGiaiDiem } = await import("../src/lib/ops/people-ho-so")
  const loi = loiGiaiDiem(Number(ng.potential_score), ng.potential_evidence)
  assert.ok(loi && t.includes(loi) && /tin mới 30 ngày/.test(loi) && /tuần có tin mới/.test(loi), "HS-AC-1 lời giải điểm")
  assert.match(chu(vung(await trang(ADMIN, P.G), "lien-he")), /Số điện thoại chưa biết/)
  // Khuôn NG0: số của khoá đã gộp vào người đăng.
  const e = vung(await trang(ADMIN, P.E), "lien-he")
  assert.ok(e.includes(`href="tel:${SO.ng0}"`) && chu(e).includes("trong danh bạ"), "HS-AC-1 mất số của khoá đã gộp")
  assert.match(chu(vung(await trang(ADMIN, P.F), "lien-he")), /Số điện thoại chưa biết/, "HS-AC-1 đối chứng chưa gộp có số")
  // Chiều đỏ 1: đảo căn cứ hai số.
  const dao = await banDot(
    `[CONTACT_RULE.so_tren_tin]: "trên tin",\n  [CONTACT_RULE.so_trong_bai]: "trong bài",`,
    `[CONTACT_RULE.so_tren_tin]: "trong bài",\n  [CONTACT_RULE.so_trong_bai]: "trên tin",`,
  )
  const lh = await dao.docLienHe(P.A, sc)
  assert.throws(() => assert.equal(lh.so.find((s) => s.value === SO.tin)?.canCu, "trên tin", "HS-AC-1 căn cứ số sai"), /HS-AC-1 căn cứ số sai/)
  // Chiều đỏ 2: chỉ đọc bí danh của chính người.
  const mot = await banDot(
    `  UNION ALL\n  SELECT p.party_key FROM parties p JOIN chuoi c ON p.merged_into = c.k WHERE p.status = 'merged'\n`,
    `  UNION ALL\n  SELECT p.party_key FROM parties p JOIN chuoi c ON p.merged_into = c.k WHERE false\n`,
  )
  const le = await mot.docLienHe(P.E, sc)
  assert.throws(() => assert.ok(le.so.some((s) => s.value === SO.ng0), "HS-AC-1 mất số của khoá đã gộp"), /HS-AC-1 mất số của khoá đã gộp/)
})

test("HS-AC-2 hàng số đọc NG1: giá trị đúng ô, NULL «chưa biết», 0 là 0; thiếu bảng hay thiếu dòng «Chưa có số tổng hợp»", async () => {
  const { oHangSo } = await import("../src/components/ops/people/person-hang-so")
  const { docNg1 } = await import("../src/lib/ops/people-ho-so")
  const nA = await docNg1(P.A, sc)
  const { rows: [r] } = await sc.query(`SELECT * FROM party_activity_stats WHERE party_key = $1`, [P.A])
  const o = Object.fromEntries(oHangSo(nA!).map((x) => [x.title, x.value]))
  assert.equal(o["Tin đang rao"], String(r.n_offers_active + r.n_offers_unknown), "HS-AC-2 ô lệch NG1")
  assert.equal(o["Tin đã nghỉ"], String(r.n_offers_retired), "HS-AC-2 ô lệch NG1")
  assert.equal(o["Bán đang rao"], String(r.n_sale_active))
  assert.equal(o["Thuê đang rao"], String(r.n_rent_active))
  assert.equal(o["Số phường"], String(r.n_areas))
  assert.equal(o["Tuần hoạt động"], `${r.active_weeks_13} / 13`)
  const n = Object.fromEntries(oHangSo((await docNg1(P.N, sc))!).map((x) => [x.title, x.value]))
  assert.deepEqual(
    [n["Tin đang rao"], n["Mới 30 ngày"], n["Tin đã nghỉ"], n["Bán đang rao"], n["Thuê đang rao"], n["Số phường"], n["Số dự án"], n["Tuần hoạt động"]],
    ["7", "0", "0", "3", "0", "chưa biết", "chưa biết", "5 / 13"],
  )
  const hN = chu(vung(await trang(ADMIN, P.N), "hang-so"))
  assert.ok(hN.includes("Tin đang rao 7") && hN.includes("Mới 30 ngày 0") && hN.includes("Số phường chưa biết"), "HS-AC-2 ô lệch NG1")
  // Không có dòng NG1: người thêm sau lượt tổng hợp.
  await nguoi(K(90))
  const h90 = await trang(ADMIN, K(90))
  for (const v of ["hang-so", "chan-dung", "lich-su"]) assert.match(chu(vung(h90, v)), /Chưa có số tổng hợp/, `HS-AC-2 ${v} thiếu lời`)
  // Bảng NG1 vắng: trang vẫn dựng, ba chỗ nói «Chưa có số tổng hợp».
  await sc.query(`ALTER TABLE party_activity_stats RENAME TO pas_vang`)
  try {
    const h = await trang(ADMIN, P.A)
    for (const v of ["hang-so", "chan-dung", "lich-su"]) assert.match(chu(vung(h, v)), /Chưa có số tổng hợp/)
    assert.ok(vung(h, "danh-sach-tin").includes("/ops/deals/"), "HS-AC-2 trang không dựng khi thiếu NG1")
  } finally {
    await sc.query(`ALTER TABLE pas_vang RENAME TO party_activity_stats`)
  }
  // Mã hồ sơ không tự đếm các ô hàng số: câu NG1 không đụng bảng tin.
  const { SQL_NG1 } = await import("../src/lib/ops/people-ho-so")
  assert.doesNotMatch(SQL_NG1, /sale_offer_records|count\(/)
  // Chiều đỏ: ô đang rao đọc cột đã nghỉ.
  const dot = await banDot("nOffersActive: so(r.n_offers_active),", "nOffersActive: so(r.n_offers_retired),")
  const lech = Object.fromEntries(oHangSo((await dot.docNg1(P.A, sc))!).map((x) => [x.title, x.value]))
  assert.throws(() => assert.equal(lech["Tin đang rao"], String(r.n_offers_active + r.n_offers_unknown), "HS-AC-2 ô lệch NG1"), /HS-AC-2 ô lệch NG1/)
})

test("HS-AC-3 vùng hoạt động: phường và dự án theo tin sống, dòng không phường, bản đồ chỉ phường có hình, người 0 phường", async () => {
  const { docVungHoatDong } = await import("../src/lib/ops/people-ho-so")
  const v = await docVungHoatDong(P.B, sc)
  const { rows: dem } = await sc.query(
    `SELECT o.area_id, count(*)::int n FROM party_roles r JOIN sale_offer_records o ON o.offer_id = substr(r.subject_key, 5)
      WHERE r.party_key = $1 AND r.retracted_at IS NULL AND o.retired_at IS NULL AND o.area_id IS NOT NULL GROUP BY 1 ORDER BY 2 DESC`,
    [P.B],
  )
  assert.deepEqual(v.phuong.map((p) => [p.areaId, p.soTin]), dem.map((d) => [d.area_id, d.n]), "HS-AC-3 tin nghỉ lọt vào vùng")
  assert.equal(v.khongPhuong, 2)
  assert.deepEqual(v.duAn.map((d) => [d.ten, d.soTin]), [["Dự Án Gió", 3], ["Dự Án Mây", 1]])
  assert.deepEqual(v.banDo.map((b) => b.id).sort(), ["vn-thu-p1", "vn-thu-p2"])
  const h = chu(vung(await trang(ADMIN, P.B), "vung-hoat-dong"))
  assert.ok(h.includes("Phường Một 5") && h.includes("Phường Ba 1") && !h.includes("Phường Bốn"))
  assert.match(h, /2 tin chưa biết phường/)
  assert.match(chu(vung(await trang(ADMIN, P.W), "vung-hoat-dong")), /Chưa biết vùng hoạt động/)
  const dot = await banDot("   WHERE ${tinSong(n, \"o\")}\n)\nSELECT 'phuong'", ")\nSELECT 'phuong'")
  const lot = await dot.docVungHoatDong(P.B, sc)
  assert.throws(() => assert.ok(!lot.phuong.some((p) => p.areaId === "vn-thu-p4"), "HS-AC-3 tin nghỉ lọt vào vùng"), /HS-AC-3 tin nghỉ lọt vào vùng/)
})

test("HS-AC-4 danh sách tin: 50 mỗi trang, lọc trạng thái, liên kết tin sống, ô thiếu, giá/m², không khoá tin, không vai rút", async () => {
  const dem = (h: string) => (vung(h, "danh-sach-tin").match(/<tr[\s>]/g) ?? []).length - 1
  const t1 = await trang(ADMIN, P.C)
  assert.equal(dem(t1), 50)
  assert.equal(dem(await trang(ADMIN, P.C, { trang: "2" })), 10)
  assert.equal(dem(await trang(ADMIN, P.C, { trang: "9" })), 50)
  assert.match(chu(vung(await trang(ADMIN, P.C, { trang: "9" }), "danh-sach-tin")), /Trang 1\/2 · 60 tin/)
  const song = await trang(ADMIN, P.C, { tt: "dang-rao", trang: "2" })
  assert.match(chu(vung(song, "danh-sach-tin")), /Trang 2\/2 · 57 tin/)
  const nghi = await trang(ADMIN, P.C, { tt: "da-nghi" })
  assert.equal(dem(nghi), 3)
  assert.doesNotMatch(vung(nghi, "danh-sach-tin"), /\/ops\/deals\//, "HS-AC-4 tin nghỉ có liên kết")
  const tatCa = [t1, await trang(ADMIN, P.C, { trang: "2" })].map((h) => vung(h, "danh-sach-tin")).join("")
  for (const id of TIN_C.slice(0, 57)) assert.ok(tatCa.includes(`href="/ops/deals/${id}"`), `HS-AC-4 thiếu liên kết ${id}`)
  assert.ok(!tatCa.includes(`/ops/deals/${TIN_C[60]}"`), "HS-AC-4 vai rút lọt")
  for (const id of TIN_C) assert.ok(!t1.includes(`S03:${id}`), "HS-AC-4 khoá tin lộ trên trang")
  const { docTin, giaM2 } = await import("../src/lib/ops/people-ho-so")
  const ds = await docTin(P.C, { tt: "dang-rao", trang: 1 }, sc)
  const thieu = (await docTin(P.C, { tt: "dang-rao", trang: 2 }, sc)).rows.find((r) => r.offerId === TIN_C[56])
    ?? ds.rows.find((r) => r.offerId === TIN_C[56])
  assert.ok(thieu && thieu.giaVnd === null && thieu.propertyLabel === null && thieu.giaM2 === null)
  assert.equal(ds.rows.find((r) => r.giaVnd)?.giaM2, 50_000_000)
  assert.equal(giaM2(3_000_000_000, 60), 50_000_000)
  assert.equal(giaM2(3_000_000_000, null), null)
  assert.match(chu(tatCa), /chưa biết/)
  // Chiều đỏ 1: ô phường hiện khoá tin.
  const { PersonTinBang } = await banChep<typeof import("../src/components/ops/people/person-tin-bang")>(
    "src/components/ops/people/person-tin-bang.tsx",
    [[`cell: ({ row }) => chu(row.original.phuong)`, `cell: ({ row }) => chu("S03:" + row.original.offerId)`]],
  )
  const lo = await dung(<PersonTinBang rows={ds.rows} />)
  assert.throws(() => assert.ok(!TIN_C.some((id) => lo.includes(`S03:${id}`)), "HS-AC-4 khoá tin lộ trên trang"), /HS-AC-4 khoá tin lộ trên trang/)
  // Chiều đỏ 2: bỏ lọc vai rút.
  const dot = await banDot(
    "substr(r.subject_key, 5)\n   WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL",
    "substr(r.subject_key, 5)\n   WHERE r.role = 'nguoi_dang'",
  )
  const rut = await dot.docTin(P.C, { tt: "tat-ca", trang: 1 }, sc)
  assert.throws(() => assert.equal(rut.dem.tatCa, 60, "HS-AC-4 vai rút lọt"), /HS-AC-4 vai rút lọt/)
})

test("HS-AC-5 lịch sử: tuần NG1 khớp bảng tuần, sự kiện mới nhất trước, giờ Việt Nam", async () => {
  const h = vung(await trang(ADMIN, P.A), "lich-su")
  const { rows: tuan } = await sc.query(`SELECT to_char(week_start, 'YYYY-MM-DD') w FROM party_activity_weeks WHERE party_key = $1 ORDER BY 1`, [P.A])
  assert.ok(tuan.length > 0)
  assert.deepEqual([...h.matchAll(/data-ho-so-tuan="([\d-]+)"/g)].map((m) => m[1]), tuan.map((r) => r.w))
  const loai = [...h.matchAll(/data-ho-so-su-kien="([a-z-]+)"/g)].map((m) => m[1])
  for (const l of ["gop", "tach", "nghi", "bi-danh-moi", "bi-danh-nghi", "tin-dau"]) assert.ok(loai.includes(l), `HS-AC-5 thiếu sự kiện ${l}`)
  const { docLichSu } = await import("../src/lib/ops/people-ho-so")
  const { suKien: ls } = await docLichSu(P.A, null, sc)
  assert.deepEqual(ls.map((e) => e.at), [...ls.map((e) => e.at)].sort().reverse(), "HS-AC-5 thứ tự")
  assert.match(chu(h), /2026-11-11 00:00 \(GMT\+7\)/, "HS-AC-5 giờ Việt Nam: gộp lúc 17:00Z ngày 10/11 là ngày 11/11")
  assert.doesNotMatch(chu(h), /Tuần từ —/, "HS-AC-5 tuần mất ngày")
  const dot = await banDot("  for (const e of ev.rows) {", "  for (const e of [] as typeof ev.rows) {")
  const { suKien: thieu } = await dot.docLichSu(P.A, null, sc)
  assert.throws(() => assert.ok(thieu.some((e) => e.loai === "gop"), "HS-AC-5 thiếu sự kiện gộp"), /HS-AC-5 thiếu sự kiện gộp/)
})

test("HS-AC-6 chân dung: tỉ lệ bán/thuê, khoảng giá NG1, khu chính, phân bố loại nhà đếm độc lập, câu gợi ý; chỉ bán không có dòng thuê", async () => {
  const h = chu(vung(await trang(ADMIN, P.A), "chan-dung"))
  const { rows: [r] } = await sc.query(`SELECT * FROM party_activity_stats WHERE party_key = $1`, [P.A])
  const { fmtCompact, fmtPct } = await import("../src/lib/format")
  assert.ok(h.includes(`Bán ${fmtPct(4 / 6, 0)} · Thuê ${fmtPct(2 / 6, 0)}`), "HS-AC-6 tỉ lệ")
  assert.ok(h.includes(`${fmtCompact(Number(r.sale_price_p25))}–${fmtCompact(Number(r.sale_price_p75))}`), "HS-AC-6 khoảng bán")
  assert.ok(h.includes(`${fmtCompact(Number(r.rent_price_p25))}–${fmtCompact(Number(r.rent_price_p75))}`), "HS-AC-6 khoảng thuê")
  assert.match(h, /Khu chính Phường Một/)
  const { rows: dem } = await sc.query(
    `SELECT coalesce(nullif(o.property_type, 'unknown'), 'chua-biet') l, count(*)::int n FROM party_roles r
       JOIN sale_offer_records o ON o.offer_id = substr(r.subject_key, 5)
      WHERE r.party_key = $1 AND r.retracted_at IS NULL AND o.retired_at IS NULL GROUP BY 1`,
    [P.A],
  )
  const { docPhanRa } = await import("../src/lib/ops/people-ho-so")
  const pr = await docPhanRa(P.A, sc)
  const theoLoai = (x: { loai: string | null; soTin: number }[]) => Object.fromEntries(x.map((l) => [l.loai ?? "chua-biet", l.soTin]))
  assert.deepEqual(theoLoai(pr.loaiNha), Object.fromEntries(dem.map((d) => [d.l, d.n])), "HS-AC-6 phân bố loại nhà lệch")
  assert.match(h, /chưa biết 1/)
  assert.match(h, /Gợi ý mở lời: Chủ yếu bán căn hộ, giá bán .*, ở Phường Một\./)
  const chiBan = chu(vung(await trang(ADMIN, P.H), "chan-dung"))
  assert.ok(chiBan.includes("Giá bán") && !chiBan.includes("Giá thuê"), "HS-AC-6 người chỉ bán có dòng thuê")
  const dot = await banDot("   WHERE ${tinSong(n, \"o\")}\n)\nSELECT 'phuong'", ")\nSELECT 'phuong'")
  const lech = await dot.docPhanRa(P.A, sc)
  assert.throws(
    () => assert.deepEqual(theoLoai(lech.loaiNha), Object.fromEntries(dem.map((d) => [d.l, d.n])), "HS-AC-6 phân bố loại nhà lệch"),
    /HS-AC-6 phân bố loại nhà lệch/,
  )
})

test("HS-AC-7 bằng chứng, người đã gộp, năm vai qua page thật, chỗ chạy, 404", async () => {
  const a = vung(await trang(ADMIN, P.A), "bang-chung")
  assert.ok(a.includes(`data-ho-so-gop-tu="${P.M}"`) && a.includes("acc-m"), "HS-AC-7 thiếu bí danh của khoá đã gộp")
  assert.match(chu(a), /Đã rút/)
  assert.match(chu(a), /Đã nghỉ/)
  const m = await trang(ADMIN, P.M)
  assert.ok(chu(m).includes(`Đã gộp vào ${P.A}`) && m.includes(`href="/ops/people/${P.A}"`), "HS-AC-7 thẻ đã gộp")
  assert.ok(m.includes(`data-ho-so-vung="bang-chung"`) && !m.includes(`data-ho-so-vung="hang-so"`) && !m.includes(`data-ho-so-vung="danh-sach-tin"`))
  const { AN_VOI_VIEWER } = await import("../src/components/ops/people/people-text")
  for (const role of [null, "user", "viewer", "ops", "admin"]) {
    for (const key of [P.A, P.M]) {
      const h = await quaPage(role, key)
      if (role === null || role === "user") {
        assert.ok(!h.includes("pty_") && h.includes("Cần đăng nhập ops."), `HS-AC-7 ${role ?? "khách"} thấy trang`)
      } else if (role === "viewer") {
        assert.ok(h.includes(key) && h.includes("S03") && h.includes(AN_VOI_VIEWER), "HS-AC-7 viewer thiếu mã")
        for (const s of CHUOI_AN) assert.ok(!h.includes(s), `HS-AC-7 viewer thấy bí danh: ${s}`)
        assert.ok(!h.includes("tel:"), "HS-AC-7 viewer thấy bí danh")
      } else {
        assert.ok(h.includes("acc-a") || h.includes("acc-m"), `HS-AC-7 ${role} không thấy bí danh`)
      }
    }
  }
  for (const sai of ["pty_sai", K(99)]) {
    const { PersonContent } = await import("../src/components/ops/people/person-content")
    await assert.rejects(PersonContent({ user: ADMIN, partyKey: sai }), (e: unknown) => /NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/.test(String((e as { digest?: string }).digest ?? e)))
  }
  // Chỗ chạy: DB thiếu bảng → «Chỉ ở máy thu», 0 truy vấn tới bảng người. NG5 (danh-ba-nguoi-len-cloud) bỏ vế VERCEL=1: có bảng
  // thì cloud đọc hồ sơ như máy thu.
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool)
  let soTruyVan = 0
  ;(pool as unknown as { query: unknown }).query = (text: string, ...rest: unknown[]) => {
    if (typeof text === "string" && /\b(parties|party_roles|registry_aliases|party_contacts|party_activity_\w+)\b/.test(text) && !/to_regclass/.test(text)) soTruyVan++
    return (goc as (...x: unknown[]) => unknown)(text, ...rest)
  }
  try {
    await sc.query(`ALTER TABLE parties RENAME TO parties_vang`)
    try {
      assert.match(await trang(ADMIN, P.A), /Chỉ ở máy thu/)
    } finally {
      await sc.query(`ALTER TABLE parties_vang RENAME TO parties`)
    }
    assert.equal(soTruyVan, 0, "HS-AC-7 thiếu bảng vẫn truy vấn")
    process.env.VERCEL = "1"
    assert.doesNotMatch(await trang(ADMIN, P.A), /Chỉ ở máy thu/, "HS-AC-7 VERCEL=1 có bảng mà không đọc hồ sơ")
    delete process.env.VERCEL
  } finally {
    delete process.env.VERCEL
    ;(pool as unknown as { query: unknown }).query = goc
  }
  // Chiều đỏ: chỗ che dùng canAccessOps thay xemNoiDungTin → viewer thấy bí danh.
  const dot = await banChep<typeof import("../src/components/ops/people/person-content")>("src/components/ops/people/person-content.tsx", [
    [`import { xemNoiDungTin } from "@/lib/ops-access"`, `import { canAccessOps as xemNoiDungTin } from "@/lib/ops-access"`],
  ])
  const lo = await dung(await dot.PersonContent({ user: user("viewer") as User, partyKey: P.A }))
  assert.throws(() => assert.ok(!lo.includes("acc-a"), "HS-AC-7 viewer thấy bí danh"), /HS-AC-7 viewer thấy bí danh/)
})

test("HS-AC-8 vùng lỗi có Thử lại mà vùng khác còn, khung chờ từng vùng, 0 tin, lọc không khớp, PersonBody dùng chung", async () => {
  const VUNG = ["lien-he", "hang-so", "vung-hoat-dong", "danh-sach-tin", "lich-su", "chan-dung", "bang-chung"]
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool)
  ;(pool as unknown as { query: unknown }).query = (text: string, ...rest: unknown[]) => {
    if (typeof text === "string" && text.includes("ST_AsGeoJSON")) return Promise.reject(new Error("hs-thu"))
    return (goc as (...x: unknown[]) => unknown)(text, ...rest)
  }
  const loi = console.error
  console.error = () => {}
  let h = ""
  try {
    h = await trang(ADMIN, P.B)
    // Chiều đỏ: vùng hoạt động không tự bắt lỗi → không có Thử lại.
    const { VungHoatDong } = await banChep<typeof import("../src/components/ops/people/person-vung-hoat-dong")>(
      "src/components/ops/people/person-vung-hoat-dong.tsx",
      [["const v = await layVung(() => docVungHoatDong(partyKey))", "const v = { ok: true as const, data: await docVungHoatDong(partyKey) }"]],
    )
    const vo = await dung(<React.Suspense fallback={<p>cho</p>}><VungHoatDong partyKey={P.B} /></React.Suspense>)
    assert.throws(() => assert.match(vo, /Thử lại/, "HS-AC-8 lỗi một vùng làm mất vùng khác"), /HS-AC-8 lỗi một vùng làm mất vùng khác/)
  } finally {
    ;(pool as unknown as { query: unknown }).query = goc
    console.error = loi
  }
  assert.match(chu(vung(h, "vung-hoat-dong")), /Không tải được vùng hoạt động.*Thử lại/, "HS-AC-8 lỗi một vùng làm mất vùng khác")
  for (const v of VUNG.filter((x) => x !== "vung-hoat-dong")) assert.doesNotMatch(chu(vung(h, v)), /Thử lại/, `HS-AC-8 vùng ${v} lỗi theo`)
  assert.ok(vung(h, "danh-sach-tin").includes("/ops/deals/") && chu(vung(h, "lien-he")).includes("Nguồn S03"))
  // Mỗi vùng một ranh Suspense với khung chờ riêng.
  const than = readFileSync(join(APP, "src/components/ops/people/person-body.tsx"), "utf8")
  assert.deepEqual([...than.matchAll(/<Suspense fallback=\{<VungSkeleton vung="([a-z-]+)" \/>\}>/g)].map((m) => m[1]).sort(), [...VUNG].sort())
  const { VungSkeleton } = await import("../src/components/ops/people/person-skeleton")
  for (const v of VUNG) assert.match(await dung(<VungSkeleton vung={v as never} />), /aria-busy="true"[\s\S]*data-slot="skeleton"/)
  assert.match(chu(vung(await trang(ADMIN, P.G), "danh-sach-tin")), /Người này chưa có tin nào/)
  const khong = vung(await trang(ADMIN, P.D, { tt: "da-nghi" }), "danh-sach-tin")
  assert.ok(chu(khong).includes("Không có tin ở trạng thái này") && chu(khong).includes("Xem tất cả") && khong.includes(`href="/ops/people/${P.D}#danh-sach-tin"`))
  // PersonBody dựng ngoài trang cho cùng các vùng như trong trang (bỏ thuộc tính mã do React sinh).
  const { PersonBody } = await import("../src/components/ops/people/person-body")
  const sach = (x: string) => x.replace(/_R_[A-Za-z0-9]+_/g, "_R_").replace(/\s(id|for|data-id|aria-[a-z]+|data-base-ui[\w-]*)="[^"]*"/g, "").replace(/<!--[\s\S]*?-->/g, "")
  const { getSourceNameEntries } = await import("../src/lib/source-roles")
  const entries = await getSourceNameEntries()
  assert.ok(entries.length > 0)
  const rieng = sach(await dung(<PersonBody partyKey={P.A} source="S03" xem entries={entries} loc={{ tt: "tat-ca", trang: 1 }} />))
  const trongTrang = sach(await trang(ADMIN, P.A))
  const cat = (x: string) => x.replace(/(<\/div>)+$/, "")
  for (const v of VUNG) assert.equal(cat(vung(rieng, v)), cat(vung(trongTrang, v)), `HS-AC-8 PersonBody khác trang ở vùng ${v}`)
})

test("HS mã hồ sơ chỉ đọc, không đụng bảng cấm", () => {
  const src = readFileSync(HO_SO_TS, "utf8")
  assert.doesNotMatch(src, /\b(INSERT|UPDATE|DELETE|TRUNCATE)\b/)
  assert.doesNotMatch(src, /\b(source_registry|real_name|users|sessions|user_events|user_profile)\b/)
})
