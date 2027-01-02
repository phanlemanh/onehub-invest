// do-trinh-duyet.mjs — TV19 E7, E9: mở ba trang Ops bằng trình duyệt thật trên bản production, quét tên nguồn trong mã trang và trong mọi tệp JS tải về, so với main.
// Chỉ chạy trên M5, trên DB của riêng lượt (chay-m5.sh man), vì nó cất bảng tầng A của DB ấy đi cho giống cloud. Sổ tên đọc từ DB vào bộ nhớ: nhật ký và tệp kết quả chỉ
// có mã và số đếm. Kết quả và ảnh ở .acceptance-runs/ops-cloud-nhan-nguon-bang-ma/man/. Thoát 0 mọi vế đạt · 1 có vế không đạt · 2 không dựng hay không mở được.
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { createRequire } from "node:module"
import { createServer } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs"
import { captureOpsFacts } from "../../../pipeline/scripts/capture-ops-facts.mjs"
import { ensureAccount } from "../../../scripts/dev-ops-account.mjs"
import { batTrinhDuyet, timPlaywright } from "../../../scripts/lib/ops-app.mjs"
import { loginState } from "../../../scripts/ui-capture-login.mjs"

const DAY = path.dirname(fileURLToPath(import.meta.url)), GOC = path.resolve(DAY, "../../.."), RA = path.join(GOC, ".acceptance-runs/ops-cloud-nhan-nguon-bang-ma/man")
const url = process.env.DATABASE_URL ?? ""
if (!/@(localhost|127\.0\.0\.1):\d+\/oneinvest_suite_tv19_man/.test(url)) { console.error("do-trinh-duyet: chỉ chạy trên DB của riêng lượt, gọi qua chay-m5.sh man"); process.exit(2) }
const SHA_MAIN = JSON.parse(readFileSync(path.join(DAY, "chu-truoc.json"), "utf8")).sha
const TRANG = { "Nguồn": "/ops/sources", "Thu thập": "/ops/collections", "Chất lượng": "/ops/quality" }
const TIEU_DE = { "Nguồn": "Nguồn dữ liệu", "Thu thập": "Thu thập", "Chất lượng": "Chất lượng dữ liệu" }
const CAU_MOI = "Quản trị nguồn: tài khoản thu, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ."

