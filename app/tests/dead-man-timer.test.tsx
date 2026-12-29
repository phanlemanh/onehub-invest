// dead-man-timer.test.tsx — hồ sơ _acceptance/bao-may-thu-chet-dung-hen (HT114) E1, E2, E3: route Vercel cron gọi mỗi 15 phút
// để chạy workflow dead-man.yml. Thuần: không DB, không mạng ngoài. fetch thật, chỉ đổi host api.github.com sang một máy chủ
// ở 127.0.0.1 nên ca treo, đứt kết nối và chuyển hướng là thật; host khác thì ca đỏ. Khoá trong test sinh lúc chạy.
// Mẫu trả lời của lời gọi chạy workflow viết tay theo tài liệu GitHub (200 bản mới, 204 bản cũ).
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import http from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const APP = join(dirname(fileURLToPath(import.meta.url)), "..")
const TEP_ROUTE = "app/src/app/api/v1/ops/dead-man-timer/route.ts"
const TEP_GUARD = "app/src/lib/cron-guard.ts"
const DUONG = "/repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/dispatches"
const URL_ROUTE = "https://onehub-invest.vercel.app/api/v1/ops/dead-man-timer"

const khoaGia = () => randomBytes(24).toString("base64url")
const KHOA_CRON = khoaGia()
const KHOA_GOI = khoaGia()
const KHOA_OPS = khoaGia()

type Get = (req: Request) => Promise<Response>
type LoiGoi = { method: string; url: string; auth: string; than: string }
type TraLoi = (req: http.IncomingMessage, res: http.ServerResponse) => void

// ---- GitHub giả ----
const so: LoiGoi[] = []
const hostLa: string[] = []
let traLoi: TraLoi = (_q, r) => void r.writeHead(204).end()
const sv = http.createServer((req, res) => {
  let than = ""
  req.on("data", (d) => (than += d))
  req.on("end", () => {
    so.push({ method: req.method ?? "", url: req.url ?? "", auth: req.headers.authorization ?? "", than })
    traLoi(req, res)
  })
})
const noiKhac: string[] = [] // máy chủ thứ hai: đích của lời chuyển hướng, không được nhận gì
const svKhac = http.createServer((req, res) => {
  noiKhac.push(req.headers.authorization ?? "")
  res.writeHead(204).end()
})
const cong = (s: http.Server) => (s.address() as AddressInfo).port

const fetchThat = globalThis.fetch
const nhatKy: string[] = []
const dongTho: string[] = [] // ghi thẳng ra stdout, stderr; lẫn cả lời của bộ chạy test nên chỉ dùng để tìm khoá
const KENH = ["log", "error", "warn", "info", "debug", "trace"] as const
const consoleThat = Object.fromEntries(KENH.map((k) => [k, console[k]]))
const TAM = mkdtempSync(join(tmpdir(), "ht114-timer-"))
let GET: Get
let maxDuration: number
// Bộ kiểm sổ có await ở cấp tệp nên nạp động (tsx dịch tệp test sang CommonJS).
let importClosure: (vao: string, files: Record<string, string>) => string[]
let loadFiles: () => Record<string, string>

before(async () => {
  const m = await import("../../scripts/check-api-surface.mjs")
  importClosure = m.importClosure
  loadFiles = () => m.loadFiles() as Record<string, string>
  await new Promise<void>((r) => sv.listen(0, "127.0.0.1", () => r()))
  await new Promise<void>((r) => svKhac.listen(0, "127.0.0.1", () => r()))
  globalThis.fetch = (async (vao: RequestInfo | URL, init?: RequestInit) => {
    const u = new URL(vao instanceof Request ? vao.url : String(vao))
    if (u.origin !== "https://api.github.com") {
      hostLa.push(u.origin)
      throw new TypeError(`host lạ ${u.origin}`)
    }
    return fetchThat(`http://127.0.0.1:${cong(sv)}${u.pathname}${u.search}`, init)
  }) as typeof fetch
  process.env.DATABASE_URL = "postgres://127.0.0.1:9/khong" // không ai nghe: route chạm DB là hỏng
  process.env.OPS_API_TOKEN = KHOA_OPS
  ;({ GET, maxDuration } = (await import("@/app/api/v1/ops/dead-man-timer/route")) as { GET: Get; maxDuration: number })
})

after(async () => {
  globalThis.fetch = fetchThat
  for (const s of [sv, svKhac]) {
    s.closeAllConnections()
    await new Promise((r) => s.close(r))
  }
  rmSync(TAM, { recursive: true, force: true })
})

type MoiTruong = { cron?: string; goi?: string }
const DU: MoiTruong = { cron: KHOA_CRON, goi: KHOA_GOI }

