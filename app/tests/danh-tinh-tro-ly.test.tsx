// NB6 danh-tinh-rieng-tro-ly-gan-nhan, ca «NB6-AC-1» tới «NB6-AC-8» (E1–E8): trợ lý nộp nhãn bằng một khoá riêng, chỉ mở cửa nộp lô, thu hồi được.
// Chạy qua `bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-n`. DB trắng dựng từ db/migrations, route thật, khoá do lệnh cấp thật cấp. Tên và
// số là bịa; kỳ vọng viết tay; bản sao mã sửa đúng một chỗ phải làm chính phép so của ca đỏ. Danh sách ô nấc 2 giao đi là rỗng nên lô nộp được đi qua bản sao.
import assert from "node:assert/strict"
import { AsyncLocalStorage } from "node:async_hooks"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, test } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"

import { API_SURFACE, type ApiMethod, type ApiSurfaceEntry } from "../src/lib/api-surface"
import { luotRutGon, type RawLabels } from "../src/lib/labels-normalize"
import { taoNguoi } from "./helpers/phien-thu"

const APP = path.join(import.meta.dirname, "..")
const GOC = path.join(APP, "..")
const LB = "src/lib/labels-batches.ts", KY = "src/lib/autonomy-levels.ts", TM = "src/lib/token-may.ts", OA = "src/lib/ops-access.ts"
const CUA_NOP = "v1/ops/labels/batches", NOP = `src/app/api/${CUA_NOP}/route.ts`, LENH = "scripts/nop-lo-nhan.ts", CAP = "scripts/cap-token-may.mjs"
const TEN = "tro-ly-gan-nhan", PHAM_VI = "labels:submit", LAT = "hai-khu-truc", MODEL = "nha-thu/mau-9.5", PB = "nop-v1"
const KHOA_RE = /om_[0-9a-f]{64}/

// ---- bản chép có đột biến ----
const CHEP = path.join(APP, ".next", "cache", `nb6-${process.pid}`)
const TAM = mkdtempSync(path.join(tmpdir(), "nb6-"))
let soBan = 0
const doiChu = (rel: string, src: string, doi: [string, string][]) => doi.reduce((s, [tu, thanh]) => {
  assert.equal(s.split(tu).length, 2, `đột biến phải áp đúng một chỗ ở ${rel}: ${tu}`)
  return s.replace(tu, () => thanh)
}, src)
const ghiBan = (duoi: string, src: string) => {
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, `ban-${++soBan}${duoi}`)
  writeFileSync(f, src)
  return pathToFileURL(f).href
}
/** Chép một tệp của app, đổi các đoạn nêu trong `doi`; import trỏ về tệp thật, trừ tệp có trong `thay` (đường tương đối app → URL bản chép). */
function chep(rel: string, doi: [string, string][] = [], thay: Record<string, string> = {}): string {
  const src = doiChu(rel, readFileSync(path.join(APP, rel), "utf8"), doi).replace(/(from |import\()"([^"]+)"/g, (goc, dau: string, t: string) => {
    if (!t.startsWith(".") && !t.startsWith("@/")) return goc
    const g = t.startsWith("@/") ? path.join(APP, "src", t.slice(2)) : path.join(path.dirname(path.join(APP, rel)), t)
    const f = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((x) => g + x).find((x) => existsSync(x) && statSync(x).isFile())
    assert.ok(f, `không giải được import ${t} ở ${rel}`)
    return `${dau}"${thay[path.relative(APP, f)] ?? pathToFileURL(f).href}"`
  })
  return ghiBan(path.extname(rel), src)
}

// ---- DB, dựng ở ca đầu cần tới ----
type Nguoi = { id: string; email: string; cookie: string }
type Khung = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void> }
type Db = { c: pg.Client; url: string }
type Chinh = Db & { pool: pg.Pool; vai: Record<"viewer" | "ops" | "admin" | "owner", Nguoi> }
let khung: Khung | null = null
let dang: Promise<Chinh> | null = null
/** Một DB trắng nữa trên cùng máy chủ. */
async function dbMoi(): Promise<Db> {
  const thu = (await import(pathToFileURL(path.join(GOC, "pipeline/scripts/db-thu-dbv.mjs")).href)) as { MAY_CHU: string }
  const c = await khung!.dbCa()
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb6-snap', 'vn', 'nb6-thu', '{}')")
  return { c, url: `${thu.MAY_CHU}/${(await c.query("SELECT current_database() AS db")).rows[0].db}` }
}
const db = () => (dang ??= (async () => {
  // Next đặt kho ngữ cảnh này lúc khởi động; ở đây phải có trước khi nạp route đầu tiên.
  Object.assign(globalThis, { AsyncLocalStorage: (globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ?? AsyncLocalStorage })
  khung = (await import(pathToFileURL(path.join(GOC, "pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")).href)) as Khung
  await khung.dungMau()
  const d = await dbMoi()
  // HOME là thư mục tạm có openclaw giả: route tài khoản thu không bao giờ chạm máy thật, kể cả khi ca đỏ.
  mkdirSync(path.join(TAM, ".openclaw/bin"), { recursive: true })
  writeFileSync(path.join(TAM, ".openclaw/openclaw.json"), "{}")
  writeFileSync(path.join(TAM, ".openclaw/bin/openclaw"), `#!/bin/sh\necho "$@" >> "${path.join(TAM, "da-goi-openclaw")}"\nexit 1\n`)
  chmodSync(path.join(TAM, ".openclaw/bin/openclaw"), 0o755)
  Object.assign(process.env, { HOME: TAM, OPENCLAW_QR_DIR: path.join(TAM, "qr"), SNAPSHOTS_DIR: path.join(TAM, "snap"), DATABASE_URL: d.url }) // pool của app đọc lúc import
  delete process.env.VERCEL
  delete process.env.OPS_API_TOKEN
  const pool = (await import("../src/lib/db")).pool as unknown as pg.Pool
  const vai = { viewer: await taoNguoi(d.c, "viewer"), ops: await taoNguoi(d.c, "ops"), admin: await taoNguoi(d.c, "admin"), owner: await taoNguoi(d.c, "owner") }
  return { ...d, pool, vai }
})())
after(async () => {
  rmSync(CHEP, { recursive: true, force: true })
  rmSync(TAM, { recursive: true, force: true })
  if (!dang) return
  await (await dang.catch(() => null))?.pool.end().catch(() => {})
  await khung?.donHet()
})

let soThe = 0
/** Một thẻ mới của lát soát trục, kèm bài gốc. `itemId` đặt tay khi hai DB cần cùng mã thẻ. */
async function the(c: pg.Client, itemId: number | null = null, ref = `nb6-${++soThe}`): Promise<number> {
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at) VALUES ($1, 'nb6-snap', 'Nhóm thử', 'Bán căn 05 toà QA1, 64 m2, giá 3,1 tỷ', now(), now())", [ref])
  const { rows } = await c.query(
    `INSERT INTO eval_label_items (item_id, lat, source_code, ref_id, text_hash, split, seed, stratum) VALUES (coalesce($1, nextval('eval_label_items_item_id_seq')), $2, 'S03', $3, $3, 'test', 'nb6', 'g1') RETURNING item_id`,
    [itemId, LAT, ref])
  return Number(rows[0].item_id)
}
type Lo = { batch_id: string; lat: string; model: string; prompt_version: string; autonomy_level: number; items: { item_id: number; values: RawLabels }[] }
const lo = (batch_id: string, ids: number[]): Lo => ({ batch_id, lat: LAT, model: MODEL, prompt_version: PB, autonomy_level: 2, items: ids.map((item_id) => ({ item_id, values: { building: { value: "QA1" }, stack: { value: "05" } } })) })
const loMoi = async (ma: string, n = 1) => { const { c } = await db(); const ids = []; for (let i = 0; i < n; i++) ids.push(await the(c)); return lo(ma, ids) }