rmSync(RA, { recursive: true, force: true })
mkdirSync(RA, { recursive: true })
const tam = mkdtempSync(path.join(tmpdir(), "tv19-man-")), T0 = Date.now()
const dong = []
const bao = (chu) => { const d = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ${chu}`; dong.push(d); console.log(d) }
let hong = 0
const ve = (ok, chu) => { if (!ok) hong++; bao(`${ok ? "ĐẠT  " : "HỎNG "} ${chu}`) }
const ket = { sha: execFileSync("git", ["rev-parse", "HEAD"], { cwd: GOC, encoding: "utf8" }).trim(), shaMain: SHA_MAIN, chupLuc: new Date().toISOString(), cloud: {}, main: {}, mayThu: {}, smoke: {} }

// ---------- sổ tên và phép quét ----------
const pg = createRequire(path.join(GOC, "app/package.json"))("pg")
const db = new pg.Client({ connectionString: url })
await db.connect()
const { rows: so } = await db.query("SELECT code, real_name, coalesce(source_ids, '{}') AS ids, match_whole FROM source_registry ORDER BY code")
const SO = so.flatMap((r) => [...new Set([r.real_name, ...r.ids])].filter(Boolean).map((t) => ({ code: r.code, realName: t, wholeOnly: r.match_whole === true })))
let nhom = []
// Danh sách tên bot của chính thư viện Next (nằm trong khung chạy của mọi trang, cả main): chữ của thư viện, không nói nguồn nào của ta. Miễn ĐÚNG nguyên biểu thức ấy, đếm riêng.
const BOT_NEXT = createRequire(path.join(GOC, "app/package.json"))("next/dist/shared/lib/router/utils/html-bots").HTML_LIMITED_BOT_UA_RE.source
// Khoá cứng nội dung danh sách: thư viện thêm, bớt hay đổi một tên thì băm lệch và vế dưới đỏ, phải người xem lại.
const BAM_BOT = "e892177f06c6ec94aa081332ae6b13cba1447cbee8df6f9d3b71203da4eab2ff"
const thoat = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
/** Ngữ cảnh đã che của từng chỗ — chỉ vào soi.txt ở .acceptance-runs, để biết chỗ lọt nằm đâu. */
const soi = []
const ghiSoi = (noi, text) => { for (const h of findSourceNames(text, SO).slice(0, 40)) soi.push(`${noi} · ${h.code} · ${che(text.slice(Math.max(0, h.start - 90), h.start)).replace(/\s+/g, " ")}⟦${h.code}⟧${che(text.slice(h.end, h.end + 50)).replace(/\s+/g, " ")}`) }
/** Số chỗ theo mã; chỗ nằm trong tên nhóm S03 (tầng C) đếm riêng ở `nhom`. */
function quet(text) {
  let khong = text.replaceAll(BOT_NEXT, " ")
  for (const t of nhom) for (const d of new Set([t, thoat(t), JSON.stringify(t).slice(1, -1), JSON.stringify(JSON.stringify(t)).slice(3, -3)])) khong = khong.replaceAll(d, " nhóm ")
  const dem = (s) => findSourceNames(s, SO).length
  const ma = {}
  for (const h of findSourceNames(khong, SO)) ma[h.code] = (ma[h.code] ?? 0) + 1
  const cho = Object.values(ma).reduce((a, b) => a + b, 0), thuVien = dem(text) - dem(text.replaceAll(BOT_NEXT, " "))
  return { cho, ma, thuVien, nhom: dem(text) - cho - thuVien }
}
const cong = (ds) => ds.reduce((a, b) => { for (const [k, n] of Object.entries(b.ma)) a.ma[k] = (a.ma[k] ?? 0) + n; return { cho: a.cho + b.cho, nhom: a.nhom + b.nhom, thuVien: a.thuVien + b.thuVien, ma: a.ma } }, { cho: 0, nhom: 0, thuVien: 0, ma: {} })
const che = (s) => { let ra = "", a = 0; for (const h of findSourceNames(s, SO)) { if (h.start < a) continue; ra += s.slice(a, h.start) + `⟦${h.code}⟧`; a = h.end } return ra + s.slice(a) }

// ---------- dựng bản production ----------
const con = new Set()
const thu = (goi) => execFileSync("bash", ["-c", `cd '${GOC}/${goi}/node_modules' && pwd -P`], { encoding: "utf8" }).trim()
const moi = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", HOME: path.join(tam, "nha") }
for (const k of ["CI", "VERCEL", "BASE_URL"]) delete moi[k]
mkdirSync(moi.HOME)
const next = (cay, a, env = {}) => {
  const f = openSync(path.join(tam, `next-${path.basename(cay)}.log`), "a")
  const c = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...a], { cwd: path.join(cay, "app"), env: { ...moi, ...env }, stdio: ["ignore", f, f], detached: true })
  con.add(c)
  c.on("exit", () => con.delete(c))
  return c
}
async function dung(ten, nguon) {
  const cay = path.join(tam, ten)
  mkdirSync(cay)
  execFileSync("bash", ["-c", `set -euo pipefail; ${nguon} | tar -x -C '${cay}'; cp -cR '${thu("app")}' '${cay}/app/node_modules' 2>/dev/null || cp -R '${thu("app")}' '${cay}/app/node_modules'`], { cwd: GOC, stdio: ["ignore", "inherit", "inherit"] })
  for (const g of ["pipeline", "agent"]) try { symlinkSync(thu(g), path.join(cay, g, "node_modules")) } catch { /* gói không có thư viện riêng */ }
  const c = next(cay, ["build"])
  if (await new Promise((r) => c.on("exit", r)) !== 0) throw new Error(`next build ${ten} hỏng: ${che(readFileSync(path.join(tam, `next-${ten}.log`), "utf8").trim().split("\n").slice(-8).join(" | "))}`)
  bao(`dựng xong bản ${ten}`)
  return cay
}
async function chay(cay, env) {
  const cong = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)) }) })
  const c = next(cay, ["start", "-H", "127.0.0.1", "-p", String(cong)], env), goc = `http://localhost:${cong}`
  for (let i = 0; i < 90 && c.exitCode === null; i++) {
    if (await fetch(`${goc}/login`).then((r) => r.ok, () => false)) return { goc, tat: () => { try { process.kill(-c.pid, "SIGTERM") } catch { /* đã thoát */ } } }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error("next start không trả lời")
}

// ---------- mở trang ----------
let tk, browser
/** Mở một trang với bộ nhớ đệm trống. `nap`: cho trình duyệt nạp trước các trang khác hay không. */
async function mo(goc, duong, { nap = false, lam, nhan = "" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, storageState: await loginState({ base: goc, ...tk }) })
  try {
    const p = await ctx.newPage(), js = new Map(), cho = [], loi = [], noi = `${nhan} ${duong}`
    if (!nap) await p.route("**/*", (r) => { const h = r.request().headers(); return h["next-router-prefetch"] || h.purpose === "prefetch" || h["next-router-segment-prefetch"] ? r.abort() : r.continue() })
    p.on("response", (r) => { if (r.request().resourceType() === "script" || /\.js(\?|$)/.test(r.url())) cho.push(r.text().then((t) => js.set(new URL(r.url()).pathname, t), () => js.set(new URL(r.url()).pathname, null))) })
    p.on("response", (r) => { if (r.status() >= 400) loi.push(`${r.status()} ${che(new URL(r.url()).pathname)}`) })
    p.on("pageerror", (e) => loi.push(che(e.message).slice(0, 160)))
    p.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED|the server responded with a status/.test(m.text())) loi.push(che(m.text()).slice(0, 160)) })
    await p.goto(goc + duong, { waitUntil: "networkidle", timeout: 120_000 })
    await p.waitForFunction(() => !document.querySelector('main [data-slot="skeleton"]'), null, { timeout: 60_000 }).catch(async () => loi.push(`khung tải còn trên trang sau 60 giây ở: ${che(await p.evaluate(() => [...new Set([...document.querySelectorAll('main [data-slot="skeleton"]')].map((x) => (x.closest('[data-slot="frame"],section,[id]')?.innerText ?? "").trim().split("\n")[0]))].join(", ")))}`))
    const ma = async () => p.evaluate(() => document.documentElement.outerHTML)
    ghiSoi(noi, await ma())
    const ra = { html: quet(await ma()), h1: await p.locator("h1").first().textContent(), loi, js }
    ra.hang = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("main table")].map((b, i) => [b.querySelector("th[data-col-id]")?.getAttribute("data-col-id") + "#" + i, b.querySelectorAll("tbody tr").length])))
    if (lam) Object.assign(ra, await lam(p, ma))
    await p.waitForLoadState("networkidle")
    await Promise.all(cho)
    return ra
  } finally { await ctx.close() }
}
/** Ảnh cả trang; địa chỉ email, số điện thoại và tên nguồn thật (trang Nguồn ở máy thu) được thay trước khi chụp, vì ảnh có thể vào hồ sơ. */
async function chup(p, ten, { caTrang = true } = {}) {
  await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/@[\w.-]+\.\w+/.test(w.currentNode.data)) w.currentNode.data = "•••" })
  const o = await p.evaluateHandle(() => { const ra = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.trim()) ra.push(w.currentNode); return ra })
  const chu = await o.evaluate((ds) => ds.map((n) => n.data))
  await o.evaluate((ds, moi) => ds.forEach((n, i) => { if (n.data !== moi[i]) n.data = moi[i] }), chu.map((c) => che(c).replace(/(?:\+?84|0)[\d .]{8,12}\d/g, "•••")))
  // Gợi ý trong ô nhập cũng hiện trong ảnh mà không nằm ở chữ của trang.
  const goiY = await p.evaluate(() => [...document.querySelectorAll("[placeholder]")].map((e) => e.getAttribute("placeholder")))
  await p.evaluate((moi) => [...document.querySelectorAll("[placeholder]")].forEach((e, i) => e.setAttribute("placeholder", moi[i])), goiY.map(che))
  const sach = quet(await p.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll("[placeholder],input,textarea")].flatMap((e) => [e.getAttribute("placeholder") ?? "", e.value ?? ""])].join("\n")))
  ve(sach.cho === 0, `ảnh ${ten}: chữ trong ảnh ${sach.cho} chỗ mang tên`)
  const con = await p.evaluate(() => /[\w.+-]+@[\w-]+\.\w+/.test(document.body.innerText))
  ve(!con, `ảnh ${ten}: không có email`)
  // Khung Ops cuộn bên trong, nên kéo cửa sổ cao bằng nội dung rồi mới chụp.
  if (!caTrang) { await p.screenshot({ path: path.join(RA, `${ten}.png`) }); return }
  const cao = await p.evaluate(() => Math.max(...[...document.querySelectorAll("main, main *")].map((e) => e.scrollHeight), document.documentElement.scrollHeight))
  await p.setViewportSize({ width: 1280, height: Math.min(9000, Math.max(900, cao + 120)) })
  await p.waitForTimeout(500)
  await p.screenshot({ path: path.join(RA, `${ten}.png`) })
  await p.setViewportSize({ width: 1280, height: 900 })
}
const gon = (ra) => ({ html: ra.html, h1: ra.h1?.trim(), hang: ra.hang, loi: ra.loi })
async function baTrang(goc, { anh, trang = TRANG }) {
  const ra = {}
  for (const [ten, duong] of Object.entries(trang)) {
    const rieng = await mo(goc, duong, { lam: async (p) => { const cau = await p.evaluate(() => document.querySelector("main")?.innerText ?? ""); if (anh) await chup(p, `${anh}-${duong.split("/").pop()}`); return { cau } } })
    const du = await mo(goc, duong, { nap: true })
    const cuaTrang = [...rieng.js], napTruoc = [...du.js].filter(([u]) => !rieng.js.has(u))
    ra[ten] = { ...gon(rieng), cauMoi: rieng.cau.includes(CAU_MOI), js: { tep: cuaTrang.length, khongDoc: cuaTrang.filter(([, t]) => t === null).length, ...cong(cuaTrang.map(([, t]) => quet(t ?? ""))) }, napTruoc: { tep: napTruoc.length, ...cong(napTruoc.map(([, t]) => quet(t ?? ""))) } }
    const x = ra[ten]
    bao(`${ten}: mã trang ${x.html.cho} chỗ ${JSON.stringify(x.html.ma)}, tên nhóm ${x.html.nhom}; ${x.js.tep} tệp JS ${x.js.cho} chỗ ${JSON.stringify(x.js.ma)}, danh sách bot của Next ${x.js.thuVien}; nạp trước ${x.napTruoc.tep} tệp ${x.napTruoc.cho} chỗ ${JSON.stringify(x.napTruoc.ma)}`)
  }
  return ra
}

