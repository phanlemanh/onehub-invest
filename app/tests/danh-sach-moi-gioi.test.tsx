// danh-sach-moi-gioi.test.tsx — hồ sơ _acceptance/danh-sach-moi-gioi, ca «DSM-AC-n». Một lược đồ tạm dsm_<pid> có 055, phần 1 của
// 060 và 151 áp thật; sale_offer_records, areas, asset_nodes chép khuôn public; offer_project tối thiểu. public không được chạm.
// Dòng NG1 dựng bằng bước tổng hợp thật (buocTongHopNguoi) trên tin cấy; ca duy nhất ghi tay là hai người cùng điểm của DSM-AC-5
// (UPDATE, khai trong ca). Bốn nhóm người tách theo nguồn để mỗi ca đọc tập của mình: S03 năm ô và lọc (AC-1, AC-2), S06 khu
// (AC-3), S05 dự án và hoạt động (AC-4), S07 thứ tự (AC-5). Chiều đỏ: bản chép people-loc.ts đổi đúng một chỗ, thông điệp ghim.
// Trang (AC-1 phần ô, AC-2, AC-5, AC-6 phần bảng, AC-7) dựng bằng prerender của react-dom/static qua page thật (bản chép thay
// getSessionUser); chiều đỏ của thành phần là bản chép tệp component đổi đúng một chỗ.
// Bộ này chạm DB: chạy trên DB lượt M5 (luật kho), không trên DB chung của máy thu.
import "./danh-sach-moi-gioi-url.test"
import React, { isValidElement, Suspense, type ReactElement, type ReactNode } from "react"
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"
import { prerender } from "react-dom/static"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { buocTongHopNguoi } from "../../pipeline/lib/tong-hop-nguoi.mjs"
import { LOC_TRONG, type LocMoiGioi } from "../src/lib/ops/people-loc-url"
import type { User } from "../src/lib/auth"

const S = `dsm_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC mọi import động

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = resolve(APP, "..")
const LOC_TS = join(APP, "src/lib/ops/people-loc.ts")
const admin = new pg.Client({ connectionString: localDbUrl() })
const sc = new pg.Client({ connectionString: schemaUrl(S) })

type LocMod = typeof import("../src/lib/ops/people-loc")

const AS_OF = "2026-12-15"
const MOI = "2026-12-10" // trong 30 ngày
const CU = "2026-10-01" // ngoài 30 ngày, trong 13 tuần
const vn = (ngay: string) => `${ngay}T03:00:00Z`

const K = (n: number) => `pty_${String(n).padStart(26, "0")}`
// S03 — năm ô, lọc liên hệ, môi giới, người 0 tin.
const E1 = { V1: K(1), V2: K(2), I1: K(3), I2: K(4), I3: K(5), I4: K(6), K1: K(7), T1: K(8), T2: K(9), E0: K(10), L1: K(11) } as const
// S06 — lọc khu. G2 gộp vào G, mang tin ở phường Y.
const E3 = { A: K(21), B: K(22), C: K(23), D: K(24), G: K(25), G2: K(26) } as const
// S05 — lọc dự án, hoạt động.
const E4 = { P1: K(31), P2: K(32), P3: K(33), P4: K(34) } as const
// S07 — thứ tự theo điểm và «Điểm theo khu».
const E5 = { R1: K(41), R2: K(42), R3: K(43), R5: K(44), R6: K(45), R7: K(46) } as const
// S08 — 101 người một tin sống, không khu, không dự án: phân trang 100 + 1 (AC-6).
const E6 = Array.from({ length: 101 }, (_, i) => K(100 + i))

const KHU = { M1: "vn-thu-m1", M2: "vn-thu-m2", X: "vn-thu-x", Y: "vn-thu-y", Z: "vn-thu-z" } as const
let DU_AN = { P: "", Q: "" }

const nguoi = (key: string, source: string, status = "active", mergedInto: string | null = null) =>
  sc.query(`INSERT INTO parties (party_key, status, merged_into, source) VALUES ($1, $2, $3, $4)`, [key, status, mergedInto, source])
const biDanh = (key: string, kind: string, value: string, source: string) =>
  sc.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, $2, $3, $4)`, [key, kind, value, source])
type TinMau = { khu?: string | null; nghi?: boolean; dau?: string; so?: string | null; tt?: string; duAn?: string }
let soTin = 0
/** Một tin + vai Người đăng của `key`; khoá nguồn = offer_id nên khoá tin trên vai là `<nguồn>:<offer_id>`. */
async function tin(key: string, source: string, t: TinMau = {}): Promise<string> {
  const id = `dsm-${++soTin}`
  await sc.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, offer_status, retired_at, retired_reason,
                                     first_seen, last_seen, source, originating_system_key, seller_phone)
     VALUES ($1, 'sale', 'apartment', 3000000000, 60, $2, $3, CASE WHEN $4::boolean THEN now() END,
             CASE WHEN $4::boolean THEN 'het_trong_luot' END, $5, $5, $6, $1, $7)`,
    [id, t.khu ?? null, t.tt ?? "active", t.nghi ?? false, vn(t.dau ?? CU), source, t.so ?? null],
  )
  await sc.query(
    `INSERT INTO party_roles (party_key, role, subject_key, evidence_tier, method, run_id) VALUES ($1, 'nguoi_dang', $2, 'fact', 'source_field', 'dsm-thu')`,
    [key, `${source}:${id}`],
  )
  if (t.duAn) await sc.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, $2, $3, 'mot_du_an')`, [id, source, t.duAn])
  return id
}
async function nhieuTin(key: string, source: string, n: number, t: TinMau = {}) {
  for (let i = 0; i < n; i++) await tin(key, source, t)
}
const khu = (id: string, ten: string, loai: string, cha: string | null) =>
  sc.query(`INSERT INTO areas (id, region_type, name, parent_id, country_code) VALUES ($1, $2, $3, $4, 'VN')`, [id, loai, ten, cha])