// ---- khoá, cấp và thu hồi bằng lệnh thật ----
type Lenh = (o: { argv: string[]; home: string; env: Record<string, string>; fetchImpl?: typeof fetch; out: { write: (s: string) => void }; err: { write: (s: string) => void } }) => Promise<number>
const chayCap = async (argv: string[], o: { url?: string; home?: string; chay?: Lenh; fetchImpl?: typeof fetch } = {}) => {
  const chay = o.chay ?? ((await import(pathToFileURL(path.join(GOC, CAP)).href)) as { chay: Lenh }).chay
  let out = "", err = ""
  const ma = await chay({ argv, home: o.home ?? TAM, env: { DATABASE_URL: o.url ?? (await db()).url }, fetchImpl: o.fetchImpl, out: { write: (s) => void (out += s) }, err: { write: (s) => void (err += s) } })
  return { ma, out, err }
}
const tepKhoa = (ten: string, home = TAM) => path.join(home, ".oneinvest", `${ten}.token`)
async function capKhoa(ten: string, o: { url?: string; home?: string; scope?: string } = {}): Promise<string> {
  const kq = await chayCap(["--name", ten, "--scope", o.scope ?? PHAM_VI], o)
  assert.equal(kq.ma, 0, kq.err)
  return o.scope ? kq.out.trim() : readFileSync(tepKhoa(ten, o.home), "utf8").trim()
}
const thuHoi = async (ten: string, url?: string) => assert.equal((await chayCap(["--thu-hoi", ten], { url })).ma, 0)

// ---- gọi route như Next gọi: có ngữ cảnh để đọc cookie phiên ----
type Handler = (r: Request, x: { params: Promise<Record<string, string>> }) => Promise<Response>
type Route = Partial<Record<ApiMethod, Handler>>
const yeuCau = createRequire(path.join(APP, "package.json"))
async function goi(r: Route, m: ApiMethod, duong: string, o: { params?: Record<string, string>; than?: string; query?: string; dau?: Record<string, string> } = {}): Promise<{ ma: number; than: Record<string, unknown> }> {
  const { workAsyncStorage } = yeuCau("next/dist/server/app-render/work-async-storage.external.js")
  const { workUnitAsyncStorage } = yeuCau("next/dist/server/app-render/work-unit-async-storage.external.js")
  const { RequestCookies } = yeuCau("next/dist/compiled/@edge-runtime/cookies")
  const req = new Request(`http://localhost/api/${duong}${o.query ? `?${o.query}` : ""}`, { method: m, headers: { "content-type": "application/json", ...o.dau }, body: o.than })
  const res: Response = await workAsyncStorage.run({ route: duong }, () => workUnitAsyncStorage.run({ type: "request", phase: "render", cookies: new RequestCookies(req.headers) }, () => r[m]!(req, { params: Promise.resolve(o.params ?? {}) })))
  return { ma: res.status, than: (await res.json().catch(() => ({}))) as Record<string, unknown> }
}
const xungDanh = (khoa: string) => ({ authorization: `Bearer ${khoa}` })

let ky = "", lbKy = ""
const banKy = () => (ky ||= chep(KY, [["[] = []", `[] = ${JSON.stringify(["building", "stack"].map((field) => ({ lat: LAT, field })))}`]]))
const banLb = (doi: [string, string][] = []) => (doi.length ? chep(LB, doi, { [KY]: banKy() }) : (lbKy ||= chep(LB, [], { [KY]: banKy() })))
/** Cửa nộp thật, chỉ thay danh sách ô đã ký; `thay` để cấy thêm một bản đột biến. */
const cuaNop = async (thay: Record<string, string> = {}, doi: [string, string][] = []) => (await db(), (await import(chep(NOP, doi, { [LB]: banLb(), ...thay }))) as Route)
const nop = (r: Route, v: unknown, dau: Record<string, string>) => goi(r, "POST", CUA_NOP, { than: typeof v === "string" ? v : JSON.stringify(v), dau })
const routeThat = async (route: string) => (await db(), (await import(pathToFileURL(path.join(APP, "src/app/api", route, "route.ts")).href)) as Route)
const quyet = async (ma: string, action: string, u: Nguoi) => goi(await routeThat("v1/ops/labels/batches/[batchId]"), "POST", CUA_NOP, { params: { batchId: ma }, than: JSON.stringify({ action }), dau: { cookie: u.cookie } })

const BA_BANG = ["eval_label_batches", "eval_label_pending", "eval_label_pending_reasons"]
const dem = async (c: pg.Client, bang: string, dk = "true") => Number((await c.query(`SELECT count(*) AS n FROM ${bang} WHERE ${dk}`)).rows[0].n)
/** Số dòng ở ba bảng chờ và sổ kiểm toán. */
const bon = async (c: pg.Client) => Promise.all([...BA_BANG, "ops_audit"].map((b) => dem(c, b)))
const soKt = async (c: pg.Client, ma: string) => (await c.query("SELECT actor, action, env, detail FROM ops_audit WHERE detail ->> 'batch_id' = $1", [ma])).rows
const dongSo = (ten: string, v: Lo) => ({ actor: `machine:${ten}`, action: "label.batch_submit", env: "local", detail: { batch_id: v.batch_id, lat: LAT, model: MODEL, prompt_version: PB, items: v.items.length } })

