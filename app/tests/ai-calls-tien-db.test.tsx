// ai-calls-tien-db.test.tsx — HT87 E9: hai số tiền của trang Cuộc gọi AI trên Postgres thật. Cùng một sổ ai_spend, chế độ máy thu đọc thẳng,
// chế độ máy chủ đọc bản tin do push-ops-facts THẬT dựng; cả hai bằng tổng tính tay. Lược đồ tạm trong DB của lượt.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"

import { captureOpsFacts, localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { dropOpsSchema, makeOpsSchema, schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { AiCallsView } from "../src/components/ops/ai-calls/ai-calls-view"

const S = `ht87_app_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S) // pool của app đọc lúc import — đặt TRƯỚC import động
const admin = new pg.Client({ connectionString: localDbUrl() })
const db = new pg.Client({ connectionString: schemaUrl(S) })
const NOW = new Date()
const VN = 7 * 3600_000
const vn = new Date(NOW.getTime() + VN)
const dauNgay = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - VN
const dauThang = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), 1) - VN
const MODEL = "anthropic:claude-haiku-5-5"
/** [mốc, USD đã chốt hay null khi còn giữ chỗ, mức giữ] */
const SO: [number, number | null, number][] = [[dauNgay, 3.2, 5], [dauNgay, null, 0.01], [dauNgay - 1, 2, 5], [dauThang, 4, 5], [dauThang - 1, 7, 7]]
const tinhTay = (tu: number) => SO.filter(([l]) => l >= tu).reduce((a, [, chi, giu]) => a + (chi ?? giu), 0)
const HOM_NAY = Number(tinhTay(dauNgay).toFixed(4))
const THANG_NAY = Number(tinhTay(dauThang).toFixed(4))

before(async () => {
  await admin.connect()
  await makeOpsSchema(admin, S)
  await db.connect()
  for (const m of ["052_ai_calls", "183_tran_chung_tien_model"]) await db.query(readFileSync(new URL(`../../db/migrations/${m}.sql`, import.meta.url), "utf8"))
  for (const [luc, chi, giu] of SO) {
    await db.query(
      `INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh) VALUES ($1, 'doc-gop-s03', 'doc_lan_mot', $2, $3, $4, $5, $6)`,
      [new Date(luc), MODEL, chi === null ? "giu" : "chot", giu, chi, chi === null ? null : "token"])
  }
  await db.query("INSERT INTO ai_calls (at, viec, model, input_tokens, output_tokens, latency_ms, ok) VALUES ($1, 'doc-gop-s03', $2, 60000, 1000, 10, true)",
    [new Date(NOW.getTime() - 60_000), MODEL])
})
after(async () => {
  await db.end().catch(() => {})
  await dropOpsSchema(admin, S).catch(() => {})
  await admin.end().catch(() => {})
  await (await import("../src/lib/db")).pool.end()
})
const TRAN = { ngayUsd: HOM_NAY, ngayTran: 20, thangUsd: THANG_NAY, thangTran: 500 }
const chu = (x: number) => new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x)

test("E9 máy thu và máy chủ ra cùng hai số, bằng tổng tính tay; trang ghi USD", async () => {
  const { getAiCalls } = await import("../src/lib/ai-calls-queries")
  const may = await getAiCalls({ mode: "local", now: NOW })
  assert.deepEqual(may.tran, TRAN)
  assert.deepEqual(may.nhom.map((n) => [n.model, n.chiPhi]), [[MODEL, 0.0065]])
  const r = await captureOpsFacts({ env: { DATABASE_URL: schemaUrl(S), OPS_FACTS_NOW: NOW.toISOString() } })
  assert.equal(r.code, 0, r.stderr.slice(0, 800))
  await db.query("INSERT INTO ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())", [JSON.stringify(r.payload)])
  const cloud = await getAiCalls({ mode: "cloud", now: NOW })
  assert.equal(cloud.state, "fresh")
  assert.deepEqual([cloud.tran, cloud.nhom], [TRAN, may.nhom])
  for (const d of [may, cloud]) {
    const html = renderToStaticMarkup(<AiCallsView data={d} />)
    assert.ok(html.includes(`Hôm nay ${chu(HOM_NAY)} / 20 USD`) && html.includes(`Tháng này ${chu(THANG_NAY)} / 500 USD`), html.slice(0, 1500))
    assert.doesNotMatch(html, /\d đ|chưa có giá/)
  }
})
test("E9 chiều đỏ: tổng bỏ mức giữ thì lệch số tính tay", async () => {
  const { getAiCalls } = await import("../src/lib/ai-calls-queries")
  const bo = await getAiCalls({ mode: "local", now: NOW, query: (sql, v) => db.query(sql.replaceAll("coalesce(s.chi_usd, s.giu_usd)", "coalesce(s.chi_usd, 0)"), v) })
  assert.throws(() => assert.deepEqual(bo.tran, TRAN), (e: Error) => /ngayUsd/.test(e.message) && /thangUsd/.test(e.message))
})
