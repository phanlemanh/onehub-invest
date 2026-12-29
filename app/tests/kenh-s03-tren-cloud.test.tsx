// kenh-s03-tren-cloud.test.tsx — VH3 (ADR-0014): trang Thu thập trên máy chủ hiện trạng thái kênh S03 và «Cần chú ý» từ khoá
// `health` của bản tin máy thu. Nhật ký cổng tạm → push-ops-facts THẬT → handler POST /api/v1/ops/ingest THẬT → trang
// /ops/collections THẬT ở chế độ máy chủ (VERCEL=1). Mỗi ca sửa bản sao của năm bản tin chụp một lần. Tên ca mở đầu bằng mã AC.
import { after, before, describe, test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import pg from "pg"

import { captureOpsFacts, localDbUrl, mutantPush } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { dropOpsSchema, makeOpsSchema, schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"

const S_CLOUD = `vh3_cloud_${process.pid}`
const S_LOCAL = `vh3_local_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S_CLOUD) // pool của app đọc lúc import — đặt TRƯỚC mọi import động
process.env.OPS_API_TOKEN = "vh3-thu"
/** Bảng đã đồng bộ lên máy chủ mà trang máy chủ đọc. */
const CLOUD_SYNCED = ["listings"]

type Health = Record<string, unknown>
type Block = Record<string, unknown> & { measured_at: string; error?: string }
type Payload = Record<string, unknown> & { pushedAt: string; health: Health; blocks: Record<string, Block> }

// ---- nhật ký cổng ----
/** Khuôn dòng của nhật ký cổng thật; `phutTruoc` tính lùi từ `now`. */
const nhip = (now: number, phutTruoc: number, up: boolean) =>
  `${new Date(now - phutTruoc * 60_000).toISOString()} heartbeat zalouser ${up ? "up accs=1/1" : "DOWN accs=a1 reason=session"}`
/** Đặt lại ngay trước khi chụp bản tin: chạy cả bộ thì bước dựng lược đồ có lúc chờ khoá nhiều phút. */
let NOW = Date.now()
/** Giờ đứt viết trước: nhịp DOWN đầu của chuỗi. */
const T0 = (phut: number) => new Date(NOW - phut * 60_000).toISOString()
const chuoiDut = (phut: number) => {
  const out = [nhip(NOW, phut + 15, true)]
  for (let p = phut; p > 0; p -= 15) out.push(nhip(NOW, p, false))
  return out
}
const dungLog = () => ({
  dut45: chuoiDut(45),
  dut34h: chuoiDut(34 * 60),
  // chuỗi đứt đã qua, rồi nối lại; nhịp cuối 5 phút trước
  noi: [nhip(NOW, 80, false), nhip(NOW, 65, false), nhip(NOW, 50, true), nhip(NOW, 5, true)],
  noi21: [nhip(NOW, 36, true), nhip(NOW, 21, true)],
  canhBao: [
    `${T0(120)} alert silent-gate zalouser 24h`,
    `${T0(110)} alert drift allowlist lệch nhóm tham gia`,
    nhip(NOW, 5, true),
  ],
})
let LOG = dungLog()
type Ten = keyof typeof LOG
const tin = {} as Record<Ten, Payload>

const admin = new pg.Client({ connectionString: localDbUrl() })
let setupErr: string | null = null
async function push(log: readonly string[], script?: string): Promise<Payload> {
  const r = (await captureOpsFacts({
    ...(script ? { script } : {}),
    env: { DATABASE_URL: schemaUrl(S_LOCAL) },
    home: { ".openclaw/logs/oneinvest-zalo-pipe.log": log.join("\n") + "\n" },
  })) as { code: number; stderr: string; payload: Payload }
  assert.equal(r.code, 0, r.stderr.slice(0, 600))
  return r.payload
}
before(async () => {
  try {
    await admin.connect()
    await admin.query(`DROP SCHEMA IF EXISTS "${S_CLOUD}" CASCADE`)
    await admin.query(`CREATE SCHEMA "${S_CLOUD}"`)
    await admin.query(`CREATE TABLE "${S_CLOUD}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
    await admin.query(`CREATE TABLE "${S_CLOUD}".ops_audit (LIKE public.ops_audit INCLUDING ALL)`)
    for (const t of CLOUD_SYNCED) await admin.query(`CREATE TABLE "${S_CLOUD}".${t} (LIKE public.${t} INCLUDING ALL)`)
    await makeOpsSchema(admin, S_LOCAL)
    NOW = Date.now()
    LOG = dungLog()
    await Promise.all((Object.keys(LOG) as Ten[]).map(async (k) => { tin[k] = await push(LOG[k]) }))
  } catch (e) {
    setupErr = (e as Error).message
  }
})
after(async () => {
  for (const s of [S_CLOUD, S_LOCAL]) await dropOpsSchema(admin, s).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end()
})
const ready = () => assert.equal(setupErr, null, `dựng dữ liệu thử không được — phép đo đòi chạy thật: ${setupErr}`)