// ---- AC-1 ----
test("NB6-AC-1 nộp bằng khoá: lô vào lớp chờ, sổ ghi đúng ai nộp; người chấp thuận thì nhãn ghi máy lưu, người duyệt", async () => {
  const { c, vai } = await db()
  const kiem = async (r: Route, ten: string, ma: string) => {
    const khoa = await capKhoa(ten), v = await loMoi(ma, 3), nhan = await dem(c, "eval_labels"), so = await dem(c, "ops_audit")
    const kq = await nop(r, v, xungDanh(khoa))
    assert.deepEqual([kq.ma, kq.than], [200, { ok: true, added: 3, status: "pending" }])
    assert.deepEqual([await dem(c, "eval_labels") - nhan, await dem(c, "eval_label_pending", `batch_id = '${ma}'`), await dem(c, "ops_audit") - so], [0, 6, 1], "nộp lô chỉ ghi lớp chờ và một dòng sổ")
    assert.deepEqual(await soKt(c, ma), [dongSo(ten, v)], `sổ kiểm toán phải ghi đúng tên khoá ${ten}`)
    await thuHoi(ten)
    return v
  }
  const that = await cuaNop()
  const v = await kiem(that, TEN, "nb6-mot")
  await kiem(that, "nb6-ten-khac", "nb6-mot-khac")
  assert.equal((await quyet("nb6-mot", "approve", vai.ops)).ma, 200)
  const { rows } = await c.query("SELECT DISTINCT item_id::int AS id, saved_by, model, prompt_version, autonomy_level, reviewed_by, batch_id FROM eval_labels WHERE item_id = ANY ($1) ORDER BY 1", [v.items.map((t) => t.item_id)])
  assert.deepEqual(rows, v.items.map((t) => ({ id: t.item_id, saved_by: "machine", model: MODEL, prompt_version: PB, autonomy_level: 2, reviewed_by: vai.ops.id, batch_id: "nb6-mot" })))
  const coDinh = await cuaNop({ [LB]: banLb([["`machine:${danhTinh}`", `"machine:${TEN}"`]]) })
  await assert.rejects(kiem(coDinh, "nb6-ten-doi", "nb6-mot-hong"), /sổ kiểm toán phải ghi đúng tên khoá nb6-ten-doi/, "chiều đỏ không đỏ: sổ ghi tên cố định")
})

// ---- AC-2 ----
type Mau = { params?: Record<string, string>; body?: unknown; query?: string }
/** Thân hợp lệ của từng cặp trong sổ API, viết tay. Route rẽ theo loại việc thì mỗi loại một thân. Cặp chưa có ở đây thì ca đỏ. */
const thanMau = (g: { gan: number; lo: string; duyet: number }): Record<string, Mau | Mau[]> => ({
  "GET v1/asset-stats": { query: "market=cg10-tinh" }, "GET v1/listings": { query: "kind=sale" }, "GET v1/listings/[id]/contact": { params: { id: "offer_nb6" } }, "GET v1/markets": { query: "country=vn" },
  "GET v1/deals": { query: "kind=sale" }, "GET v1/offers": { query: "kind=sale" }, "GET v1/ops/collections": {}, "GET v1/ops/coverage": {}, "GET v1/ops/extraction-quality": {}, "GET v1/ops/truthful-coverage": {},
  "POST v1/ops/ingest": [{ body: { pushedAt: "2026-12-30T00:00:00Z" } }, { body: { kind: "change_request_results", results: [] } }],
  "GET v1/ops/change-requests": {}, "POST v1/ops/change-requests": { body: { type: "source.pause", target: "S06", payload: { reason: "thử" } } },
  "POST v1/ops/change-requests/[id]/decide": { params: { id: "00000000-0000-4000-8000-000000000001" }, body: { decision: "approve" } },
  "GET v1/ops/change-requests/pull": {}, "GET v1/ops/dead-man": {},
  "POST v1/ops/review/[id]/decide": { params: { id: String(g.duyet) }, body: { status: "rejected", reason: "Thẻ thử của NB6" } },
  // NB5: tám đường của lô bổ sung tin.
  "GET v1/ops/review/batches": {}, "POST v1/ops/review/batches": { body: { field: "bedrooms", promptVersion: "nb6" } }, "GET v1/ops/review/batches/[id]": { params: { id: "lo-nb6" } },
  "PUT v1/ops/review/batches/[id]/pages/[page]": { params: { id: "lo-nb6", page: "1" }, body: { round: 1, flagged: [], seen: [] } }, "POST v1/ops/review/batches/[id]/close": { params: { id: "lo-nb6" }, body: { round: 1 } },
  "POST v1/ops/review/batches/[id]/recheck": { params: { id: "lo-nb6" } }, "POST v1/ops/review/batches/[id]/approve": { params: { id: "lo-nb6" } },
  "POST v1/ops/review/batches/[id]/withdraw": { params: { id: "lo-nb6" }, body: { kind: "wrong", note: "Lô thử của NB6" } }, "GET v1/ops/review/batches/[id]/rows/[n]/post": { params: { id: "lo-nb6", n: "1" } },
  "GET v1/ops/labels": { query: `lat=${LAT}` },
  "POST v1/ops/labels": { body: { lat: LAT, item_id: g.gan, values: luotRutGon(LAT, { building: { value: "qa1", unknown: false }, stack: { value: "05", unknown: false } }), draft: null } },
  "GET v1/ops/labels/[itemId]/review": { params: { itemId: String(g.gan) } }, "POST v1/ops/labels/[itemId]/review": { params: { itemId: String(g.gan) }, body: { case_kind: "ok", note: "", group_card_verdict: null, request_id: "nb6" } },
  "POST v1/ops/labels/batches/[batchId]": ["withdraw", "return", "approve"].map((action) => ({ params: { batchId: g.lo }, body: { action } })),
  "GET v1/ops/source-groups": {},
  "POST v1/ops/source-groups": [
    { action: "toggle", sourceCode: "S05", groupKey: "nb6", enabled: false }, { action: "add", sourceCode: "S06", groupKey: "nb6", name: "Nhóm thử" }, { action: "delete", sourceCode: "S05", groupKey: "nb6", purge: true },
    { action: "set-meta", unitCode: "nb6", marketCodes: [], projectNodeIds: [] }, { action: "set-mode", id: 1, mode: "duy_tri" },
  ].map((body) => ({ body })),
  "GET v1/ops/source-groups/title": { query: "history=nb6" }, "POST v1/ops/source-groups/title": { body: { unitCode: "nb6", title: "Tiêu đề thử", expectedVersion: 0 } },
  "POST v1/ops/api-clients": [
    { action: "create", orgName: "Khách thử", kind: "internal" }, ...["issue_key", "disable", "enable"].map((action) => ({ action, clientId: "1" })), ...["rotate_key", "revoke_key"].map((action) => ({ action, clientId: "1", keyId: "1" })),
    { action: "agreement", clientId: "1", layers: ["L1"], dailyCallQuota: 1, dailyContactQuota: 0 },
  ].map((body) => ({ body })),
  "POST v1/ops/group-cards": { body: { cardCode: "nb6", version: 1, card: "nhan" } },
  "GET v1/ops/zalo/accounts": {}, "POST v1/ops/zalo/accounts": { body: { id: "nb6-thu" } }, "DELETE v1/ops/zalo/accounts": { body: { id: "nb6-thu" } },
  "GET v1/ops/zalo/groups": { query: "account=nb6-thu" }, "POST v1/ops/zalo/groups": { body: { accountId: "nb6-thu", groupId: "1", enabled: false } },
  "POST v1/ops/zalo/login": { body: { accountId: "nb6-thu" } }, "GET v1/ops/zalo/login": { query: "account=nb6-thu" }, "DELETE v1/ops/zalo/login": { query: "account=nb6-thu" },
  "GET v1/ops/audit": {}, "GET zalo-media": { query: "media=nb6" }, "POST v1/user-events": { body: { kind: "view_market", payload: { market: "vn-hanoi" } } },
})
/** Băm mọi dòng, mọi cột của mọi bảng. */
async function bamDb(c: pg.Client): Promise<Record<string, string>> {
  const { rows } = await c.query("SELECT format('%I.%I', n.nspname, r.relname) AS b FROM pg_class r JOIN pg_namespace n ON n.oid = r.relnamespace WHERE r.relkind = 'r' AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' ORDER BY 1")
  const ra: Record<string, string> = {}
  for (const { b } of rows) ra[b] = (await c.query(`SELECT count(*) || ':' || coalesce(md5(string_agg(h, '' ORDER BY h)), '') AS x FROM (SELECT md5(t::text) AS h FROM ${b} t) s`)).rows[0].x
  return ra
}
const bangDoi = (a: Record<string, string>, b: Record<string, string>) => Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k])
type Nap = (route: string) => Promise<Route>
/** Ảnh tin trả 404 cho người ngoài thay vì 401: hành vi đã ký ở hồ sơ api-surface-anh-vai-ops, giấu luôn việc có cửa ấy. */
const TU_CHOI: Record<string, number[]> = { "GET zalo-media": [404] }