const duAn = async (ten: string) =>
  String((await sc.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $1) RETURNING id`, [ten])).rows[0].id)

before(async () => {
  await admin.connect()
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.query(`CREATE SCHEMA "${S}"`)
  await admin.query(`CREATE TABLE "${S}".ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`)
  await admin.query(`CREATE TABLE "${S}".ref_field_lookup (LIKE public.ref_field_lookup INCLUDING ALL)`)
  await admin.query(`INSERT INTO "${S}".ref_lookup SELECT * FROM public.ref_lookup WHERE lookup_name IN ('assertion_method', 'evidence_tier')`)
  await admin.query(`CREATE TABLE "${S}".source_registry (code text PRIMARY KEY, real_name text, source_ids text[])`)
  for (const b of ["sale_offer_records", "areas", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${b} (LIKE public.${b} INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`)
  }
  await admin.query(`CREATE TABLE "${S}".offer_project (offer_id text, source text, project_node_id bigint, status text)`)
  await sc.connect()
  await sc.query(readFileSync(join(ROOT, "db/migrations/055_danh_ba_nguoi.sql"), "utf8"))
  // NG5: view bí danh Người (177) — câu đọc của people*.ts đọc party_aliases.
  await sc.query(readFileSync(join(ROOT, "db/migrations/177_party_aliases.sql"), "utf8"))
  const m060 = readFileSync(join(ROOT, "db/migrations/060_sdt_e164.sql"), "utf8")
  await sc.query(m060.slice(m060.indexOf("-- ---- 1."), m060.indexOf("-- ---- 2.")))
  await sc.query(readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8"))

  await khu(KHU.M1, "Thị Trường Một", "market", null)
  await khu(KHU.M2, "Thị Trường Hai", "market", null)
  await khu(KHU.X, "Phường X", "submarket", KHU.M1)
  await khu(KHU.Y, "Phường Y", "submarket", KHU.M1)
  await khu(KHU.Z, "Phường Z", "submarket", KHU.M2)
  DU_AN = { P: await duAn("Dự Án P"), Q: await duAn("Dự Án Q") }

  // AC-1, AC-2 (S03). Ba người V1, I1, K1 rao trọn ở phường X.
  for (const k of Object.values(E1)) if (k !== E1.L1) await nguoi(k, "S03")
  await biDanh(E1.V1, "sdt", "+84911000001", "S03")
  await nhieuTin(E1.V1, "S03", 4, { khu: KHU.X })
  await tin(E1.V1, "S03", { khu: KHU.X, dau: MOI })
  await biDanh(E1.V2, "sdt", "+84911000002", "S03")
  await nhieuTin(E1.V2, "S03", 5)
  await nhieuTin(E1.I1, "S03", 4, { khu: KHU.X, so: "0911000003" })
  await tin(E1.I1, "S03", { khu: KHU.X, dau: MOI, so: "0911000003" })
  await nhieuTin(E1.I2, "S03", 4, { so: "0911000004" })
  await tin(E1.I2, "S03", { dau: MOI, so: "0911000004" })
  await nhieuTin(E1.I3, "S03", 5, { so: "0911000005" })
  await nhieuTin(E1.I4, "S03", 4, { so: "0911000006" })
  await tin(E1.I4, "S03", { dau: MOI, so: "0911000006", tt: "unknown" }) // tin trạng thái chưa rõ: môi giới nhờ nó
  await nhieuTin(E1.K1, "S03", 4, { khu: KHU.X })
  await tin(E1.K1, "S03", { khu: KHU.X, dau: MOI })
  await biDanh(E1.T1, "sdt", "+84911000008", "S03")
  await nhieuTin(E1.T1, "S03", 4)
  await nhieuTin(E1.T2, "S03", 4, { so: "0911000009" })
  await biDanh(E1.E0, "ten", "Không Tin Nào", "S03")

  // AC-3 (S06). A khu chính X, một tin ở Y; B chỉ tin nghỉ ở Y; C không phường; D chỉ mã thị trường M2; G rao ở Y qua khoá đã gộp.
  for (const k of [E3.A, E3.B, E3.C, E3.D, E3.G]) await nguoi(k, "S06")
  await nguoi(E3.G2, "S06", "merged", E3.G)
  await nhieuTin(E3.A, "S06", 3, { khu: KHU.X })
  await tin(E3.A, "S06", { khu: KHU.Y })
  await tin(E3.B, "S06", { khu: KHU.Y, nghi: true })
  await nhieuTin(E3.C, "S06", 2)
  await nhieuTin(E3.D, "S06", 2, { khu: KHU.M2 })
  await tin(E3.G2, "S06", { khu: KHU.Y })

  // AC-4 (S05). P1 sống ở P và Q; P2 chỉ tin nghỉ ở P; P3 tin mới 10 ngày; P4 tin mới nhất 40 ngày.
  for (const k of Object.values(E4)) await nguoi(k, "S05")
  await tin(E4.P1, "S05", { duAn: DU_AN.P })
  await tin(E4.P1, "S05", { duAn: DU_AN.Q })
  await tin(E4.P2, "S05", { duAn: DU_AN.P, nghi: true })
  await tin(E4.P3, "S05", { dau: "2026-12-05" })
  await tin(E4.P4, "S05", { dau: "2026-11-05" })

  // AC-5 (S07). R1 điểm cao nhất, 1/10 tin ở X; R2 3/6 ở X; R3 rao trọn ở X. Dự án P: R1 3/10, R2 1/6 (tin ấy ở X).
  for (const k of [E5.R1, E5.R2, E5.R3, E5.R5, E5.R6]) await nguoi(k, "S07")
  await biDanh(E5.R1, "sdt", "+84911000041", "S07")
  await tin(E5.R1, "S07", { khu: KHU.X, duAn: DU_AN.P, dau: MOI })
  await nhieuTin(E5.R1, "S07", 2, { duAn: DU_AN.P, dau: MOI })
  await nhieuTin(E5.R1, "S07", 2, { dau: MOI })
  await nhieuTin(E5.R1, "S07", 5, { dau: "2026-12-01" })
  await tin(E5.R2, "S07", { khu: KHU.X, duAn: DU_AN.P, dau: MOI, so: "0911000042" })
  await nhieuTin(E5.R2, "S07", 2, { khu: KHU.X, dau: MOI, so: "0911000042" })
  await nhieuTin(E5.R2, "S07", 3, { dau: MOI, so: "0911000042" })
  await nhieuTin(E5.R3, "S07", 2, { khu: KHU.X })
  await tin(E5.R5, "S07")
  await tin(E5.R6, "S07")

  // AC-6 (S08).
  for (const k of E6) {
    await nguoi(k, "S08")
    await tin(k, "S08")
  }

  await buocTongHopNguoi(sc, { asOf: AS_OF, runId: "dsm-thu", log: () => {} })
  // Ghi tay duy nhất (DSM-AC-5): R5, R6 cùng điểm 0,5 để đo luật hoà theo partyKey.
  await sc.query(`UPDATE party_activity_stats SET potential_score = 0.5 WHERE party_key = ANY($1)`, [[E5.R5, E5.R6]])
  // Nạp sau lượt tổng hợp: chưa có dòng NG1.
  await nguoi(E1.L1, "S03")
  await biDanh(E1.L1, "sdt", "+84911000011", "S03")
  await nhieuTin(E1.L1, "S03", 6)
  await nguoi(E5.R7, "S07")
  await tin(E5.R7, "S07")
})

after(async () => {
  await sc.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  rmSync(join(APP, "tests", `.dsm-cu-${process.pid}`), { recursive: true, force: true })
})

const that = (): Promise<LocMod> => import("../src/lib/ops/people-loc")

/** Bản chép people-loc.ts đổi các chỗ trong `doi` (mỗi chỗ phải có), import trỏ về tệp thật — chiều đỏ trên cùng fixture. */
async function banDot(doi: [string, string][]): Promise<LocMod> {
  let src = readFileSync(LOC_TS, "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `đột biến không áp được: ${tu}`)
    src = src.replace(tu, thanh)
  }
  src = src
    .replace(/from "\.\.\/([\w.-]+)"/g, (_m, t: string) => `from "${pathToFileURL(join(APP, `src/lib/${t}.ts`)).href}"`)
    .replace(/from "\.\/([\w.-]+)"/g, (_m, t: string) => `from "${pathToFileURL(join(APP, `src/lib/ops/${t}.ts`)).href}"`)
  const f = join(mkdtempSync(join(tmpdir(), "dsm-dot-")), "people-loc.ts")
  writeFileSync(f, src)
  return import(pathToFileURL(f).href)
}

async function locChuan(m: LocMod, l: Partial<LocMoiGioi>, xem = true) {
  return m.chuanHoaLoc({ ...LOC_TRONG, ...l }, xem)
}
/** Mã người theo đúng thứ tự trả về, mọi trang. */
async function maNguoi(m: LocMod, l: Partial<LocMoiGioi>, xem = true): Promise<string[]> {
  const ra: string[] = []
  for (let page = 1; ; page++) {
    const ds = await m.danhSachMoiGioi(await locChuan(m, { ...l, page }, xem), xem)
    ra.push(...ds.rows.map((r) => r.partyKey))
    if (page >= ds.pages) return ra
  }
}
const tap = async (m: LocMod, l: Partial<LocMoiGioi>, xem = true) => [...(await maNguoi(m, l, xem))].sort()
const sx = (ks: string[]) => [...ks].sort()

// ---------- DSM-AC-1: năm ô ----------

/** Câu đếm độc lập: từ vai, tin, bí danh thô (không đọc cột số của NG1; chỉ biết ai có dòng NG1). */
async function demDocLap(source: string, ward: string | null) {
  const { rows } = await sc.query<{ song: number; moi: number; co_so_tin: boolean; co_sdt: boolean; o_phuong: number }>(
    `SELECT count(o.offer_id) FILTER (WHERE o.retired_at IS NULL)::int AS song,
            count(o.offer_id) FILTER (WHERE (o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > $2::date - 30)::int AS moi,
            coalesce(bool_or(nullif(o.seller_phone, '') IS NOT NULL), false) AS co_so_tin,
            EXISTS (SELECT 1 FROM registry_aliases a WHERE a.object_key = p.party_key AND a.kind = 'sdt' AND a.retired_at IS NULL) AS co_sdt,
            count(o.offer_id) FILTER (WHERE o.retired_at IS NULL AND o.area_id = $3)::int AS o_phuong
       FROM parties p
       LEFT JOIN party_roles r ON r.party_key = p.party_key AND r.retracted_at IS NULL
       LEFT JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key
      WHERE p.source = $1 AND p.status = 'active' AND p.party_key IN (SELECT party_key FROM party_activity_stats)
      GROUP BY p.party_key`,
    [source, AS_OF, ward],
  )
  const mg = rows.filter((r) => r.song >= 5 && (ward === null || r.o_phuong > 0))
  const muc = (r: (typeof rows)[number]) => (r.co_sdt ? "xac_minh" : r.co_so_tin ? "suy_ra" : "khong")
  return {
    moiGioi: mg.length,
    dangHoatDong: mg.filter((r) => r.moi >= 1).length,
    xacMinh: mg.filter((r) => muc(r) === "xac_minh").length,
    suyRa: mg.filter((r) => muc(r) === "suy_ra").length,
    chuaCoSo: mg.filter((r) => muc(r) === "khong").length,
  }
}

async function kiemNamO(m: LocMod) {
  const so = await m.hangSo(await locChuan(m, { source: "S03" }))
  assert.ok(so.moiGioi <= 7 && so.xacMinh <= 2, `DSM-AC-1 người dưới 5 tin vào Sẵn sàng gọi (${JSON.stringify(so)})`)
  assert.ok(so.moiGioi === 7 && so.suyRa === 4, `DSM-AC-1 tin chưa rõ bị bỏ (${JSON.stringify(so)})`)
  assert.equal(so.chuaCoSo, 1, `DSM-AC-1 ô chưa có số sai tập (${JSON.stringify(so)})`)
  assert.deepEqual(so, { moiGioi: 7, dangHoatDong: 5, xacMinh: 2, suyRa: 4, chuaCoSo: 1 }, "DSM-AC-1 năm ô lệch số ghim")
}

test("DSM-AC-1 năm ô ghim số, khớp câu đếm độc lập, theo lọc phường, không theo lọc liên hệ", async () => {
  const m = await that()
  await kiemNamO(m)
  assert.deepEqual(await m.hangSo(await locChuan(m, { source: "S03" })), await demDocLap("S03", null), "DSM-AC-1 năm ô lệch câu đếm độc lập")
  const theoX = await m.hangSo(await locChuan(m, { source: "S03", area: KHU.X }))
  assert.deepEqual(theoX, { moiGioi: 3, dangHoatDong: 3, xacMinh: 1, suyRa: 1, chuaCoSo: 1 }, "DSM-AC-1 năm ô không đếm lại theo phường")
  assert.deepEqual(theoX, await demDocLap("S03", KHU.X), "DSM-AC-1 năm ô theo phường lệch câu đếm độc lập")
  for (const contact of ["verified", "inferred", "none"] as const) {
    assert.deepEqual(
      await m.hangSo(await locChuan(m, { source: "S03", contact })),
      { moiGioi: 7, dangHoatDong: 5, xacMinh: 2, suyRa: 4, chuaCoSo: 1 },
      `DSM-AC-1 lọc liên hệ ${contact} làm đổi năm ô`,
    )
  }
})