const ingest = async (payload: Payload) => {
  const { POST } = await import("../src/app/api/v1/ops/ingest/route")
  const res = await POST(new Request("http://x/api/v1/ops/ingest", { method: "POST", headers: { authorization: "Bearer vh3-thu" }, body: JSON.stringify(payload) }))
  assert.equal(res.status, 200)
}
const clear = () => admin.query(`DELETE FROM "${S_CLOUD}".ops_heartbeat`)
const shift = (iso: string, min: number) => new Date(Date.parse(iso) + min * 60_000).toISOString()
/** Cả bản tin lùi thành `phut` phút tuổi tính tới lúc gọi (mốc đẩy + mọi khối); tuổi nhịp lúc đo giữ nguyên. */
function lui(p: Payload, phut: number): Payload {
  const q = structuredClone(p)
  const lech = (Date.now() - phut * 60_000 - Date.parse(q.pushedAt)) / 60_000
  q.pushedAt = shift(q.pushedAt, lech)
  for (const b of Object.values(q.blocks)) b.measured_at = shift(b.measured_at, lech)
  return q
}
const sua = (p: Payload, h: Health): Payload => {
  const q = structuredClone(p)
  q.health = { ...q.health, ...h }
  for (const [k, v] of Object.entries(h)) if (v === undefined) delete q.health[k]
  return q
}

// ---- dựng trang thật ----
const TRANG = "../src/app/ops/collections/page"
async function html(el: unknown): Promise<string> {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { renderToStaticMarkup } = await import("react-dom/server")
  return renderToStaticMarkup(el as React.ReactElement)
}
async function dung(pageFile = TRANG): Promise<string> {
  const prev = process.env.VERCEL
  process.env.VERCEL = "1"
  const { resetFactsCache } = await import("../src/lib/collections-queries")
  resetFactsCache()
  try {
    return await html(await (await import(pageFile)).default())
  } finally {
    if (prev === undefined) delete process.env.VERCEL
    else process.env.VERCEL = prev
    resetFactsCache()
  }
}
const mo = async (p: Payload, pageFile?: string) => {
  await ingest(p)
  return dung(pageFile)
}

