// so-nhom-tieu-de.test.tsx — hồ sơ _acceptance/so-nhom-tieu-de-mo-ta (ON19), ca «ON19-AC-4…8» phía app trên MỘT lược đồ
// tạm ở khuôn sau gộp PL12 (khuôn trước 047 + 047 + 048, so-nhom-fixture) rồi chạy nguyên tệp 142 của cây đang chấm. Gọi
// POST/GET thật của route riêng source-groups/title (chế độ ops-session) với phiên thật (cookie) hoặc bearer máy. public không được chạm (chụp trước/sau).
// Chạy trên cụm dùng một lần: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import pg from "pg"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { dungSauGop } from "../../pipeline/scripts/so-nhom-fixture.mjs"
import { chupPublic, xoaLuocDo } from "../../pipeline/scripts/vong-doi-fixture.mjs"
import { dungBangPhien, taoNguoi } from "./helpers/phien-thu"

const S = `on19_app_${process.pid}`
const TOKEN = "on19-thu-token"
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC mọi import động
process.env.OPS_API_TOKEN = TOKEN

const MIGRATION_142 = join(import.meta.dirname, "..", "..", "db", "migrations", "142_so_nhom_tieu_de_mo_ta.sql")
const DAU = "on19-thu"
/** Tên nguồn GIẢ (không phải tên thật) cho ca tầng A — mã S0X chỉ có trong lược đồ tạm. */
const TEN_GIA = { code: "S0X", realName: "Nguonthu Demo" }

const admin = new pg.Client({ connectionString: localDbUrl() })
const sc = new pg.Client({ connectionString: schemaUrl(S) })
let publicTruoc: unknown
let OPS = { id: "", cookie: "" }
let VIEWER = { id: "", cookie: "" }

