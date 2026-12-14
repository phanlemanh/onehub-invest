// khach-api-ops.test.tsx — hồ sơ _acceptance/ops-khach-api (PB16), ca «PB16-AC-n». Chạy trên cụm PostGIS dùng một lần dựng từ
// migration (có 141; db/db-thu.sh --chay-trong) — bốn bảng khách, users, sessions, ops_audit ở public. Route gọi bằng Request
// thật (Cookie phiên hoặc Bearer). Khoá đối chiếu bằng khuôn và hàm tra khoá thật của data-api (PB14). Mọi lỗi của một ca gom
// rồi báo một lần (probe pha.mjs đếm thông điệp ghim).
import { after, before, test } from "node:test"
/* eslint-disable @typescript-eslint/no-explicit-any -- dòng pg, thân JSON và props phần tử React trả về chưa định kiểu trong ca thử */
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import pg from "pg"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

import { taoNguoi } from "./helpers/phien-thu"
import { moTrang } from "./helpers/trang-that"

const DB = process.env.DATABASE_URL ?? ""
// CI không có DB thử: cả tệp bỏ qua có lý do (mẫu chung của app/tests). Có DATABASE_URL mà không phải DB thử thì vẫn từ chối.
const SKIP = DB === "" ? "cần DATABASE_URL trỏ DB thử" : false
if (!SKIP && !/oneinvest_suite_/.test(DB)) throw new Error(`PB16 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${DB.split("/").pop()}»)`)
const TOKEN = "pb16-thu-token"
process.env.OPS_API_TOKEN = TOKEN
delete process.env.VERCEL

// Nạp sau khi đặt env (gói app chạy CJS: không await ở mức đầu tệp — nạp trong before()).
let POST: (typeof import("../src/app/api/v1/ops/api-clients/route"))["POST"]
let getSourceGroups: (typeof import("../src/app/api/v1/ops/source-groups/route"))["GET"]
let kh: typeof import("../src/lib/khach-api")
let OpsLayout: (typeof import("../src/app/ops/layout"))["default"]
let ApiClientsPage: (typeof import("../src/app/ops/api-clients/page"))["default"]
let pool: (typeof import("../src/lib/db"))["pool"]
let appKhoa: typeof import("../src/lib/khoa-khach")
// Mã data-api nạp lúc chạy bằng đường dẫn chuỗi, kiểu khai tay: tsc của app (cả bản build Vercel, không có node_modules của
// data-api) không đi vào data-api/src (khuôn ngoai(...) của gia-tot-du-an-doc.test.tsx).
const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href)
type DaKhoa = { KHUON_KHOA: RegExp; KHUON_KHOA_THAT: RegExp; bamKhoa: (k: string) => string; tienToKhoa: (k: string) => string }
type DaAuth = { traKhoa: (db: unknown, keyHash: string) => Promise<{ layers: string[] } | null> }
let daKhoa: DaKhoa
let daAuth: DaAuth
let ApiClientsContent: (typeof import("../src/components/ops/api-clients/api-clients-content"))["ApiClientsContent"]
let ApiClientsView: (typeof import("../src/components/ops/api-clients/api-clients-view"))["ApiClientsView"]
let AppRouterContext: (typeof import("next/dist/shared/lib/app-router-context.shared-runtime"))["AppRouterContext"]

const c = new pg.Client({ connectionString: DB })
type Nguoi = { id: string; email: string; cookie: string; role: string }
const N: Record<string, Nguoi> = {}
const gom: string[] = []
for (const ten of ["log", "info", "warn", "error", "debug"] as const) {
  const goc = console[ten].bind(console)
  console[ten] = (...a: unknown[]) => {
    gom.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "))
    goc(...a)
  }
}