// ---- đọc HTML ----
const text = (h: string) => h.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
const xanh = (h: string) => (h.match(/\bbg-success\b/g) ?? []).length
const dem = (h: string, s: string) => text(h).split(s).length - 1
function region(h: string, from: string, to: string) {
  const i = h.indexOf(from)
  assert.ok(i >= 0, `không thấy «${from}» trong trang`)
  const j = h.indexOf(to, i + from.length)
  assert.ok(j > i, `không thấy «${to}» sau «${from}»`)
  return h.slice(i, j)
}
const ong = (h: string) => region(h, 'id="ong-s03"', 'id="lockdown"')
const danhSach = (h: string) => region(h, 'id="can-chu-y"', ">Sức khoẻ nguồn<")
const conLai = (h: string) => text(h.slice(h.indexOf('id="tren-may-thu"'))).slice(0, 900)
/** Các mục của danh sách theo thứ tự trên trang: [tiêu đề, nhãn, câu chi tiết]. */
const muc = (r: string) =>
  [...r.matchAll(/data-slot="item"[\s\S]*?data-slot="item-title"[^>]*>([\s\S]*?)<\/div>[\s\S]*?data-slot="item-description"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => {
    const nhan = m[1].match(/data-slot="badge"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ""
    return { ten: text(m[1].replace(/<span[^>]*data-slot="badge"[\s\S]*$/, "")).trim(), nhan: text(nhan).trim(), chiTiet: text(m[2]).trim() }
  })
const PART = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
const gioVn = (iso: string) => {
  const p = Object.fromEntries(PART.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} (GMT+7)`
}

// ---- đột biến cho chiều đỏ ----
let seq = 0
function mutantApp(rel: string, fn: (s: string) => string) {
  const p = join(import.meta.dirname, "..", rel)
  const src = readFileSync(p, "utf8")
  const out = fn(src)
  assert.notEqual(out, src, `khuôn đột biến ${rel} không khớp mã nguồn`)
  const dst = p.replace(/\/([^/]+)\.tsx?$/, `/.vh3-mut-${process.pid}-${++seq}-$1.tsx`)
  writeFileSync(dst, out)
  return { path: dst.replace(/\.tsx$/, ""), done: () => rmSync(dst, { force: true }) }
}
type Cha = { rel: string; spec: string }
function mutantChain(la: { rel: string; fn: (s: string) => string }, cha: Cha[]) {
  const made = [mutantApp(la.rel, la.fn)]
  try {
    for (const { rel, spec } of cha) {
      const con = made[made.length - 1].path
      made.push(mutantApp(rel, (s) => s.replace(`"${spec}"`, JSON.stringify(con))))
    }
  } catch (e) {
    made.forEach((m) => m.done())
    throw e
  }
  return { path: made[made.length - 1].path, done: () => made.forEach((m) => m.done()) }
}
const VIEW = "src/components/ops/collections/collections-view.tsx"
const PANEL = "src/components/ops/collections/pipe-panels.tsx"
const GOM = "src/components/ops/collections/cloud-attention.ts"
const DOC = "src/lib/ops-cloud.ts"
const PAGE: Cha[] = [
  { rel: "src/components/ops/collections/collections-content.tsx", spec: "@/components/ops/collections/collections-view" },
  { rel: "src/app/ops/collections/page.tsx", spec: "@/components/ops/collections/collections-content" },
]
const PAGE_DOC: Cha[] = [{ rel: "src/components/ops/collections/collections-content.tsx", spec: "@/lib/ops-cloud" }, PAGE[1]]
/** Chạy `kiem` trên trang dựng từ bản sao đã đổi; phải ném đúng thông điệp ghim. */
async function phaiBat(la: { rel: string; fn: (s: string) => string }, cha: Cha[], p: Payload, kiem: (h: string) => unknown, ghim: string) {
  const m = mutantChain(la, cha)
  try {
    const h = await mo(p, m.path)
    assert.throws(() => kiem(h), (e: Error) => e.message.includes(ghim), `bản phá phải đỏ với «${ghim}»`)
  } finally {
    m.done()
  }
}

// ---- bản tin «mọi thứ ổn» và các phép đổi một đầu vào ----
const NHOM = (gioTruoc: number) => ({
  name: "Nhóm A", seen: 1, passed: 1, skipped: 0, accepted: 1, realPosts7d: 1, mockPosts7d: 0, isMockOnly: false,
  lastSeenAt: new Date(Date.now() - gioTruoc * 3600_000).toISOString(), lastEventAt: null,
})
type Row = { status: string } & Record<string, unknown>
function on(): Payload {
  const q = structuredClone(tin.noi)
  q.blocks.freshness.rows = (q.blocks.freshness.rows as Row[]).map((r) => ({ ...r, status: "fresh", ageHours: 1, sloHours: 48, last: q.pushedAt }))
  q.blocks.lockdown.layers = (q.blocks.lockdown.layers as { layer: string; desc: string }[]).map((l) => ({ ...l, ok: true }))
  q.blocks.lockdown.agentTurnsToday = 0
  q.blocks.s03 = { measured_at: q.blocks.lockdown.measured_at, allowlistEnabled: 1, groups: [NHOM(1)] }
  return q
}
const loiKhoi = (k: string) => (q: Payload) => { q.blocks[k] = { measured_at: q.blocks[k].measured_at, error: "không đo được: thử" } }
const cuKhoi = (k: string) => (q: Payload) => { q.blocks[k].measured_at = shift(q.blocks[k].measured_at, -46) }
/** Ma trận viết trước của E6: [ca, phép đổi đúng một đầu vào, tên phần phải nêu]. */
const DOI: [string, (q: Payload) => void, string][] = [
  ["khối nguồn lỗi", loiKhoi("freshness"), "sức khoẻ nguồn"],
  ["khối nguồn cũ", cuKhoi("freshness"), "sức khoẻ nguồn"],
  ["khối khoá an toàn lỗi", loiKhoi("lockdown"), "khoá an toàn"],
  ["khối khoá an toàn cũ", cuKhoi("lockdown"), "khoá an toàn"],
  ["một lớp chưa kiểm được", (q) => { (q.blocks.lockdown.layers as { ok: boolean | null }[])[2].ok = null }, "khoá an toàn"],
  ["khối nhóm lỗi", loiKhoi("s03"), "nhóm S03"],
  ["khối nhóm cũ", cuKhoi("s03"), "nhóm S03"],
  ["thiếu health", (q) => { delete (q as Record<string, unknown>).health }, "kênh S03"],
  ["cảnh báo im lặng bật", (q) => { q.health.silentAlert24h = true }, "cảnh báo im lặng của ống S03"],
  ["cảnh báo lệch bật", (q) => { q.health.driftAlert24h = true }, "cảnh báo lệch danh sách của ống S03"],
]
const doi = (goc: Payload, f: (q: Payload) => void) => { const q = structuredClone(goc); f(q); return q }
/** Bản tin có đúng một nguồn trễ SLO làm đối chứng thứ tự: DB của lượt có ngày mọi nguồn đều trong hạn. Không chọn S02 (trang ẩn). */
const coNguonTre = (goc: Payload) => doi(goc, (q) => {
  const rows = q.blocks.freshness.rows as Row[]
  const code = rows.map((r) => r.code).find((c) => c !== "S02")
  assert.ok(code, "bản tin không có nguồn nào — không dựng được đối chứng")
  for (const r of rows) Object.assign(r, r.code === code ? { status: "stale", ageHours: 100, sloHours: 48 } : { status: "fresh", ageHours: 1, sloHours: 48 })
})

describe("VH3-AC-1 đứt", () => {
  const CA: [Ten, number][] = [["dut45", 45], ["dut34h", 34 * 60]]
  const kiemDut = (h: string, phut: number) => {
    const o = ong(h)
    assert.ok(dem(o, "Kênh đứt") >= 1, "thiếu Kênh đứt")
    const gio = `đứt từ ${gioVn(T0(phut))}`
    assert.ok(text(o).includes(gio), `sai giờ đứt: khung ống phải có «${gio}»`)
    assert.equal(xanh(o), 0, "khung ống đứt không có gì xanh")
    const ds = muc(danhSach(h))
    const i = ds.findIndex((x) => /^Kênh S03/.test(x.ten))
    assert.ok(i >= 0, "thiếu mục kênh S03")
    assert.equal(ds[i].nhan, "Đứt")
    assert.equal(ds[i].chiTiet, `${gio} · đăng nhập lại ở cổng Ops trên máy thu`)
    const tre = ds.findIndex((x) => x.nhan === "Trễ SLO")
    assert.ok(tre > i, `mục «Đứt» phải đứng trước mọi mục trễ (đứt ${i}, trễ ${tre})`)
  }
  test("VH3-AC-1 đứt: hai chuỗi 45 phút và 34 giờ, nhật ký → bản tin → trang", async () => {
    ready()
    let n = 0
    for (const [k, phut] of CA) {
      await ingest(coNguonTre(tin[k]))
      const { rows: [r] } = await admin.query(`SELECT payload->'health' AS h FROM "${S_CLOUD}".ops_heartbeat WHERE id = 'primary'`)
      assert.equal(r.h.connected, false, `${k}: bản tin mang kênh đứt`)
      assert.equal(r.h.downSince, T0(phut), `${k}: bản tin mang giờ đứt`)
      kiemDut(await dung(), phut)
      n++
    }
    assert.equal(n, CA.length)
    console.log(`VH3-AC-1 ${n}/${CA.length}`)
  })
  test("VH3-AC-1 bản sao bỏ khoá health và bản sao lấy nhịp cuối làm giờ đứt → bắt", async () => {
    ready()
    await phaiBat({ rel: DOC, fn: (s) => s.replace("view.kenhS03 = toCloudKenhS03(f.facts)", "view.kenhS03 = null") }, PAGE_DOC, tin.dut45, (h) => kiemDut(h, 45), "thiếu Kênh đứt")
    await phaiBat({ rel: DOC, fn: (s) => s.replace("gio(d.downSince)", "gio(d.lastHeartbeatAt)") }, PAGE_DOC, tin.dut45, (h) => kiemDut(h, 45), "sai giờ đứt")
  })
  test("VH3-AC-1 bản sao bộ đọc nhật ký chỉ xét nhịp trong 24 giờ → bắt ở chuỗi 34 giờ", async () => {
    ready()
    const goc = join(import.meta.dirname, "../../pipeline/lib/ops-flow.mjs")
    const ten = `.vh3-mut-${process.pid}-ops-flow.mjs`
    const src = readFileSync(goc, "utf8")
    const out = src.replace('if (line.includes(" heartbeat ")) {', 'if (line.includes(" heartbeat ") && now - t <= 86400000) {')
    assert.notEqual(out, src, "khuôn đột biến ops-flow không khớp mã nguồn")
    const dst = join(goc, "..", ten)
    writeFileSync(dst, out)
    try {
      const p = await push(LOG.dut34h, mutantPush("ops-flow-24h.mjs", (s: string) => s.replace("lib/ops-flow.mjs", `lib/${ten}`)))
      const h = await mo(p)
      assert.throws(() => kiemDut(h, 34 * 60), (e: Error) => e.message.includes("sai giờ đứt"), "bản phá phải đỏ với «sai giờ đứt»")
    } finally {
      rmSync(dst, { force: true })
    }
  })
})

const kiemNoi = (h: string, nhipCuoi: string) => {
  const o = ong(h)
  assert.ok(dem(o, "Kênh kết nối") >= 1, "thiếu Kênh kết nối")
  assert.ok(xanh(o) >= 1, "nhãn nối phải xanh")
  assert.ok(text(o).includes(gioVn(nhipCuoi)), "thiếu giờ nhịp cuối")
  assert.equal(dem(h, "đứt từ"), 0, "đứt từ trên kênh đang nối")
  assert.deepEqual(muc(danhSach(h)).filter((x) => /[Kk]ênh S03/.test(x.ten)), [], "không có mục nào về kênh S03")
}
describe("VH3-AC-2 nối", () => {
  test("VH3-AC-2 nối: chuỗi đứt đã qua, nhịp cuối nối 5 phút trước", async () => {
    ready()
    assert.equal(tin.noi.health.connected, true, "tiền đề: bản tin nối")
    kiemNoi(await mo(tin.noi), T0(5))
  })
  test("VH3-AC-2 giờ đứt cũ còn sót: trang đúng, bản sao bỏ điều kiện nối → bắt", async () => {
    ready()
    const p = sua(tin.noi, { downSince: T0(80) })
    kiemNoi(await mo(p), T0(5))
    await phaiBat(
      { rel: DOC, fn: (s) => s.replace("downSince: d.connected ? null : gio(d.downSince)", "downSince: gio(d.downSince), connected: false") },
      PAGE_DOC, p, (h) => assert.equal(dem(h, "đứt từ"), 0, "đứt từ trên kênh đang nối"), "đứt từ trên kênh đang nối",
    )
  })
})

describe("VH3-AC-3 dò trễ", () => {
  const kiemTre = (h: string) => {
    const o = ong(h)
    assert.equal(xanh(o), 0, "xanh khi bộ dò chết")
    assert.ok(dem(o, "Dò trễ") >= 2, "phải có nhãn và Alert «Dò trễ»")
    assert.ok(muc(danhSach(h)).some((x) => /^Dò kênh S03.* trễ$/.test(x.ten)), "thiếu mục «Dò kênh S03 trễ»")
  }
  const kiemKhongTre = (h: string) => {
    assert.ok(xanh(ong(h)) >= 1, "20 phút trở xuống phải xanh")
    assert.equal(dem(h, "Dò trễ"), 0, "dò trễ giả")
  }
  test("VH3-AC-3 dò trễ: 20 phút, 21 phút, bản tin 44 phút tuổi", async () => {
    ready()
    assert.equal(tin.noi21.health.heartbeatAgeMin, 21, "tiền đề: nhịp cách lúc đo 21 phút")
    const CA: [string, Payload, (h: string) => void][] = [
      ["20′", sua(tin.noi21, { heartbeatAgeMin: 20 }), kiemKhongTre],
      ["21′", tin.noi21, kiemTre],
      ["bản tin 44′, nhịp 5′", lui(tin.noi, 44), kiemKhongTre],
    ]
    for (const [, p, kiem] of CA) kiem(await mo(p))
    console.log(`VH3-AC-3 ${CA.length}/${CA.length}`)
  })
  test("VH3-AC-3 bản sao xanh chỉ theo connected, bản sao tính tuổi theo giờ xem → bắt", async () => {
    ready()
    await phaiBat(
      { rel: DOC, fn: (s) => s.replace("k !== null && k.connected && k.heartbeatAgeMin !== null && k.heartbeatAgeMin <= DO_TRE_PHUT", "k !== null && k.connected") },
      [{ rel: PANEL, spec: "@/lib/ops-cloud" }, { rel: VIEW, spec: "@/components/ops/collections/pipe-panels" }, ...PAGE],
      tin.noi21, kiemTre, "xanh khi bộ dò chết",
    )
    await phaiBat(
      { rel: DOC, fn: (s) => s.replace("const heartbeatAgeMin = so(d.heartbeatAgeMin)", "const heartbeatAgeMin = (Date.now() - Date.parse(String(d.lastHeartbeatAt))) / 60_000 + 44") },
      PAGE_DOC, lui(tin.noi, 44), (h) => assert.equal(dem(h, "Dò trễ"), 0, "dò trễ giả"), "dò trễ giả",
    )
  })
})

describe("VH3-AC-4 cũ", () => {
  const kiemCu = (h: string, nhan: string) => {
    assert.equal(dem(h, "Máy thu không đẩy số từ"), 1, "đúng một Alert số cũ")
    assert.ok(dem(ong(h), nhan) >= 1, `giữ chữ «${nhan}»`)
    assert.equal(xanh(ong(h)) + xanh(danhSach(h)), 0, "xanh trên số cũ")
    assert.equal(dem(h, "Mọi thứ ổn"), 0, "số cũ không kết luận ổn")
  }
  test("VH3-AC-4 cũ: bản tin đứt và nối lùi 46 phút", async () => {
    ready()
    const d = await mo(lui(tin.dut45, 46))
    kiemCu(d, "Kênh đứt")
    assert.ok(text(ong(d)).includes(`đứt từ ${gioVn(T0(45))}`), "bản tin cũ vẫn nêu giờ đứt")
    assert.ok(muc(danhSach(d)).some((x) => x.nhan === "Đứt"), "bản tin cũ vẫn có mục «Đứt»")
    kiemCu(await mo(lui(on(), 46)), "Kênh kết nối")
    assert.ok(xanh(ong(await mo(tin.noi))) >= 1, "đối chứng: cùng bản tin tươi thì xanh")
  })
  test("VH3-AC-4 bản sao khung ống không nhận cờ cũ → bắt", async () => {
    ready()
    await phaiBat({ rel: VIEW, fn: (s) => s.replace("cloud={{ kenh: cloud.kenhS03, stale,", "cloud={{ kenh: cloud.kenhS03, stale: false,") }, PAGE, lui(tin.noi, 46), (h) => kiemCu(h, "Kênh kết nối"), "xanh trên số cũ")
  })
})

describe("VH3-AC-5 hỏng", () => {
  test("VH3-AC-5 đọc trường: chỉ nhận đúng kiểu, kênh nối phải biết tuổi nhịp", async () => {
    ready()
    const { toCloudKenhS03 } = await import("../src/lib/ops-cloud")
    const doc = (h: Health) => toCloudKenhS03(sua(tin.noi, h))
    const docDut = (h: Health) => toCloudKenhS03(sua(tin.dut45, h))
    assert.equal(toCloudKenhS03(tin.noi)?.connected, true, "đối chứng: bản tin thật đọc được")
    for (const v of ["true", null, 1, undefined]) assert.equal(doc({ connected: v }), null, `connected ${String(v)}`)
    for (const v of [undefined, null, "5", NaN]) assert.equal(doc({ heartbeatAgeMin: v }), null, `tuổi nhịp ${String(v)}`)
    for (const f of [null, undefined, {}, { health: "x" }, { health: null }]) assert.equal(toCloudKenhS03(f), null)
    assert.equal(doc({ downSince: T0(80) })?.downSince, null, "nối mà còn sót giờ đứt")
    assert.equal(doc({ lastHeartbeatAt: "hỏng" })?.lastHeartbeatAt, null)
    assert.equal(docDut({ downSince: undefined })?.downSince, null)
    assert.equal(docDut({ downSince: "hỏng" })?.connected, false)
  })
  const HONG: [number, string, (() => Payload) | null][] = [
    [1, "không có bản tin", null],
    [2, "thiếu health", () => doi(tin.noi, (q) => { delete (q as Record<string, unknown>).health })],
    [3, "health là chuỗi", () => doi(tin.noi, (q) => { (q as Record<string, unknown>).health = "x" })],
    [4, "connected null", () => sua(tin.noi, { connected: null })],
    [5, "connected là chuỗi", () => sua(tin.noi, { connected: "true" })],
    [6, "tuổi nhịp vắng", () => sua(tin.noi, { heartbeatAgeMin: undefined })],
    [7, "tuổi nhịp null", () => sua(tin.noi, { heartbeatAgeMin: null })],
    [8, "tuổi nhịp là chuỗi", () => sua(tin.noi, { heartbeatAgeMin: "5" })],
    [9, "đứt, giờ đứt vắng", () => sua(tin.dut45, { downSince: undefined })],
    [10, "đứt, giờ đứt hỏng", () => sua(tin.dut45, { downSince: "hỏng" })],
  ]
  const kiemHong = (h: string, so: number) => {
    const o = ong(h)
    if (so <= 8) {
      assert.equal(xanh(o), 0, so === 5 ? "chuỗi thành nối" : "xanh khi không biết tuổi nhịp")
      assert.ok(dem(o, "Chưa có tín hiệu sống") >= 1, `ca ${so}: thiếu «Chưa có tín hiệu sống»`)
      assert.equal(dem(h, "Mọi thứ ổn"), 0, `ca ${so}: không kết luận ổn`)
    } else {
      assert.ok(dem(o, "Kênh đứt") >= 1, `ca ${so}: thiếu «Kênh đứt»`)
      assert.equal(dem(h, "đứt từ"), 0, `ca ${so}: không biết giờ thì không ghi «đứt từ»`)
    }
    assert.equal(dem(o, "Invalid") + dem(o, "NaN"), 0, `ca ${so}: chữ hỏng`)
  }
  test("VH3-AC-5 hỏng: mười bản tin", async () => {
    ready()
    let n = 0
    for (const [so, , f] of HONG) {
      await clear()
      const h = f ? await mo(f()) : await dung()
      kiemHong(h, so)
      if (so === 1) assert.equal(dem(ong(h), "0 tin thấy"), 0, "không bản tin thì không in số 0 chưa đo")
      n++
    }
    assert.ok(xanh(ong(await mo(tin.noi))) >= 1, "đối chứng: bản tin chưa sửa thì xanh")
    console.log(`VH3-AC-5 ${n}/${HONG.length}`)
  })
  test("VH3-AC-5 bản sao nhận connected bằng Boolean, bản sao bỏ kiểm kiểu tuổi nhịp → bắt", async () => {
    ready()
    const boolean = (s: string) => s.replace('if (typeof d.connected !== "boolean") return null\n', "d.connected = Boolean(d.connected)\n")
    await phaiBat({ rel: DOC, fn: boolean }, PAGE_DOC, HONG[4][2]!(), (h) => kiemHong(h, 5), "chuỗi thành nối")
    const boKieu = (s: string) => s.replace("const heartbeatAgeMin = so(d.heartbeatAgeMin)", "const heartbeatAgeMin = Number(d.heartbeatAgeMin ?? 0)")
    for (const i of [5, 6, 7]) await phaiBat({ rel: DOC, fn: boKieu }, PAGE_DOC, HONG[i][2]!(), (h) => kiemHong(h, HONG[i][0]), "xanh khi không biết tuổi nhịp")
  })
})

describe("VH3-AC-6 kết luận", () => {
  const kiemThieu = (h: string, phan: string) => {
    const d = danhSach(h)
    assert.equal(dem(d, "Mọi thứ ổn"), 0, "ổn khi chưa đo")
    assert.ok(dem(d, "Chưa kết luận được") >= 1, "thiếu «Chưa kết luận được»")
    assert.ok(text(d).includes(phan), `phải nêu «${phan}»`)
    assert.equal(xanh(d), 0, "chưa kết luận thì không xanh")
  }
  test("VH3-AC-6 kết luận: đủ đầu vào thì ổn, thiếu một phần thì nêu tên phần ấy", async () => {
    ready()
    const goc = await mo(on())
    assert.deepEqual(muc(danhSach(goc)), [], "đối chứng: không việc nào")
    assert.equal(dem(danhSach(goc), "Mọi thứ ổn"), 1, "đối chứng: đủ đầu vào thì «Mọi thứ ổn»")
    let n = 1
    for (const [, f, phan] of DOI) {
      kiemThieu(await mo(doi(on(), f)), phan)
      n++
    }
    console.log(`VH3-AC-6 kết luận ${n}/${DOI.length + 1}`)
  })
  test("VH3-AC-6 lượt máy tự trả lời chưa đếm được → nêu tên phần ấy", async () => {
    ready()
    kiemThieu(await mo(doi(on(), (q) => { q.blocks.lockdown.agentTurnsToday = null })), "lượt máy tự trả lời")
  })
  const kiemCoViec = (h: string, phan: string) => {
    const d = danhSach(h)
    assert.ok(muc(d).length >= 1, "phải có việc")
    const dau = text(d.slice(0, d.indexOf('data-slot="item"')))
    assert.ok(dau.includes("chưa đo được") && dau.includes(phan), `giấu phần chưa đo: đầu khung phải nêu «${phan}»`)
  }
  /** Thêm một mục việc từ đầu vào KHÁC đầu vào đang đổi. */
  const themViec = (ca: string) => (q: Payload) => {
    if (ca.includes("khoá an toàn") || ca.includes("một lớp")) q.blocks.s03.groups = [NHOM(73)]
    else (q.blocks.lockdown.layers as { ok: boolean | null }[])[0].ok = false
  }
  test("VH3-AC-6 có việc mà thiếu phần: đầu khung vẫn nêu tên phần", async () => {
    ready()
    let n = 0
    for (const [ca, f, phan] of DOI) {
      kiemCoViec(await mo(doi(doi(on(), themViec(ca)), f)), phan)
      n++
    }
    console.log(`VH3-AC-6 có việc ${n}/${DOI.length}`)
  })
  test("VH3-AC-6 đủ việc: năm loại mục, nặng nhất trước", async () => {
    ready()
    const p = doi(on(), (q) => {
      q.health = structuredClone(tin.dut45.health)
      const rows = q.blocks.freshness.rows as (Row & { code: string })[]
      const ma = rows[0].code
      q.blocks.freshness.rows = rows.map((r) => (r.code === ma ? { ...r, status: "stale", ageHours: 99 } : r))
      ;(q.blocks.lockdown.layers as { ok: boolean | null }[])[0].ok = false
      q.blocks.lockdown.agentTurnsToday = 2
      q.blocks.s03.groups = [NHOM(73)]
    })
    assert.deepEqual(muc(danhSach(await mo(p))).map((x) => x.nhan), ["Khẩn", "Hỏng", "Đứt", "Trễ SLO", "Im lặng"])
  })
  test("VH3-AC-6 bản sao kết luận theo số việc, bản sao giấu phần thiếu khi có việc → bắt", async () => {
    ready()
    const LIST = "src/components/ops/collections/attention-list.tsx"
    const cha: Cha[] = [{ rel: VIEW, spec: "@/components/ops/collections/attention-list" }, ...PAGE]
    for (const [, f, phan] of DOI) await phaiBat({ rel: LIST, fn: (s) => s.replace("chuaDo = []", "chuaDo: _bo = []").replace("}) {\n  return (\n    <Frame", "}) {\n  const chuaDo: string[] = []\n  return (\n    <Frame") }, cha, doi(on(), f), (h) => kiemThieu(h, phan), "ổn khi chưa đo")
    await phaiBat({ rel: LIST, fn: (s) => s.replace("` · chưa đo được: ${chuaDo.join(\", \")}`", '""') }, cha, doi(doi(on(), themViec("thiếu health")), DOI[7][1]), (h) => kiemCoViec(h, DOI[7][2]), "giấu phần chưa đo")
  })
})