test("DSM-AC-1 chiều đỏ: ngưỡng, tin chưa rõ, ô chưa có số", async () => {
  await assert.rejects(
    kiemNamO(await banDot([["`${TIN_SONG_NG1} >= ${NGUONG_MOI_GIOI}`", "`${TIN_SONG_NG1} >= 4`"]])),
    /DSM-AC-1 người dưới 5 tin vào Sẵn sàng gọi/,
  )
  await assert.rejects(
    kiemNamO(await banDot([['const TIN_SONG_NG1 = "(s.n_offers_active + s.n_offers_unknown)"', 'const TIN_SONG_NG1 = "s.n_offers_active"']])),
    /DSM-AC-1 tin chưa rõ bị bỏ/,
  )
  await assert.rejects(
    kiemNamO(await banDot([["FILTER (WHERE x.mg AND x.contact_level = 'khong')", "FILTER (WHERE x.contact_level = 'khong')"]])),
    /DSM-AC-1 ô chưa có số sai tập/,
  )
})

// ---------- DSM-AC-2: lọc liên hệ, môi giới, người 0 tin ----------

async function kiemNguoiRong(m: LocMod) {
  assert.ok(!(await tap(m, { source: "S03" })).includes(E1.E0), "DSM-AC-2 người 0 tin hiện mặc định")
}

test("DSM-AC-2 lọc liên hệ, chỉ môi giới, ẩn người 0 tin, tham số lạ và khu, dự án không có thật bỏ lọc", async () => {
  const m = await that()
  const { V1, V2, I1, I2, I3, I4, K1, T1, T2, E0, L1 } = E1
  assert.deepEqual(await tap(m, { source: "S03", contact: "verified" }), sx([V1, V2, T1]), "DSM-AC-2 lọc số xác minh sai tập")
  assert.deepEqual(await tap(m, { source: "S03", contact: "inferred" }), sx([I1, I2, I3, I4, T2]), "DSM-AC-2 lọc số suy ra sai tập")
  assert.deepEqual(await tap(m, { source: "S03", contact: "none" }), sx([K1]), "DSM-AC-2 lọc chưa có số sai tập")
  assert.deepEqual(await tap(m, { source: "S03", contact: "none", empty: true }), sx([K1, E0]), "DSM-AC-2 hiện cả người 0 tin sai")
  assert.deepEqual(await tap(m, { source: "S03", brokers: true }), sx([V1, V2, I1, I2, I3, I4, K1]), "DSM-AC-2 chỉ môi giới sai tập")
  const macDinh = sx([V1, V2, I1, I2, I3, I4, K1, T1, T2, L1])
  assert.deepEqual(await tap(m, { source: "S03" }), macDinh, "DSM-AC-2 tập mặc định sai (người chưa có dòng NG1 phải còn)")
  assert.deepEqual(await tap(m, { source: "S03", empty: true }), sx([...macDinh, E0]), "DSM-AC-2 «hiện cả người 0 tin» không hiện")
  const { parseLocMoiGioi } = await import("../src/lib/ops/people-loc-url")
  assert.deepEqual(await tap(m, { ...parseLocMoiGioi({ contact: "xyz", brokers: "abc" }), source: "S03" }), macDinh, "DSM-AC-2 tham số lạ không bỏ lọc")
  assert.deepEqual(await tap(m, { source: "S03", area: "vn-khong-co-that", project: "987654321" }), macDinh, "DSM-AC-2 khu, dự án không có thật không bỏ lọc")
  await kiemNguoiRong(m)
  // Tham số lặp trên URL đi qua page thật: trang dựng, không ném lỗi trước ranh lỗi.
  const h = await quaPage(ADMIN, { source: ["S03", "S05"], q: ["", "b"], contact: ["none", "verified"] }).catch((e: unknown) => {
    throw new Error(`DSM-AC-2 tham số lặp làm sập trang: ${String(e)}`)
  })
  assert.ok(vungCua(h, "danh-sach"), "DSM-AC-2 tham số lặp làm mất danh sách")
})

test("DSM-AC-2 chiều đỏ: bỏ điều kiện ẩn người 0 tin", async () => {
  await assert.rejects(kiemNguoiRong(await banDot([["if (!loc.empty && !o.boRong) c.where.push(", "if (false) c.where.push("]])), /DSM-AC-2 người 0 tin hiện mặc định/)
})

// ---------- DSM-AC-3: lọc khu ----------

async function kiemKhu(m: LocMod) {
  const { A, B, C, D, G } = E3
  const y = await tap(m, { source: "S06", area: KHU.Y })
  assert.ok(y.includes(A) && y.includes(G), "DSM-AC-3 người rao ở phường lọc bị sót")
  assert.ok(!y.includes(B), "DSM-AC-3 tin nghỉ lọt vào lọc khu")
  assert.deepEqual(y, sx([A, G]), "DSM-AC-3 lọc phường Y sai tập")
  assert.deepEqual(await tap(m, { source: "S06", area: KHU.M1 }), sx([A, G]), "DSM-AC-3 lọc thị trường sai tập")
  assert.deepEqual(await tap(m, { source: "S06", area: "unknown" }), sx([C, D]), "DSM-AC-3 lọc chưa biết khu sai tập")
  assert.ok(!(await tap(m, { source: "S06", area: KHU.M2 })).includes(D), "DSM-AC-3 tin không phường vào lọc thị trường")
}

/** Câu đếm độc lập cho mục lọc khu: người cuối (đi ngược merged_into) có tin sống ở từng mã khu. */
async function demKhuDocLap(): Promise<{ theoPhuong: Map<string, Set<string>>; chuaBiet: number }> {
  const { rows } = await sc.query<{ cuoi: string; area_id: string | null; loai: string | null; cha: string | null }>(
    `WITH RECURSIVE len (k, cuoi) AS (
       SELECT party_key, party_key FROM parties WHERE status = 'active'
       UNION ALL SELECT p.party_key, len.cuoi FROM parties p JOIN len ON p.merged_into = len.k
     )
     SELECT DISTINCT len.cuoi, o.area_id, a.region_type AS loai, a.parent_id AS cha
       FROM len JOIN party_roles r ON r.party_key = len.k AND r.retracted_at IS NULL
       JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key AND o.retired_at IS NULL
       LEFT JOIN areas a ON a.id = o.area_id`,
  )
  const theoPhuong = new Map<string, Set<string>>()
  const coPhuong = new Set<string>()
  const coTin = new Set<string>()
  for (const r of rows) {
    coTin.add(r.cuoi)
    if (r.loai !== "submarket" || !r.area_id || !r.cha) continue
    coPhuong.add(r.cuoi)
    for (const id of [r.area_id, r.cha]) theoPhuong.set(id, (theoPhuong.get(id) ?? new Set()).add(r.cuoi))
  }
  return { theoPhuong, chuaBiet: [...coTin].filter((k) => !coPhuong.has(k)).length }
}

test("DSM-AC-3 lọc phường, thị trường, chưa biết khu; mục lọc ghi số người khớp câu đếm độc lập", async () => {
  const m = await that()
  await kiemKhu(m)
  const muc = await m.mucLocKhu()
  const dl = await demKhuDocLap()
  assert.deepEqual(muc.thiTruong.map((t) => t.id), [KHU.M1], "DSM-AC-3 mục thị trường sai (M2 không có người có tin ở phường)")
  for (const t of muc.thiTruong) {
    assert.equal(t.soNguoi, dl.theoPhuong.get(t.id)?.size, `DSM-AC-3 số người mục ${t.id} lệch câu đếm độc lập`)
    assert.equal(t.soNguoi, (await tap(m, { area: t.id, empty: true })).length, `DSM-AC-3 số người mục ${t.id} lệch danh sách lọc`)
    for (const p of t.phuong) {
      assert.equal(p.soNguoi, dl.theoPhuong.get(p.id)?.size, `DSM-AC-3 số người mục ${p.id} lệch câu đếm độc lập`)
      assert.equal(p.soNguoi, (await tap(m, { area: p.id, empty: true })).length, `DSM-AC-3 số người mục ${p.id} lệch danh sách lọc`)
    }
  }
  assert.deepEqual(muc.thiTruong[0]?.phuong.map((p) => p.id), [KHU.X, KHU.Y], "DSM-AC-3 mục phường của M1 sai")
  assert.equal(muc.chuaBietKhu, dl.chuaBiet, "DSM-AC-3 số người chưa biết khu lệch câu đếm độc lập")
  assert.equal(muc.chuaBietKhu, (await tap(m, { area: "unknown", empty: true })).length, "DSM-AC-3 số người chưa biết khu lệch danh sách lọc")
})

test("DSM-AC-3 chiều đỏ: lọc theo khu chính, tin nghỉ lọt", async () => {
  await assert.rejects(
    kiemKhu(
      await banDot([
        [
          'c.join.push("JOIN pham_vi pv ON pv.party_key = p.party_key AND pv.trong > 0")',
          'c.join.push("JOIN pham_vi pv ON pv.party_key = p.party_key AND pv.trong > 0"); if (loc.loaiKhu === "phuong") c.where.push("s.main_area_id = \'" + loc.area + "\'")',
        ],
      ]),
    ),
    /DSM-AC-3 người rao ở phường lọc bị sót/,
  )
  await assert.rejects(kiemKhu(await banDot([['const TIN_SONG_O = tinSong(n, "o")', 'const TIN_SONG_O = "true"']])), /DSM-AC-3 tin nghỉ lọt vào lọc khu/)
})

