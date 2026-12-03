// gom-mu-s03-the.test.tsx — GT4 kiem-dinh-gop-trung E12 (AC-9), E8 (AC-6): thẻ cặp «Gom tin» trên /ops/review render thật trong
// jsdom (fetch giả ghi body), và route decide trên DB thử (cụm dùng một lần của executor gt4_app): quyết thẻ gom: chỉ đổi thẻ và
// audit. Ca jsdom chạy cả khi thiếu DATABASE_URL.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { JSDOM } from "jsdom"
import pg from "pg"

const DB = process.env.DATABASE_URL
// E8 chèn dòng và gỡ ràng buộc: chỉ chạy trên cụm dùng một lần của executor gt4_app, không chạm DB chung hay DB của bộ khác.
const cumRieng = { skip: /\/oneinvest_suite_gt4_app(\?|$)/.test(DB ?? "") ? false : "chỉ chạy trên cụm oneinvest_suite_gt4_app (--chay-trong)" }
const SDT = /(?:\+?84|0)[\s.\-]?\d(?:[\s.\-]?\d){7,9}/

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3460/ops/review" })
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })

type Sent = { url: string; body: Record<string, unknown> }
async function render(item: Record<string, unknown>) {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { act } = React
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const { ReviewCard } = await import("../src/components/ops/review-card")
  const sent: Sent[] = []
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init?.body ?? "null")) })
    return { ok: true, json: async () => ({ ok: true }) }
  }) as unknown as typeof fetch
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  document.body.innerHTML = "<div id=root></div>"
  const root = createRoot(document.getElementById("root")!)
  await act(async () => {
    root.render(<AppRouterContext.Provider value={router as never}><ReviewCard item={item as never} /></AppRouterContext.Provider>)
  })
  const click = async (label: string) => {
    const b = [...document.querySelectorAll("button")].find((x) => x.textContent?.trim() === label)
    assert.ok(b, `không thấy nút «${label}»`)
    await act(async () => { b.click(); await new Promise((r) => setTimeout(r, 0)) })
  }
  return { html: () => document.body.innerHTML, text: () => document.body.textContent ?? "", sent, click, unmount: () => act(async () => root.unmount()) }
}

const ban = (chu: string) => ({ chu, so_lan: 4, dau: "2026-11-30T03:00:00.000Z", cuoi: "2026-12-01T03:00:00.000Z", offer_id: "offer_gt4_o1" })
const gomItem = (ev: Record<string, unknown>, status = "pending", extra: Record<string, unknown> = {}) => ({
  id: 71, item_type: "data_quality", item_id: "gom:2026-W49:zalo-1|zalo-2", title: "Gom tin S03: luật gộp, model tách",
  evidence: ev, ai_suggestion: null, ai_reasoning: null, status, created_at: null, ...extra,
})
const EV = { tuan: "2026-W49", phia: "luat-gop-model-tach", a: ban("căn A1 s1.03 2pn 10tr [SĐT]"), b: ban("căn A2 s1.03 2pn 9tr5") }
const NUT: [string, string][] = [["Cùng căn", "approved"], ["Khác căn", "rejected"], ["Không biết", "deferred"]]

test("E12 thẻ gom: hai cột, phía lệch, ba nút gửi đúng trạng thái", async () => {
  assert.equal(NUT.length, 3)
  for (const [label, status] of NUT) {
    const r = await render(gomItem(EV))
    const t = r.text()
    for (const s of ["Cùng căn?", "Bản A", "Bản B", "Luật gộp, model tách", "căn A1 s1.03", "căn A2 s1.03", "offer_gt4_o1", "Tuần 2026-W49"]) {
      assert.ok(t.includes(s), `thiếu «${s}»`)
    }
    assert.ok(!SDT.test(t), "thẻ còn dãy số dạng SĐT")
    await r.click(label)
    assert.equal(r.sent.length, 1)
    assert.match(r.sent[0].url, /\/api\/v1\/ops\/review\/71\/decide$/)
    assert.equal(r.sent[0].body.status, status, `nút ${label} gửi sai trạng thái`)
    await r.unmount()
  }
  const m = await render(gomItem({ ...EV, phia: "model-gop-luat-tach" }))
  assert.ok(m.text().includes("Model gộp, luật tách"))
  await m.unmount()
})