describe("VH3-AC-7 cảnh báo 24 giờ", () => {
  const kiemCanhBao = (h: string) => {
    const o = ong(h)
    assert.match(text(o), /[Tt]rong 24 giờ qua có cảnh báo im lặng, lệch danh sách.*xem ở máy thu/, "giấu cảnh báo ống S03")
    assert.equal(dem(o, "Cảnh báo im lặng 24h"), 0, "cảnh báo không thành nhãn màu")
    assert.deepEqual(muc(danhSach(h)).filter((x) => /im 24h|lệch nhóm/.test(x.ten)), [], "cờ 24 giờ thành mục")
  }
  test("VH3-AC-7 cảnh báo 24 giờ: một dòng chữ thường, không thành mục", async () => {
    ready()
    assert.deepEqual([tin.canhBao.health.silentAlert24h, tin.canhBao.health.driftAlert24h], [true, true], "tiền đề: bản tin thật mang hai cờ")
    kiemCanhBao(await mo(tin.canhBao))
    assert.equal(dem(ong(await mo(tin.noi)), "có cảnh báo"), 0, "đối chứng: không cờ thì không có dòng này")
  })
  test("VH3-AC-7 phần còn lại: Alert và danh sách đúng theo bản tin", async () => {
    ready()
    const co = await mo(tin.noi)
    assert.ok(co.includes('id="can-chu-y"'))
    assert.doesNotMatch(conLai(co), /Cần chú ý|ống S03/)
    await clear()
    const khong = await dung()
    assert.ok(!khong.includes('id="can-chu-y"'), "không bản tin thì không dựng danh sách")
    assert.match(conLai(khong), /Cần chú ý/)
  })
  test("VH3-AC-7 bản sao đưa hai cờ thành mục, bản sao bỏ dòng cảnh báo → bắt", async () => {
    ready()
    await phaiBat(
      { rel: GOM, fn: (s) => s.replace("silentAlert24h: false", "silentAlert24h: kenh?.imLang24h ?? false").replace("driftAlert24h: false", "driftAlert24h: kenh?.lechDanhSach24h ?? false") },
      [{ rel: VIEW, spec: "@/components/ops/collections/cloud-attention" }, ...PAGE], tin.canhBao, kiemCanhBao, "cờ 24 giờ thành mục",
    )
    await phaiBat({ rel: PANEL, fn: (s) => s.replace("Trong 24 giờ qua có cảnh báo", "") }, [{ rel: VIEW, spec: "@/components/ops/collections/pipe-panels" }, ...PAGE], tin.canhBao, kiemCanhBao, "giấu cảnh báo ống S03")
  })
})
