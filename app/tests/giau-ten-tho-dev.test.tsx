// HT94 giau-ten-tho-khi-chay-dev: tên nguồn thật không xuống trình duyệt qua kênh gỡ lỗi của `next dev`. Không chạm DB. Tên trong tệp là
// tên GIẢ; riêng bảng ca chung lấy tên thật từ migration lúc chạy và chỉ in tên ca.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import React from "react"
import { prerender } from "react-dom/static"

import { AN_VOI_VIEWER } from "../src/components/ops/people/people-text"
import { chanKenhGoLoi } from "../src/instrumentation-node"
import { entriesFromRows, fold, maskSourceNames, type SourceNameEntry } from "../src/lib/mask-source-names"
import { sourceRegistrySeeds } from "../../scripts/lib/tier-a-source-names.mjs"

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const GOC = path.join(APP, "..")
const TRANG = JSON.parse(readFileSync(path.join(import.meta.dirname, "giau-ten-tho-dev.trang.json"), "utf8")).trang as {
  tep: string
  nguon: "import" | "tay"
  ly_do?: string
}[]

// ---- AC-3: lần theo import ----

const NAP = /docSourceNameEntriesVoi\(|docSourceNameEntries\(\)|getSourceNameEntries\(\)/
/** Nơi khai báo hàm nạp, không phải nơi gọi. */
const KHAI = new Set(["lib/mask-source-names.ts", "lib/source-roles.ts"])

/** Các trang (page, layout) của cây `src` có đường import giá trị tới một chỗ gọi hàm nạp bảng tên, dừng ở component phía trình duyệt. */
function trangNapTen(src: string): string[] {
  const doc = new Map<string, string>()
  const chu = (f: string) => doc.get(f) ?? (doc.set(f, readFileSync(f, "utf8")), doc.get(f)!)
  const tim = (tu: string, s: string) => {
    const b = s.startsWith("@/") ? path.join(src, s.slice(2)) : s.startsWith(".") ? path.join(path.dirname(tu), s) : null
    if (!b) return null
    return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((x) => b + x).find((f) => existsSync(f) && statSync(f).isFile()) ?? null
  }
  const ke = (f: string) =>
    [...chu(f).matchAll(/(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)]
      .filter((m) => !m[1])
      .map((m) => tim(f, m[2] ?? m[3]))
      .filter((f): f is string => f !== null)
  const ra: string[] = []
  const duyet = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) duyet(p)
      else if (/^(page|layout)\.tsx?$/.test(e.name)) {
        const da = new Set([p])
        for (const f of da) {
          if (/^\s*["']use client["']/.test(chu(f))) continue
          if (!KHAI.has(path.relative(src, f)) && NAP.test(chu(f))) { ra.push(path.relative(path.join(src, "app"), p)); break }
          ke(f).forEach((g) => da.add(g))
        }
      }
    }
  }
  duyet(path.join(src, "app"))
  return ra.sort()
}

function soTrang(src: string, khai: string[]) {
  const that = trangNapTen(src)
  assert.deepEqual(that.filter((t) => !khai.includes(t)), [], "HT94: trang đọc bảng tên nguồn mà chưa có trong danh sách đo (giau-ten-tho-dev.trang.json)")
  assert.deepEqual(khai.filter((t) => !that.includes(t)), [], "HT94: trang trong danh sách đo không còn đọc bảng tên nguồn")
}

const KHAI_IMPORT = TRANG.filter((t) => t.nguon === "import").map((t) => t.tep).sort()

test("HT94-AC-3: danh sách đo trùng tập trang lần theo import; thêm trang hay bớt khai thì đỏ", () => {
  const src = path.join(APP, "src")
  soTrang(src, KHAI_IMPORT)
  assert.equal(TRANG.length, 15)
  for (const t of TRANG) {
    assert.ok(existsSync(path.join(src, "app", t.tep)), t.tep)
    if (t.nguon === "tay") assert.ok(t.ly_do, `${t.tep}: khai tay phải có lý do`)
  }
  assert.throws(() => soTrang(src, KHAI_IMPORT.slice(1)), /chưa có trong danh sách đo/)

  const tam = mkdtempSync(path.join(tmpdir(), "ht94-"))
  try {
    for (const d of ["app", "lib", "components"]) cpSync(path.join(src, d), path.join(tam, d), { recursive: true, filter: (s) => !path.basename(s).startsWith(".") })
    const them = (ten: string, chu: string) => { mkdirSync(path.join(tam, "app/ops", ten), { recursive: true }); writeFileSync(path.join(tam, "app/ops", ten, "page.tsx"), chu) }
    // Không được tính: chỉ import kiểu, hoặc đi qua component phía trình duyệt.
    writeFileSync(path.join(tam, "components/ht94-khach.tsx"), '"use client"\nimport { getSourceNameEntries } from "@/lib/source-roles"\nexport const K = () => { void getSourceNameEntries(); return null }\n')
    them("ht94-kieu", 'import type { D } from "@/lib/deals"\nexport default function P(p: D) { return null }\n')
    them("ht94-khach", 'import { K } from "@/components/ht94-khach"\nexport default function P() { return <K /> }\n')
    soTrang(tam, KHAI_IMPORT)
    // Phải bị bắt: gọi hàm qua một tệp trung gian.
    writeFileSync(path.join(tam, "lib/ht94-giua.ts"), 'import { getSourceNameEntries } from "./source-roles"\nexport const doc = () => getSourceNameEntries()\n')
    them("ht94-moi", 'import { doc } from "@/lib/ht94-giua"\nexport default async function P() { await doc(); return null }\n')
    assert.throws(() => soTrang(tam, KHAI_IMPORT), (e: Error) => /chưa có trong danh sách đo/.test(e.message) && String((e as assert.AssertionError).actual).includes("ops/ht94-moi/page.tsx"))
  } finally {
    rmSync(tam, { recursive: true, force: true })
  }
})

// ---- AC-4: chỗ chặn còn nhận ra React của bản Next đang dùng ----

const NEXT_CHON = path.join(APP, "node_modules/next/dist/server/route-modules/app-page/module.compiled.js")
const LOI_CHAN = "HT94: chỗ chặn không còn nhận ra React của bản Next này; sửa DAU_REACT ở src/instrumentation-node.ts rồi chạy lại phép đo của hồ sơ giau-ten-tho-khi-chay-dev"

/** Nạp React máy chủ mà Next dùng ở `next dev` (Turbopack) trong tiến trình riêng, sau khi chỗ chặn chạy. `doiTen`: giả lập React đổi mã bên trong. */
function napReact({ doiTen = false, NODE_ENV = "development" } = {}) {
  const ma = `
    const ah = require("node:async_hooks"), M = require("node:module"), fs = require("node:fs")
    const goc = ah.createHook; let that = 0; const tep = []
    ah.createHook = (c) => { that += 1; return goc(c) }
    const nap = M._extensions[".js"]
    M._extensions[".js"] = (m, f) => {
      if (/app-page[\\w-]*\\.runtime\\./.test(f)) {
        tep.push(require("node:path").basename(f))
        if (${doiTen}) return m._compile(fs.readFileSync(f, "utf8").replaceAll("pendingOperations", "viecDangCho"), f)
      }
      return nap(m, f)
    }
    process.env.NEXT_RUNTIME = "nodejs"; globalThis.AsyncLocalStorage = ah.AsyncLocalStorage // như Next đặt lúc khởi động
    import(${JSON.stringify(path.join(APP, "src/instrumentation.ts"))}).then(async (m) => {
      let nhatKy = ""; const ghi = process.stderr.write
      process.stderr.write = (s) => { nhatKy += s; return true }
      await (m.register ?? m.default.register)()
      require(${JSON.stringify(NEXT_CHON)})
      process.stderr.write = ghi
      const truoc = that; ah.createHook({ init() {} }).enable().disable()
      console.log("KQ" + JSON.stringify({ tep, that: truoc, khac: that - truoc, chan: nhatKy.split("đã chặn kênh gỡ lỗi").length - 1 }))
    })`
  const ra = execFileSync(process.execPath, ["--import", "tsx", "-e", ma], { cwd: APP, encoding: "utf8", env: { ...process.env, NODE_ENV, TURBOPACK: "1", NODE_OPTIONS: "" } as NodeJS.ProcessEnv })
  return JSON.parse(ra.slice(ra.lastIndexOf("KQ") + 2)) as { tep: string[]; that: number; khac: number; chan: number }
}

function soChan(r: ReturnType<typeof napReact>) {
  assert.equal(r.tep.length, 1, "phải nạp đúng một bản React")
  assert.equal(r.that, 0, LOI_CHAN)
  assert.equal(r.chan, 1, LOI_CHAN)
}

test("HT94-AC-4: bản phát triển thay đúng lời gọi theo dõi promise của React; React đổi mã thì đỏ; bản sản xuất không thay gì", () => {
  const lanh = napReact()
  soChan(lanh)
  assert.match(lanh.tep[0], /\.dev\.js$/)
  assert.equal(lanh.khac, 1, "lời gọi createHook khác phải chạy như thường")
  assert.throws(() => soChan(napReact({ doiTen: true })), (e: Error) => e.message.startsWith(LOI_CHAN))
  const sx = napReact({ NODE_ENV: "production" })
  assert.match(sx.tep[0], /\.prod\.js$/)
  assert.deepEqual([sx.chan, sx.khac], [0, 1], "bản sản xuất: chỗ chặn không chạy")
})

test("HT94-AC-4: bản rỗng trả về vẫn bật, tắt được", () => {
  let thatGoi = 0
  const h = { createHook: () => { thatGoi += 1; return { enable() { return this }, disable() { return this } } } }
  chanKenhGoLoi(h as never, () => {})
  const rong = (h.createHook as unknown as (c: object) => { enable: () => { disable: () => unknown } })({ init: () => { const pendingOperations = 1; return pendingOperations } })
  assert.equal(rong.enable(), rong)
  assert.equal(rong.enable().disable(), rong)
  assert.equal(thatGoi, 0)
})

// ---- AC-7: danh sách tên đưa đi đâu cũng chỉ lộ mã ----

const TEN = "Lumora Thịnh"
const HANG = [{ code: "S90", real_name: TEN, ids: ["market.lumorathinh.vn"], match_whole: false }]
const LO = /lumora/i

/** Chuỗi React máy chủ ghi ra ở bản phát triển khi một component nhận `entries` qua props (kênh gỡ lỗi nằm chung luồng). */
function reactGhi(cu: boolean) {
  const ma = `
    const React = require("next/dist/compiled/react"), S = require("next/dist/compiled/react-server-dom-turbopack/server.node")
    import(${JSON.stringify(path.join(APP, "src/lib/mask-source-names.ts"))}).then(async (m) => {
      const f = m.entriesFromRows ?? m.default.entriesFromRows
      let e = f(${JSON.stringify(HANG)})
      if (${cu}) e = e.map((x) => ({ code: x.code, realName: x.realName, wholeOnly: x.wholeOnly }))
      const Con = ({ entries }) => React.createElement("b", null, entries.length)
      const { PassThrough } = require("node:stream"); const ong = new PassThrough(); let ra = ""
      ong.on("data", (d) => (ra += d)).on("end", () => console.log("KQ" + ra))
      S.renderToPipeableStream(React.createElement(Con, { entries: e }), {}).pipe(ong)
    })`
  const ra = execFileSync(process.execPath, ["--conditions=react-server", "--import", "tsx", "-e", ma], { cwd: APP, encoding: "utf8", env: { ...process.env, NODE_ENV: "development", NODE_OPTIONS: "" } as NodeJS.ProcessEnv })
  return ra.slice(ra.indexOf("KQ") + 2)
}

test("HT94-AC-7: mục do hàm nạp trả về chỉ lộ mã qua JSON, liệt kê và props của React; cách dựng cũ lộ ở cả ba", () => {
  const moi = entriesFromRows(HANG)
  assert.deepEqual(moi.map((e) => e.realName), [TEN, "market.lumorathinh.vn"])
  const cu = moi.map((e) => ({ code: e.code, realName: e.realName, wholeOnly: e.wholeOnly }))
  const lietKe = (es: SourceNameEntry[]) => es.flatMap((e) => Object.entries({ ...e })).join("|")
  const [reactMoi, reactCu] = [reactGhi(false), reactGhi(true)]
  assert.match(reactMoi, /S90/, "đối chứng: React phải ghi props của component")
  assert.deepEqual([JSON.stringify(moi), lietKe(moi), reactMoi].map((s) => LO.test(s)), [false, false, false])
  assert.deepEqual([JSON.stringify(cu), lietKe(cu), reactCu].map((s) => LO.test(s)), [true, true, true])
})

test("HT94-AC-7: bộ che nhận chính các mục ấy vẫn đúng mọi ca của bảng ca chung", () => {
  const { cases } = JSON.parse(readFileSync(path.join(GOC, "pipeline/scripts/mask-source-names.cases.json"), "utf8")) as {
    cases: { ten: string; in: string; out: string | null; names?: SourceNameEntry[] }[]
  }
  const seeds = sourceRegistrySeeds() as { code: string; realName: string }[]
  const lien = (n: string) => fold(n).replace(/[\s.\-_/]+/g, "")
  const dang: Record<string, (n: string) => string> = { full: (n) => n, upper: (n) => n.toUpperCase(), fold, joined: lien, suffix: (n) => `${lien(n)}user`, first: (n) => n.split(/\s+/)[0] }
  const dien = (s: string) => s.replace(/\{(S0\d):(\w+)\}/g, (_, code, f) => dang[f](seeds.find((x) => x.code === code)!.realName))
  assert.ok(cases.length >= 10)
  for (const c of cases) {
    const muc = entriesFromRows((c.names ?? seeds).map((n) => ({ code: n.code, real_name: n.realName, ids: null, match_whole: (n as SourceNameEntry).wholeOnly === true })))
    assert.ok(maskSourceNames(dien(c.in), muc) === (c.out === null ? null : dien(c.out)), `bộ che sai ở ca «${c.ten}»`)
  }
})

// ---- Trang một người: che chữ trước khi giao cho ô, chữ trên màn không đổi ----

const TEP_BC = path.join(APP, "src/components/ops/people/person-bang-chung.tsx")
/** Bản trước vòng: ô nhận chữ thô kèm bảng tên rồi mới che. */
const VE_CU: [string, string][] = [
  ["return { hien: hienBiDanh(kind, value, entries, xem), tel: value == null ? null : telHref(kind, value, xem) }", "return { kind, value, xem, entries } as never"],
  [
    "function GiaTri({ hien, tel }: { hien: string | null; tel: string | null }) {",
    "function GiaTri({ kind, value, xem, entries }: any) {\n  const hien = hienBiDanh(kind, value, entries, xem)\n  const tel = value == null ? null : telHref(kind, value, xem)",
  ],
]

test("HT94-AC-6: ô bằng chứng của trang một người nhận chữ đã che; vai Người xem thấy «Ẩn», vai xem được có nút gọi; chữ trên màn như trước vòng", async () => {
  process.env.DATABASE_URL = "postgres://127.0.0.1:1/khong-dung" // pool của app đọc lúc import; mọi câu dưới đây trả dòng giả
  ;(globalThis as { React?: unknown }).React = React
  const { pool } = await import("../src/lib/db")
  const luc = new Date("2026-12-01T03:00:00Z")
  const dong = (sql: string): object[] => {
    if (/AS co_bi_danh/.test(sql)) return [{ cloud: false, co_bi_danh: true }]
    if (/FROM party_contacts/.test(sql)) return [{ kind: "sdt", kind_label: "SĐT", value: "+84911000095", rule_id: "thu", tier_label: null, evidence_tier: "observed", observed_at: luc, retracted_at: null }]
    if (/a\.retired_at/.test(sql)) return [["ten", `Môi giới ${TEN}`], ["tai_khoan_nguon", "tk-thu"], ["sdt", "+84911000094"]].map(([kind, value]) => ({ object_key: "pty_thu", kind, label: null, value, source: "S03", first_seen: luc, retired_at: null }))
    if (/AS rut/.test(sql)) return [{ rut: 0, su_kien: 0 }]
    if (/r\.method/.test(sql)) return []
    if (/to_regclass/.test(sql)) return [{ co: true }]
    throw new Error("câu đọc lạ, ca này không trả dòng giả cho nó")
  }
  const goc = pool.query
  ;(pool as unknown as { query: unknown }).query = async (sql: string) => ({ rows: dong(sql) })
  const thuMuc = mkdtempSync(path.join(APP, "tests", ".ht94-cu-"))
  try {
    let cu = readFileSync(TEP_BC, "utf8")
    for (const [tu, den] of VE_CU) {
      assert.equal(cu.split(tu).length, 2, "không dựng lại được bản trước vòng")
      cu = cu.replace(tu, () => den)
    }
    writeFileSync(path.join(thuMuc, "cu.tsx"), cu.replace(/from "\.\//g, 'from "@/components/ops/people/'))
    type Vung = typeof import("../src/components/ops/people/person-bang-chung")
    const [moi, truoc] = [await import("../src/components/ops/people/person-bang-chung"), (await import(path.join(thuMuc, "cu.tsx"))) as Vung]
    const entries = entriesFromRows(HANG)
    const chay = async (m: Vung, xem: boolean) => {
      const cay = await m.VungBangChung({ partyKey: "pty_thu", xem, entries })
      const { prelude } = await prerender(cay)
      return { props: JSON.stringify(cay), html: await new Response(prelude).text() }
    }
    const [a, b, c, d] = [await chay(moi, true), await chay(truoc, true), await chay(moi, false), await chay(truoc, false)]
    assert.deepEqual([LO.test(a.props), LO.test(b.props), LO.test(c.props), LO.test(d.props)], [false, true, false, true], "props của ô: bản mới sạch, bản trước vòng lộ")
    assert.equal(a.html, b.html, "vai xem được: chữ trên màn phải như trước vòng")
    assert.equal(c.html, d.html, "vai Người xem: chữ trên màn phải như trước vòng")
    assert.match(a.html, /Môi giới/)
    assert.deepEqual([...a.html.matchAll(/href="(tel:[^"]+)"/g)].map((x) => x[1]), ["tel:+84911000094", "tel:+84911000095"])
    assert.equal(c.html.split(`>${AN_VOI_VIEWER}<`).length - 1, 4, "vai Người xem: bốn ô đều «Ẩn»")
    assert.doesNotMatch(c.html + c.props, /tel:|0911|84911|tk-thu/)
  } finally {
    ;(pool as unknown as { query: unknown }).query = goc
    rmSync(thuMuc, { recursive: true, force: true })
  }
})
