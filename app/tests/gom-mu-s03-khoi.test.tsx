// gom-mu-s03-khoi.test.tsx — GT4 kiem-dinh-gop-trung E10 (AC-8): khối «Gom tin S03 — thước tuần» trên /ops/quality.
// Bộ đọc chạy ĐÚNG câu gomMuSql trên DB thử (giao dịch ROLLBACK, dòng dq ghi theo khuôn của agent/src/enrich/gom-mu-s03/ghi.ts);
// khối vẽ bằng renderToStaticMarkup. Ca không cần DB chạy cả khi thiếu DATABASE_URL.
import { test } from "node:test"
import assert from "node:assert/strict"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"

import { GomMu } from "../src/components/ops/quality/gom-mu"
import { chuTiLe, gomDongTuan, gomMuSql, loadGomMu, SO_TUAN } from "../src/lib/ops/quality-gom-mu"
import { DQ_SHARED_TABLE_FILTER_SQL } from "../src/lib/dq-checks"

const DB = process.env.DATABASE_URL
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua lệnh executor gt4_app (DB thử của lượt)" }
const COT = ["Tuần", "Gộp nhầm", "Tách nhầm", "Thẻ lệch", "Đã duyệt cùng căn"]

const dt = (tuan: string, k: number, n: number) => ({ tuan, k, n, ti_le: n ? k / n : null, thap: 0.17, cao: 0.35, model: "anthropic:claude-haiku-5-5", so_loi: 12, usd: 0.01 })

test("E10 gomDongTuan: 10 tuần → 8 dòng, mới nhất trước; chữ tỉ lệ có cận", () => {
  const rows = Array.from({ length: 10 }, (_, i) => `2026-W${String(40 + i).padStart(2, "0")}`).flatMap((t) => [
    { tuan: t, entity: "gop-nham", dt: dt(t, 20, 80), so_the: 3, da_duyet: 2, cung_can: 1 },
    { tuan: t, entity: "tach-nham", dt: JSON.stringify(dt(t, 6, 40)), so_the: 3, da_duyet: 2, cung_can: 1 },
  ])
  const d = gomDongTuan(rows)
  assert.equal(d.length, SO_TUAN)
  assert.equal(d[0].tuan, "2026-W49")
  assert.equal(d.at(-1)!.tuan, "2026-W42")
  assert.equal(chuTiLe(d[0].gopNham), "20/80 · 25% [17–35]")
  assert.equal(chuTiLe({ k: 0, n: 0, thap: 0, cao: 0 }), "0/0")
  const html = renderToStaticMarkup(<GomMu data={d} />)
  for (const c of COT) assert.ok(html.includes(c), `thiếu cột «${c}»`)
  assert.ok(html.includes("[17–35]"))
  assert.equal((html.match(/data-gom-mu-tuan=/g) ?? []).length, 8)
})

test("E10 không dòng nào → trạng thái trống có lệnh chạy tay", () => {
  const html = renderToStaticMarkup(<GomMu data={[]} />)
  assert.ok(html.includes("data-gom-mu-empty"))
  assert.ok(html.includes("Chưa có lượt tuần nào"))
  assert.ok(html.includes("scripts/gom-mu-s03.ts"))
})

test("E10 dòng gt4-gom-mu không lặp ở bảng kiểm chung", () => {
  assert.ok(DQ_SHARED_TABLE_FILTER_SQL.includes("'gt4-gom-mu'"))
})

test("E10 bộ đọc chạy câu thật trên DB thử: bản mới nhất mỗi tuần, đếm thẻ theo trạng thái", coDb, async () => {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    await c.query("BEGIN")
    await c.query(`DELETE FROM dq_check_results WHERE check_name = 'gt4-gom-mu'`)
    await c.query(`DELETE FROM review_queue WHERE item_id LIKE 'gom:%'`)
    for (const [t, k, at] of [["2026-W47", 5, "2026-11-23"], ["2026-W48", 4, "2026-11-30"], ["2026-W48", 7, "2026-12-01"], ["2026-W49", 2, "2026-12-07"]] as const) {
      for (const e of ["gop-nham", "tach-nham"]) {
        await c.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, 'gt4-gom-mu', $2, 'pass', $3)`,
          [at, e, JSON.stringify(dt(t, k, 40))])
      }
    }
    for (const [id, st] of [["gom:2026-W48:a|b", "approved"], ["gom:2026-W48:c|d", "rejected"], ["gom:2026-W48:e|f", "pending"], ["gom:2026-W49:g|h", "approved"]]) {
      await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence, status) VALUES ('data_quality', $1, 't', '{}', $2)`, [id, st])
    }
    const d = await loadGomMu(c)
    assert.deepEqual(d.map((x) => x.tuan), ["2026-W49", "2026-W48", "2026-W47"])
    const w48 = d[1]
    assert.equal(w48.gopNham?.k, 7, "không lấy bản mới nhất của tuần")
    assert.deepEqual([w48.soThe, w48.daDuyet, w48.cungCan], [3, 2, 1])
    assert.ok(gomMuSql().includes("'gt4-gom-mu'"))
  } finally {
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
  }
})