before(async () => {
  if (SKIP) return
  ;({ POST } = await import("../src/app/api/v1/ops/api-clients/route"))
  ;({ GET: getSourceGroups } = await import("../src/app/api/v1/ops/source-groups/route"))
  kh = await import("../src/lib/khach-api")
  ;({ default: OpsLayout } = await import("../src/app/ops/layout"))
  ;({ default: ApiClientsPage } = await import("../src/app/ops/api-clients/page"))
  ;({ pool } = await import("../src/lib/db"))
  appKhoa = await import("../src/lib/khoa-khach")
  daKhoa = (await ngoai("../../data-api/src/lib/khoa-khach.ts")) as DaKhoa
  daAuth = (await ngoai("../../data-api/src/middleware/auth.ts")) as DaAuth
  ;({ ApiClientsContent } = await import("../src/components/ops/api-clients/api-clients-content"))
  ;({ ApiClientsView } = await import("../src/components/ops/api-clients/api-clients-view"))
  ;({ AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime"))
  await c.connect()
  for (const vai of ["viewer", "ops", "admin", "owner"]) N[vai] = { ...(await taoNguoi(c, vai)), role: vai }
})
after(async () => {
  if (SKIP) return
  await c.end()
  await pool.end()
})

// Suite chung của app chạy trên bản chép DB chung, nơi 141 chưa áp (141 tạo role cấp cụm nên không nạp vào cụm chung). Ở đó, và CHỈ
// ở đó, bảy ca nhường cho eval E1–E7 (executors.test.pb16, cụm dùng một lần có 141). Chạy ngoài suite chung mà thiếu bảng thì đỏ.
const ca = (ten: string, fn: () => Promise<void>) =>
  test(ten, { skip: SKIP }, async (t) => {
    if (process.env.ONEHUB_SUITE_CHUNG === "1") {
      const r = await c.query("SELECT to_regclass('public.api_clients') IS NOT NULL AS co")
      if (!r.rows[0].co) return t.skip("chưa có 141 ở DB này — chạy riêng qua executor pb16")
    }
    await fn()
  })

async function goi(body: Record<string, unknown>, auth?: { cookie?: string; bearer?: string }) {
  const headers: Record<string, string> = { "content-type": "application/json" }
  if (auth?.cookie) headers.cookie = auth.cookie
  if (auth?.bearer) headers.authorization = `Bearer ${auth.bearer}`
  const r = await POST(new Request("http://x/api/v1/ops/api-clients", { method: "POST", headers, body: JSON.stringify(body) }))
  const text = await r.text()
  let json: Record<string, any> = {}
  try {
    json = JSON.parse(text)
  } catch {
    json = {}
  }
  return { status: r.status, json, text }
}
const owner = () => ({ cookie: N.owner.cookie })
const user = (vai: string) => ({ id: N[vai].id, email: N[vai].email, plan: "free" as const, role: vai as any })
const q1 = async (sql: string, p: unknown[] = []) => (await c.query(sql, p)).rows
const demAudit = async (action?: string) => Number((await q1(`SELECT count(*)::int n FROM ops_audit ${action ? "WHERE action = $1" : ""}`, action ? [action] : []))[0].n)
const demBang = async () => (await q1(`SELECT (SELECT count(*) FROM api_clients) + (SELECT count(*) FROM api_agreements) + (SELECT count(*) FROM api_keys) + (SELECT count(*) FROM api_keys WHERE revoked_at IS NOT NULL) + (SELECT count(*) FROM api_clients WHERE status='disabled') AS n`))[0].n
async function taoKhach(kind = "internal") {
  const r = await goi({ action: "create", orgName: `PB16 ${randomUUID().slice(0, 6)}`, kind }, owner())
  assert.equal(r.status, 200, `PB16 tạo khách sai: ${r.text}`)
  return r.json as { clientId: string; keyId: string; key: string; prefix: string }
}
const dsKhach = async () => (await kh.docKhachApi())!
const traKhoa = (khoa: string) => daAuth.traKhoa(pool, daKhoa.bamKhoa(khoa))

ca("PB16-AC-1 tạo khách nội bộ đầu tiên, ô đếm, mặc định, đầu vào sai", async () => {
  const loi: string[] = []
  const el0 = (await ApiClientsContent({ user: user("owner") })) as React.ReactElement<any>
  if (el0.props.mode !== "co" || el0.props.ds.dangHoatDong !== 0) loi.push(`PB16 tạo khách sai: ô đếm trước = ${el0.props.ds?.dangHoatDong}`)
  const k = await taoKhach("internal")
  // PB36: khoá thật cấp từ Ops khớp ^vnre_live_[A-Za-z0-9_-]{43}$ của CẢ hai bản (app, data-api).
  if (!appKhoa.KHUON_KHOA.test(k.key) || !daKhoa.KHUON_KHOA_THAT.test(k.key) || !/^vnre_live_[A-Za-z0-9_-]{43}$/.test(k.key)) loi.push("PB16 tạo khách sai: khuôn khoá")
  const el1 = (await ApiClientsContent({ user: user("owner") })) as React.ReactElement<any>
  if (el1.props.ds.dangHoatDong !== 1) loi.push(`PB16 tạo khách sai: ô đếm sau = ${el1.props.ds.dangHoatDong}`)
  const [cl] = await q1("SELECT kind FROM api_clients WHERE id = $1", [k.clientId])
  const [ag] = await q1("SELECT layers, daily_call_quota, daily_contact_quota FROM api_agreements WHERE client_id = $1", [k.clientId])
  const [ke] = await q1("SELECT key_hash, key_prefix FROM api_keys WHERE id = $1", [k.keyId])
  if (cl?.kind !== "internal") loi.push("PB16 tạo khách sai: kind")
  if (JSON.stringify(ag?.layers) !== '["L0","L1","L2","L3"]' || ag?.daily_call_quota !== 50000 || ag?.daily_contact_quota !== 20000) loi.push("PB16 tạo khách sai: thoả thuận mặc định nội bộ")
  if (ke?.key_hash !== daKhoa.bamKhoa(k.key) || ke?.key_prefix !== daKhoa.tienToKhoa(k.key)) loi.push("PB16 tạo khách sai: băm khác data-api")
  // Khuôn app ↔ data-api là một: 100 khoá sinh ở app, băm và tiền tố hai bên bằng nhau.
  for (let i = 0; i < 100; i += 1) {
    const x = appKhoa.taoKhoa()
    if (!daKhoa.KHUON_KHOA_THAT.test(x) || appKhoa.bamKhoa(x) !== daKhoa.bamKhoa(x) || appKhoa.tienToKhoa(x) !== daKhoa.tienToKhoa(x)) loi.push("PB16 tạo khách sai: khuôn app lệch data-api")
  }
  const p = await taoKhach("partner")
  const [agp] = await q1("SELECT daily_call_quota, daily_contact_quota FROM api_agreements WHERE client_id = $1", [p.clientId])
  if (agp?.daily_call_quota !== 5000 || agp?.daily_contact_quota !== 2000) loi.push("PB16 tạo khách sai: thoả thuận mặc định đối tác")
  // Ô đếm: khách chỉ có khoá quá hạn, khách thu hồi hết khoá → không đếm; đối chứng: hai khách trên vẫn đếm.
  const qh = await taoKhach()
  await q1("UPDATE api_keys SET expires_at = now() - interval '1 minute' WHERE id = $1", [qh.keyId])
  const th = await taoKhach()
  await goi({ action: "revoke_key", clientId: th.clientId, keyId: th.keyId }, owner())
  const ds = await dsKhach()
  if (ds.khach.find((x) => x.id === qh.clientId)?.dangHoatDong) loi.push("PB16 ô đếm sai: khoá quá hạn vẫn đếm")
  if (ds.khach.find((x) => x.id === th.clientId)?.dangHoatDong) loi.push("PB16 ô đếm sai: thu hồi hết vẫn đếm")
  if (ds.dangHoatDong !== 2) loi.push(`PB16 ô đếm sai: tổng ${ds.dangHoatDong} (mong 2)`)
  // Đầu vào sai: 400 có mã, DB và audit không đổi.
  for (const [ten, body, ma] of [["ten-rong", { orgName: "  ", kind: "internal" }, "ORG_NAME_INVALID"], ["kind-la", { orgName: "X", kind: "x" }, "KIND_INVALID"]] as const) {
    const a0 = await demAudit()
    const b0 = await demBang()
    const r = await goi({ action: "create", ...body }, owner())
    if (r.status !== 400 || r.json.error !== ma || (await demAudit()) !== a0 || (await demBang()) !== b0) loi.push(`PB16 tạo khách sai: ${ten} ${r.status} ${r.json.error}`)
  }
  assert.equal(loi.length, 0, loi.join(" | "))
})

ca("PB16-AC-2 khoá hiện một lần, audit bảy hành động", async () => {
  const loi: string[] = []
  const truoc: Record<string, number> = {}
  for (const a of Object.values(kh.HANH_DONG)) truoc[a] = await demAudit(a)
  const tao = await goi({ action: "create", orgName: "PB16 AC-2", kind: "partner" }, owner())
  const cap = await goi({ action: "issue_key", clientId: tao.json.clientId }, owner())
  const xoay = await goi({ action: "rotate_key", clientId: tao.json.clientId, keyId: cap.json.keyId }, owner())
  await goi({ action: "revoke_key", clientId: tao.json.clientId, keyId: tao.json.keyId }, { cookie: N.admin.cookie })
  await goi({ action: "agreement", clientId: tao.json.clientId, layers: ["L0"], dailyCallQuota: 10, dailyContactQuota: 0 }, owner())
  await goi({ action: "disable", clientId: tao.json.clientId }, { cookie: N.admin.cookie })
  await goi({ action: "enable", clientId: tao.json.clientId }, owner())
  for (const a of Object.values(kh.HANH_DONG)) {
    const n = (await demAudit(a)) - truoc[a]
    if (n !== 1) loi.push(`PB16 audit sai: ${a} ${n}`)
  }
  for (const [a, ma, tt] of [["api_client.revoke_key", tao.json.keyId, tao.json.prefix], ["api_client.rotate_key", xoay.json.keyId, xoay.json.prefix]] as const) {
    const [d] = await q1("SELECT detail FROM ops_audit WHERE action = $1 ORDER BY id DESC LIMIT 1", [a])
    if (!ma || d?.detail?.keyId !== ma || d?.detail?.prefix !== tt) loi.push(`PB16 audit sai: ${a} thiếu mã khoá hay tiền tố`)
  }
  const ds = await dsKhach()
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={{ refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} } as never}>
      <ApiClientsView mode="co" ds={ds} quyen={{ capKhoa: true, thuHoi: true }} />
    </AppRouterContext.Provider>,
  )
  const audit = JSON.stringify(await q1("SELECT * FROM ops_audit"))
  const dsJson = JSON.stringify(ds)
  for (const [ten, r] of [["create", tao], ["issue_key", cap], ["rotate_key", xoay]] as const) {
    const khoa = r.json.key as string
    if (!khoa) {
      loi.push(`PB16 lộ khoá: ${ten} không trả khoá`)
      continue
    }
    if (r.text.split(khoa).length - 1 !== 1) loi.push(`PB16 lộ khoá: thân ${ten}`)
    for (const [noi, s] of [["html", html], ["ops_audit", audit], ["đường đọc", dsJson], ["console", gom.join("\n")]] as const) if (s.includes(khoa)) loi.push(`PB16 lộ khoá: ${noi}`)
  }
  if (dsJson.includes("key_hash") || /[0-9a-f]{64}/.test(html)) loi.push("PB16 lộ khoá: key_hash trên trang")
  // Đối chứng dương: trang có khách vừa tạo (bảng), và đường đọc của trang mang tiền tố khoá (Sheet hiện tiền tố khi mở).
  if (!html.includes("PB16 AC-2")) loi.push("PB16 lộ khoá: trang không có khách vừa tạo (đối chứng)")
  if (!dsJson.includes(tao.json.prefix)) loi.push("PB16 lộ khoá: đường đọc không có tiền tố (đối chứng)")
  assert.equal(loi.length, 0, [...new Set(loi)].join(" | "))
})

