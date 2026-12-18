// nhip-song-facts.test.ts — hồ sơ _acceptance/nhip-song-tach-slo (VH2), AC-6: khối `liveness` do push-ops-facts THẬT dựng, POST về máy chủ
// giả (captureOpsFacts), ghi vào ops_heartbeat của một lược đồ tạm trên DB của riêng lượt, đọc bằng readOpsFacts THẬT của app.
// Chỉ chạy qua probes/app.sh (db/db-thu.sh --chay); thiếu DATABASE_URL thì bỏ qua cả tệp. Tên ca mở đầu bằng mã AC.
import { after, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import pg from "pg"

import { chotDbThu } from "../../pipeline/lib/db-thu-chot.mjs"
import { captureOpsFacts } from "../../pipeline/scripts/capture-ops-facts.mjs"
import type { OpsFacts } from "../src/lib/ops-facts"

const DB_URL = chotDbThu({ ten: "nhip-song-facts.test", khiThieu: "bo-qua" }) as string
const S_CLOUD = `vh2_cloud_${process.pid}`
const cloudUrl = () => {
  const u = new URL(DB_URL)
  u.searchParams.set("options", `-c search_path=${S_CLOUD}`)
  return u.toString()
}
process.env.DATABASE_URL = cloudUrl() // pool của app = «cloud», đặt TRƯỚC mọi import động của src/lib
delete process.env.VERCEL

const APP = join(import.meta.dirname, "..")
const PHUT = 60_000
const TUOI_TOI_DA = 45 * PHUT

type Payload = { blocks: { liveness: { measured_at: string; items?: Record<string, unknown>[]; error?: string } } }
type DocFacts = (o?: { now?: Date }) => Promise<OpsFacts>

const admin = new pg.Client({ connectionString: DB_URL })
let daNoi = false
const tam: string[] = []

/** Bản tin thật với một thư mục bản thu S03 có mtime `banThuLuc`, lượt đo lúc `now`. */
async function dayBanTin(now: Date, banThuLuc: Date): Promise<Payload> {
  const r = (await captureOpsFacts({
    banThu: ((snap: string) => {
      const p = join(snap, "hanoi/x__zalo-agent__1")
      mkdirSync(p, { recursive: true })
      const s = banThuLuc.getTime() / 1000
      utimesSync(p, s, s)
    }) as unknown as boolean, // JSDoc của captureOpsFacts suy kiểu boolean; hàm dựng thư mục là dạng thứ ba nó nhận
    env: { DATABASE_URL: DB_URL, OPS_FACTS_NOW: now.toISOString() },
  })) as { code: number; stderr: string; payload: Payload | null; posts: number }
  assert.equal(r.code, 0, r.stderr.slice(0, 600))
  assert.equal(r.posts, 1, "push-ops-facts phải POST đúng một lần")
  assert.ok(r.payload?.blocks?.liveness, "bản tin không có khối liveness")
  assert.equal(r.payload.blocks.liveness.error, undefined, "khối liveness phải đo được")
  return r.payload
}

async function ghiHeartbeat(payload: Payload) {
  if (!daNoi) {
    await admin.connect()
    daNoi = true
    await admin.query(`DROP SCHEMA IF EXISTS "${S_CLOUD}" CASCADE`)
    await admin.query(`CREATE SCHEMA "${S_CLOUD}"`)
    await admin.query(`CREATE TABLE "${S_CLOUD}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
  }
  await admin.query(
    `INSERT INTO "${S_CLOUD}".ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, pushed_at = EXCLUDED.pushed_at`,
    [JSON.stringify(payload)],
  )
}

/** Đọc lại bằng `doc` và đối chiếu từng giá trị của khối với bản tin; ném khi lệch. Trả mục S03 đã đọc. */
async function kiemKhoi(doc: DocFacts, payload: Payload) {
  const ghi = payload.blocks.liveness
  const at = Date.parse(ghi.measured_at)
  const f = await doc({ now: new Date(at + TUOI_TOI_DA) })
  const b = f.blocks.liveness
  assert.ok(b, "bên đọc không trả khối liveness")
  assert.equal(b.state, "fresh", "khối lệch đúng 45′ phải là fresh")
  assert.equal(b.measuredAt, ghi.measured_at)
  assert.equal(b.error, null)
  assert.deepEqual(b.data, { items: ghi.items })
  const cu = await doc({ now: new Date(at + TUOI_TOI_DA + 1000) })
  assert.equal(cu.blocks.liveness?.state, "stale", "khối lệch 45′01″ phải là stale")
  const items = (b.data as { items: Record<string, unknown>[] }).items
  assert.equal(items.length, 1)
  assert.equal(items[0].code, "S03")
  return items[0]
}

const docThat: DocFacts = async (o) => (await import("../src/lib/ops-facts")).readOpsFacts(o)

// Mốc ghim, giờ VN = UTC+7: 12:00 (ban ngày), 22:30 với bản thu 20:00 (ô giữ đỏ).
const TRUA = new Date("2026-12-03T05:00:00Z")
const DEM = new Date("2026-12-03T15:30:00Z")
const TOI_20 = new Date("2026-12-03T13:00:00Z")

after(async () => {
  for (const d of tam) rmSync(d, { recursive: true, force: true })
  if (daNoi) {
    await admin.query(`DROP SCHEMA IF EXISTS "${S_CLOUD}" CASCADE`).catch(() => {})
    await admin.end().catch(() => {})
  }
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
})

test("VH2-AC-6 kênh sống: bên đọc trả đúng từng giá trị, 45′ fresh, 45′01″ stale", { timeout: 120_000 }, async () => {
  const payload = await dayBanTin(TRUA, new Date(TRUA.getTime() - 60_000))
  await ghiHeartbeat(payload)
  const it = await kiemKhoi(docThat, payload)
  assert.deepEqual(it, { code: "S03", status: "song", ageSeconds: 60, thresholdSeconds: 1800, held: false, frame: "day", last: new Date(TRUA.getTime() - 60_000).toISOString() })
})

test("VH2-AC-6 kênh đứt ban ngày: bên đọc trả đúng từng giá trị", { timeout: 120_000 }, async () => {
  const payload = await dayBanTin(TRUA, new Date(TRUA.getTime() - 3600_000))
  await ghiHeartbeat(payload)
  const it = await kiemKhoi(docThat, payload)
  assert.deepEqual(it, { code: "S03", status: "dut", ageSeconds: 3600, thresholdSeconds: 1800, held: false, frame: "day", last: new Date(TRUA.getTime() - 3600_000).toISOString() })
})

test("VH2-AC-6 ô giữ đỏ (bản thu 20:00, now 22:30): status dut, held true, thresholdSeconds 1800", { timeout: 120_000 }, async () => {
  const payload = await dayBanTin(DEM, TOI_20)
  await ghiHeartbeat(payload)
  const it = await kiemKhoi(docThat, payload)
  assert.deepEqual(it, { code: "S03", status: "dut", ageSeconds: 9000, thresholdSeconds: 1800, held: true, frame: "night", last: TOI_20.toISOString() })
})

test("VH2-AC-6 chiều đỏ: bỏ tên liveness khỏi danh sách khối của app thì ca đỏ", { timeout: 120_000 }, async () => {
  const src = readFileSync(join(APP, "src/lib/ops-facts.ts"), "utf8")
  let moi = src.replace(`, "liveness"] as const`, `] as const`)
  assert.notEqual(moi, src, "khuôn đột biến không khớp OPS_FACT_BLOCKS")
  const truoc = moi
  moi = moi.replace(`from "./db"`, `from ${JSON.stringify(join(APP, "src/lib/db.ts"))}`)
  assert.notEqual(moi, truoc, "khuôn đột biến không khớp import ./db")
  const dir = mkdtempSync(join(tmpdir(), "vh2-dot-bien-"))
  tam.push(dir)
  const tep = join(dir, "ops-facts.ts")
  writeFileSync(tep, moi)
  const { readOpsFacts } = (await import(pathToFileURL(tep).href)) as { readOpsFacts: DocFacts }
  const payload = await dayBanTin(TRUA, new Date(TRUA.getTime() - 60_000))
  await ghiHeartbeat(payload)
  await assert.rejects(kiemKhoi(readOpsFacts, payload), /không trả khối liveness/)
  await kiemKhoi(docThat, payload) // đối chứng: bản thật vẫn xanh trên cùng bản tin
})