// ---------- DSM-AC-4: dự án, hoạt động ----------

async function kiemHoatDong(m: LocMod) {
  const { rows } = await sc.query<{ party_key: string }>(
    `SELECT party_key FROM party_activity_stats WHERE source = 'S05' AND n_offers_new_30d >= 1 ORDER BY party_key`,
  )
  assert.deepEqual(rows.map((r) => r.party_key), [E4.P3], "DSM-AC-4 fixture: chỉ P3 có tin mới 30 ngày")
  assert.deepEqual(await tap(m, { source: "S05", activity: true }), [E4.P3], "DSM-AC-4 lọc hoạt động lệch NG1")
}

test("DSM-AC-4 lọc dự án theo tin sống, lọc hoạt động theo NG1", async () => {
  const m = await that()
  assert.deepEqual(await tap(m, { source: "S05", project: DU_AN.P }), [E4.P1], "DSM-AC-4 lọc dự án P sai tập (người chỉ tin nghỉ phải ra)")
  assert.deepEqual(await tap(m, { source: "S05", project: DU_AN.Q }), [E4.P1], "DSM-AC-4 lọc dự án Q sai tập")
  await kiemHoatDong(m)
  const muc = await m.mucLocDuAn()
  assert.deepEqual(
    muc.map((d) => [d.id, d.soNguoi]),
    [[DU_AN.P, 3], [DU_AN.Q, 1]],
    "DSM-AC-4 mục lọc dự án sai số người (P: P1, R1, R2; Q: P1)",
  )
})

test("DSM-AC-4 chiều đỏ: lọc hoạt động đọc tuần hoạt động", async () => {
  await assert.rejects(
    kiemHoatDong(await banDot([['c.where.push("s.n_offers_new_30d >= 1")', 'c.where.push("s.active_weeks_13 > 0")']])),
    /DSM-AC-4 lọc hoạt động lệch NG1/,
  )
})

// ---------- DSM-AC-5: thứ tự ----------

const S07 = [E5.R1, E5.R2, E5.R3, E5.R5, E5.R6, E5.R7]

/** Thứ tự kỳ vọng: điểm NG1 đọc lại × tỉ lệ tin sống trong phạm vi đếm độc lập; người chưa có dòng NG1 cuối; hoà theo khoá. */
async function thuTuKyVong(pv: { khu?: string; duAn?: string } | null): Promise<string[]> {
  const { rows: diem } = await sc.query<{ party_key: string; potential_score: string }>(
    `SELECT party_key, potential_score FROM party_activity_stats WHERE party_key = ANY($1)`,
    [S07],
  )
  const { rows: tinS } = await sc.query<{ party_key: string; area_id: string | null; cha: string | null; o_p: boolean }>(
    `SELECT r.party_key, o.area_id, a.parent_id AS cha,
            EXISTS (SELECT 1 FROM offer_project op WHERE op.offer_id = o.offer_id AND op.status = 'mot_du_an' AND op.project_node_id = $2::bigint) AS o_p
       FROM party_roles r JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key AND o.retired_at IS NULL
       LEFT JOIN areas a ON a.id = o.area_id
      WHERE r.retracted_at IS NULL AND r.party_key = ANY($1)`,
    [S07, pv?.duAn ?? "0"],
  )
  const diemOf = new Map(diem.map((d) => [d.party_key, Number(d.potential_score)]))
  const trong = (t: (typeof tinS)[number]) =>
    // Chỉ tin có phường (vùng có cha) vào phạm vi khu; tin mang mã thị trường là tin không phường.
    (!pv?.khu || (t.cha !== null && (t.area_id === pv.khu || t.cha === pv.khu))) && (!pv?.duAn || t.o_p)
  const hang = S07.map((k) => {
    const cua = tinS.filter((t) => t.party_key === k)
    const tile = cua.length ? cua.filter(trong).length / cua.length : 0
    return { k, ng1: diemOf.has(k), w: (diemOf.get(k) ?? 0) * (pv ? tile : 1), co: !pv || tile > 0 }
  }).filter((h) => h.co)
  return hang.sort((a, b) => Number(b.ng1) - Number(a.ng1) || b.w - a.w || (a.k < b.k ? -1 : 1)).map((h) => h.k)
}

async function kiemThuTu(m: LocMod) {
  const xep = (l: Partial<LocMoiGioi>) => maNguoi(m, { source: "S07", ...l })
  assert.deepEqual(await xep({ area: KHU.X }), await thuTuKyVong({ khu: KHU.X }), "DSM-AC-5 thứ tự lọc khu bỏ trọng số")
  assert.deepEqual(await xep({ area: KHU.M1 }), await thuTuKyVong({ khu: KHU.M1 }), "DSM-AC-5 thứ tự lọc thị trường sai")
  assert.deepEqual(await xep({ project: DU_AN.P }), await thuTuKyVong({ duAn: DU_AN.P }), "DSM-AC-5 thứ tự lọc dự án sai")
  assert.deepEqual(
    await xep({ area: KHU.X, project: DU_AN.P }),
    await thuTuKyVong({ khu: KHU.X, duAn: DU_AN.P }),
    "DSM-AC-5 tổ hợp lọc nhân trọng số hai lần",
  )
}

test("DSM-AC-5 xếp theo điểm, theo «Điểm theo khu» khi lọc khu hay dự án, hoà theo khoá, người chưa có NG1 cuối", async () => {
  const m = await that()
  const khongLoc = await maNguoi(m, { source: "S07" })
  assert.deepEqual(khongLoc, await thuTuKyVong(null), "DSM-AC-5 thứ tự không lọc sai")
  assert.deepEqual(khongLoc, [E5.R1, E5.R5, E5.R6, E5.R2, E5.R3, E5.R7], "DSM-AC-5 thứ tự không lọc lệch ghim (hoà R5, R6 theo khoá; R7 cuối)")
  const theoX = await thuTuKyVong({ khu: KHU.X })
  assert.notDeepEqual(theoX, khongLoc.filter((k) => theoX.includes(k)), "DSM-AC-5 ca tự kiểm: lọc khu phải đổi thứ tự so với không lọc")
  await kiemThuTu(m)
  assert.deepEqual(await maNguoi(m, { source: "S07", area: "unknown" }), [E5.R5, E5.R6, E5.R7], "DSM-AC-5 chưa biết khu phải xếp theo điểm")
  const ds = await m.danhSachMoiGioi(await locChuan(m, { source: "S07", area: KHU.X }), true)
  assert.equal(ds.theoKhu, true, "DSM-AC-5 lọc khu phải báo theoKhu")
  assert.equal((await m.danhSachMoiGioi(await locChuan(m, { source: "S07" }), true)).theoKhu, false, "DSM-AC-5 không lọc không theoKhu")
  assert.equal((await m.danhSachMoiGioi(await locChuan(m, { source: "S07", area: "unknown" }), true)).theoKhu, false, "DSM-AC-5 chưa biết khu không theoKhu")
  const r1 = ds.rows.find((r) => r.partyKey === E5.R1)
  assert.ok(r1?.diemEvidence && "hoat_dong" in r1.diemEvidence && "lien_he" in r1.diemEvidence, "DSM-AC-5 thiếu lời giải thích điểm")
  // Biểu thức điểm × tỉ lệ đo bằng đầu ra (kiemThuTu và hai chiều đỏ ở ca dưới), không đếm chữ trong tệp nguồn.
  const src = readFileSync(LOC_TS, "utf8")
  assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /\b(INSERT|UPDATE|DELETE|TRUNCATE)\b/, "DSM people-loc.ts phải chỉ đọc")
})

test("DSM-AC-5 chiều đỏ: bỏ thừa số tỉ lệ, nhân hai tỉ lệ khi lọc khu cùng dự án", async () => {
  const goc = 'export const XEP_DIEM_THEO_KHU = "s.potential_score * pv.trong::numeric / nullif(pv.tong, 0)"'
  await assert.rejects(kiemThuTu(await banDot([[goc, 'export const XEP_DIEM_THEO_KHU = "s.potential_score"']])), /DSM-AC-5 thứ tự lọc khu bỏ trọng số/)
  await assert.rejects(
    kiemThuTu(
      await banDot([
        [
          goc,
          'export const XEP_DIEM_THEO_KHU = "s.potential_score * (pv.trong_khu::numeric / nullif(pv.tong, 0)) * (pv.trong_du_an::numeric / nullif(pv.tong, 0))"',
        ],
      ]),
    ),
    /DSM-AC-5 tổ hợp lọc nhân trọng số hai lần/,
  )
})

// ---------- Trang: dựng, page thật, bản chép thành phần ----------