// Lược đồ cloud: review_queue là bảng tầng A, vắng ở đó (luật 6), còn dòng gt4-gom-mu vẫn sync lên. DB giả bắt chước Postgres:
// câu nào nhắc review_queue ngoài to_regclass thì ném 42P01, dù CTE rỗng hay không.
const dbGia = (coBang: boolean) => ({
  query: async (sql: string) => {
    if (sql.includes("to_regclass('review_queue')")) return { rows: [{ r: coBang ? "review_queue" : null }] }
    if (!coBang && sql.includes("review_queue")) throw Object.assign(new Error('relation "review_queue" does not exist'), { code: "42P01" })
    return { rows: [{ tuan: "2026-W49", entity: "gop-nham", dt: dt("2026-W49", 4, 31), so_the: coBang ? 5 : null, da_duyet: coBang ? 2 : null, cung_can: coBang ? 1 : null }] }
  },
})

test("E10 lược đồ thiếu review_queue: khối vẫn hiện số tuần, ba cột thẻ để trống; đối chứng: bỏ kiểm bảng thì ném 42P01", async () => {
  const d = await loadGomMu(dbGia(false))
  assert.equal(d.length, 1)
  assert.equal(d[0].gopNham?.k, 4, "mất số tuần khi thiếu review_queue")
  assert.deepEqual([d[0].soThe, d[0].daDuyet, d[0].cungCan], [null, null, null])
  assert.ok(!gomMuSql(false).includes("review_queue"), "câu cho lược đồ thiếu bảng vẫn nhắc review_queue")
  const html = renderToStaticMarkup(<GomMu data={d} />)
  assert.ok(html.includes("2026-W49") && html.includes("4/31"), html)
  assert.ok(html.includes("— / —"), "cột đã duyệt không để trống khi thiếu bảng")
  // Chiều đỏ cùng DB giả: câu cũ (luôn đọc review_queue) ném 42P01 — DB giả phân biệt được hai bản.
  const loi = await dbGia(false).query(gomMuSql(true)).then(() => null, (e: { code?: string }) => e)
  assert.equal(loi?.code, "42P01", "DB giả không bắt được câu đọc review_queue")
  const coBang = await loadGomMu(dbGia(true))
  assert.deepEqual([coBang[0].soThe, coBang[0].daDuyet, coBang[0].cungCan], [5, 2, 1])
})

test("E10 bộ đọc trên DB thử với review_queue bị gỡ (giao dịch ROLLBACK): số tuần còn, cột thẻ null", coDb, async () => {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    await c.query("BEGIN")
    await c.query(`DELETE FROM dq_check_results WHERE check_name = 'gt4-gom-mu'`)
    for (const e of ["gop-nham", "tach-nham"]) {
      await c.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ('2026-12-07', 'gt4-gom-mu', $1, 'pass', $2)`,
        [e, JSON.stringify(dt("2026-W49", 3, 30))])
    }
    await c.query(`ALTER TABLE review_queue RENAME TO review_queue_gt4_tam`)
    const d = await loadGomMu(c)
    assert.deepEqual(d.map((x) => [x.tuan, x.gopNham?.k, x.soThe, x.daDuyet, x.cungCan]), [["2026-W49", 3, null, null, null]])
  } finally {
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
  }
})

test("E10 bộ đọc ném lỗi → vùng hiện Alert và nút «Thử lại», trang khác vẫn còn; trang thật bọc khối bằng RegionError", async () => {
  const { JSDOM } = await import("jsdom")
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3460/ops/quality" })
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })
  Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const { RegionError } = await import("../src/components/states/region-error")
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  const loiDoc = await loadGomMu({ query: async () => { throw new Error("đọc hỏng") } }).then(() => null, (e: Error) => e)
  assert.ok(loiDoc, "bộ đọc phải ném lỗi lên, không nuốt thành trạng thái trống")
  const Khoi = ({ hong }: { hong: boolean }) => { if (hong) throw loiDoc; return <GomMu data={[]} /> }
  const im = console.error
  console.error = () => {}
  const ve = async (hong: boolean) => {
    document.body.innerHTML = "<div id=root></div>"
    const root = createRoot(document.getElementById("root")!)
    await React.act(async () => root.render(
      <AppRouterContext.Provider value={router as never}><p>phần khác</p><RegionError what="thước gom tuần"><Khoi hong={hong} /></RegionError></AppRouterContext.Provider>))
    const t = document.body.textContent ?? "", alert = document.querySelectorAll("[role=alert]").length
    await React.act(async () => root.unmount())
    return { t, alert }
  }
  try {
    const hong = await ve(true)
    assert.ok(hong.alert >= 1 && hong.t.includes("Thử lại") && hong.t.includes("phần khác"), hong.t)
    const lanh = await ve(false)
    assert.ok(!lanh.t.includes("Thử lại"), "đối chứng: khối lành không có nút Thử lại")
  } finally {
    console.error = im
  }
  const { readFileSync } = await import("node:fs")
  const trang = readFileSync(new URL("../src/app/ops/quality/page.tsx", import.meta.url), "utf8")
  assert.match(trang, /<RegionError what="thước gom tuần">\s*<Suspense fallback={<GomMuSkeleton \/>}>\s*<GomMuKhoi \/>/)
})
