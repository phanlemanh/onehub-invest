// ho-so-360-nguoi-that.ts — hồ sơ _acceptance/ho-so-360-nguoi, E9 (AC-9) và E14 (AC-3) trên bản chép DB máy thu. Chỉ đọc.
// Chạy: DATABASE_URL=<DB thử oneinvest_*> node --import tsx tests/ho-so-360-nguoi-that.ts [--tran-ms 1000] [--doi-chung] [--doi-chung-ng1]
// Thoát 0 đạt · 1 trượt (thông điệp «HS-AC-…») · 2 không đo được (DB chung, thiếu bảng NG1, NG1 cũ hơn tin).
// In số đếm, mã nguồn và khoá người; không in tên, không in số điện thoại.
import React from "react"
import { createRequire } from "node:module"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"
import { prerender } from "react-dom/static"

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const HO_SO_TS = join(APP, "src/lib/ops/people-ho-so.ts")
const args = process.argv.slice(2)
const co = (f: string) => args.includes(f)
const TRAN_MS = args.includes("--tran-ms") ? Number(args[args.indexOf("--tran-ms") + 1]) || 1000 : 1000

function dung(msg: string, ma: 1 | 2): never {
  console.error(msg)
  process.exit(ma)
}

// Thư mục tests/ dịch theo CommonJS (không có await ở cấp ngoài): thân script nằm trong main().
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL
  if (!url) dung("HS-AC-9 không đo được: thiếu DATABASE_URL", 2)
  const tenDb = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""))
  if (!/^oneinvest_\w+/.test(tenDb)) dung(`HS-AC-9 không đo được: DB chung (${tenDb}) — chỉ chạy trên DB thử oneinvest_*`, 2)

  const c = new pg.Client({ connectionString: url })
  await c.connect()
  await c.query("SET default_transaction_read_only = on")
  const q = async <T extends Record<string, unknown>>(sql: string, p: unknown[] = []) => (await c.query<T>(sql, p)).rows

  const [bang] = await q<{ co: boolean }>(`SELECT to_regclass('party_activity_stats') IS NOT NULL AND to_regclass('party_activity_weeks') IS NOT NULL AS co`)
  if (!bang?.co) dung("HS-AC-9 không đo được: DB thiếu hai bảng NG1 (party_activity_stats, party_activity_weeks)", 2)
  const [tuoi] = await q<{ ng1: string | null; tin: string | null }>(
    `SELECT (SELECT to_char(max(as_of), 'YYYY-MM-DD') FROM party_activity_stats) AS ng1,
            (SELECT to_char(max(last_seen) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') FROM sale_offer_records) AS tin`,
  )
  if (!tuoi.ng1 || (tuoi.tin && tuoi.ng1 < tuoi.tin)) dung(`HS-AC-9 không đo được: NG1 cũ hơn tin (as_of ${tuoi.ng1} < ngày tin ${tuoi.tin})`, 2)

  // ---- Chọn năm người ----
  const DANG_RAO = "(s.n_offers_active + s.n_offers_unknown)"
  const motNguoi = async (ten: string, where: string) => {
    const [r] = await q<{ party_key: string }>(
      `SELECT s.party_key FROM party_activity_stats s JOIN parties p ON p.party_key = s.party_key AND p.status <> 'merged'
        WHERE ${where} ORDER BY ${DANG_RAO} DESC, s.party_key LIMIT 1`,
    )
    if (!r) dung(`HS-AC-9 không đo được: không có người cho «${ten}»`, 2)
    return { ten, key: r.party_key }
  }
  const nam = [
    await motNguoi("môi giới S03 nhiều tin nhất", `s.source = 'S03' AND ${DANG_RAO} >= 5`),
    await motNguoi("môi giới S06 nhiều tin nhất", `s.source = 'S06' AND ${DANG_RAO} >= 5`),
    await motNguoi("người S05 nhiều tin nhất (Hỏi-2)", `s.source = 'S05' AND ${DANG_RAO} >= 1`),
    await motNguoi("người S06 có tin, 0 phường", `s.source = 'S06' AND ${DANG_RAO} >= 1 AND s.main_area_id IS NULL`),
    await motNguoi("môi giới S06 xac_minh nhiều tin nhất", `s.source = 'S06' AND ${DANG_RAO} >= 5 AND s.contact_level = 'xac_minh'`),
  ]
  if (co("--doi-chung")) nam[0] = { ...nam[0], key: `pty_${"Z".repeat(26)}` }

  // ---- Bên đọc: thật, hay bản đột biến bỏ cột khu chính của NG1 (--doi-chung-ng1) ----
  type HoSo = typeof import("../src/lib/ops/people-ho-so")
  async function banDot(tu: string, thanh: string): Promise<HoSo> {
    const goc = readFileSync(HO_SO_TS, "utf8")
    if (goc.split(tu).length !== 2) dung(`HS đột biến lệch mã: ${tu}`, 2)
    const dot = goc
      .replace(tu, () => thanh)
      .replace(/from "\.\.\/([\w.-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(APP, `src/lib/${ten}.ts`)).href}"`)
      .replace(`from "react"`, `from "${pathToFileURL(createRequire(join(APP, "package.json")).resolve("react")).href}"`)
    const f = join(mkdtempSync(join(tmpdir(), "hs-that-")), "people-ho-so.ts")
    writeFileSync(f, dot)
    return import(pathToFileURL(f).href)
  }
  const that: HoSo = await import("../src/lib/ops/people-ho-so")
  const doc: HoSo = co("--doi-chung-ng1") ? await banDot("mainAreaId: (r.main_area_id as string | null) ?? null,", "mainAreaId: null,") : that
  const { PersonBody } = await import("../src/components/ops/people/person-body")
  const { TIEU_DE_VUNG } = await import("../src/components/ops/people/person-vung")
  const { getSourceNameEntries } = await import("../src/lib/source-roles")
  const { getDeal } = await import("../src/lib/deals")
  const entries = await getSourceNameEntries()

  async function html(key: string, source: string): Promise<string> {
    const { prelude } = await prerender(React.createElement(PersonBody, { partyKey: key, source, xem: true, entries, loc: { tt: "tat-ca", trang: 1 } }), { onError: () => {}, progressiveChunkSize: Infinity })
    let s = ""
    const dec = new TextDecoder()
    for await (const ch of prelude as unknown as AsyncIterable<Uint8Array>) s += dec.decode(ch, { stream: true })
    return s + dec.decode()
  }
  const chu = (h: string) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
  function vung(h: string, ma: string): string {
    const i = h.indexOf(`data-ho-so-vung="${ma}"`)
    if (i < 0) return ""
    const j = h.indexOf("data-ho-so-vung=", i + 20)
    return h.slice(i, j < 0 ? undefined : j)
  }

  const truot: string[] = []
  const deal = { thu: 0, rong: 0, theo: new Map<string, { thu: number; rong: number }>() }
  const xacMinh = { thu: 0, thieuSo: 0 }

  for (const n of nam) {
    const dau = await that.hoSoDau(n.key)
    if (!dau || dau.nguoiCuoi) dung(`HS-AC-9 không dựng được hồ sơ: ${n.ten} (${n.key})`, 1)
    const ng1 = await doc.docNg1(n.key)
    const [row] = await q<Record<string, unknown>>(`SELECT * FROM party_activity_stats WHERE party_key = $1`, [n.key])
    const h = await html(n.key, dau.source)
    // (a) đủ bảy vùng.
    for (const [ma, tieuDe] of Object.entries(TIEU_DE_VUNG)) {
      if (!h.includes(`data-ho-so-vung="${ma}"`) || !chu(h).includes(tieuDe)) truot.push(`HS-AC-9 thiếu vùng ${ma}: ${n.ten}`)
    }
    // (b) cột NG1 khác NULL → vùng tương ứng không «chưa biết» hay «Chưa có số tổng hợp».
    if (/Chưa có số tổng hợp/.test(chu(vung(h, "hang-so")))) truot.push(`HS-AC-9 hàng số mất NG1: ${n.ten}`)
    if (row.n_areas != null && row.n_projects != null && /chưa biết/.test(chu(vung(h, "hang-so")))) truot.push(`HS-AC-9 hàng số ghi chưa biết: ${n.ten}`)
    if (row.main_area_id != null && /Khu chính chưa biết/.test(chu(vung(h, "chan-dung")))) truot.push(`HS-AC-9 chân dung mất khu chính: ${n.ten}`)
    if (row.main_project_node_id != null && /Dự án chính chưa biết/.test(chu(vung(h, "chan-dung")))) truot.push(`HS-AC-9 chân dung mất dự án chính: ${n.ten}`)
    if (row.main_area_id != null && /Chưa biết vùng hoạt động/.test(chu(vung(h, "vung-hoat-dong")))) truot.push(`HS-AC-9 vùng hoạt động mất phường: ${n.ten}`)
    // (h) bên đọc giữ khu chính của NG1 (chiều đỏ --doi-chung-ng1).
    if (row.main_area_id != null && ng1?.mainAreaId !== row.main_area_id) truot.push(`HS-AC-9 vùng hoạt động mất số NG1: ${n.ten}`)
    // (c) đang rao của NG1 = số dòng danh sách lọc «đang rao».
    const ds = await that.docTin(n.key, { tt: "dang-rao", trang: 1 })
    const ng1DangRao = Number(row.n_offers_active) + Number(row.n_offers_unknown)
    if (ds.tong !== ng1DangRao) truot.push(`HS-AC-9 đang rao lệch NG1: ${n.ten} (${ng1DangRao} ≠ ${ds.tong})`)
    // (d) mọi tin đang rao ở trang 1 mở được qua bên đọc của /ops/deals.
    for (const r of ds.rows) {
      const { deal: d } = await getDeal(r.offerId)
      const k = `${dau.source}·${r.kind}`
      const o = deal.theo.get(k) ?? { thu: 0, rong: 0 }
      o.thu++
      deal.thu++
      if (!d) {
        o.rong++
        deal.rong++
      }
      deal.theo.set(k, o)
    }
    // (e) không khoá tin nào trong HTML.
    const khoa = await q<{ subject_key: string }>(
      `WITH RECURSIVE chuoi (k) AS (SELECT $1::text UNION ALL SELECT p.party_key FROM parties p JOIN chuoi c ON p.merged_into = c.k WHERE p.status = 'merged')
       SELECT r.subject_key FROM party_roles r JOIN chuoi c ON c.k = r.party_key WHERE r.role = 'nguoi_dang'`,
      [n.key],
    )
    const lo = khoa.filter((x) => h.includes(x.subject_key)).length
    if (lo > 0) truot.push(`HS-AC-4 khoá tin lộ trên trang: ${n.ten} (${lo} khoá)`)
    // (f) người 0 phường.
    if (row.main_area_id == null && !/Chưa biết vùng hoạt động/.test(chu(vung(h, "vung-hoat-dong")))) {
      truot.push(`HS-AC-9 người 0 phường thiếu «Chưa biết vùng hoạt động»: ${n.ten}`)
    }
    // (g) xac_minh có số gọi được.
    if (row.contact_level === "xac_minh") {
      xacMinh.thu++
      const lh = vung(h, "lien-he")
      if (!lh.includes(`href="tel:`) || /Số điện thoại chưa biết/.test(chu(lh))) {
        xacMinh.thieuSo++
        truot.push(`HS-AC-9 người xac_minh không có số trên thẻ liên hệ: ${n.ten}`)
      }
    }
    console.log(`${n.ten}: ${n.key} · ${dau.source} · đang rao ${ng1DangRao} · trang 1 ${ds.rows.length} tin · khoá tin trên trang ${lo} · contact_level ${row.contact_level}`)
  }
  console.log(`/ops/deals: thử ${deal.thu} · rỗng ${deal.rong} (ngưỡng 0) · ${[...deal.theo].map(([k, v]) => `${k} ${v.thu}/${v.rong}`).join(" · ")}`)
  console.log(`xac_minh: thử ${xacMinh.thu} · thiếu số ${xacMinh.thieuSo} (ngưỡng 0)`)
  if (deal.rong > 0) truot.push(`HS-AC-9 tin đang rao không mở được ở /ops/deals: ${deal.rong}`)

  // ---- E14: câu phân rã trên người nhiều vai sống nhất ----
  const [nhieu] = await q<{ party_key: string; n: number }>(
    `SELECT r.party_key, count(*)::int n FROM party_roles r JOIN parties p ON p.party_key = r.party_key AND p.status <> 'merged'
      WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 1`,
  )
  const ms: number[] = []
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now()
    await c.query(that.SQL_PHAN_RA, [nhieu.party_key])
    ms.push(performance.now() - t0)
  }
  const trungVi = [...ms].sort((a, b) => a - b)[1]
  console.log(`E14 câu phân rã: ${nhieu.party_key} · ${nhieu.n} vai sống · ${ms.map((x) => x.toFixed(0)).join(", ")} ms · trung vị ${trungVi.toFixed(0)} ms (trần ${TRAN_MS})`)
  if (trungVi > TRAN_MS) truot.push("HS-AC-3 câu phân rã chậm — báo GS xét bảng ở NG1")

  await c.end()
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
  if (truot.length) dung(truot.join("\n"), 1)
  console.log("HS-AC-9 đạt")
}

main().catch((e: unknown) => dung(`HS-AC-9 không đo được: ${e instanceof Error ? e.message : String(e)}`, 2))