test("NB6-AC-2 khoá trợ lý bị từ chối ở mọi cặp khác của sổ API, không dòng nào trong DB đổi", async (t) => {
  const { c, vai } = await db()
  const ten = "nb6-hai", khoa = await capKhoa(ten)
  const cho = await loMoi("nb6-hai-lo")
  assert.equal((await nop(await cuaNop(), cho, xungDanh(khoa))).ma, 200)
  const duyet = Number((await c.query("INSERT INTO review_queue (item_type, item_id, title) VALUES ('data_quality', 'nb6', 'Thẻ thử') RETURNING id")).rows[0].id)
  const mau = thanMau({ gan: await the(c), lo: cho.batch_id, duyet })
  const guiMau = (r: Route, m: ApiMethod, route: string, x: Mau, dau: Record<string, string>) => goi(r, m, route, { params: x.params, query: x.query, than: x.body === undefined ? undefined : JSON.stringify(x.body), dau })
  /** Gọi mọi cặp bằng khoá trợ lý. Trả các cặp không bị từ chối đúng cách, và số cặp đã gọi. */
  const goiMoi = async (so: ApiSurfaceEntry[], nap: Nap) => {
    const sai: string[] = []
    let soCap = 0
    for (const e of so) {
      if (e.route === CUA_NOP) continue
      for (const m of e.methods) assert.ok(`${m} ${e.route}` in mau, `sổ API có cặp chưa có thân mẫu: ${m} ${e.route}`)
      const r = await nap(e.route)
      for (const m of e.methods) {
        const cap = `${m} ${e.route}`, cheDo = e.methodModes?.[m] ?? e.mode
        soCap++
        for (const x of [mau[cap]].flat()) {
          const thu = (dau: Record<string, string>) => guiMau(r, m, e.route, x, dau).then((k) => k.ma, () => 500)
          const ma = await thu(xungDanh(khoa))
          const dung = cheDo === "public" ? ma < 500 && ma === (await thu({})) : cheDo === "session-or-noop" ? ma === 204 : (TU_CHOI[cap] ?? [401, 403]).includes(ma)
          if (!dung) sai.push(`${cap} → ${ma}`)
        }
      }
    }
    return { sai, soCap }
  }
  const kiem = async (so: ApiSurfaceEntry[], nap: Nap) => {
    const truoc = await bamDb(c), kq = await goiMoi(so, nap), doi = bangDoi(truoc, await bamDb(c))
    assert.deepEqual(kq.sai, [], "cặp không từ chối khoá trợ lý")
    assert.deepEqual(doi, [], `lời gọi bị từ chối mà dữ liệu đổi ở ${doi.join(", ")}`)
    return kq.soCap
  }
  process.env.OPS_API_TOKEN = "nb6-mat-khau-chung-cua-may"
  try {
    const soCap = await kiem(API_SURFACE, routeThat)
    t.diagnostic(`đã gọi ${soCap} cặp route và phương thức`)
    assert.ok(soCap >= 39, `mới gọi ${soCap} cặp`)
    assert.ok(API_SURFACE.some((e) => e.route === CUA_NOP && e.mode === "machine"), "cửa nộp phải có trong sổ API, chế độ machine")
    assert.ok(!existsSync(path.join(TAM, "da-goi-openclaw")), "có lời gọi chạm tới openclaw")

    // Chiều đỏ.
    const moCua = chep(OA, [["  const luat = QUYEN_OPS[hd];\n", `  const luat = QUYEN_OPS[hd];\n  if (hd === "label.write") {\n    const { kiemTokenMay } = await import("./token-may");\n    const t = await kiemTokenMay(req, "${PHAM_VI}");\n    if (t.ok) return { ok: true, nguoi: null, actor: t.ten };\n  }\n`]])
    const banCua = (thay: Record<string, string>): Nap => async (route) => (await import(chep(`src/app/api/${route}/route.ts`, [], thay))) as Route
    const { sai } = await goiMoi(API_SURFACE, banCua({ [OA]: moCua }))
    assert.deepEqual([...new Set(sai.map((x) => x.split(" ")[1]))].sort(), ["v1/ops/labels", "v1/ops/labels/[itemId]/review", "v1/ops/labels/batches/[batchId]"], "chiều đỏ: mở label.write cho khoá trợ lý phải đỏ ở đúng ba route nhãn")
    const ghiSom = chep(TM, [["  if (!t.scopes.includes(scope))", "  await pool.query(`UPDATE machine_tokens SET last_used_at = clock_timestamp() WHERE name = $1`, [t.name]);\n  if (!t.scopes.includes(scope))"]])
    await assert.rejects(kiem(API_SURFACE.filter((e) => e.mode === "machine"), banCua({ [TM]: ghiSom })), /dữ liệu đổi ở public\.machine_tokens/, "chiều đỏ không đỏ: ghi giờ dùng trước khi xét phạm vi")
    await assert.rejects(goiMoi([...API_SURFACE, { route: "v1/nb6-gia", methods: ["GET"], mode: "ops", note: "" }], routeThat), /chưa có thân mẫu: GET v1\/nb6-gia/, "chiều đỏ không đỏ: route mới không có thân mẫu")
  } finally {
    delete process.env.OPS_API_TOKEN
  }

  // Đối chứng: cùng thân ấy, phiên đủ vai thì ba cửa ghi mở thật và dữ liệu đổi.
  const truoc = await bamDb(c)
  for (const cap of ["POST v1/ops/labels", "POST v1/ops/labels/batches/[batchId]", "POST v1/ops/review/[id]/decide"]) {
    const x = [mau[cap]].flat().at(-1)!
    const kq = await guiMau(await routeThat(cap.slice(5)), "POST", cap.slice(5), x, { cookie: vai.ops.cookie })
    assert.equal(kq.ma, 200, `đối chứng ${cap}: ${JSON.stringify(kq.than)}`)
  }
  const doi = bangDoi(truoc, await bamDb(c))
  for (const b of ["public.eval_labels", "public.eval_label_batches", "public.review_queue"]) assert.ok(doi.includes(b), `đối chứng: ${b} phải đổi`)
})