ca("PB16-AC-3 vai × hành động 5 × 8", async () => {
  const loi: string[] = []
  // Bảng viết tay theo design §2.1: vai tối thiểu của từng hành động.
  const TOI_THIEU: Record<string, string> = { read: "admin", revoke_key: "admin", disable: "admin", create: "owner", issue_key: "owner", rotate_key: "owner", agreement: "owner", enable: "owner" }
  const BAC: Record<string, number> = { "": 0, viewer: 1, ops: 2, admin: 3, owner: 4 }
  let soO = 0
  for (const vai of ["", "viewer", "ops", "admin", "owner"]) {
    for (const hd of Object.keys(TOI_THIEU)) {
      soO += 1
      const duoc = BAC[vai] >= BAC[TOI_THIEU[hd]]
      if (hd === "read") {
        // Layout rồi trang thật, phiên thật: không phiên → sang đăng nhập; viewer, ops qua layout nhưng trang 404; admin, owner 200.
        const r = await moTrang("/ops/api-clients", vai ? N[vai].cookie : undefined, [async () => OpsLayout({ children: null }), async () => ApiClientsPage()])
        const mong = duoc ? 200 : vai ? 404 : "đăng nhập"
        if (r !== mong) loi.push(`PB16 quyền sai: ${vai || "khong-dang-nhap"} read ${r}`)
        continue
      }
      const k = await taoKhach()
      if (hd === "enable") await q1("UPDATE api_clients SET status = 'disabled' WHERE id = $1", [k.clientId])
      const body: Record<string, unknown> = { action: hd, clientId: k.clientId, keyId: k.keyId, orgName: "PB16 AC-3", kind: "internal", layers: ["L0"], dailyCallQuota: 5, dailyContactQuota: 0 }
      const a0 = await demAudit()
      const b0 = await demBang()
      const r = await goi(body, vai ? { cookie: N[vai].cookie } : undefined)
      const mong = duoc ? 200 : vai ? 403 : 401
      if (r.status !== mong) loi.push(`PB16 quyền sai: ${vai || "khong-dang-nhap"} ${hd} ${r.status}`)
      if (!duoc && ((await demAudit()) !== a0 || (await demBang()) !== b0)) loi.push(`PB16 quyền sai: ${vai || "khong-dang-nhap"} ${hd} ghi DB khi bị từ chối`)
    }
  }
  assert.equal(soO, 40)
  // Bearer chung: đối chứng dương trên route Ops khai bearer (ops.read), rồi bảy hành động ghi bị từ chối.
  const sg = await getSourceGroups(new Request("http://x/api/v1/ops/source-groups", { headers: { authorization: `Bearer ${TOKEN}` } }))
  if (sg.status < 200 || sg.status >= 300) loi.push(`PB16 quyền sai: đối chứng bearer source-groups ${sg.status}`)
  const k = await taoKhach()
  for (const hd of Object.keys(TOI_THIEU).filter((x) => x !== "read")) {
    const r = await goi({ action: hd, clientId: k.clientId, keyId: k.keyId, orgName: "B", kind: "internal", layers: ["L0"], dailyCallQuota: 5, dailyContactQuota: 0 }, { bearer: TOKEN })
    if (r.status !== 401 && r.status !== 403) loi.push(`PB16 quyền sai: bearer ${hd} ${r.status}`)
  }
  assert.equal(loi.length, 0, loi.join(" | "))
})