/** Một lời gọi route với môi trường và header cho trước; gom mọi thứ route nói ra. */
async function goi(get: Get, { mt = DU, header = { authorization: `Bearer ${KHOA_CRON}` }, url = URL_ROUTE }: { mt?: MoiTruong; header?: Record<string, string>; url?: string } = {}) {
  const dat = (ten: string, v?: string) => (v === undefined ? delete process.env[ten] : (process.env[ten] = v))
  dat("CRON_SECRET", mt.cron)
  dat("DEAD_MAN_DISPATCH_TOKEN", mt.goi)
  const dau = so.length
  const dauNk = nhatKy.length
  const dauTho = dongTho.length
  for (const k of KENH) console[k] = (...a: unknown[]) => void nhatKy.push(a.map(String).join(" "))
  // Ghi thẳng ra stdout/stderr cũng là nhật ký trên Vercel; vẫn cho đi tiếp vì bộ chạy test dùng chung stdout.
  const ghiThat = [process.stdout, process.stderr].map((l) => [l, l.write] as const)
  for (const [l, w] of ghiThat) l.write = ((...a: Parameters<typeof w>) => (dongTho.push(typeof a[0] === "string" ? a[0] : Buffer.from(a[0]).toString("latin1")), w.apply(l, a))) as typeof w
  const t0 = performance.now()
  try {
    const res = await get(new Request(url, { headers: header }))
    const than = await res.text()
    const noi = [than, JSON.stringify([...res.headers]), ...nhatKy.slice(dauNk), ...dongTho.slice(dauTho)].join("\n")
    return { status: res.status, than, noi, nk: nhatKy.slice(dauNk), loi: so.slice(dau), ms: performance.now() - t0 }
  } finally {
    Object.assign(console, consoleThat)
    for (const [l, w] of ghiThat) l.write = w
  }
}

const lo = (noi: string) => [KHOA_CRON, KHOA_GOI].some((k) => noi.includes(k))

/** Bản chép của route và cổng khoá trong thư mục tạm, sửa một chỗ — chỗ neo mất thì ném. */
async function banChep(ten: string, sua: { route?: [string, string]; guard?: [string, string] }): Promise<Get> {
  const thay = (src: string, cap?: [string, string]) => {
    if (!cap) return src
    assert.ok(src.includes(cap[0]), `chỗ neo của bản chép «${ten}» không còn: ${cap[0]}`)
    return src.replace(cap[0], () => cap[1])
  }
  const d = mkdtempSync(join(TAM, "ban-"))
  writeFileSync(join(d, "cron-guard.mts"), thay(readFileSync(join(APP, "..", TEP_GUARD), "utf8"), sua.guard))
  writeFileSync(join(d, "route.mts"), thay(readFileSync(join(APP, "..", TEP_ROUTE), "utf8"), sua.route).replace("@/lib/cron-guard", "./cron-guard.mts"))
  return ((await import(pathToFileURL(join(d, "route.mts")).href)) as { GET: Get }).GET
}

// ---- AC-1 ----
/** Lỗi có tên của AC-1; rỗng = đạt. */
async function soatGoi(get: Get): Promise<string[]> {
  const loi: string[] = []
  for (const ma of [200, 204]) {
    traLoi = (_q, r) => void r.writeHead(ma, { "content-type": "application/json" }).end(ma === 200 ? '{"workflow_run_id":1}' : undefined)
    const k = await goi(get)
    if (k.status !== 200) loi.push(`GitHub ${ma}: route trả ${k.status}`)
    if (k.loi.length !== 1) loi.push(`GitHub ${ma}: ${k.loi.length} lời gọi, muốn 1`)
    const l = k.loi[0]
    if (l && (l.method !== "POST" || l.url !== DUONG)) loi.push(`sai đường: ${l.method} ${l.url}`)
    if (l && l.than !== '{"ref":"main"}') loi.push(`ref bị đổi: ${l.than}`)
    if (l && l.auth !== `Bearer ${KHOA_GOI}`) loi.push("lời gọi không mang khoá gọi")
  }
  const k = await goi(get, { url: `${URL_ROUTE}?repo=ai/khac&ref=nhanh-la&workflow=deploy.yml` })
  if (k.loi[0]?.url !== DUONG) loi.push(`đường bị đổi: ${k.loi[0]?.url}`)
  if (k.loi[0]?.than !== '{"ref":"main"}') loi.push(`ref bị đổi: ${k.loi[0]?.than}`)
  return loi
}
const soatDong = (files: Record<string, string>) =>
  importClosure(TEP_ROUTE, files)
    .filter((f) => ["app/src/lib/db.ts", "app/src/lib/ops-access.ts", "app/src/lib/token-may.ts"].includes(f))
    .map((f) => `đọc cơ sở dữ liệu: ${f}`)