test("E12 thẻ thiếu chữ: cảnh báo, không nút; thẻ đã quyết hiện nhãn đáp án", async () => {
  const r = await render(gomItem({ ...EV, b: { ...EV.b, chu: "" } }))
  assert.ok(r.html().includes("data-review-gom-thieu"))
  assert.equal([...document.querySelectorAll("button")].filter((x) => ["Cùng căn", "Khác căn", "Không biết"].includes(x.textContent?.trim() ?? "")).length, 0)
  await r.unmount()
  for (const [st, nhan] of [["approved", "Cùng căn"], ["rejected", "Khác căn"], ["deferred", "Không biết"]]) {
    const d = await render(gomItem(EV, st, { decision_note: "đã xem" }))
    assert.ok(d.html().includes("data-review-done") && d.text().includes(nhan), `thẻ ${st} thiếu nhãn «${nhan}»`)
    await d.unmount()
  }
})

test("E12 chiều đỏ: chữ chưa che SĐT thì phép dò SĐT bắt được", async () => {
  const r = await render(gomItem({ ...EV, a: ban("căn A1 gọi 0912345678") }))
  assert.ok(SDT.test(r.text()), "phép dò SĐT không phân biệt được thẻ chưa che")
  await r.unmount()
})

test("E12 thẻ data_quality khác mã vẫn là «chưa có giao diện»", async () => {
  const r = await render(gomItem(EV, "pending", { item_id: "dq:khac" }))
  assert.match(r.text(), /chưa có giao diện duyệt/)
  await r.unmount()
})

// ---------- E8: route decide trên DB thử ----------
const BANG = ["sale_offer_records", "stg_zalo_posts", "silver_labels", "properties", "property_candidates", "enrichment_proposals"]

const TEP_TIEM = join(import.meta.dirname, `.gt4-tiem-${process.pid}.ts`)
const CHEN_NHAN = "INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, run_id) VALUES ('S03', 'gt4-x', 'h', 'm', 'v', 'offer', true,"
const yeuCau = (id: number, cookie: string, status: string) => new Request(`http://localhost:3460/api/v1/ops/review/${id}/decide`, {
  method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ status, reason: "gt4 thử" }),
})
/** Một dòng ở mỗi bảng được băm (cụm dùng một lần nên không dọn). */
async function napDong(c: pg.Client) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt4_s', 'hanoi', 'zalo-agent', '{}') ON CONFLICT DO NOTHING`)
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, posted_at, text) VALUES ('gt4-a0', 'gt4_s', 'n', now(), 'chữ')`)
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, n_reposts, post_ids, source) VALUES ('offer_gt4_o1', 'rent_lt', now(), now(), 1, '{gt4-a0}', 'S03')`)
  await c.query(CHEN_NHAN.replace("'gt4-x'", "'gt4-a0'") + " 'gt4-nen')")
  for (const b of ["properties", "property_candidates", "enrichment_proposals"]) await napMotDong(c, b)
}
/** Chèn một dòng tối thiểu: chỉ cột NOT NULL không mặc định, giá trị theo kiểu; khoá ngoại và CHECK tắt trong phiên chèn. */
async function napMotDong(c: pg.Client, bang: string) {
  const { rows } = await c.query(
    `SELECT column_name AS cot, data_type AS kieu FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = $1 AND is_nullable = 'NO' AND column_default IS NULL AND is_identity = 'NO'`, [bang])
  const mau = (k: string) => k === "ARRAY" ? "'{}'" : k.startsWith("json") ? "'{}'" : k.startsWith("timestamp") || k === "date" ? "now()" : k === "boolean" ? "false" : /int|numeric|double|real/.test(k) ? "1" : "'gt4'"
  const { rows: ck } = await c.query(`SELECT conname FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('c', 'f')`, [bang])
  for (const x of ck) await c.query(`ALTER TABLE ${bang} DROP CONSTRAINT "${x.conname}"`)
  await c.query(rows.length ? `INSERT INTO ${bang} (${rows.map((r) => `"${r.cot}"`).join(", ")}) VALUES (${rows.map((r) => mau(r.kieu)).join(", ")})` : `INSERT INTO ${bang} DEFAULT VALUES`)
}