ca("PB16-AC-4 thu hồi, xoay, khoá của khách khác", async () => {
  const loi: string[] = []
  const a = await taoKhach()
  const r1 = await goi({ action: "revoke_key", clientId: a.clientId, keyId: a.keyId }, { cookie: N.admin.cookie })
  const [kr] = await q1("SELECT revoked_at, revoked_by FROM api_keys WHERE id = $1", [a.keyId])
  if (r1.status !== 200 || !kr.revoked_at || kr.revoked_by !== N.admin.email) loi.push("PB16 thu hồi sai: cột thu hồi")
  if ((await traKhoa(a.key)) !== null) loi.push("PB16 thu hồi sai: data-api vẫn nhận khoá")
  const b = await taoKhach()
  const t0 = Date.now()
  const x = await goi({ action: "rotate_key", clientId: b.clientId, keyId: b.keyId }, owner())
  const [cu] = await q1("SELECT expires_at, revoked_at FROM api_keys WHERE id = $1", [b.keyId])
  const lech = new Date(cu.expires_at).getTime() - (t0 + 24 * 3600_000)
  if (x.status !== 200 || !x.json.key || Math.abs(lech) > 60_000 || cu.revoked_at) loi.push(`PB16 xoay sai: hạn khoá cũ lệch ${lech} ms`)
  if ((await traKhoa(b.key)) === null) loi.push("PB16 xoay sai: khoá cũ hết tác dụng ngay (Hỏi-1: ân hạn)")
  if ((await traKhoa(x.json.key)) === null) loi.push("PB16 xoay sai: khoá mới không dùng được")
  // Một giao dịch: cấy lỗi ở câu đặt hạn khoá cũ → khoá mới không được ghi.
  const d = await taoKhach()
  await c.query(`CREATE OR REPLACE FUNCTION pb16_chan() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'pb16 cấy lỗi'; END $$`)
  await c.query(`CREATE TRIGGER pb16_chan BEFORE UPDATE ON api_keys FOR EACH ROW WHEN (OLD.id = '${d.keyId}') EXECUTE FUNCTION pb16_chan()`)
  try {
    const n0 = (await q1("SELECT count(*)::int n FROM api_keys WHERE client_id = $1", [d.clientId]))[0].n
    const a0 = await demAudit("api_client.rotate_key")
    const r = await goi({ action: "rotate_key", clientId: d.clientId, keyId: d.keyId }, owner())
    const n1 = (await q1("SELECT count(*)::int n FROM api_keys WHERE client_id = $1", [d.clientId]))[0].n
    const [hc] = await q1("SELECT expires_at FROM api_keys WHERE id = $1", [d.keyId])
    if (r.status !== 500 || n1 !== n0 || hc.expires_at !== null || (await demAudit("api_client.rotate_key")) !== a0)
      loi.push(`PB16 xoay sai: hai giao dịch (${r.status}, khoá ${n0}→${n1}, hạn khoá cũ ${hc.expires_at === null ? "chưa đặt" : "đã đặt"})`)
  } finally {
    await c.query("DROP TRIGGER IF EXISTS pb16_chan ON api_keys")
  }
  // Khoá của khách khác.
  const e = await taoKhach()
  const f = await taoKhach()
  const r2 = await goi({ action: "revoke_key", clientId: e.clientId, keyId: f.keyId }, owner())
  const [kf] = await q1("SELECT revoked_at FROM api_keys WHERE id = $1", [f.keyId])
  if (r2.status !== 404 || r2.json.error !== "KEY_NOT_FOUND" || kf.revoked_at) loi.push(`PB16 thu hồi sai: khoá của khách khác ${r2.status}`)
  assert.equal(loi.length, 0, loi.join(" | "))
})