test("HT114-AC-1 khoá đúng: đúng một lời gọi chạy dead-man.yml trên main, 200 hay 204 đều là xong, URL không đổi được đích", async () => {
  assert.deepEqual(await soatGoi(GET), [])
  assert.deepEqual(hostLa, [])
})

test("HT114-AC-1 route không nạp mã đọc cơ sở dữ liệu", () => {
  const files = loadFiles()
  assert.ok(files[TEP_ROUTE], "không thấy route trên đĩa")
  assert.deepEqual(importClosure(TEP_ROUTE, files).sort(), [TEP_ROUTE, TEP_GUARD].sort())
  assert.deepEqual(soatDong(files), [])
})

test("chiều đỏ HT114-AC-1: ref đọc từ URL → «ref bị đổi»; nạp lib/db → «đọc cơ sở dữ liệu»", async () => {
  const get = await banChep("ref từ URL", { route: ['ref: "main"', 'ref: new URL(req.url).searchParams.get("ref") ?? "main"'] })
  const loi = await soatGoi(get)
  assert.ok(loi.length > 0 && loi.every((x) => x.startsWith("ref bị đổi")), loi.join(" | "))
  const files = loadFiles()
  assert.deepEqual(soatDong({ ...files, [TEP_ROUTE]: `import { pool } from "@/lib/db"\n${files[TEP_ROUTE]}` }), ["đọc cơ sở dữ liệu: app/src/lib/db.ts"])
})

// ---- AC-2: bảng viết trước ----
type O = { ten: string; mt?: MoiTruong; header: Record<string, string>; muon: number }
const saiCungDai = KHOA_CRON.slice(0, -1) + (KHOA_CRON.endsWith("A") ? "B" : "A")
const TU_CHOI: O[] = [
  { ten: "không header", header: {}, muon: 401 },
  { ten: "Bearer rỗng", header: { authorization: "Bearer " }, muon: 401 },
  { ten: "khoá sai cùng độ dài", header: { authorization: `Bearer ${saiCungDai}` }, muon: 401 },
  { ten: "khoá sai khác độ dài", header: { authorization: `Bearer ${KHOA_CRON}x` }, muon: 401 },
  { ten: "khoá đúng thiếu chữ Bearer", header: { authorization: KHOA_CRON }, muon: 401 },
  { ten: "cookie phiên người", header: { cookie: `session=${khoaGia()}` }, muon: 401 },
  { ten: "khoá Ops chung", header: { authorization: `Bearer ${KHOA_OPS}` }, muon: 401 },
  { ten: "môi trường thiếu khoá cron", mt: { goi: KHOA_GOI }, header: { authorization: "Bearer undefined" }, muon: 503 },
  { ten: "môi trường thiếu khoá gọi", mt: { cron: KHOA_CRON }, header: { authorization: `Bearer ${KHOA_CRON}` }, muon: 503 },
  { ten: "môi trường thiếu cả hai", mt: {}, header: { authorization: "Bearer undefined" }, muon: 503 },
]
const KHOA_TRONG: O[] = [
  { ten: "môi trường thiếu cả hai, lời gọi «Bearer »", mt: {}, header: { authorization: "Bearer " }, muon: 503 },
  { ten: "khoá cron là chuỗi rỗng, lời gọi «Bearer »", mt: { cron: "", goi: KHOA_GOI }, header: { authorization: "Bearer " }, muon: 503 },
  { ten: "khoá cron ngắn hơn 16 ký tự", mt: { cron: "ngan-qua", goi: KHOA_GOI }, header: { authorization: "Bearer ngan-qua" }, muon: 503 },
  { ten: "khoá gọi là chuỗi rỗng", mt: { cron: KHOA_CRON, goi: "" }, header: { authorization: `Bearer ${KHOA_CRON}` }, muon: 503 },
]

async function soatChan(get: Get): Promise<string[]> {
  traLoi = (_q, r) => void r.writeHead(204).end()
  const loi: string[] = []
  for (const o of [...TU_CHOI, ...KHOA_TRONG]) {
    const k = await goi(get, o)
    if (k.loi.length) loi.push(`${o.muon === 503 ? "môi trường thiếu khoá mà vẫn gọi" : "sai khoá mà vẫn gọi"}: ${o.ten}`)
    else if (k.status !== o.muon) loi.push(`${o.ten}: ${k.status}, muốn ${o.muon}`)
    if (lo(k.noi)) loi.push(`lộ khoá: ${o.ten}`)
  }
  return loi
}

test("HT114-AC-2 mười ô từ chối cùng bốn ô khoá trống: 401 hay 503, 0 lời gọi ra ngoài, 0 chỗ có khoá", async () => {
  assert.equal(TU_CHOI.length, 10)
  assert.deepEqual(await soatChan(GET), [])
})

