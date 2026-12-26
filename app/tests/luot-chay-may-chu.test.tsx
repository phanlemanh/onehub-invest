// luot-chay-may-chu.test.tsx — BT6b xem lượt chạy trên Ops (_acceptance/luot-chay-tren-ops E8): trang Thu thập trên máy chủ. Lược đồ tạm
// không có bảng tầng A lẫn bảng sổ, như máy chủ; pool của app nối vào đó. Mọi câu SQL của lượt dựng được ghi lại.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import pg from "pg"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"

Object.assign(globalThis, { React })
const HOME_GIA = mkdtempSync(path.join(tmpdir(), "lco-mc-"))
process.env.HOME = HOME_GIA
const S = `lco_mc_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S)
process.env.VERCEL = "1" // cờ máy chủ của app: đọc bản tin thay vì bảng thô
const admin = new pg.Client({ connectionString: localDbUrl() })
let loiDung: string | null = null

before(async () => {
  try {
    await admin.connect()
    const { rows: [d] } = await admin.query("SELECT current_database() AS db")
    const ciDungMotLan = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true"
    if (d.db === "oneinvest" && !ciDungMotLan) throw new Error("DB oneinvest dùng chung — chạy qua probes/app.sh")
    await admin.query(`CREATE SCHEMA "${S}"`)
    await admin.query(`CREATE TABLE "${S}".dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`)
    await admin.query(`CREATE TABLE "${S}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
    await admin.query(`CREATE TABLE "${S}".listings (LIKE public.listings)`)
    const SO_0 = { messages: 0, passed: 0, skipped: 0, accepted: 0, media: 0 }
    await admin.query(`INSERT INTO "${S}".ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())`, [JSON.stringify({
      pushedAt: new Date().toISOString(), zaloAccounts: [], zaloGroups: [], jobs: [], zaloFlow: {},
      rotation: { cursor: 0, total: 0, next: [] }, funnel: { lastEventAt: null, today: SO_0, last7: SO_0 },
    })])
  } catch (e) {
    loiDung = (e as Error).message
  }
})
after(async () => {
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  rmSync(HOME_GIA, { recursive: true, force: true })
})

/** Ghi mọi câu SQL đi qua pg trong lúc chạy `f`. */
async function ghiCau<T>(f: () => Promise<T>): Promise<{ kq: T; cau: string[] }> {
  const cau: string[] = []
  const goc = pg.Client.prototype.query
  pg.Client.prototype.query = function (this: pg.Client, ...a: unknown[]) {
    cau.push(typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? ""))
    return (goc as (...x: unknown[]) => unknown).apply(this, a)
  } as never
  try {
    return { kq: await f(), cau }
  } finally {
    pg.Client.prototype.query = goc
  }
}
const SO_LUOT = /job_runs|job_step_runs/

test("LCO-AC-8 trên máy chủ: không câu nào đọc sổ, hộp «chưa có số» nêu lượt chạy 7 ngày, API giữ nguyên khoá", async () => {
  assert.equal(loiDung, null, `dựng dữ liệu không được: ${loiDung}`)
  const { rows } = await admin.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = $1 AND table_name ~ '^job_'", [S])
  assert.equal(rows[0].n, 0, "tiền đề: lược đồ máy chủ không có bảng sổ")
  const { CollectionsContent } = await import("../src/components/ops/collections/collections-content")
  const { kq: html, cau } = await ghiCau(async () => renderToStaticMarkup(await CollectionsContent({ nowMs: Date.now(), getUser: async () => null })))
  assert.ok(cau.length > 3, "phải ghi được câu SQL của lượt dựng")
  assert.deepEqual(cau.filter((c) => SO_LUOT.test(c)), [], "không câu nào đọc sổ lượt chạy")
  assert.doesNotMatch(html, /id="luot-chay"/, "máy chủ không dựng vùng lượt chạy")
  const hop = html.slice(html.indexOf('id="tren-may-thu"'))
  assert.ok(hop.includes("Phần còn lại của trang chưa có số trên máy chủ") && hop.slice(0, 2500).includes("lượt chạy 7 ngày"), "hộp nêu tên lượt chạy 7 ngày")

  const { docThuThap } = await import("../src/lib/collections-api")
  const { kq: api, cau: cauApi } = await ghiCau(() => docThuThap(7))
  // Danh sách khoá ở 93fd5193b, trước vòng này.
  assert.deepEqual(Object.keys(api).sort(), ["flow", "funnel", "generatedAt", "jobs", "nguonKho", "rotation", "zaloAccounts", "zaloAllowlist", "zaloGroups", "zaloHealth"])
  assert.deepEqual(cauApi.filter((c) => SO_LUOT.test(c)), [])
  // Đối chứng: gọi thẳng bộ đọc thì phép ghi bắt được.
  const { docSoLuotChayAnToan } = await import("../src/lib/luot-chay-doc")
  const { pool } = await import("../src/lib/db")
  const { kq, cau: cauDoc } = await ghiCau(() => docSoLuotChayAnToan(pool, Date.now()))
  assert.ok(cauDoc.some((c) => SO_LUOT.test(c)) && !kq.ok, "đối chứng: phép ghi phải bắt được câu đọc sổ")
  assert.ok(readFileSync(path.join(import.meta.dirname, "../src/lib/collections-api.ts"), "utf8").search(/luot-chay/) === -1, "API không nhận khối lượt chạy")
})