// ---- AC-3 ----
test("NB6-AC-3 cửa nộp chỉ nhận khoá trợ lý: mọi lối xưng danh khác bị từ chối, không ghi dòng nào", async () => {
  const { c, vai } = await db()
  const khoa = await capKhoa("nb6-ba"), keo = await capKhoa("nb6-ba-keo", { scope: "ops:pull" }), chet = await capKhoa("nb6-ba-chet", { scope: "ops:dead-man" })
  const v = await loMoi("nb6-ba-lo"), CHUNG = "nb6-mat-khau-chung-cua-may"
  const BANG: [string, Record<string, string>, number][] = [
    ["không header", {}, 401], ["phiên ops", { cookie: vai.ops.cookie }, 401], ["phiên admin", { cookie: vai.admin.cookie }, 401], ["phiên owner", { cookie: vai.owner.cookie }, 401], ["phiên viewer", { cookie: vai.viewer.cookie }, 401],
    ["mật khẩu chung", xungDanh(CHUNG), 403], ["khoá ops:pull", xungDanh(keo), 403], ["khoá ops:dead-man", xungDanh(chet), 403], ["khoá lạ", xungDanh(`om_${"0".repeat(64)}`), 401],
    ["hai khoảng trắng", { authorization: `Bearer  ${khoa}` }, 401], ["bearer chữ thường", { authorization: `bearer ${khoa}` }, 401],
  ]
  const kiem = async (r: Route) => {
    const truoc = await bon(c)
    for (const [ten, dau, ma] of BANG) assert.equal((await nop(r, v, dau)).ma, ma, `ca ${ten}`)
    assert.deepEqual(await bon(c), truoc, "ca bị từ chối không được để lại dòng nào")
  }
  process.env.OPS_API_TOKEN = CHUNG
  try {
    const that = await cuaNop()
    await kiem(that)
    const truoc = await bon(c)
    for (const than of ["null", "[]", JSON.stringify([v]), '"lo"', "khong phai json", "5"]) assert.equal((await nop(that, than, xungDanh(khoa))).ma, 400, `thân ${than}`)
    assert.deepEqual(await bon(c), truoc)
    assert.equal((await nop(that, v, { ...xungDanh(khoa), cookie: vai.ops.cookie })).ma, 200)
    assert.deepEqual(await soKt(c, v.batch_id), [dongSo("nb6-ba", v)], "kèm phiên người thì vẫn ghi là máy")
    const quaPhien = await cuaNop({}, [['import { kiemTokenMay } from "@/lib/token-may"', 'import { kiemQuyen } from "@/lib/ops-access"'], [`await kiemTokenMay(req, "${PHAM_VI}")`, `await kiemQuyen(req, "label.write").then((q) => (q.ok ? { ok: true as const, ten: q.actor } : q))`]])
    await assert.rejects(kiem(quaPhien), /ca phiên ops\n\n200 !== 401/, "chiều đỏ không đỏ: cửa nộp nhận phiên người")
  } finally {
    delete process.env.OPS_API_TOKEN
  }
})