/** Đường mà bộ lọc, sheet đã đẩy qua router giả (thay router của App Router khi dựng ngoài Next). */
const daDay: string[] = []
const ROUTER_GIA = { refresh() {}, push: (u: string) => void daDay.push(u), replace() {}, back() {}, forward() {}, prefetch() {} }
/** prerender đợi mọi vùng async; trả HTML (progressiveChunkSize vô hạn: vùng lớn không bị tách ra cuối trang). Bọc router giả. */
async function dung(el: ReactNode): Promise<string> {
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const boc = <AppRouterContext.Provider value={ROUTER_GIA as never}>{el}</AppRouterContext.Provider>
  const { prelude } = await prerender(boc, { onError: () => {}, progressiveChunkSize: Infinity })
  let s = ""
  const dec = new TextDecoder()
  for await (const c of prelude as unknown as AsyncIterable<Uint8Array>) s += dec.decode(c, { stream: true })
  return s + dec.decode()
}
/** Chữ trơn: bỏ thẻ và dấu ngăn chữ của React. */
const chu = (h: string) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ")
/** HTML của vùng mang `data-people-vung="<ma>"` tới hết trang (vùng danh sách đứng cuối Frame). */
const vungCua = (h: string, ma: string) => {
  const i = h.indexOf(`data-people-vung="${ma}"`)
  return i < 0 ? "" : h.slice(i)
}
/** Mã người theo thứ tự hàng trên trang (liên kết mở sheet). */
const maTrenTrang = (h: string) => [...h.matchAll(/data-people-mo="(pty_[0-9A-Z]+)"/g)].map((m) => m[1])
/** HTML của hàng người `k`: từ liên kết của nó tới liên kết hàng kế. */
function hangCua(h: string, k: string): string {
  const i = h.indexOf(`data-people-mo="${k}"`)
  if (i < 0) return ""
  const j = h.indexOf("data-people-mo=", i + 20)
  return h.slice(i, j < 0 ? undefined : j)
}
const O_SO = ["Môi giới", "Đang hoạt động", "Sẵn sàng gọi · số xác minh", "Sẵn sàng gọi · số suy ra", "Chưa có số"] as const
/** Năm số của hàng số, đọc theo tiêu đề ô trên chữ trơn. */
function namO(h: string): number[] {
  const t = chu(vungCua(h, "hang-so"))
  return O_SO.map((o) => {
    const m = t.match(new RegExp(`${o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} (\\d[\\d.]*)`))
    assert.ok(m, `DSM thiếu ô «${o}»`)
    return Number(m[1].replace(/\./g, ""))
  })
}

const user = (role: string | null): User | null =>
  role ? ({ id: `usr_${role}`, email: `${role}@local.test`, plan: "free", role } as User) : null

/** Bản chép một tệp của app vào app/tests/.dsm-cu-<pid>/ (để «@/» còn giải), đổi các chỗ trong `doi`. */
let soBanChep = 0
function chepTep(rel: string, doi: [string, string][]): string {
  let src = readFileSync(join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `bản chép không áp được: ${tu}`)
    src = src.replace(tu, () => thanh)
  }
  const thuMuc = join(APP, "tests", `.dsm-cu-${process.pid}`)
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
  return f
}
const banChep = <T,>(rel: string, doi: [string, string][]): Promise<T> => import(pathToFileURL(chepTep(rel, doi)).href) as Promise<T>