ca("PB16-AC-5 sửa thoả thuận và đầu vào sai", async () => {
  const loi: string[] = []
  const k = await taoKhach()
  const r = await goi({ action: "agreement", clientId: k.clientId, layers: ["L1", "L0"], dailyCallQuota: 1000, dailyContactQuota: 0 }, owner())
  const ag = await q1("SELECT layers, daily_call_quota, daily_contact_quota, valid_to FROM api_agreements WHERE client_id = $1 ORDER BY valid_from", [k.clientId])
  if (r.status !== 200 || ag.length !== 2 || !ag[0].valid_to || ag[1].valid_to !== null) loi.push("PB16 thoả thuận sai: dòng cũ, dòng mới")
  if (JSON.stringify(ag[1]?.layers) !== '["L0","L1"]' || ag[1]?.daily_call_quota !== 1000 || ag[1]?.daily_contact_quota !== 0) loi.push("PB16 thoả thuận sai: giá trị mới")
  const t = await traKhoa(k.key)
  if (JSON.stringify(t?.layers) !== '["L0","L1"]') loi.push("PB16 thoả thuận sai: data-api đọc lớp cũ")
  const [au] = await q1("SELECT detail FROM ops_audit WHERE action = 'api_client.agreement' ORDER BY id DESC LIMIT 1")
  if (!au?.detail?.truoc || JSON.stringify(au.detail.sau?.layers) !== '["L0","L1"]') loi.push("PB16 thoả thuận sai: audit trước/sau")
  for (const [ten, body, ma, st] of [
    ["lop-rong", { layers: [] }, "LAYERS_EMPTY", 400],
    ["lop-L4", { layers: ["L4"] }, "LAYERS_UNKNOWN", 400],
    ["han-muc-0", { dailyCallQuota: 0 }, "CALL_QUOTA_INVALID", 400],
    ["khach-khong-co", { clientId: randomUUID() }, "CLIENT_NOT_FOUND", 404],
    ["ma-khach-sai-khuon", { clientId: "-".repeat(36) }, "CLIENT_NOT_FOUND", 404],
    ["han-muc-qua-lon", { dailyCallQuota: 3_000_000_000 }, "CALL_QUOTA_INVALID", 400],
    ["lien-he-qua-lon", { dailyContactQuota: 3_000_000_000 }, "CONTACT_QUOTA_INVALID", 400],
  ] as const) {
    const a0 = await demAudit()
    const b0 = await demBang()
    const x = await goi({ action: "agreement", clientId: k.clientId, layers: ["L0"], dailyCallQuota: 5, dailyContactQuota: 0, ...(body as Record<string, unknown>) }, owner())
    if (x.status !== st || x.json.error !== ma || (await demAudit()) !== a0 || (await demBang()) !== b0) loi.push(`PB16 thoả thuận sai: ${ten} ${x.status} ${x.json.error}`)
  }
  // Hai tab cùng lưu: mọi lượt 200, đúng một thoả thuận đang hiệu lực.
  const cungLuc = await Promise.all([11, 12, 13, 14, 15].map((n) => goi({ action: "agreement", clientId: k.clientId, layers: ["L0"], dailyCallQuota: n, dailyContactQuota: 0 }, owner())))
  const [song] = await q1("SELECT count(*)::int n FROM api_agreements WHERE client_id = $1 AND valid_to IS NULL", [k.clientId])
  if (cungLuc.some((x) => x.status !== 200) || song.n !== 1) loi.push(`PB16 thoả thuận sai: cùng lúc ${cungLuc.map((x) => x.status).join(",")} hiệu lực ${song.n}`)
  assert.equal(loi.length, 0, loi.join(" | "))
})