test("HT114-AC-2 đối chứng cùng khuôn: khoá đúng thì 200 và đúng một lời gọi", async () => {
  traLoi = (_q, r) => void r.writeHead(204).end()
  const k = await goi(GET)
  assert.deepEqual([k.status, k.loi.length, lo(k.noi)], [200, 1, false])
})

test("chiều đỏ HT114-AC-2: bỏ bước kiểm khoá trống → «môi trường thiếu khoá mà vẫn gọi»", async () => {
  const get = await banChep("bỏ kiểm khoá cron trống", { guard: ["if (!khoa || khoa.length < DAI_TOI_THIEU)", "if (false)"] })
  const loi = await soatChan(get)
  assert.ok(loi.some((x) => x === "môi trường thiếu khoá mà vẫn gọi: môi trường thiếu khoá cron"), loi.join(" | "))
  const get2 = await banChep("bỏ kiểm khoá gọi trống", { route: ["if (!khoaGoi)", "if (false)"] })
  const loi2 = await soatChan(get2)
  assert.ok(loi2.some((x) => x === "môi trường thiếu khoá mà vẫn gọi: môi trường thiếu khoá gọi"), loi2.join(" | "))
})

// ---- AC-3 ----
const thanLoi = () => JSON.stringify({ message: `Bad credentials ${KHOA_GOI} ${KHOA_CRON}` }) // GitHub giả nhét khoá vào thân lỗi
const traMa = (ma: number): TraLoi => (_q, r) => void r.writeHead(ma, { "content-type": "application/json" }).end(thanLoi())
const HONG: { ten: string; ma: string; tra: TraLoi }[] = [
  ...[401, 403, 404, 422, 500].map((m) => ({ ten: `GitHub trả ${m}`, ma: String(m), tra: traMa(m) })),
  { ten: "đóng kết nối", ma: "mang", tra: (q) => void q.socket.destroy() },
  { ten: "chuyển hướng sang host khác", ma: "mang", tra: (_q, r) => void r.writeHead(307, { location: `http://127.0.0.1:${cong(svKhac)}/x` }).end() },
]

async function soatHong(get: Get, ca = HONG): Promise<string[]> {
  const loi: string[] = []
  for (const h of ca) {
    traLoi = h.tra
    const k = await goi(get)
    if (k.status !== 502) loi.push(`${h.ten}: route trả ${k.status}`)
    if (lo(k.noi)) loi.push(`lộ khoá: ${h.ten}`)
    else if (k.than !== JSON.stringify({ ok: false, ma: h.ma })) loi.push(`${h.ten}: thân ${k.than}`)
    else if (k.nk.join("|") !== `dead-man-timer: ${h.ma}`) loi.push(`${h.ten}: nhật ký ${k.nk.join("|")}`)
    if (k.loi.length !== 1) loi.push(`${h.ten}: ${k.loi.length} lời gọi, muốn 1`)
    if (k.ms > 15000) loi.push(`${h.ten}: ${Math.round(k.ms)} ms, quá 15 giây`)
  }
  return loi
}

test("HT114-AC-3 GitHub từ chối, lỗi, đứt hay chuyển hướng: 502 nêu mã, đúng một lời gọi, không lộ khoá, không theo chuyển hướng", async () => {
  assert.deepEqual(await soatHong(GET), [])
  assert.deepEqual(noiKhac, [], "khoá đi theo lời chuyển hướng")
})

test("HT114-AC-3 GitHub treo không trả lời: 502 «het-gio» trong 15 giây, không gọi lại", async () => {
  const t0 = performance.now()
  assert.deepEqual(await soatHong(GET, [{ ten: "treo", ma: "het-gio", tra: () => {} }]), [])
  // Vercel cắt hàm ở maxDuration: phải còn chỗ sau trần gọi, không thì 502 «het-gio» không bao giờ ra tới ngoài.
  assert.ok(performance.now() - t0 < (maxDuration - 2) * 1000 && maxDuration <= 15, `maxDuration ${maxDuration} giây`)
})

test("chiều đỏ HT114-AC-3: chép nguyên thân lỗi của GitHub ra ngoài → «lộ khoá»", async () => {
  const get = await banChep("chép thân lỗi", { route: ["ma = String(res.status)", "ma = await res.text()"] })
  const loi = await soatHong(get, HONG.slice(0, 1))
  assert.deepEqual(loi, ["lộ khoá: GitHub trả 401"])
  for (const cach of ["console.debug(khoaGoi)", "process.stdout.write(khoaGoi + String.fromCharCode(10))"]) {
    const g = await banChep(cach, { route: ["console.log(`dead-man-timer: ${ma}`)", `console.log(\`dead-man-timer: \${ma}\`)\n  ${cach}`] })
    assert.deepEqual(await soatHong(g, HONG.slice(0, 1)), ["lộ khoá: GitHub trả 401"], cach)
  }
})