type PageMod = { default: (p: unknown) => Promise<ReactNode> }
type ContentMod = typeof import("../src/components/ops/people/people-content")
const g = globalThis as unknown as { __DSM_NGUOI: User | null }
const STUB: [string, string] = [
  `import { getSessionUser } from "@/lib/auth"`,
  `const getSessionUser = async () => (globalThis as unknown as { __DSM_NGUOI: unknown }).__DSM_NGUOI as never`,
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
/** Page thật (gate + đọc tham số), rồi nội dung async mà page đã trao — `noiDung` cho phép thay bằng bản chép. */
async function quaPage(role: string | null, sp: Record<string, string | string[]> = {}, noiDung?: ContentMod["PeopleContent"]) {
  const mod = await banChep<PageMod>("src/app/ops/people/page.tsx", [STUB])
  const { PeopleContent } = await import("../src/components/ops/people/people-content")
  g.__DSM_NGUOI = user(role)
  const cay = await mod.default({ searchParams: Promise.resolve(sp) })
  const el = timPhanTu(cay, PeopleContent)
  if (!el) return dung(cay)
  return dung(await (noiDung ?? PeopleContent)(el.props as never))
}
const ADMIN = "admin"

// ---------- DSM-AC-1 phần thành phần ----------

async function kiemOTuNhan(PeopleStats: (p: { so: import("../src/lib/ops/people-loc").HangSo; toanBo: boolean }) => ReactNode) {
  // Năm số cố ý không khớp nhau: môi giới nhỏ hơn tổng ba ô liên hệ.
  const so = { moiGioi: 3, dangHoatDong: 9, xacMinh: 4, suyRa: 5, chuaCoSo: 6 }
  const h = `<div data-people-vung="hang-so">${await dung(<PeopleStats so={so} toanBo={false} />)}</div>`
  assert.deepEqual(namO(h), [3, 9, 4, 5, 6], "DSM-AC-1 component tự tính số")
}

test("DSM-AC-1 hàng số hiện đúng năm số nhận được; trang đọc đúng năm ô theo lọc", async () => {
  const { PeopleStats } = await import("../src/components/ops/people/people-stats")
  await kiemOTuNhan(PeopleStats)
  assert.deepEqual(namO(await quaPage(ADMIN, { source: "S03" })), [7, 5, 2, 4, 1], "DSM-AC-1 trang lệch năm ô ghim")
  assert.deepEqual(namO(await quaPage(ADMIN, { source: "S03", area: KHU.X })), [3, 3, 1, 1, 1], "DSM-AC-1 trang không đếm lại theo phường")
  assert.deepEqual(namO(await quaPage(ADMIN, { source: "S03", contact: "none" })), [7, 5, 2, 4, 1], "DSM-AC-1 lọc liên hệ làm đổi năm ô")
  const dot = await banChep<typeof import("../src/components/ops/people/people-stats")>("src/components/ops/people/people-stats.tsx", [
    ["value: fmtInt(so.moiGioi)", "value: fmtInt(so.xacMinh + so.suyRa + so.chuaCoSo)"],
  ])
  await assert.rejects(kiemOTuNhan(dot.PeopleStats), /DSM-AC-1 component tự tính số/)
})

// ---------- DSM-AC-2 qua page thật ----------

test("DSM-AC-2 qua page thật: lọc liên hệ, chỉ môi giới, người 0 tin, tham số lạ, khu và dự án không có thật", async () => {
  const { V1, V2, I1, I2, I3, I4, K1, T1, T2, E0, L1 } = E1
  const tapTrang = async (sp: Record<string, string>) => sx(maTrenTrang(await quaPage(ADMIN, { source: "S03", ...sp })))
  const macDinh = sx([V1, V2, I1, I2, I3, I4, K1, T1, T2, L1])
  assert.deepEqual(await tapTrang({}), macDinh, "DSM-AC-2 trang: tập mặc định sai")
  assert.ok(!(await tapTrang({})).includes(E0), "DSM-AC-2 người 0 tin hiện mặc định")
  assert.deepEqual(await tapTrang({ empty: "show" }), sx([...macDinh, E0]), "DSM-AC-2 trang: «hiện cả người 0 tin» không hiện")
  assert.deepEqual(await tapTrang({ contact: "verified" }), sx([V1, V2, T1]), "DSM-AC-2 trang: lọc số xác minh sai tập")
  assert.deepEqual(await tapTrang({ contact: "inferred" }), sx([I1, I2, I3, I4, T2]), "DSM-AC-2 trang: lọc số suy ra sai tập")
  assert.deepEqual(await tapTrang({ contact: "none" }), sx([K1]), "DSM-AC-2 trang: lọc chưa có số sai tập")
  assert.deepEqual(await tapTrang({ brokers: "1" }), sx([V1, V2, I1, I2, I3, I4, K1]), "DSM-AC-2 trang: chỉ môi giới sai tập")
  assert.deepEqual(await tapTrang({ contact: "xyz", brokers: "abc" }), macDinh, "DSM-AC-2 trang: tham số lạ không bỏ lọc")
  assert.deepEqual(await tapTrang({ area: "vn-khong-co-that", project: "987654321" }), macDinh, "DSM-AC-2 trang: khu, dự án không có thật")
  assert.deepEqual(await tapTrang({ project: "abc" }), macDinh, "DSM-AC-2 trang: ?project=abc không bỏ lọc")
  // Số trang phi thực tế về trang 1 (đường cũ), vùng danh sách không rơi vào lỗi.
  const trangLon = await quaPage(ADMIN, { source: "S03", page: "99999999999999999999" })
  assert.doesNotMatch(trangLon, /data-ho-so-loi|Không tải được danh sách/, "DSM-AC-2 trang: ?page= cực lớn làm vùng danh sách lỗi")
  assert.deepEqual(sx(maTrenTrang(trangLon)), macDinh, "DSM-AC-2 trang: ?page= cực lớn không về trang 1")
})

// ---------- DSM-AC-5 phần trang ----------

async function kiemGiuThuTu(PeopleMoiGioiTable: typeof import("../src/components/ops/people/people-moi-gioi-table").PeopleMoiGioiTable) {
  const m = await that()
  const { hangMoiGioi } = await import("../src/components/ops/people/people-rows")
  const ds = await m.danhSachMoiGioi(await locChuan(m, { source: "S07" }), true)
  // Thứ tự cố ý ngược điểm.
  const nguoc = [...ds.rows].reverse().map((r) => hangMoiGioi(r, [], true))
  const h = await dung(<PeopleMoiGioiTable rows={nguoc} coDiem hrefNguoi={(k) => `/ops/people?person=${k}`} />)
  assert.deepEqual(maTrenTrang(h), nguoc.map((r) => r.partyKey), "DSM-AC-5 component tự xếp lại")
}

test("DSM-AC-5 trang: thứ tự của máy chủ, nhãn «Xếp theo điểm theo khu», lời giải hai thành phần", async () => {
  const m = await that()
  const { XEP_THEO_KHU } = await import("../src/components/ops/people/people-text")
  const khongLoc = await quaPage(ADMIN, { source: "S07" })
  assert.deepEqual(maTrenTrang(khongLoc), await maNguoi(m, { source: "S07" }), "DSM-AC-5 trang lệch thứ tự máy chủ")
  assert.ok(!khongLoc.includes(XEP_THEO_KHU), "DSM-AC-5 không lọc mà có nhãn xếp theo khu")
  const theoX = await quaPage(ADMIN, { source: "S07", area: KHU.X })
  assert.deepEqual(maTrenTrang(theoX), await thuTuKyVong({ khu: KHU.X }), "DSM-AC-5 trang lọc khu lệch thứ tự kỳ vọng")
  assert.ok(theoX.includes(XEP_THEO_KHU), "DSM-AC-5 lọc khu thiếu nhãn «Xếp theo điểm theo khu»")
  assert.ok((await quaPage(ADMIN, { source: "S07", project: DU_AN.P })).includes(XEP_THEO_KHU), "DSM-AC-5 lọc dự án thiếu nhãn")
  assert.ok(!(await quaPage(ADMIN, { source: "S07", area: "unknown" })).includes(XEP_THEO_KHU), "DSM-AC-5 chưa biết khu không theo khu")
  // «Chưa biết khu» cùng dự án: nhãn không nói «theo khu», trang báo đã bỏ lọc dự án, tập và thứ tự như chỉ «Chưa biết khu».
  const { BO_DU_AN } = await import("../src/components/ops/people/people-text")
  const cbDa = await quaPage(ADMIN, { source: "S07", area: "unknown", project: DU_AN.P })
  assert.ok(!cbDa.includes(XEP_THEO_KHU), "DSM-AC-5 chưa biết khu cùng dự án vẫn ghi xếp theo khu")
  assert.ok(chu(cbDa).includes(BO_DU_AN), "DSM-AC-5 chưa biết khu cùng dự án bỏ lọc dự án mà không báo")
  assert.deepEqual(maTrenTrang(cbDa), maTrenTrang(await quaPage(ADMIN, { source: "S07", area: "unknown" })), "DSM-AC-5 chưa biết khu cùng dự án sai tập")
  const loi = chu(hangCua(khongLoc, E5.R1))
  assert.match(loi, /hoạt động \d/, "DSM-AC-5 lời giải thiếu thành phần hoạt động")
  assert.match(loi, /liên hệ \d/, "DSM-AC-5 lời giải thiếu thành phần liên hệ")
  const ctx = readFileSync(join(ROOT, "CONTEXT.md"), "utf8")
  assert.ok(ctx.includes("Điểm theo khu"), "DSM-AC-5 CONTEXT.md thiếu thuật ngữ «Điểm theo khu»")
  const { PeopleMoiGioiTable } = await import("../src/components/ops/people/people-moi-gioi-table")
  await kiemGiuThuTu(PeopleMoiGioiTable)
  const dot = await banChep<typeof import("../src/components/ops/people/people-moi-gioi-table")>(
    "src/components/ops/people/people-moi-gioi-table.tsx",
    [["data: rows,", "data: [...rows].sort((a, b) => (b.diem ?? -1) - (a.diem ?? -1)),"]],
  )
  await assert.rejects(kiemGiuThuTu(dot.PeopleMoiGioiTable), /DSM-AC-5 component tự xếp lại/)
})

// ---------- DSM-AC-6 phần bảng ----------

const COT_DAY_DU = ["Người", "Số chính", "Nguồn", "Khu chính", "Dự án chính", "Tin sống", "Tin mới 30 ngày", "Lần cuối thấy", "Điểm tiềm năng"]
const cotCua = (h: string) => [...vungCua(h, "danh-sach").matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((x) => chu(x[1]).trim()).filter(Boolean)

test("DSM-AC-6 bảng: 100 người mỗi trang, chín cột, «chưa biết», nhãn số đúng người", async () => {
  const t1 = await quaPage(ADMIN, { source: "S08" })
  const t2 = await quaPage(ADMIN, { source: "S08", page: "2" })
  assert.equal(maTrenTrang(t1).length, 100, "DSM-AC-6 trang 1 phải có 100 hàng")
  assert.equal(maTrenTrang(t2).length, 1, "DSM-AC-6 trang 2 phải có 1 hàng")
  assert.deepEqual(sx([...maTrenTrang(t1), ...maTrenTrang(t2)]), sx(E6), "DSM-AC-6 hai trang không phủ đúng 101 người")
  assert.deepEqual(cotCua(t1), COT_DAY_DU, "DSM-AC-6 bảng phải đủ chín cột")
  const h0 = chu(hangCua(t1, maTrenTrang(t1)[0]))
  assert.ok((h0.match(/chưa biết/g) ?? []).length >= 2, "DSM-AC-6 người thiếu khu chính, dự án chính phải ghi «chưa biết»")
  const s03 = await quaPage(ADMIN, { source: "S03" })
  assert.match(hangCua(s03, E1.V1), /data-people-muc-so="xac_minh"/, "DSM-AC-6 V1 thiếu nhãn số xác minh")
  assert.match(hangCua(s03, E1.I1), /data-people-muc-so="suy_ra"/, "DSM-AC-6 I1 thiếu nhãn số suy ra")
  assert.doesNotMatch(hangCua(s03, E1.K1), /data-people-muc-so=/, "DSM-AC-6 K1 không có số mà có nhãn số")
  assert.match(chu(hangCua(s03, E1.K1)), /chưa có số/, "DSM-AC-6 K1 thiếu nhãn «chưa có số»")
  assert.match(hangCua(s03, E1.V1), new RegExp(`href="/ops/people\\?source=S03&amp;person=${E1.V1}"`), "DSM-AC-6 tên không trỏ ?person=")
})

// ---------- DSM-AC-7: vai, chỗ chạy, chưa có NG1 ----------

/** Thứ tự kỳ vọng cho vai Người xem: tin sống NG1 giảm dần, người chưa có dòng NG1 cuối, hoà theo khoá. */
async function thuTuTinSong(source: string): Promise<string[]> {
  const { rows } = await sc.query<{ party_key: string; n: number | null }>(
    `SELECT p.party_key, (s.n_offers_active + s.n_offers_unknown)::int AS n
       FROM parties p LEFT JOIN party_activity_stats s ON s.party_key = p.party_key
      WHERE p.source = $1 AND p.status = 'active'
        AND (s.party_key IS NULL OR s.n_offers_active + s.n_offers_unknown + s.n_offers_retired > 0)`,
    [source],
  )
  return rows
    .sort((a, b) => Number(a.n === null) - Number(b.n === null) || (b.n ?? 0) - (a.n ?? 0) || (a.party_key < b.party_key ? -1 : 1))
    .map((r) => r.party_key)
}
const BI_DANH_TRAN = ["911000001", "911000002", "911000008", "911000011", "911000041", "Không Tin Nào"]

async function kiemViewerKhongDiem(noiDung?: ContentMod["PeopleContent"]) {
  const h = await quaPage("viewer", { source: "S07" }, noiDung)
  assert.ok(!cotCua(h).includes("Điểm tiềm năng"), "DSM-AC-7 viewer thấy điểm tiềm năng")
}
async function kiemViewerKhongMuc(hang: typeof import("../src/components/ops/people/people-rows").hangMoiGioi) {
  const m = await that()
  const { PeopleMoiGioiTable } = await import("../src/components/ops/people/people-moi-gioi-table")
  const ds = await m.danhSachMoiGioi(await locChuan(m, { source: "S03" }, false), false)
  const h = await dung(<PeopleMoiGioiTable rows={ds.rows.map((r) => hang(r, [], false))} coDiem={false} hrefNguoi={(k) => k} />)
  for (const s of ["số xác minh", "số suy ra", "chưa có số"]) assert.ok(!h.includes(s), "DSM-AC-7 viewer thấy ai có số")
}
async function kiemViewerKhongTim(m: LocMod) {
  assert.deepEqual(await tap(m, { source: "S03", q: "0911000001" }, false), await tap(m, { source: "S03" }, false), "DSM-AC-7 viewer dò được bằng chữ tìm")
}

test("DSM-AC-7 vai, chỗ chạy, chưa có số tổng hợp, S05 không ai khớp", async () => {
  const { BO_TIM, CHUA_CO_NG1, chuaAiKhop } = await import("../src/components/ops/people/people-text")
  for (const role of [null, "user"]) {
    const h = await quaPage(role, { source: "S03" })
    assert.ok(h.includes("Cần đăng nhập ops.") && !h.includes("pty_"), `DSM-AC-7 ${role ?? "khách"} thấy trang`)
  }
  // Người xem.
  const v = await quaPage("viewer", { source: "S07" })
  assert.ok(!v.includes(`aria-label="Liên hệ"`), "DSM-AC-7 viewer có lọc liên hệ")
  await kiemViewerKhongDiem()
  assert.deepEqual(maTrenTrang(v), await thuTuTinSong("S07"), "DSM-AC-7 viewer không xếp theo tin sống")
  assert.notDeepEqual(maTrenTrang(v), maTrenTrang(await quaPage(ADMIN, { source: "S07" })), "DSM-AC-7 fixture: thứ tự tin sống phải khác thứ tự điểm")
  const vS03 = await quaPage("viewer", { source: "S03" })
  for (const s of ["số xác minh", "số suy ra", "chưa có số"]) assert.ok(!vungCua(vS03, "danh-sach").includes(s), `DSM-AC-7 viewer thấy «${s}» ở hàng`)
  // So trên chữ đã bỏ thẻ và mọi dấu cách, chấm, gạch: trang in số có dấu cách nên dò chuỗi liền thì phép kiểm trượt.
  const tron = (h: string) => chu(h).replace(/[\s.\-()]/g, "")
  for (const s of BI_DANH_TRAN) assert.ok(!tron(vS03).includes(tron(s)) && !tron(v).includes(tron(s)), "DSM-AC-7 viewer thấy bí danh")
  // Đối chứng: vai Vận hành cùng trang thấy ít nhất một bí danh, để phép dò ở trên không đúng vì rỗng.
  const aS03 = await quaPage(ADMIN, { source: "S03" })
  assert.ok(BI_DANH_TRAN.some((s) => tron(aS03).includes(tron(s))), "DSM-AC-7 đối chứng: vai Vận hành phải thấy bí danh")
  const vTim = await quaPage("viewer", { source: "S03", q: "0911000001" })
  assert.deepEqual(maTrenTrang(vTim), maTrenTrang(vS03), "DSM-AC-7 viewer dò được bằng chữ tìm")
  assert.ok(vTim.includes(BO_TIM), "DSM-AC-7 viewer gửi ?q= mà không có dòng báo")
  assert.deepEqual(sx(maTrenTrang(await quaPage("viewer", { source: "S06" }))), sx([E3.A, E3.B, E3.C, E3.D, E3.G]), "DSM-AC-7 viewer ?source=S06 sai tập")
  const m = await that()
  const toanBo = Object.values(await m.hangSo({ ...LOC_TRONG, loaiKhu: null }))
  assert.deepEqual(namO(await quaPage("viewer", { area: KHU.Y })), toanBo, "DSM-AC-7 viewer: năm ô theo lọc khu")
  assert.deepEqual(namO(await quaPage("viewer", { source: "S03", contact: "none" })), toanBo, "DSM-AC-7 viewer: năm ô theo lọc")
  assert.deepEqual(
    sx(maTrenTrang(await quaPage("viewer", { source: "S03", contact: "none" }))),
    sx(maTrenTrang(vS03)),
    "DSM-AC-7 viewer gửi ?contact= mà tập đổi",
  )
  // Người chưa có dòng NG1: có hàng, ô NG1 «chưa biết».
  assert.match(chu(hangCua(await quaPage(ADMIN, { source: "S07" }), E5.R7)), /chưa biết/, "DSM-AC-7 người chưa có NG1 thiếu «chưa biết»")
  // Vận hành, quản trị.
  for (const role of ["ops", "admin"]) {
    const h = await quaPage(role, { source: "S07" })
    assert.ok(h.includes(`aria-label="Liên hệ"`) && cotCua(h).includes("Điểm tiềm năng"), `DSM-AC-7 ${role} thiếu lọc liên hệ hay cột điểm`)
  }
  // S05 không ai khớp (Hỏi-4).
  assert.ok(chu(await quaPage(ADMIN, { source: "S05", brokers: "1" })).includes(chuaAiKhop("S05")), "DSM-AC-7 S05 không ai khớp thiếu lời Hỏi-4")
  // Cloud và DB thiếu parties: «Chỉ ở máy thu», 0 truy vấn tới danh bạ và NG1.
  // Bẫy bắt cả câu đi thẳng qua pool.query lẫn câu đi qua kết nối riêng (pool.connect — danh sách và mục lọc chạy trong giao dịch
  // tắt JIT); đối chứng dương ở cuối: trang máy thu có bảng thì bẫy phải đếm được câu.
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool)
  const gocNoi = pool.connect.bind(pool)
  let soTruyVan = 0
  const bat = (text: unknown) => {
    const t = typeof text === "string" ? text : (text as { text?: string } | null)?.text
    if (typeof t === "string" && /\b(parties|party_roles|registry_aliases|party_activity_\w+)\b/.test(t) && !/to_regclass/.test(t)) soTruyVan++
  }
  ;(pool as unknown as { query: unknown }).query = (text: string, ...rest: unknown[]) => {
    bat(text)
    return (goc as (...a: unknown[]) => unknown)(text, ...rest)
  }
  // pg-pool tự gọi this.connect(cb) bên trong pool.query: đường có callback đi thẳng về hàm gốc (câu ấy đã qua bẫy pool.query).
  const noiBat = async () => {
    const k = await gocNoi()
    const kGoc = k.query.bind(k)
    const nhaGoc = k.release.bind(k)
    ;(k as unknown as { query: unknown }).query = (text: unknown, ...rest: unknown[]) => {
      bat(text)
      return (kGoc as (...a: unknown[]) => unknown)(text, ...rest)
    }
    ;(k as unknown as { release: unknown }).release = (...a: unknown[]) => {
      ;(k as unknown as { query: unknown }).query = kGoc
      ;(k as unknown as { release: unknown }).release = nhaGoc
      return (nhaGoc as (...x: unknown[]) => unknown)(...a)
    }
    return k
  }
  ;(pool as unknown as { connect: unknown }).connect = (cb?: unknown) =>
    typeof cb === "function" ? (gocNoi as unknown as (c: unknown) => unknown)(cb) : noiBat()
  try {
    // NG5 (AC-6): VERCEL=1 không còn chặn — DB có bảng thì trang đọc danh bạ như máy thu.
    process.env.VERCEL = "1"
    soTruyVan = 0
    const tren = await quaPage(ADMIN, { source: "S03" })
    assert.doesNotMatch(tren, /Chỉ ở máy thu/, "DSM-AC-7 VERCEL=1 có bảng mà vẫn chặn")
    assert.ok(soTruyVan > 0, "DSM-AC-7 VERCEL=1 có bảng mà không đọc danh bạ")
    delete process.env.VERCEL
    soTruyVan = 0
    await sc.query(`ALTER TABLE parties RENAME TO parties_vang`)
    try {
      assert.match(await quaPage(ADMIN, { source: "S03" }), /Chỉ ở máy thu/)
    } finally {
      await sc.query(`ALTER TABLE parties_vang RENAME TO parties`)
    }
    assert.equal(soTruyVan, 0, "DSM-AC-7 DB thiếu bảng vẫn truy vấn")
    // Đối chứng dương: cùng bẫy, trang máy thu đủ bảng phải truy vấn danh bạ và NG1.
    await quaPage(ADMIN, { source: "S03" })
    assert.ok(soTruyVan > 0, "DSM-AC-7 đối chứng: bẫy không đếm được câu của trang máy thu")
  } finally {
    delete process.env.VERCEL
    ;(pool as unknown as { query: unknown }).query = goc
    ;(pool as unknown as { connect: unknown }).connect = gocNoi
  }
  // DB chưa có bảng NG1: Alert, danh sách như trước vòng (cùng thứ tự với danhSachNguoi).
  await sc.query(`ALTER TABLE party_activity_stats RENAME TO party_activity_stats_vang`)
  try {
    const h = await quaPage(ADMIN, { source: "S03" })
    assert.ok(h.includes(CHUA_CO_NG1), "DSM-AC-7 chưa có NG1 thiếu Alert")
    const { danhSachNguoi } = await import("../src/lib/ops/people")
    const cu = await danhSachNguoi({ source: "S03", q: "", page: 1, uuTienSo: true })
    const tren = [...h.matchAll(/href="\/ops\/people\/(pty_[0-9A-Z]+)"/g)].map((x) => x[1])
    assert.deepEqual(tren, cu.rows.map((r) => r.partyKey), "DSM-AC-7 chưa có NG1: danh sách khác trước vòng")
  } finally {
    await sc.query(`ALTER TABLE party_activity_stats_vang RENAME TO party_activity_stats`)
  }
  // Chiều đỏ 1: bật cột điểm cho viewer.
  const dot1 = await banChep<ContentMod>("src/components/ops/people/people-content.tsx", [["coDiem={xem}", "coDiem={true}"]])
  await assert.rejects(kiemViewerKhongDiem(dot1.PeopleContent), /DSM-AC-7 viewer thấy điểm tiềm năng/)
  // Chiều đỏ 2: bật nhãn mức liên hệ cho viewer.
  const { hangMoiGioi } = await import("../src/components/ops/people/people-rows")
  await kiemViewerKhongMuc(hangMoiGioi)
  const dot2 = await banChep<typeof import("../src/components/ops/people/people-rows")>("src/components/ops/people/people-rows.ts", [
    ["    an: !xem,\n    ten: hien(\"ten\", r.ten),\n    sdt:", "    an: false,\n    ten: hien(\"ten\", r.ten),\n    sdt:"],
    ["mucLienHe: xem ? r.mucLienHe : null", "mucLienHe: r.mucLienHe"],
  ])
  await assert.rejects(kiemViewerKhongMuc(dot2.hangMoiGioi), /DSM-AC-7 viewer thấy ai có số/)
  // Chiều đỏ 3: giữ ?q= cho viewer trên đường NG1.
  await kiemViewerKhongTim(m)
  await assert.rejects(kiemViewerKhongTim(await banDot([['q: xem ? loc.q : ""', "q: loc.q"]])), /DSM-AC-7 viewer dò được bằng chữ tìm/)
})

// ---------- Sheet qua page thật (DSM-AC-6 phần máy chủ), vùng tự bắt lỗi (DSM-AC-8) ----------

type El = ReactElement<Record<string, unknown>>
/** Tìm phần tử đầu tiên có hàm dựng mang tên `ten`, đi qua children và mọi prop là phần tử (hangSo, danhSach của PeopleView). */
function timTen(node: unknown, ten: string): El | null {
  if (Array.isArray(node)) {
    for (const c of node) {
      const r = timTen(c, ten)
      if (r) return r
    }
    return null
  }
  if (!isValidElement(node)) return null
  const el = node as El
  if (typeof el.type === "function" && el.type.name === ten) return el
  for (const v of Object.values(el.props)) {
    const r = timTen(v, ten)
    if (r) return r
  }
  return null
}
const goi = async (el: El) => (await (el.type as (p: unknown) => unknown)(el.props)) as ReactNode
/** Phần tử PeopleView mà nội dung (thật hay bản chép) trả cho page thật. */
async function viewQua(role: string, sp: Record<string, string>, noiDung?: ContentMod["PeopleContent"]): Promise<El> {
  const mod = await banChep<PageMod>("src/app/ops/people/page.tsx", [STUB])
  const { PeopleContent } = await import("../src/components/ops/people/people-content")
  g.__DSM_NGUOI = user(role)
  const el = timPhanTu(await mod.default({ searchParams: Promise.resolve(sp) }), PeopleContent)
  assert.ok(el, "DSM page không trao PeopleContent")
  // PeopleContent trả phần tử MoiGioiContent (đường NG1, async) — gọi tiếp tới PeopleView.
  let v = (await (noiDung ?? PeopleContent)(el.props as never)) as El
  while (typeof v.type === "function" && v.type.name === "MoiGioiContent") v = (await goi(v)) as El
  assert.equal(typeof v.type === "function" && v.type.name, "PeopleView", "DSM page không đi tới PeopleView")
  return v
}
/** PeopleSheet mà vùng danh sách dựng cho `?person=`; null khi không mở. */
async function sheetQua(role: string, sp: Record<string, string>, noiDung?: ContentMod["PeopleContent"]): Promise<El | null> {
  const vds = timTen(await viewQua(role, sp, noiDung), "VungDanhSach")
  assert.ok(vds, "DSM thiếu vùng danh sách")
  const sn = timTen(await goi(vds), "SheetNguoi")
  return sn ? ((await goi(sn)) as El | null) : null
}

async function kiemSheet(noiDung?: ContentMod["PeopleContent"]) {
  const thu = maTrenTrang(await quaPage(ADMIN, { source: "S03" }))
  const href = (k: string) => `/ops/people?source=S03&person=${k}`
  const s = await sheetQua(ADMIN, { source: "S03", person: thu[1] }, noiDung)
  assert.ok(s, "DSM-AC-6 ?person= không mở sheet")
  const than = s.props.children as ReactElement<{ partyKey: string; source: string }>
  assert.equal(s.props.partyKey, thu[1], "DSM-AC-6 sheet mở sai người")
  assert.equal(than.props.partyKey, thu[1], "DSM-AC-6 sheet mở sai người")
  assert.equal(than.props.source, "S03", "DSM-AC-6 sheet sai nguồn")
  assert.equal(s.props.sau, href(thu[2]), "DSM-AC-6 j không trỏ người kế")
  assert.equal(s.props.truoc, href(thu[0]), "DSM-AC-6 k không trỏ người trước")
  assert.equal(s.props.dong, "/ops/people?source=S03", "DSM-AC-6 đóng sheet không về danh sách")
}

test("DSM-AC-6 sheet qua page thật: đúng người, j, k theo thứ tự trang, biên, người ngoài trang, khoá không có", async () => {
  await kiemSheet()
  const thu = maTrenTrang(await quaPage(ADMIN, { source: "S03" }))
  const dau = await sheetQua(ADMIN, { source: "S03", person: thu[0] })
  assert.equal(dau?.props.truoc, null, "DSM-AC-6 người đầu trang có «trước»")
  const cuoi = await sheetQua(ADMIN, { source: "S03", person: thu[thu.length - 1] })
  assert.equal(cuoi?.props.sau, null, "DSM-AC-6 người cuối trang có «kế»")
  const ngoai = await sheetQua(ADMIN, { source: "S03", person: E3.A })
  assert.equal((ngoai?.props.children as ReactElement<{ source: string }> | undefined)?.props.source, "S06", "DSM-AC-6 người ngoài trang sai nguồn")
  assert.ok(ngoai && ngoai.props.truoc === null && ngoai.props.sau === null, "DSM-AC-6 người ngoài trang có j, k")
  assert.equal(await sheetQua(ADMIN, { source: "S03", person: K(999) }), null, "DSM-AC-6 khoá không có mà mở sheet")
  assert.equal(await sheetQua(ADMIN, { source: "S03" }), null, "DSM-AC-6 không có ?person= mà mở sheet")
  const v = await sheetQua("viewer", { source: "S03", person: thu[1] })
  assert.equal(v?.props.ten, null, "DSM-AC-6 viewer thấy tên ở đầu sheet")
  assert.equal((v?.props.children as ReactElement<{ xem: boolean }> | undefined)?.props.xem, false, "DSM-AC-6 viewer nhận hồ sơ có quyền xem")
  const dot = await banChep<ContentMod>("src/components/ops/people/people-content.tsx", [
    ["<PersonBody partyKey={partyKey}", "<PersonBody partyKey={rows[0]?.partyKey ?? partyKey}"],
  ])
  await assert.rejects(kiemSheet(dot.PeopleContent), /DSM-AC-6 sheet mở sai người/)
})

/** Câu hàng số ném lỗi trong lúc `fn` chạy (khớp đúng cột cuối của câu `hangSo`). */
async function voiLoiHangSo<T>(fn: () => Promise<T>): Promise<T> {
  const { pool } = await import("../src/lib/db")
  const goc = pool.query.bind(pool)
  ;(pool as unknown as { query: unknown }).query = (text: unknown, ...rest: unknown[]) => {
    if (typeof text === "string" && text.includes('AS "chuaCoSo"')) return Promise.reject(new Error("hàng số giả hỏng"))
    return (goc as (...a: unknown[]) => unknown)(text, ...rest)
  }
  try {
    return await fn()
  } finally {
    ;(pool as unknown as { query: unknown }).query = goc
  }
}
async function kiemLoiHangSo(noiDung?: ContentMod["PeopleContent"]) {
  const lanh = maTrenTrang(await quaPage(ADMIN, { source: "S03" }))
  const h = await voiLoiHangSo(() => quaPage(ADMIN, { source: "S03" }, noiDung))
  // chu(): JSX «Không tải được {what}» ra hai mẩu chữ ngăn bằng dấu chú thích của React.
  const so = chu(vungCua(h, "hang-so"))
  assert.ok(so.includes("Không tải được hàng số") && so.includes("Thử lại"), "DSM-AC-8 hàng số lỗi thiếu «Thử lại» tại chỗ")
  assert.deepEqual(maTrenTrang(h), lanh, "DSM-AC-8 lỗi hàng số làm mất bảng")
}

test("DSM-AC-8 hai vùng tự bắt lỗi, khung chờ riêng, lọc không khớp, danh bạ rỗng", async () => {
  const { HangSoSkeleton, DanhSachSkeleton } = await import("../src/components/ops/people/people-skeleton")
  const view = await viewQua(ADMIN, { source: "S03" })
  const hs = view.props.hangSo as El
  const dsv = view.props.danhSach as El
  assert.ok(hs.type === Suspense && (hs.props.fallback as El).type === HangSoSkeleton, "DSM-AC-8 hàng số thiếu ranh Suspense riêng")
  assert.ok(dsv.type === Suspense && (dsv.props.fallback as El).type === DanhSachSkeleton, "DSM-AC-8 danh sách thiếu ranh Suspense riêng")
  await kiemLoiHangSo()
  const rong = await quaPage(ADMIN, { source: "S05", brokers: "1" })
  assert.ok(chu(rong).includes("Không có người khớp bộ lọc"), "DSM-AC-8 lọc không khớp thiếu trạng thái rỗng")
  assert.ok(vungCua(rong, "danh-sach").includes('href="/ops/people"'), "DSM-AC-8 «Xoá lọc» không về /ops/people")
  const { LENH_DUNG } = await import("../src/components/ops/people/people-text")
  await sc.query(`ALTER TABLE parties RENAME TO parties_day; CREATE TABLE parties (LIKE parties_day INCLUDING ALL)`)
  try {
    const h = await quaPage(ADMIN, {})
    assert.ok(h.includes(LENH_DUNG) && !/data-people-mo="pty_/.test(h), "DSM-AC-8 danh bạ rỗng thiếu lệnh dựng")
  } finally {
    await sc.query(`DROP TABLE parties; ALTER TABLE parties_day RENAME TO parties`)
  }
  // Chiều đỏ: bảng đọc chung với hàng số (một ranh lỗi) → lỗi hàng số làm mất bảng.
  const dot = await banChep<ContentMod>("src/components/ops/people/people-content.tsx", [
    ["const v = await layVung(() => danhSachMoiGioi(loc, xem))", "const v = await layVung(async () => (await hangSo(loc), danhSachMoiGioi(loc, xem)))"],
  ])
  await assert.rejects(kiemLoiHangSo(dot.PeopleContent), /DSM-AC-8 lỗi hàng số làm mất bảng/)
})