const CHI_MAY_THU = /^(stg_.*|source_registry|review_queue|user_events|user_profile|[a-z]+_snapshots)$/
try {
  const tim = timPlaywright(GOC)
  if (!tim) throw new Error("không có playwright-core")
  browser = await batTrinhDuyet(tim.pw.chromium)
  const a = await ensureAccount(db, {})
  tk = { email: a.email, password: a.password }
  const cap = await captureOpsFacts({ env: { DATABASE_URL: url, OPS_FACTS_NOW: new Date().toISOString() } })
  if (cap.code !== 0 || !cap.payload) throw new Error(`bên ghi không dựng được bản tin (mã ${cap.code}): ${che(cap.stderr).slice(0, 300)}`)
  await db.query("INSERT INTO ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now()) ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, pushed_at = EXCLUDED.pushed_at", [cap.payload])
  const gom = (v) => { if (Array.isArray(v)) v.forEach(gom); else if (v && typeof v === "object") { if (typeof v.name === "string" && "seen" in v) nhom.push(v.name.trim()); Object.values(v).forEach(gom) } }
  gom(cap.payload)
  nhom = [...new Set(nhom)].filter((t) => t.length >= 3).sort((x, y) => y.length - x.length)
  bao(`sổ tên ${so.length} mã, ${SO.length} tên; bản tin có ${nhom.length} nhóm S03`)
  ve(quet(`x ${SO[0].realName} y`).cho > 0, "phép quét bắt được tên trong sổ")
  ve(createHash("sha256").update(BOT_NEXT).digest("hex") === BAM_BOT, "danh sách tên bot của thư viện Next đúng bản đã xem")

  const nay = await dung("nay", "git ls-files -z -co --exclude-standard app pipeline scripts agent db collector/package.json ':(glob)_acceptance/*/rang/**' ':(glob)_acceptance/*/probes/**' | tar --null -T - -cf -")
  symlinkSync(path.dirname(createRequire(path.join(tim.tu, "package.json")).resolve("playwright-core/package.json")).replace(/\/playwright-core$/, ""), path.join(nay, "collector/node_modules"))
  const cu = await dung("main", `git archive ${SHA_MAIN}`)

  // ---- máy thu ----
  const mt = await chay(nay, {})
  ket.mayThu["Thu thập"] = await mo(mt.goc, TRANG["Thu thập"], { nhan: "máy thu nay", lam: async (p, ma) => {
    const tab = []
    for (const nut of await p.locator("#luong button").all()) {
      const chu = (await nut.textContent())?.trim() ?? ""
      if (!/^(Listing|S03\b)/.test(chu)) continue
      await nut.click()
      await p.waitForTimeout(600)
      tab.push({ tab: chu.slice(0, 3), ...quet(await ma()) })
    }
    await chup(p, "E7-step4-may-thu-collections")
    return { tab }
  } })
  ket.mayThu["Nguồn"] = await mo(mt.goc, TRANG["Nguồn"], { nhan: "máy thu nay", lam: async (p) => {
    const chu = await p.evaluate(() => document.querySelector("main").innerText)
    await chup(p, "E9-step2-may-thu-sources")
    const truoc = await p.locator('[data-slot="switch"]').count()
    await p.getByRole("button", { name: "Thêm nhóm" }).first().click()
    const hop = p.getByRole("dialog")
    await hop.waitFor({ timeout: 10_000 })
    await p.waitForTimeout(500)
    await chup(p, "E9-step3-hop-them-nhom", { caTrang: false })
    await p.keyboard.press("Escape")
    await hop.waitFor({ state: "hidden", timeout: 10_000 })
    return { taiKhoan: /Thêm tài khoản bằng QR/.test(chu), nhomThu: truoc, hopMo: true }
  } })
  for (const t of Object.keys(ket.mayThu)) { const x = ket.mayThu[t], js = [...x.js]; x.js = { tep: js.length, ...cong(js.map(([, s]) => quet(s ?? ""))) }; delete x.cau }
  const mThu = ket.mayThu["Thu thập"], mNg = ket.mayThu["Nguồn"]
  bao(`máy thu: Thu thập ${mThu.html.cho} chỗ, ${mThu.tab.map((x) => `${x.tab} ${x.cho}`).join(", ")}; Nguồn mã trang ${mNg.html.cho} chỗ, ${mNg.js.tep} tệp JS ${mNg.js.cho} chỗ, ${mNg.nhomThu} nhóm`)
  ve(mThu.html.cho === 0 && mThu.tab.length === 2 && mThu.tab.every((x) => x.cho === 0), "máy thu, Thu thập: 0 chỗ, cả sau khi bấm hai tab biểu đồ")
  ve(mNg.html.cho > 0 && mNg.js.cho > 0, "máy thu, trang Nguồn: có tên thật trên trang và có tải tệp quản trị")
  ve(mNg.taiKhoan && mNg.nhomThu > 0 && mNg.hopMo, "máy thu, trang Nguồn: bảng tài khoản thu, nhóm thu hiện; hộp thêm nhóm mở rồi đóng được")
  // M5 không có bộ thu và cổng nhận tin, nên lời gọi tới chúng hỏng ở CẢ bản main: so đúng danh sách lỗi với main thay vì đòi 0.
  const mtCu = await chay(cu, {})
  ket.mayThuMain = {}
  for (const t of ["Thu thập", "Nguồn"]) ket.mayThuMain[t] = gon(await mo(mtCu.goc, TRANG[t], { nhan: "máy thu main" }))
  mtCu.tat()
  // Đúng hai lời gọi được phép hỏng, cộng khung tải của bảng chờ chúng ở trang Nguồn; và chỉ khi main cũng hỏng y hệt. Lỗi thứ ba, hay ở trang khác, là đỏ.
  const DUOC = [/^500 \/api\/v1\/ops\/[a-z]+\/accounts$/, /^500 \/api\/v1\/ops\/[a-z]+\/groups$/, /^khung tải còn trên trang sau 60 giây/]
  const loiCu = new Set(ket.mayThuMain["Nguồn"].loi), la = [...new Set([...mThu.loi.map((x) => `Thu thập: ${x}`), ...mNg.loi.filter((x) => !loiCu.has(x) || !DUOC.some((d) => d.test(x))).map((x) => `Nguồn: ${x}`)])]
  bao(`máy thu, lỗi trang Nguồn ở bản nay: ${mNg.loi.join(" | ") || "không"}; ở main: ${[...loiCu].join(" | ") || "không"}; main Thu thập ${ket.mayThuMain["Thu thập"].html.cho} chỗ ${JSON.stringify(ket.mayThuMain["Thu thập"].html.ma)}`)
  ve(la.length === 0, `máy thu: ${la.length} lỗi ngoài hai lời gọi tới bộ thu, cổng nhận tin ${la.slice(0, 3).join(" | ")}`)

  // ---- ba script cũ, trên cây đã chép (dựa vào thư viện thật, không phải liên kết) ----
  for (const [ten, lenh, env, rut] of [
    ["smoke-luong-7-ngay", ["scripts/smoke-luong-7-ngay.mjs"], {}, (s) => (s.match(/: (\d+) ô S03/g) ?? []).reduce((n, x) => n + Number(x.match(/\d+/)[0]), 0)],
    ["hieu-chuan-do", ["--import", "tsx", "../scripts/hieu-chuan-do.mjs"], {}, (s) => (s.match(/^ok .*$/gm) ?? []).length],
    ["smoke-collections-khong-so-s02", ["scripts/smoke-collections-khong-so-s02.mjs"], { BASE_URL: mt.goc }, (s) => s.match(/bảng luồng không cột S02 \(([^)]*)\)/)?.[1].split(",").length ?? 0],
  ]) {
    const r = await new Promise((xong) => {
      let s = ""
      const c = spawn(process.execPath, lenh, { cwd: lenh[0] === "--import" ? path.join(nay, "app") : nay, env: { ...moi, HOME: process.env.HOME, ...env } })
      c.stdout.on("data", (d) => { s += d }); c.stderr.on("data", (d) => { s += d }); c.on("exit", (code) => xong({ code, s }))
    })
    ket.smoke[ten] = { ma: r.code, o: rut(r.s) }
    writeFileSync(path.join(RA, `${ten}.log`), che(r.s))
    ve(r.code === 0 && rut(r.s) > 0, `${ten}: mã ${r.code}, đọc được ${rut(r.s)} ô`)
  }
  mt.tat()

  // ---- cloud: cất bảng tầng A của DB lượt ----
  const { rows: bang } = await db.query("SELECT tablename t FROM pg_tables WHERE schemaname = 'public'")
  await db.query("CREATE SCHEMA cat_di")
  const cat = bang.map((r) => r.t).filter((t) => CHI_MAY_THU.test(t))
  for (const t of cat) await db.query(`ALTER TABLE public."${t}" SET SCHEMA cat_di`)
  bao(`cất ${cat.length} bảng chỉ có ở máy thu`)
  for (const [ten, cay, anh] of [["cloud", nay, "E7-cloud"], ["main", cu, null]]) {
    bao(`-- ${ten}`)
    const s = await chay(cay, { VERCEL: "1" })
    ket[ten] = await baTrang(s.goc, { anh })
    s.tat()
  }
  const du = (x) => Object.entries(x)
  for (const [t, x] of du(ket.cloud)) {
    ve(x.h1 === TIEU_DE[t] && Math.max(0, ...Object.values(x.hang)) > 0, `cloud, ${t}: có tiêu đề và bảng có hàng`)
    ve(x.html.cho === 0, `cloud, ${t}: mã trang ${x.html.cho} chỗ mang tên (tên nhóm S03 miễn: ${x.html.nhom})`)
    ve(x.js.cho === 0 && x.js.tep >= 10 && x.js.khongDoc === 0, `cloud, ${t}: ${x.js.tep} tệp JS của trang và khung Ops, ${x.js.cho} chỗ`)
  }
  ve(ket.cloud["Nguồn"].cauMoi, "cloud, Nguồn: câu mô tả là câu mới")
  for (const [t, x] of du(ket.main)) ve(x.html.cho > 0 && x.js.cho > 0, `đối chứng main, ${t}: mã trang ${x.html.cho} chỗ, tệp JS ${x.js.cho} chỗ`)
} catch (e) {
  hong++
  ket.dung = che(String(e.message)).slice(0, 600)
  bao(`HỎNG  dừng giữa chừng: ${ket.dung}`)
  process.exitCode = 2
} finally {
  await browser?.close().catch(() => {})
  for (const c of con) try { process.kill(-c.pid, "SIGTERM") } catch { /* đã thoát */ }
  await db.end().catch(() => {})
  // Tệp kết quả qua phép quét lần cuối trước khi rời M5.
  const chu = JSON.stringify(ket, null, 1)
  writeFileSync(path.join(RA, "ket-qua.json"), che(chu) + "\n")
  writeFileSync(path.join(RA, "soi.txt"), che(soi.join("\n")) + "\n")
  writeFileSync(path.join(RA, "nhat-ky.txt"), che(dong.join("\n")) + `\n${hong ? `${hong} vế không đạt` : "mọi vế đạt"}\n`)
  await new Promise((r) => setTimeout(r, 1500))
  rmSync(tam, { recursive: true, force: true, maxRetries: 3 })
}
process.exit(process.exitCode || (hong ? 1 : 0))