test("E8 quyết thẻ gom: ba trạng thái chỉ đổi thẻ và audit, không bảng dữ liệu nào đổi", cumRieng, async () => {
  const { taoNguoi } = await import("./helpers/phien-thu")
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  const bam = async (b: string) => (await c.query(`SELECT md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM ${b} x`)).rows[0].h as string
  const ids: number[] = []
  try {
    const { cookie } = await taoNguoi(c, "ops")
    // Mỗi bảng phải có dòng, nếu không câu UPDATE, DELETE của route không đổi băm.
    await napDong(c)
    for (const b of BANG) assert.ok(Number((await c.query(`SELECT count(*)::int n FROM ${b}`)).rows[0].n) > 0, `bảng ${b} rỗng — phép băm không thấy UPDATE, DELETE`)
    const mod = await import("../src/app/api/v1/ops/review/[id]/decide/route")
    const truoc = Object.fromEntries(await Promise.all(BANG.map(async (b) => [b, await bam(b)])))
    for (const [i, [, status]] of NUT.entries()) {
      const { rows: [r] } = await c.query(
        `INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('data_quality', $1, 'gt4', $2) RETURNING id`,
        [`gom:2001-W10:gt4-a${i}|gt4-b${i}`, JSON.stringify(EV)])
      ids.push(Number(r.id))
      const res = await mod.POST(new Request(`http://localhost:3460/api/v1/ops/review/${r.id}/decide`, {
        method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ status, reason: "gt4 thử" }),
      }), { params: Promise.resolve({ id: String(r.id) }) })
      assert.equal(res.status, 200, `${status}: ${await res.text()}`)
      const { rows: [t] } = await c.query(`SELECT status FROM review_queue WHERE id = $1`, [r.id])
      assert.equal(t.status, status)
      const { rows: [a] } = await c.query(`SELECT count(*)::int n FROM ops_audit WHERE action = 'review.decide' AND (detail ->> 'reviewId') = $1`, [String(r.id)])
      assert.ok(a.n >= 1, `${status}: thiếu dòng audit`)
    }
    for (const b of BANG) assert.equal(await bam(b), truoc[b], `BANG BI GHI ${b}`)
    // Chiều đỏ cùng fixture: bản sao route tiêm một INSERT silver_labels khi approved → phép băm bắt được.
    const goc = readFileSync(join(import.meta.dirname, "../src/app/api/v1/ops/review/[id]/decide/route.ts"), "utf8")
    const tiem = goc.replace('    await client.query("BEGIN");', `    await client.query("BEGIN");\n    if (status === "approved") await client.query("${CHEN_NHAN} 'gt4-tiem')");`)
    assert.notEqual(tiem, goc, "khuôn tiêm không khớp route")
    writeFileSync(TEP_TIEM, tiem)
    const modTiem = (await import(TEP_TIEM)) as typeof mod
    const { rows: [rt] } = await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('data_quality', 'gom:2001-W10:gt4-t|gt4-u', 'gt4', $1) RETURNING id`, [JSON.stringify(EV)])
    ids.push(Number(rt.id))
    assert.equal((await modTiem.POST(yeuCau(rt.id, cookie, "approved"), { params: Promise.resolve({ id: String(rt.id) }) })).status, 200)
    assert.notEqual(await bam("silver_labels"), truoc.silver_labels, "BANG BI GHI silver_labels không bị phép băm bắt")
    // Thẻ entity_match vẫn đòi chạm đúng một ứng viên.
    const { rows: [em] } = await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('entity_match', 'pair:900000001|900000002', 'gt4', '{}') RETURNING id`)
    ids.push(Number(em.id))
    const rEm = await mod.POST(yeuCau(em.id, cookie, "approved"), { params: Promise.resolve({ id: String(em.id) }) })
    assert.equal(rEm.status, 422)
    assert.equal((await c.query(`SELECT status FROM review_queue WHERE id = $1`, [em.id])).rows[0].status, "pending")
  } finally {
    rmSync(TEP_TIEM, { force: true })
    if (ids.length) await c.query(`DELETE FROM review_queue WHERE id = ANY($1)`, [ids]).catch(() => {})
    await c.end()
  }
})

test("E8 nhãn và nút giữ khớp tệp thành phần (đọc nguyên văn chữ nút)", () => {
  const s = readFileSync(join(import.meta.dirname, "../src/components/ops/review-card-gom.tsx"), "utf8")
  for (const [label] of NUT) assert.ok(s.includes(label))
})
