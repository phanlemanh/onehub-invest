// dead-man-route.test.tsx — hồ sơ _acceptance/dead-man-ngoai-may (VH4) E1: «AC-1» (bảy ca xác thực, token không mở cửa
// khác), «AC-2» (đúng ba trường, không tầng A, payload thiếu/sai kiểu, chuỗi trọn ops-flow → ingest → route). Chạy dưới
// db/db-thu.sh (DB dùng một lần). Lược đồ CLOUD tạm cho pool của app; public chụp trước/sau không đổi.
// Fixture scripts/fixtures/dead-man-than.json chỉ GHI khi DM_GHI_FIXTURE=1; chạy thường thì chỉ SO (lượt chấm không đổi cây).
import { after, before, beforeEach, test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

import { parseLog } from "../../pipeline/lib/ops-flow.mjs"
import { guardValues } from "../../pipeline/lib/tier-a-guard.mjs"
import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { chay091, dungCloud } from "../../pipeline/scripts/so-lenh-fixture.mjs"
import { chupPublic, xoaLuocDo } from "../../pipeline/scripts/vong-doi-fixture.mjs"
import { docTinHieu } from "../../scripts/lib/canh-bao/doc-nguon.mjs"
import { dungBangPhien } from "./helpers/phien-thu"

const APP = join(dirname(fileURLToPath(import.meta.url)), "..")
const GOC = join(APP, "..")
const FIXTURE = join(GOC, "scripts", "fixtures", "dead-man-than.json")
const S = `dm_app_${process.pid}`
const CHUNG = "dm-thu-bearer-chung-0123456789"
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC mọi import động
process.env.OPS_API_TOKEN = CHUNG

const admin = new pg.Client({ connectionString: localDbUrl() })
const sc = new pg.Client({ connectionString: schemaUrl(S) })
let publicTruoc: unknown
let ENTRIES: { code: string; realName: string }[] = []

before(async () => {
  await admin.connect()
  publicTruoc = await chupPublic(admin)
  await dungCloud(admin, S)
  await dungBangPhien(admin, S)
  await sc.connect()
  await chay091(sc)
  // Tên nguồn thật đọc lúc chạy từ DB lượt — tệp này không chứa tên; thông điệp lỗi chỉ in đường + mã (guardValues).
  const { rows } = await admin.query<{ code: string; real_name: string }>(
    `SELECT code, real_name FROM public.source_registry WHERE real_name IS NOT NULL AND length(real_name) >= 4 ORDER BY code LIMIT 3`,
  )
  ENTRIES = rows.map((r) => ({ code: r.code, realName: r.real_name }))
})
after(async () => {
  await sc.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await new Promise((r) => setTimeout(r, 200))
  await pool.end().catch(() => {})
  await xoaLuocDo(admin, S).catch(() => {})
  const publicSau = await chupPublic(admin)
  await admin.end().catch(() => {})
  assert.deepEqual(publicSau, publicTruoc, "public đã bị chạm")
})
beforeEach(async () => {
  await sc.query(`DELETE FROM machine_tokens`)
  await sc.query(`DELETE FROM ops_heartbeat`)
})

const yeuCau = (url: string, method: string, auth?: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { ...(auth ? { authorization: auth } : {}), "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
const doc = async (res: Response) => ({ status: res.status, body: (await res.json().catch(() => null)) as Record<string, unknown> })
async function goi(auth?: string) {
  const { GET } = await import("../src/app/api/v1/ops/dead-man/route")
  return doc(await GET(yeuCau("/api/v1/ops/dead-man", "GET", auth)))
}

function capToken(ten: string, scope: string): string {
  const r = spawnSync(process.execPath, [join(GOC, "scripts", "cap-token-may.mjs"), "--name", ten, "--scope", scope], {
    env: { ...process.env, DATABASE_URL: schemaUrl(S) },
    encoding: "utf8",
  })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
function thuHoi(ten: string) {
  const r = spawnSync(process.execPath, [join(GOC, "scripts", "cap-token-may.mjs"), "--thu-hoi", ten], {
    env: { ...process.env, DATABASE_URL: schemaUrl(S) },
    encoding: "utf8",
  })
  assert.equal(r.status, 0, r.stderr)
}

/** Lỗi khuôn của thân route: khoá thừa/thiếu gọi tên, kiểu sai, tầng A (chỉ đường + mã). Rỗng = đúng khuôn. */
function loiThan(than: unknown): string[] {
  const loi: string[] = []
  const khoa = (o: unknown, muon: string[], ten: string) => {
    const co = o && typeof o === "object" ? Object.keys(o) : []
    const thua = co.filter((k) => !muon.includes(k))
    const thieu = muon.filter((k) => !co.includes(k))
    if (thua.length) loi.push(`${ten} khoá thừa: ${thua.join(", ")}`)
    if (thieu.length) loi.push(`${ten} thiếu khoá: ${thieu.join(", ")}`)
  }
  const t = than as Record<string, unknown>
  khoa(t, ["pushed_at", "s03"], "thân")
  khoa(t?.s03, ["connected", "down_since"], "s03")
  const s03 = (t?.s03 ?? {}) as Record<string, unknown>
  if (t?.pushed_at !== null && typeof t?.pushed_at !== "string") loi.push("pushed_at sai kiểu")
  if (s03.connected !== null && typeof s03.connected !== "boolean") loi.push("s03.connected sai kiểu")
  if (s03.down_since !== null && typeof s03.down_since !== "string") loi.push("s03.down_since sai kiểu")
  const g = guardValues(than, ENTRIES)
  if (g.length) loi.push(`tầng A: ${g.map((x: { path: string; code: string }) => `${x.path}=${x.code}`).join(", ")}`)
  return loi
}

test("AC-1 bảng bảy ca xác thực", async () => {
  const deadMan = capToken("dead-man-thu", "ops:dead-man")
  const pull = capToken("pull-thu", "ops:pull")
  const cu = capToken("cu-thu", "ops:dead-man")
  thuHoi("cu-thu")
  const BANG: [string, string | undefined, number][] = [
    ["không header", undefined, 401],
    ["sai dạng", "Bearer x", 401],
    ["token lạ", `Bearer om_${"0".repeat(64)}`, 401],
    ["token thu hồi", `Bearer ${cu}`, 401],
    ["token ops:pull", `Bearer ${pull}`, 403],
    ["bearer chung", `Bearer ${CHUNG}`, 403],
    ["token ops:dead-man", `Bearer ${deadMan}`, 200],
  ]
  let n = 0
  for (const [ten, auth, ma] of BANG) {
    assert.equal((await goi(auth)).status, ma, ten)
    n++
  }
  assert.equal(n, 7)
})

test("AC-1 token dead-man không mở cửa khác (coverage, ingest)", async () => {
  const auth = `Bearer ${capToken("dead-man-thu", "ops:dead-man")}`
  const cov = await import("../src/app/api/v1/ops/coverage/route")
  const ing = await import("../src/app/api/v1/ops/ingest/route")
  const c = (await cov.GET(yeuCau("/api/v1/ops/coverage", "GET", auth))).status
  const i = (await ing.POST(yeuCau("/api/v1/ops/ingest", "POST", auth, { pushedAt: new Date().toISOString() }))).status
  assert.ok([401, 403].includes(c), `coverage trả ${c}`)
  assert.ok([401, 403].includes(i), `ingest trả ${i}`)
  assert.equal(Number((await sc.query(`SELECT count(*)::int AS n FROM ops_heartbeat`)).rows[0].n), 0, "ingest đã ghi")
})

test("AC-2 chỉ ba trường, không tầng A; đối chứng: handler trả nguyên payload thì đỏ gọi tên", async () => {
  assert.ok(ENTRIES.length > 0, "DB lượt không có source_registry mang tên thật — không đo được tầng A")
  const ten = ENTRIES[0].realName
  const payload = {
    pushedAt: "2026-12-04T12:20:00.000Z",
    health: { connected: false, downSince: "2026-12-04T11:48:00.000Z", uptime24h: 0.5, heartbeatAgeMin: 2 },
    s03: { groups: [{ name: ten, seen: 3 }] },
    zaloGroups: [ten],
    sourceRuns: [{ code: ENTRIES[0].code, note: ten }],
  }
  await sc.query(`INSERT INTO ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1::jsonb, $2)`, [JSON.stringify(payload), payload.pushedAt])
  const auth = `Bearer ${capToken("dead-man-thu", "ops:dead-man")}`
  const r = await goi(auth)
  assert.equal(r.status, 200)
  assert.deepEqual(Object.keys(r.body), ["pushed_at", "s03"])
  assert.deepEqual(Object.keys(r.body.s03 as object), ["connected", "down_since"])
  assert.deepEqual(loiThan(r.body), [])
  assert.deepEqual(r.body, { pushed_at: payload.pushedAt, s03: { connected: false, down_since: "2026-12-04T11:48:00.000Z" } })
  // Đối chứng cùng fixture: handler đột biến trả nguyên payload — phép đo phải đỏ gọi tên khoá thừa và tầng A.
  const { kiemTokenMay } = await import("../src/lib/token-may")
  const { pool } = await import("../src/lib/db")
  const dotBien = async (req: Request) => {
    const t = await kiemTokenMay(req, "ops:dead-man")
    if (!t.ok) return t.res
    const { rows } = await pool.query(`SELECT payload FROM ops_heartbeat WHERE id = 'primary'`)
    return Response.json({ pushed_at: rows[0].payload.pushedAt, ...rows[0].payload })
  }
  const loi = loiThan((await doc(await dotBien(yeuCau("/api/v1/ops/dead-man", "GET", auth)))).body)
  assert.ok(loi.some((l) => /thân khoá thừa: .*health/.test(l)), `đối chứng không gọi tên khoá thừa: ${loi.join(" | ")}`)
  assert.ok(loi.some((l) => l.startsWith("tầng A:")), "đối chứng: guardValues không bắt tên nguồn thật")
})

test("AC-2 payload thiếu health hay sai kiểu → null, không 500", async () => {
  const auth = `Bearer ${capToken("dead-man-thu", "ops:dead-man")}`
  await sc.query(`INSERT INTO ops_heartbeat (id, payload, pushed_at) VALUES ('primary', '{"pushedAt":"2026-12-04T12:20:00.000Z"}'::jsonb, '2026-12-04T12:20:00Z')`)
  const a = await goi(auth)
  assert.equal(a.status, 200)
  assert.deepEqual(a.body, { pushed_at: "2026-12-04T12:20:00.000Z", s03: { connected: null, down_since: null } })
  await sc.query(`UPDATE ops_heartbeat SET payload = '{"health":{"connected":"false","downSince":"hôm qua"}}'::jsonb`)
  const b = await goi(auth)
  assert.equal(b.status, 200)
  assert.deepEqual(b.body.s03, { connected: null, down_since: null })
  await sc.query(`DELETE FROM ops_heartbeat`)
  const c = await goi(auth)
  assert.deepEqual([c.status, c.body], [200, { pushed_at: null, s03: { connected: null, down_since: null } }])
})

// Log viết sẵn theo khuôn dòng heartbeat thật: up rồi chuỗi DOWN bắt đầu 11:48Z.
const LOG = [
  "2026-12-04T11:30:00.000Z heartbeat zalouser up in:1m ago",
  "2026-12-04T11:48:00.000Z heartbeat zalouser DOWN accs=a1 reason=session",
  "2026-12-04T12:03:00.000Z heartbeat zalouser DOWN accs=a1 reason=session",
  "2026-12-04T12:18:00.000Z heartbeat zalouser DOWN accs=a1 reason=session",
]
const PUSHED = "2026-12-04T12:20:00.000Z"

/** Chuỗi trọn: health của ops-flow thật → POST ingest thật (bearer chung) → GET với `chon` (mặc định: hàm của route). */
async function chuoiTron(chon?: (row: never) => unknown) {
  const { health } = parseLog(`${LOG.join("\n")}\n`, { now: Date.parse(PUSHED) })
  const ing = await import("../src/app/api/v1/ops/ingest/route")
  const p = await ing.POST(yeuCau("/api/v1/ops/ingest", "POST", `Bearer ${CHUNG}`, { pushedAt: PUSHED, health }))
  assert.equal(p.status, 200)
  const auth = `Bearer ${capToken("dead-man-thu", "ops:dead-man")}`
  const { xuLyDeadMan } = await import("../src/app/api/v1/ops/dead-man/chon-truong")
  return doc(await xuLyDeadMan(yeuCau("/api/v1/ops/dead-man", "GET", auth), chon as never))
}
async function chuoiDownVh1(): Promise<string> {
  const tep = join(mkdtempSync(join(tmpdir(), "dm-hb-")), "hb.log")
  writeFileSync(tep, `${LOG.join("\n")}\n`)
  // JSDoc của doc-nguon.mjs không khai bayGio, docAiCalls — ép kiểu tại chỗ gọi.
  const doc = docTinHieu as unknown as (n: unknown, o: unknown) => Promise<{ tinHieu: { heartbeat: { chuoiDownTu: Date | null } } }>
  const { tinHieu } = await doc({ heartbeat: tep }, { bayGio: new Date(PUSHED), docAiCalls: null })
  assert.ok(tinHieu.heartbeat.chuoiDownTu, "VH1 không thấy chuỗi DOWN trên log viết sẵn")
  return tinHieu.heartbeat.chuoiDownTu.toISOString()
}
function loiChuoiTron(than: Record<string, unknown>, mong: string): string[] {
  const s03 = (than?.s03 ?? {}) as Record<string, unknown>
  const loi: string[] = []
  if (s03.down_since !== mong) loi.push(`down_since ${String(s03.down_since)} ≠ chuoiDownTu ${mong}`)
  if (s03.connected !== false) loi.push(`connected ${String(s03.connected)} ≠ false`)
  return loi
}

test("AC-2 chuỗi trọn: ops-flow → ingest → route ra down_since bằng chuoiDownTu của VH1; khớp fixture", async () => {
  const mong = await chuoiDownVh1()
  const r = await chuoiTron()
  assert.equal(r.status, 200)
  assert.deepEqual(loiChuoiTron(r.body, mong), [])
  if (process.env.DM_GHI_FIXTURE === "1") writeFileSync(FIXTURE, `${JSON.stringify(r.body, null, 2)}\n`)
  assert.ok(existsSync(FIXTURE), "thiếu fixture — chạy lại với DM_GHI_FIXTURE=1")
  assert.deepEqual(JSON.parse(readFileSync(FIXTURE, "utf8")), r.body, "fixture lệch — chạy lại với DM_GHI_FIXTURE=1")
  // Đối chứng: route đọc nhầm đường khoá (down_since thay vì downSince) thì ca chuỗi trọn đỏ.
  const sai = await chuoiTron(((row: { pushed_at: Date; health: Record<string, unknown> }) => ({
    pushed_at: row.pushed_at.toISOString(),
    s03: { connected: row.health.connected, down_since: row.health.down_since ?? null },
  })) as never)
  assert.ok(loiChuoiTron(sai.body, mong).some((l) => l.startsWith("down_since")), "đối chứng đọc nhầm khoá không đỏ")
})