// ---- AC-4 ----
/** Chờ tới khi có kết nối của DB này đứng chờ khoá. */
async function choKhoa(c: pg.Client) {
  for (let i = 0; i < 400; i++) {
    if (Number((await c.query("SELECT count(*) AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'")).rows[0].n)) return
    await new Promise((x) => setTimeout(x, 25))
  }
  throw new Error("không thấy kết nối nào chờ khoá")
}
test("NB6-AC-4 thu hồi thì lần nộp kế bị từ chối, lô cũ còn nguyên; cấp lại cùng tên thì khoá cũ vẫn chết", async () => {
  const { c, url, vai } = await db()
  const loCu = async (ma: string) => Promise.all(BA_BANG.map(async (b) => (await c.query(`SELECT md5(coalesce(string_agg(t::text, '' ORDER BY t::text), '')) AS x FROM ${b} t WHERE batch_id = $1`, [ma])).rows[0].x))
  const kiem = async (r: Route, ten: string) => {
    const khoa = await capKhoa(ten), a = await loMoi(`${ten}-a`, 2), b = await loMoi(`${ten}-b`)
    assert.equal((await nop(r, a, xungDanh(khoa))).ma, 200)
    const cu = await loCu(a.batch_id), so = await bon(c)
    await thuHoi(ten)
    assert.equal((await nop(r, b, xungDanh(khoa))).ma, 401, "nộp sau thu hồi phải bị từ chối")
    assert.deepEqual([await bon(c), await loCu(a.batch_id)], [so, cu], "lô đã nộp trước đó phải còn nguyên")
    assert.equal((await quyet(a.batch_id, "approve", vai.ops)).ma, 200, "người vẫn chấp thuận được lô cũ")
    const moi = await capKhoa(ten)
    assert.notEqual(moi, khoa)
    assert.deepEqual([(await nop(r, b, xungDanh(khoa))).ma, (await nop(r, b, xungDanh(moi))).ma], [401, 200], "khoá cũ chết, khoá mới nộp được")
  }
  const that = await cuaNop()
  await kiem(that, "nb6-bon")
  await assert.rejects(kiem(await cuaNop({ [TM]: chep(TM, [[" AND revoked_at IS NULL", ""]]) }), "nb6-bon-hong"), /nộp sau thu hồi/, "chiều đỏ không đỏ: không xét thu hồi")

  // Thu hồi đúng lúc một lô đang nộp dở: lô ấy vào trọn, lô kế bị từ chối.
  const khoa = await capKhoa("nb6-bon-dua"), v = await loMoi("nb6-bon-dua-a", 2)
  const giu = new pg.Client({ connectionString: url })
  await giu.connect()
  try {
    await giu.query("BEGIN")
    await giu.query("SELECT 1 FROM eval_label_items WHERE item_id = $1 FOR UPDATE", [v.items[0].item_id])
    const dangNop = nop(that, v, xungDanh(khoa))
    await choKhoa(c)
    await thuHoi("nb6-bon-dua")
    await giu.query("ROLLBACK")
    assert.equal((await dangNop).ma, 200)
  } finally { await giu.end() }
  assert.deepEqual([await dem(c, "eval_label_pending", `batch_id = '${v.batch_id}'`), (await soKt(c, v.batch_id)).length], [4, 1])
  assert.equal((await nop(that, await loMoi("nb6-bon-dua-b"), xungDanh(khoa))).ma, 401)
})

// ---- AC-5 ----
const CLOUD_ENV = "SUPABASE_MGMT_TOKEN=t-thu\n"
const homeMoi = () => { const h = mkdtempSync(path.join(TAM, "home-")); mkdirSync(path.join(h, ".oneinvest")); writeFileSync(path.join(h, ".oneinvest/cloud.env"), CLOUD_ENV); return h }
const conHieuLuc = async (ten: string) => dem((await db()).c, "machine_tokens", `name = '${ten}' AND revoked_at IS NULL`)

test("NB6-AC-5 cấp: khoá chỉ ở một tệp 0600, DB chỉ giữ băm, màn không in khoá", async () => {
  const { c } = await db()
  const h = homeMoi(), tep = tepKhoa(TEN, h)
  const cap = () => chayCap(["--name", TEN, "--scope", PHAM_VI], { home: h })
  const soat = async (kq: { ma: number; out: string; err: string }) => {
    assert.equal(kq.ma, 0, kq.err)
    const khoa = readFileSync(tep, "utf8").trim()
    assert.match(khoa, KHOA_RE)
    assert.deepEqual([lstatSync(tep).isFile(), (lstatSync(tep).mode & 0o777).toString(8), kq.out, kq.err.includes(khoa)], [true, "600", "", false])
    assert.deepEqual((await c.query("SELECT token_hash, scopes, revoked_at, last_used_at FROM machine_tokens WHERE name = $1", [TEN])).rows, [{ token_hash: createHash("sha256").update(khoa).digest("hex"), scopes: [PHAM_VI], revoked_at: null, last_used_at: null }])
    assert.deepEqual(readdirSync(path.dirname(tep)).filter((f) => f.startsWith(TEN)), [`${TEN}.token`], "không để lại tệp tạm")
  }
  await soat(await cap())
  const cu = readFileSync(tep, "utf8")
  assert.equal((await cap()).ma, 2, "tên còn hiệu lực thì không cấp đè")
  assert.equal(readFileSync(tep, "utf8"), cu, "tệp khoá đang dùng phải còn nguyên")
  await thuHoi(TEN)
  chmodSync(tep, 0o644)
  await soat(await cap())
  await thuHoi(TEN)
  const choKhac = path.join(h, "cho-khac")
  writeFileSync(choKhac, "của người khác")
  rmSync(tep)
  symlinkSync(choKhac, tep)
  await soat(await cap())
  assert.equal(readFileSync(choKhac, "utf8"), "của người khác", "không ghi xuyên qua liên kết")
  await thuHoi(TEN)
  // Đích là một thư mục có tệp: đổi tên hỏng thật, khoá vừa cấp phải bị thu hồi ngay.
  rmSync(tep)
  mkdirSync(tep)
  writeFileSync(path.join(tep, "x"), "")
  const hong = await cap()
  assert.deepEqual([hong.ma, await conHieuLuc(TEN), KHOA_RE.test(hong.out + hong.err)], [1, 0, false], hong.err)
  assert.deepEqual(readdirSync(path.dirname(tep)).filter((f) => f.endsWith(".tam")), [])
})