ca("PB16-AC-6 lượt dùng hôm nay, tắt và bật khách", async () => {
  const loi: string[] = []
  const k = await taoKhach()
  const k2 = (await goi({ action: "issue_key", clientId: k.clientId }, owner())).json
  const hn = "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date"
  await q1(`INSERT INTO api_usage_daily (key_id, day, calls, contact_listings) VALUES ($1, ${hn}, 7, 3), ($2, ${hn}, 5, 0), ($1, ${hn} - 1, 100, 9)`, [k.keyId, k2.keyId])
  if (Number((await q1("SELECT count(*)::int n FROM api_usage_daily WHERE key_id = $1", [k.keyId]))[0].n) !== 2) loi.push("PB16 lượt dùng sai: đối chứng dòng hôm qua vắng")
  const row = (await dsKhach()).khach.find((x) => x.id === k.clientId)!
  if (row.callsToday !== 12 || row.dailyCallQuota !== 50000 || row.contactToday !== 3) loi.push(`PB16 lượt dùng sai: ${row.callsToday}/${row.dailyCallQuota} lh ${row.contactToday}`)
  // Giờ đóng băng quanh ranh giới ngày VN: thay now() trong câu của docKhachApi bằng một giờ cố định, nên đỏ hay xanh không tuỳ lúc chạy.
  const bang = await taoKhach()
  await q1("INSERT INTO api_usage_daily (key_id, day, calls) VALUES ($1, '2031-06-15', 7), ($1, '2031-06-16', 5)", [bang.keyId])
  for (const [gio, mong] of [["2031-06-15T16:59:00Z", 7], ["2031-06-15T17:00:00Z", 5], ["2031-06-15T23:59:00Z", 5], ["2031-06-16T00:00:00Z", 5]] as const) {
    let thay = 0
    const db = { query: (sql: string, p?: unknown[]) => c.query(sql.replaceAll("now()", () => ((thay += 1), `'${gio}'::timestamptz`)), p) }
    const r = (await kh.docKhachApi(db as never))!.khach.find((x) => x.id === bang.clientId)!
    if (r.callsToday !== mong) loi.push(`PB16 lượt dùng sai: giờ đóng băng ${gio.slice(11, 16)}Z ${r.callsToday} ≠ ${mong}`)
    if (thay === 0) loi.push("PB16 lượt dùng sai: giờ đóng băng không thay được now() nào")
  }
  const d0 = (await dsKhach()).dangHoatDong
  await goi({ action: "disable", clientId: k.clientId }, { cookie: N.admin.cookie })
  if ((await dsKhach()).dangHoatDong !== d0 - 1) loi.push("PB16 tắt khách sai: ô đếm")
  if ((await traKhoa(k.key)) !== null || (await traKhoa(k2.key)) !== null) loi.push("PB16 tắt khách sai: data-api vẫn nhận khoá")
  await goi({ action: "enable", clientId: k.clientId }, owner())
  if ((await dsKhach()).dangHoatDong !== d0) loi.push("PB16 tắt khách sai: bật lại không đếm")
  assert.equal(loi.length, 0, loi.join(" | "))
})