before(async () => {
  await admin.connect()
  publicTruoc = await chupPublic(admin)
  await dungSauGop(admin, S, { thamChieu: true })
  await admin.query(`CREATE TABLE "${S}".ops_audit (LIKE public.ops_audit INCLUDING ALL)`)
  await dungBangPhien(admin, S)
  await admin.query(`SET search_path TO "${S}"`)
  try {
    await admin.query(readFileSync(MIGRATION_142, "utf8"))
  } finally {
    await admin.query(`RESET search_path`)
  }
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ($1, $2, 'thử')`, [TEN_GIA.code, TEN_GIA.realName])
  await sc.connect()
  OPS = await taoNguoi(sc, "ops")
  VIEWER = await taoNguoi(sc, "viewer")
})
after(async () => {
  await sc.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  await xoaLuocDo(admin, S).catch(() => {})
  const publicSau = await chupPublic(admin)
  await admin.end().catch(() => {})
  assert.deepEqual(publicSau, publicTruoc, "public đã bị chạm")
})

let soKhoa = 0
/** Một đơn vị mới của nguồn `code` (S03, S05 → nhom; S06 → vung; S02 → market), trả mã máy cấp. */
async function donViMoi(code: string): Promise<string> {
  const k = `${DAU}-${code}-${++soKhoa}`
  return (
    await sc.query(`INSERT INTO collection_units (source_code, group_key, name, status) VALUES ($1, $2, $3, 'active') RETURNING unit_code`,
      [code, k, `${DAU} đơn vị ${code} ${soKhoa}`])
  ).rows[0].unit_code as string
}

type Dau = { cookie?: string; bearer?: boolean }
async function goi(body: Record<string, unknown>, dau: Dau = { cookie: OPS.cookie }) {
  const { POST } = await import("../src/app/api/v1/ops/source-groups/title/route")
  const headers: Record<string, string> = { "content-type": "application/json" }
  if (dau.cookie) headers.cookie = dau.cookie
  if (dau.bearer) headers.authorization = `Bearer ${TOKEN}`
  const res = await POST(new Request("http://localhost/api/v1/ops/source-groups/title", { method: "POST", headers, body: JSON.stringify(body) }))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}
const sua = (body: Record<string, unknown>, dau?: Dau) => goi(body, dau)
async function lichSu(unitCode: string, dau: Dau = { cookie: OPS.cookie }) {
  const { GET } = await import("../src/app/api/v1/ops/source-groups/title/route")
  const headers: Record<string, string> = {}
  if (dau.cookie) headers.cookie = dau.cookie
  if (dau.bearer) headers.authorization = `Bearer ${TOKEN}`
  const res = await GET(new Request(`http://localhost/api/v1/ops/source-groups/title?history=${encodeURIComponent(unitCode)}`, { headers }))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

const dong = async (u: string) =>
  (await sc.query(`SELECT title, description, meta_version, original_name, name, note FROM collection_units WHERE unit_code = $1`, [u])).rows[0] as {
    title: string | null; description: string | null; meta_version: number; original_name: string; name: string; note: string | null
  }
const nHistory = async (u?: string) =>
  (await sc.query(`SELECT count(*)::int AS n FROM collection_unit_meta_history ${u ? "WHERE unit_code = $1" : ""}`, u ? [u] : [])).rows[0].n as number
const nAudit = async () => (await sc.query(`SELECT count(*)::int AS n FROM ops_audit`)).rows[0].n as number
/** Ảnh chụp mọi thứ một lần ghi bị từ chối không được đổi. */
const chup = async () => ({
  so: JSON.stringify((await sc.query(`SELECT * FROM collection_units ORDER BY id`)).rows),
  history: await nHistory(),
  audit: await nAudit(),
})

// ------------------------------------------------------------ AC-4 --
test("ON19-AC-4 sửa hai lần: sổ mang B, hai phiên bản, hai dòng audit, bản trước đọc được; mọi loại đơn vị (cross-layer)", async () => {
  const u = await donViMoi("S03")
  const goc = (await dong(u)).original_name
  const moTa = "Căn hộ chung cư, bán và cho thuê\nChủ yếu khu Ocean Park"

  const r1 = await sua({ unitCode: u, title: "A", description: moTa, expectedVersion: 0 })
  assert.deepEqual(r1, { status: 200, body: { ok: true, version: 1, title: "A", description: moTa } })
  const r2 = await sua({ unitCode: u, title: "B", description: moTa, expectedVersion: 1 })
  assert.deepEqual(r2, { status: 200, body: { ok: true, version: 2, title: "B", description: moTa } })

  const d = await dong(u)
  assert.equal(d.title, "B")
  assert.equal(d.description, moTa, "mô tả hai dòng phải giữ nguyên xuống dòng bên trong")
  assert.equal(d.meta_version, 2)
  assert.equal(d.original_name, goc, "tên gốc bị đổi")

  const audit = (
    await sc.query(`SELECT actor, detail FROM ops_audit WHERE action = 'unit.update_meta' AND detail->>'thao_tac' = 'set-title'
                     AND detail->>'unit_code' = $1 ORDER BY id`, [u])
  ).rows as { actor: string; detail: { version: number; from: { title: string | null }; to: { title: string | null } } }[]
  assert.equal(audit.length, 2, "ON19-AC-4 audit: cần đúng hai dòng unit.update_meta set-title")
  assert.equal(audit[1].detail.from.title, "A")
  assert.equal(audit[1].detail.to.title, "B")
  assert.equal(audit[1].detail.version, 2)
  assert.equal(audit[0].actor, `user:${OPS.id}`)

  const h = await lichSu(u)
  assert.equal(h.status, 200)
  const ds = h.body.history as { version: number; actor: string; before: { title: string | null }; after: { title: string | null } }[]
  assert.deepEqual(ds?.map((x) => x.version), [2, 1], "ON19-AC-4 bản trước: lịch sử phải có hai phiên bản, mới trước cũ")
  assert.equal(ds[0].before.title, "A", "ON19-AC-4 bản trước: phiên bản 2 phải mang before.title = A")
  assert.equal(ds[1].before.title, null)
  assert.equal(ds[0].after.title, "B")
  assert.equal(ds[0].actor, `user:${OPS.id}`)

  // Phụ: mã không có → 404 (không mảng rỗng); có đơn vị chưa sửa → mảng rỗng.
  assert.equal((await lichSu("S03-N999")).status, 404, "ON19-AC-4 history mã không có phải 404")
  const chuaSua = await donViMoi("S05")
  assert.deepEqual(await lichSu(chuaSua), { status: 200, body: { history: [] } })

  // Ma trận loại đơn vị viết trước (Hỏi-2 = mọi đơn vị): hai lần ghi đều 200, phiên bản tăng — số assert = 3.
  const LOAI: [string, string][] = [["S03", "nhom"], ["S06", "vung"], ["S02", "market"]]
  for (const [code, loai] of LOAI) {
    const x = await donViMoi(code)
    const a = await sua({ unitCode: x, title: `Tiêu đề ${loai}`, expectedVersion: 0 })
    const b = await sua({ unitCode: x, description: `Mô tả ${loai}`, expectedVersion: 1 })
    assert.deepEqual([a.status, b.status, (await dong(x)).meta_version, await nHistory(x)], [200, 200, 2, 2], `ON19-AC-4 loại ${loai}`)
  }
})

// ------------------------------------------------------------ AC-5 --
test("ON19-AC-5 tám ca từ chối hay không đổi: đúng mã, không thêm phiên bản, không thêm audit; cắt khoảng trắng, xoá, đua", async () => {
  const u = await donViMoi("S03")
  assert.equal((await sua({ unitCode: u, title: "Gốc", expectedVersion: 0 })).status, 200)

  const MA_TRAN: { ten: string; than: Record<string, unknown>; ma: number; kem?: (b: Record<string, unknown>) => void }[] = [
    { ten: "lệch phiên bản", than: { unitCode: u, title: "X", expectedVersion: 0 }, ma: 409,
      kem: (b) => assert.deepEqual(b.current, { title: "Gốc", description: null, meta_version: 1 }, "ON19-AC-5 lệch phiên bản: bản hiện tại") },
    { ten: "tiêu đề 121 ký tự", than: { unitCode: u, title: "a".repeat(121), expectedVersion: 1 }, ma: 400 },
    { ten: "mô tả 2001 ký tự", than: { unitCode: u, description: "a".repeat(2001), expectedVersion: 1 }, ma: 400 },
    { ten: "unitCode không có", than: { unitCode: "S03-N999", title: "X", expectedVersion: 0 }, ma: 404 },
    { ten: "giá trị trùng", than: { unitCode: u, title: "Gốc", expectedVersion: 1 }, ma: 200,
      kem: (b) => assert.deepEqual(b, { ok: true, unchanged: true, version: 1 }, "ON19-AC-5 giá trị trùng") },
    { ten: "thiếu expectedVersion", than: { unitCode: u, title: "Y" }, ma: 400 },
    { ten: "expectedVersion -1", than: { unitCode: u, title: "Y", expectedVersion: -1 }, ma: 400 },
    { ten: "thiếu unitCode", than: { title: "Y", expectedVersion: 1 }, ma: 400 },
  ]
  assert.equal(MA_TRAN.length, 8)
  for (const p of MA_TRAN) {
    const truoc = { v: (await dong(u)).meta_version, h: await nHistory(), a: await nAudit() }
    const r = await sua(p.than)
    assert.equal(r.status, p.ma, `ON19-AC-5 ${p.ten}: mong ${p.ma}, được ${r.status} ${JSON.stringify(r.body)}`)
    p.kem?.(r.body)
    assert.equal((await dong(u)).meta_version, truoc.v, `ON19-AC-5 ${p.ten}: meta_version đổi`)
    assert.equal(await nHistory(), truoc.h, `ON19-AC-5 ${p.ten}: thêm phiên bản`)
    assert.equal(await nAudit(), truoc.a, `ON19-AC-5 ${p.ten}: thêm dòng audit`)
  }

  // Phụ: chỉ khoảng trắng → xoá về NULL như một lần sửa (thêm đúng một phiên bản).
  const h0 = await nHistory(u)
  assert.equal((await sua({ unitCode: u, title: "   ", expectedVersion: 1 })).status, 200)
  assert.equal((await dong(u)).title, null, "ON19-AC-5 chỉ khoảng trắng phải xoá về NULL")
  assert.equal(await nHistory(u), h0 + 1)
  // Chuỗi rỗng ở mô tả cũng xoá.
  assert.equal((await sua({ unitCode: u, description: "Có mô tả", expectedVersion: 2 })).status, 200)
  assert.equal((await sua({ unitCode: u, description: "", expectedVersion: 3 })).status, 200)
  assert.equal((await dong(u)).description, null)

  // Phụ (Review Focus 1): khoảng trắng hai đầu, cả NBSP và U+3000 mà btrim không cắt, được cắt trước khi lưu.
  assert.equal((await sua({ unitCode: u, title: " A ", expectedVersion: 4 })).status, 200)
  assert.equal((await dong(u)).title, "A")
  assert.equal((await sua({ unitCode: u, title: " B　", expectedVersion: 5 })).status, 200)
  assert.equal((await dong(u)).title, "B", "ON19-AC-5 NBSP/U+3000 phải được cắt")
  assert.deepEqual((await sua({ unitCode: u, title: " B ", expectedVersion: 6 })).body, { ok: true, unchanged: true, version: 6 })

  // Phụ (Review Focus 2): hai lần sửa đồng thời cùng expectedVersion → đúng một 200 và một 409, một phiên bản.
  const dua = await donViMoi("S03")
  const kq = await Promise.all([
    sua({ unitCode: dua, title: "Lần một", expectedVersion: 0 }),
    sua({ unitCode: dua, title: "Lần hai", expectedVersion: 0 }),
  ])
  assert.deepEqual(kq.map((r) => r.status).sort(), [200, 409], "ON19-AC-5 đua: cần một 200 và một 409")
  assert.equal((await dong(dua)).meta_version, 1)
  assert.equal(await nHistory(dua), 1)

  // Phụ (Review Focus 3): mã sai hoa thường hay có khoảng trắng → 404, không đoán.
  for (const sai of [u.toLowerCase(), ` ${u}`, `${u} `]) {
    assert.equal((await sua({ unitCode: sai, title: "Z", expectedVersion: 7 })).status, 404, `ON19-AC-5 mã «${sai}»`)
  }
})

// ------------------------------------------------------------ AC-6 --
test("ON19-AC-6 không phiên 401, viewer 403, bearer máy 403, sổ không đổi; ops 200; QUYEN_OPS unit.title_edit", async () => {
  const u = await donViMoi("S05")
  const than = { unitCode: u, title: "Tiêu đề thử quyền", expectedVersion: 0 }
  const truoc = await chup()
  assert.equal((await sua(than, {})).status, 401, "ON19-AC-6 không phiên")
  assert.equal((await sua(than, { cookie: VIEWER.cookie })).status, 403, "ON19-AC-6 viewer")
  assert.equal((await sua(than, { bearer: true })).status, 403, "ON19-AC-6 bearer")
  assert.deepEqual(await chup(), truoc, "ON19-AC-6 ba ca từ chối mà sổ, lịch sử hay audit đổi")
  // Đọc lịch sử cùng cổng ops-session: không phiên 401, viewer và bearer máy 403.
  assert.equal((await lichSu(u, {})).status, 401, "ON19-AC-6 lịch sử không phiên")
  assert.equal((await lichSu(u, { cookie: VIEWER.cookie })).status, 403, "ON19-AC-6 lịch sử viewer")
  assert.equal((await lichSu(u, { bearer: true })).status, 403, "ON19-AC-6 lịch sử bearer")
  assert.equal((await sua(than, { cookie: OPS.cookie })).status, 200, "ON19-AC-6 đối chứng: ops ghi được")
  const { QUYEN_OPS } = await import("../src/lib/ops-access")
  assert.deepEqual(QUYEN_OPS["unit.title_edit"], { vai: "ops", bearer: false })
})

// ------------------------------------------------------------ AC-7 --
test("ON19-AC-7 tiêu đề hay mô tả chứa tên nguồn thật → 400 chỉ nêu mã, không đổi gì; chữ không khớp ghi được", async () => {
  const u = await donViMoi("S03")
  const truoc = await chup()
  for (const [o, than] of [
    ["tiêu đề", { title: "Nhóm NGUONTHU demo Hà Nội" }],
    ["mô tả", { description: "Căn hộ cho thuê\nđăng lại từ nguonthu  demo" }],
  ] as const) {
    const r = await sua({ unitCode: u, ...than, expectedVersion: 0 })
    assert.equal(r.status, 400, `ON19-AC-7 tầng A ${o}: mong 400, được ${r.status}`)
    assert.ok(String(r.body.error).includes(TEN_GIA.code), `ON19-AC-7 tầng A ${o}: câu lỗi phải nêu mã ${TEN_GIA.code}`)
    assert.doesNotMatch(String(r.body.error), /nguonthu/i, `ON19-AC-7 tầng A ${o}: câu lỗi lặp lại chữ đã gõ`)
  }
  assert.deepEqual(await chup(), truoc, "ON19-AC-7 tầng A: bị chặn mà sổ, lịch sử hay audit đổi")
  assert.equal((await sua({ unitCode: u, title: "Nhóm Ocean Park căn hộ", expectedVersion: 0 })).status, 200, "ON19-AC-7 đối chứng")
})

// ------------------------------------------------------------ AC-8 --
test("ON19-AC-8 audit hỏng giữa giao dịch → 500, sổ và lịch sử cuốn lại; docSoDonVi trả ba khoá mới (cross-layer)", async () => {
  const u = await donViMoi("S06")
  // Ca tự đủ khi chạy một mình (--test-name-pattern, probe dot-bien-app): phép so docSoDonVi đòi ít nhất hai đơn vị.
  await donViMoi("S03")
  assert.equal((await sua({ unitCode: u, title: "Trước hỏng", expectedVersion: 0 })).status, 200)
  const truoc = { d: await dong(u), h: await nHistory() }
  await sc.query(`CREATE FUNCTION on19_audit_hong() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'on19 audit hỏng thử'; END $$`)
  await sc.query(`CREATE TRIGGER on19_audit_hong BEFORE INSERT ON ops_audit FOR EACH ROW EXECUTE FUNCTION on19_audit_hong()`)
  try {
    const r = await sua({ unitCode: u, title: "Sau hỏng", expectedVersion: 1 })
    assert.equal(r.status, 500, `ON19-AC-8 cuốn lại: mong 500, được ${r.status}`)
    assert.deepEqual({ d: await dong(u), h: await nHistory() }, truoc, "ON19-AC-8 cuốn lại: sổ hay lịch sử đổi khi audit hỏng")
  } finally {
    await sc.query(`DROP TRIGGER on19_audit_hong ON ops_audit`)
    await sc.query(`DROP FUNCTION on19_audit_hong()`)
  }
  assert.equal((await sua({ unitCode: u, title: "Sau hỏng", expectedVersion: 1 })).status, 200, "ON19-AC-8 đối chứng: gỡ trigger thì ghi được")

  const { docSoDonVi } = await import("../src/lib/so-don-vi")
  const rows = (await docSoDonVi())!
  const db = (
    await sc.query(`SELECT unit_code, title, description, meta_version FROM collection_units ORDER BY source_code, unit_code`)
  ).rows
  assert.ok(rows.length >= 2 && rows.every((r) => "title" in r && "description" in r && "meta_version" in r))
  assert.deepEqual(
    rows.map(({ unit_code, title, description, meta_version }) => ({ unit_code, title, description, meta_version })),
    db,
  )
  assert.equal(rows.find((r) => r.unit_code === u)?.title, "Sau hỏng")
})