test("NB6-AC-5 năm lối cấp bị từ chối, đúng luật bị phạm; hai phạm vi cũ cấp như trước", async () => {
  const { c, url } = await db()
  const CA: [string, string[], string | undefined, RegExp][] = [
    ["qua-mgmt", ["--scope", PHAM_VI, "--qua-mgmt"], undefined, /không cấp lên cloud/], ["ghi-cloud-env", ["--scope", PHAM_VI, "--ghi-cloud-env"], undefined, /không cấp lên cloud/],
    ["db-may-khac", ["--scope", PHAM_VI], "postgres://may-khac.invalid:5432/khong", /DB ở chính máy này/],
    ["gop-truoc", ["--scope", `${PHAM_VI},ops:pull`], undefined, /đứng một mình/], ["gop-sau", ["--scope", `ops:pull,${PHAM_VI}`], undefined, /đứng một mình/],
  ]
  let mang = 0
  const fetchImpl = (async () => (mang++, new Response('[{"name":"nb6"}]', { status: 201, headers: { "content-type": "application/json" } }))) as typeof fetch
  /** Tên các ca KHÔNG bị từ chối đúng cách. */
  const lot = async (chay?: Lenh) => {
    const ra: string[] = []
    for (const [ten, argv, noi, mau] of CA) {
      const h = homeMoi(), ma = `nb6-nam-${ten}`, truoc = mang
      const kq = await chayCap(["--name", ma, ...argv], { url: noi ?? url, home: h, chay, fetchImpl }).catch((e: Error) => ({ ma: -1, out: "", err: e.message }))
      const dung = kq.ma === 2 && kq.err.includes(PHAM_VI) && mau.test(kq.err) && mang === truoc && (await dem(c, "machine_tokens", `name = '${ma}'`)) === 0
        && readdirSync(path.join(h, ".oneinvest")).join() === "cloud.env" && readFileSync(path.join(h, ".oneinvest/cloud.env"), "utf8") === CLOUD_ENV
      if (!dung) ra.push(ten)
      await c.query("DELETE FROM machine_tokens WHERE name = $1", [ma])
    }
    return ra
  }
  assert.deepEqual(await lot(), [])
  const h = homeMoi(), truoc = mang
  const cu = await chayCap(["--name", "nb6-nam-cu", "--scope", "ops:pull", "--qua-mgmt", "--ghi-cloud-env"], { home: h, fetchImpl })
  assert.deepEqual([cu.ma, mang - truoc, /^OPS_MACHINE_TOKEN=om_/m.test(readFileSync(path.join(h, ".oneinvest/cloud.env"), "utf8"))], [0, 1, true], cu.err)

  const banCap = async (tu: string, thanh: string) => ((await import(ghiBan(".mjs", doiChu(CAP, readFileSync(path.join(GOC, CAP), "utf8"), [[tu, thanh], ['path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")', JSON.stringify(GOC)]])))) as { chay: Lenh }).chay
  assert.deepEqual(await lot(await banCap("if (quaMgmt || ghiEnv) {", "if (false) {")), ["qua-mgmt", "ghi-cloud-env"], "chiều đỏ: bỏ luật cấm đường cloud")
  assert.deepEqual(await lot(await banCap("if (scopes.length > 1) {", "if (false) {")), ["gop-truoc", "gop-sau"], "chiều đỏ: bỏ luật đứng một mình")
  assert.deepEqual(await lot(await banCap("if (!kiemHost(c.host)) return null;", "")), ["db-may-khac"], "chiều đỏ: bỏ luật DB ở chính máy")
})

// ---- AC-6 ----
test("NB6-AC-6 bản cloud không nhận lô; bảng khoá máy không nằm trong danh sách đẩy lên cloud", async () => {
  const { c } = await db()
  const khoa = await capKhoa("nb6-sau"), v = await loMoi("nb6-sau-lo"), r = await cuaNop(), truoc = await bon(c)
  process.env.VERCEL = "1"
  try { assert.equal((await nop(r, v, xungDanh(khoa))).ma, 503) } finally { delete process.env.VERCEL }
  assert.deepEqual(await bon(c), truoc)
  assert.equal((await nop(r, v, xungDanh(khoa))).ma, 200, "cùng lời gọi ấy ở máy thu thì nhận")

  /** Mọi tên bảng trong các danh sách của bộ đồng bộ, đọc bằng chữ: import tệp ấy có thể khởi một lượt đồng bộ thật. */
  const bangLenCloud = (src: string) => [...src.matchAll(/^(?:export )?const (?:FILL|BANG_NGUOI|BAN_CHIEU_MOI|BANG_RIENG) = [^;]*?\[([\s\S]*?)\]/gm)].flatMap((m) => [...m[1].replace(/\/\/.*$/gm, "").matchAll(/"([a-z0-9_]+)"/g)].map((x) => x[1]))
  const kiem = (src: string) => {
    const b = bangLenCloud(src)
    assert.ok(["areas", "sale_offers", "parties"].every((x) => b.includes(x)) && b.length > 25, "không đọc được danh sách bảng")
    assert.ok(!b.includes("machine_tokens"), "machine_tokens nằm trong danh sách đẩy lên cloud")
  }
  const src = readFileSync(path.join(GOC, "pipeline/sync-cloud.mjs"), "utf8")
  kiem(src)
  assert.throws(() => kiem(doiChu("sync-cloud.mjs", src, [['export const FILL = [\n', 'export const FILL = [\n  "machine_tokens",\n']])), /machine_tokens nằm trong/, "chiều đỏ không đỏ: thêm bảng khoá vào danh sách")
})

// ---- AC-7 ----
/** Chạy lệnh nộp ở tiến trình riêng, HOME và DB nêu tường minh. `ban` là bản chép có danh sách ô thử; vắng thì chạy đúng tệp giao đi. */
async function chayLenh(v: unknown, o: { url: string; home: string; ban?: string; them?: string[] }): Promise<{ ma: number; ra: string }> {
  mkdirSync(CHEP, { recursive: true })
  const tep = path.join(CHEP, `lo-${++soBan}.json`)
  writeFileSync(tep, JSON.stringify(v))
  return new Promise((xong) => {
    execFile(process.execPath, ["--import", "tsx", o.ban ? fileURLToPath(o.ban) : LENH, "--tep", tep, ...(o.them ?? [])], { cwd: APP, env: { ...process.env, HOME: o.home, DATABASE_URL: o.url } },
      (loi, out, err) => xong({ ma: loi ? Number(loi.code ?? 99) : 0, ra: out + err }))
  })
}
const banLenh = (doi: [string, string][] = []) => chep(LENH, doi, { [NOP]: chep(NOP, [], { [LB]: banLb() }) })