ca("PB16-AC-7 kho chưa dựng", async () => {
  const loi: string[] = []
  await c.query("ALTER TABLE api_clients RENAME TO api_clients_pb16_tam")
  try {
    const el = (await ApiClientsContent({ user: user("owner") })) as React.ReactElement<any>
    if (el.props.mode !== "chua-dung") loi.push("PB16 kho chưa dựng sai: trang không báo")
    const html = renderToStaticMarkup(
      <AppRouterContext.Provider value={{ refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} } as never}>
        <ApiClientsView mode="chua-dung" />
      </AppRouterContext.Provider>,
    )
    if (!html.includes("Kho khách API chưa dựng ở đây") || html.includes("Thêm khách")) loi.push("PB16 kho chưa dựng sai: chữ hay nút")
    const a0 = await demAudit()
    const r = await goi({ action: "create", orgName: "X", kind: "internal" }, owner())
    if (r.status !== 503 || r.json.error !== "API_CLIENTS_NOT_SET_UP" || (await demAudit()) !== a0) loi.push(`PB16 kho chưa dựng sai: route ${r.status}`)
  } finally {
    await c.query("ALTER TABLE api_clients_pb16_tam RENAME TO api_clients")
  }
  assert.equal(loi.length, 0, loi.join(" | "))
})