test("NB6-AC-7 lệnh nộp: thiếu khoá thoát 2, khoá đã thu hồi thoát 1, còn hiệu lực thì đúng như qua cửa nộp", async () => {
  const { c } = await db()
  const hai = await dbMoi(), h = homeMoi(), ban = banLenh(), khoaTep = tepKhoa(TEN, h)
  const ids = [900001, 900002]
  for (const id of ids) { await the(c, id, `nb6-bay-${id}`); await the(hai.c, id, `nb6-bay-${id}`) }
  const v = lo("nb6-bay", ids), chay = (them?: string[]) => chayLenh(v, { url: hai.url, home: h, ban, them })
  const dau = await bon(hai.c)
  const thieu = await chay()
  assert.equal(thieu.ma, 2, thieu.ra)
  assert.match(thieu.ra, /không có tệp khoá/)
  const cu = await capKhoa(TEN, { url: hai.url, home: h })
  await thuHoi(TEN, hai.url)
  const chet = await chay()
  assert.equal(chet.ma, 1, chet.ra)
  assert.match(chet.ra, /401/)
  for (const [ten, chu] of [["rỗng", ""], ["chỉ xuống dòng", "\n"], ["hai dòng", `${cu}\n${cu}\n`]]) {
    writeFileSync(path.join(h, "hong.token"), chu)
    const kq = await chay(["--khoa", path.join(h, "hong.token")])
    assert.equal(kq.ma, 2, `tệp khoá ${ten}: ${kq.ra}`)
    assert.ok(!kq.ra.includes(cu), `tệp khoá ${ten}: lời báo in cả khoá`)
  }
  assert.deepEqual(await bon(hai.c), dau, "ca bị từ chối không được để lại dòng nào")

  const khoa = await capKhoa(TEN, { url: hai.url, home: h })
  assert.ok(readFileSync(khoaTep, "utf8").endsWith("\n"), "tệp khoá có xuống dòng ở cuối")
  const duoc = await chay()
  assert.equal(duoc.ma, 0, duoc.ra)
  const khoaMot = await capKhoa(TEN)
  assert.equal((await nop(await cuaNop(), v, xungDanh(khoaMot))).ma, 200)
  const anh = async (x: pg.Client) => ({
    lo: (await x.query("SELECT to_jsonb(b) - 'submitted_at' AS d FROM eval_label_batches b WHERE batch_id = 'nb6-bay'")).rows,
    o: (await x.query("SELECT to_jsonb(p) - 'id' AS d FROM eval_label_pending p WHERE batch_id = 'nb6-bay' ORDER BY item_id, field")).rows, so: await soKt(x, "nb6-bay"),
  })
  const qua = await anh(hai.c)
  assert.deepEqual([qua.lo.length, qua.o.length, qua.so], [1, 4, [dongSo(TEN, v)]])
  assert.deepEqual(qua, await anh(c), "nộp bằng lệnh phải giống từng ô với nộp qua cửa")
  for (const kq of [thieu, chet, duoc]) assert.ok(!KHOA_RE.test(kq.ra) && !kq.ra.includes(khoa), "lệnh in khoá ra màn")
  await thuHoi(TEN)
})

test("NB6-AC-7 trong mã app chỉ cửa nộp gọi hàm nộp", () => {
  const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1")
  const quet = (ao: Record<string, string> = {}) => {
    const ra: string[] = []
    const di = (d: string) => {
      for (const e of readdirSync(path.join(APP, d), { withFileTypes: true })) {
        const r = `${d}/${e.name}`
        if (e.isDirectory()) di(r)
        else if (/\.(ts|tsx|mts|mjs|js)$/.test(e.name) && r !== LB && /\bnopLo\b/.test(boChuThich(ao[r] ?? readFileSync(path.join(APP, r), "utf8")))) ra.push(r)
      }
    }
    di("src"); di("scripts")
    return ra.sort()
  }
  assert.deepEqual(quet(), [NOP])
  const thang = `${readFileSync(path.join(APP, LENH), "utf8")}\nimport { nopLo } from "../src/lib/labels-batches"\nvoid nopLo\n`
  assert.deepEqual(quet({ [LENH]: thang }), [LENH, NOP].sort(), "chiều đỏ: lệnh gọi thẳng hàm nộp phải bị gọi tên")
})

// ---- AC-8 ----
test("NB6-AC-8 lô bị từ chối hay nộp lại không sinh dòng sổ; sổ ghi hỏng thì lô không vào lớp chờ", async () => {
  const { c } = await db()
  const khoa = await capKhoa("nb6-tam"), dau = xungDanh(khoa)
  const kiem = async (r: Route, hau: string) => {
    const goc = await bon(c)
    const sai = await loMoi(`nb6-tam-sai${hau}`, 2)
    sai.items[1].values = { building: { value: "QA1" }, stack: { value: "05" }, la: { value: "1" } } as RawLabels
    const tuChoi = await nop(r, sai, dau)
    assert.equal(tuChoi.ma, 400)
    assert.deepEqual([(tuChoi.than.errors as string[]).length, (tuChoi.than.errors as string[])[0].startsWith(`Thẻ ${sai.items[1].item_id}: `)], [1, true], JSON.stringify(tuChoi.than))
    assert.deepEqual(await bon(c), goc, "lô bị từ chối không được để lại dòng nào")

    const v = await loMoi(`nb6-tam${hau}`)
    await c.query("CREATE OR REPLACE FUNCTION nb6_loi() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'nb6 so kiem toan hong'; END $$")
    await c.query("CREATE TRIGGER nb6_loi BEFORE INSERT ON ops_audit FOR EACH ROW EXECUTE FUNCTION nb6_loi()")
    try { await assert.rejects(nop(r, v, dau), /nb6 so kiem toan hong/) } finally { await c.query("DROP TRIGGER nb6_loi ON ops_audit") }
    assert.deepEqual(await bon(c), goc, "sổ kiểm toán ghi hỏng thì lô không được vào lớp chờ")
    assert.equal((await nop(r, v, dau)).ma, 200, "hết lỗi thì nộp lại được")
    const lai = await nop(r, v, dau)
    assert.deepEqual([lai.ma, lai.than, (await soKt(c, v.batch_id)).length], [200, { ok: true, added: 0, status: "pending" }, 1], "nộp lại y hệt không thêm dòng sổ")
  }
  await kiem(await cuaNop(), "")
  const saoCommit = banLb([["    await ghiAuditTrong(", '    await c.query("COMMIT")\n    await c.query("BEGIN")\n    await ghiAuditTrong(']])
  await assert.rejects(kiem(await cuaNop({ [LB]: saoCommit }), "-hong"), /sổ kiểm toán ghi hỏng thì lô không được vào/, "chiều đỏ không đỏ: ghi sổ sau khi lô đã vào")
})
