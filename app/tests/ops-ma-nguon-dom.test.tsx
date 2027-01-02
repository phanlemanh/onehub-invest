// ops-ma-nguon-dom.test.tsx — TV19 (_acceptance/ops-cloud-nhan-nguon-bang-ma, AC-1 tới AC-6): ba trang Nguồn, Thu thập, Chất lượng của Ops không gửi tên nguồn thật
// xuống trình duyệt, ở HTML, ở dữ liệu kèm trang và ở mã của thành phần giao diện. Không DB, không mạng. Tên lấy từ migration đã commit; mọi câu lỗi chỉ nêu mã.
import { after, test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { JSDOM } from "jsdom"
import ts from "typescript"
import type { ReactNode } from "react"

import { SOURCE_RIGHTS } from "../src/lib/vocab.generated"
import { APP, MA_DUOC_PHU, TEN_BIA, TRANG, che, choMangTen, cotSelect, dienTen, dungBaTrang } from "./helpers/dung-trang-ops.mjs"

type Ca = { lop: "html" | "du-lieu"; cheDo: "cloud" | "may-thu"; tin: "moi" | "cu" | "chua-co"; pha?: { tep: string; tu: string; thanh: string }[]; chi?: string[]; api?: boolean }
type Ra = Awaited<ReturnType<typeof dungBaTrang>>

/** Ca không phá dùng chung giữa các test; mỗi ca một tiến trình con. */
const nho = new Map<string, Promise<Ra>>()
const dung = (ca: Ca): Promise<Ra> => {
  const k = JSON.stringify(ca)
  if (!nho.has(k)) nho.set(k, dungBaTrang(ca))
  return nho.get(k)!
}
const TIN = ["moi", "cu", "chua-co"] as const

/** «TV19-AC-n còn tên: S01 · Thu thập · html», mỗi mã một dòng. */
function conTen(ac: string, ra: Ra, lop: Ca["lop"], trang: readonly string[] = TRANG): string[] {
  return trang.flatMap((t) => [...new Set(choMangTen(ra.trang[t].buf).map((c) => c.code))].map((ma) => `TV19-AC-${ac} còn tên: ${ma} · ${t} · ${lop}`))
}
/** Trang phải dựng xong và dữ liệu giả phải đủ thì số 0 mới có nghĩa. */
function tienDe(ac: string, ra: Ra, ten: string) {
  assert.deepEqual(ra.loi, [], `TV19-AC-${ac} tiền đề: dữ liệu giả thiếu (${ten})`)
  for (const [t, { buf, loi }] of Object.entries(ra.trang)) {
    assert.deepEqual(loi, [], `TV19-AC-${ac} tiền đề: ${t} dựng lỗi (${ten})`)
    assert.ok(buf.length > 3000, `TV19-AC-${ac} tiền đề: ${t} rỗng (${ten})`)
  }
}
const doc = (html: string) => new JSDOM(html).window.document
/** Bảng có cột mang mã ấy. */
const bangCo = (d: Document, cot: string) => [...d.querySelectorAll("table")].filter((b) => b.querySelector(`th[data-col-id="${cot}"]`))
const maCot = (b: Element) => [...b.querySelectorAll("th[data-col-id]")].map((x) => che(x.getAttribute("data-col-id")!))
const oBang = (b: Element) => [...b.querySelectorAll("tbody tr")].map((r) => [...r.children].slice(0, maCot(b).length).map((x) => (x.textContent ?? "").replace(/\s+/g, " ").trim()))

const TIEU_DE: Record<string, string> = { "Nguồn": "Nguồn dữ liệu", "Thu thập": "Thu thập", "Chất lượng": "Chất lượng dữ liệu" }

test(`TV19-AC-1 cloud: HTML của ba trang không mang tên nguồn (${MA_DUOC_PHU.length}/${SOURCE_RIGHTS.length} mã có tên trong phép đo)`, async () => {
  const ra = await Promise.all(TIN.map((tin) => dung({ lop: "html", cheDo: "cloud", tin })))
  for (const [i, r] of ra.entries()) {
    tienDe("1", r, TIN[i])
    for (const t of TRANG) assert.ok(doc(r.trang[t].buf).querySelector("h1")?.textContent?.includes(TIEU_DE[t]), `TV19-AC-1 tiền đề: ${t} thiếu tiêu đề`)
  }
  assert.deepEqual(ra.flatMap((r) => conTen("1", r, "html")), [])
  const thu = doc(ra[0].trang["Thu thập"].buf), chat = doc(ra[0].trang["Chất lượng"].buf)
  for (const [ten, b] of [["bảng bảy ngày", bangCo(thu, "s01Seen")], ["bảng nhóm", bangCo(thu, "accepted")], ["hai bảng cột S02", bangCo(chat, "s02")]] as const) {
    assert.ok(b.length >= (ten === "hai bảng cột S02" ? 2 : 1) && b.every((x) => oBang(x).length > 0), `TV19-AC-1 tiền đề: ${ten} không có hàng`)
  }
})

/** Mỗi khối nhận dữ liệu một dòng: trang, khối, dấu chỉ có trong dòng giả của khối ấy, cần bản tin hay không. Khối mới đọc câu SQL lạ thì `dungBaTrang` báo. */
const KHOI: [trang: string, khoi: string, dau: RegExp, canBanTin: boolean][] = [
  ["Nguồn", "bảng quyền dùng", /Vai thử một/, true],
  ["Thu thập", "ô số", /"messages":9107/, true],
  ["Thu thập", "số thu theo ngày", /\b68100\b/, false],
  ["Thu thập", "cần chú ý", /layer-L1-/, true],
  ["Thu thập", "nguồn và lệnh", /"items24h":8101/, true],
  ["Thu thập", "nguồn kho", /"tongDong":6790/, false],
  ["Thu thập", "luồng bảy ngày", /"s01Seen":2100/, true],
  ["Thu thập", "ống S03", /9\.107 tin thấy/, true],
  ["Thu thập", "khoá an toàn", /"desc":"Lớp thử một"/, true],
  ["Thu thập", "nhóm S03", /"seen":7100/, true],
  ["Thu thập", "tác vụ", /Tác vụ thử s02-daily/, true],
  ["Chất lượng", "ô số", /4\.251/, false],
  ["Chất lượng", "số thu của S02", /\b68100\b/, false],
  ["Chất lượng", "đo hằng ngày", /"n_goi":451/, false],
  ["Chất lượng", "mức gắn", /"tong":5152/, false],
  ["Chất lượng", "làm giàu", /"song":6610/, false],
  ["Chất lượng", "Một Căn Nhà", /"cap_nghi_tach":651/, false],
  ["Chất lượng", "thước gom tuần", /11\/83/, false],
  ["Chất lượng", "luật danh bạ", /Vật L1 số 1/, false],
  ["Chất lượng", "bảng kiểm", /"do-day-thu"/, false],
  ["Chất lượng", "độ phủ", /"s02Active":1341/, false],
  ["Chất lượng", "hiệu chuẩn", /"s02Value":1330000/, false],
  ["Chất lượng", "thị trường S02", /"s02Id":"3"/, false],
]
function khoiCoHang(ac: string, r: Ra, coBanTin: boolean) {
  for (const [t, khoi, dau, can] of KHOI) if (coBanTin || !can) assert.match(r.trang[t].buf, dau, `TV19-AC-${ac} tiền đề: ${khoi} không có hàng (${t})`)
}

test("TV19-AC-2 cloud: dữ liệu kèm trang không mang tên nguồn, mọi khối có hàng", async () => {
  const ra = await Promise.all(TIN.map((tin) => dung({ lop: "du-lieu", cheDo: "cloud", tin })))
  ra.forEach((r, i) => tienDe("2", r, TIN[i]))
  assert.deepEqual(ra.flatMap((r) => conTen("2", r, "du-lieu")), [])
  ra.forEach((r, i) => khoiCoHang("2", r, TIN[i] !== "chua-co"))
  for (const ten of ["S03GroupsTable", "S02MarketsTable"]) assert.ok(TRANG.some((t) => ra[0].trang[t].buf.includes(`"${ten}"`)), `TV19-AC-2 tiền đề: thiếu thành phần ${ten}`)
  // Bộ đọc danh sách cột phải thấy cột thì mới báo được hàng giả thiếu cột.
  assert.deepEqual(cotSelect("WITH x AS (SELECT a FROM t) SELECT DISTINCT ON (k, m) k, t.m, count(*)::int n, d::date::text AS e, (SELECT max(z) FROM u) AS f, 'a,b' g FROM x"), ["k", "m", "n", "e", "f", "g"])
  assert.equal(cotSelect("SELECT * FROM t"), null)
})

const SO_CO_TEN = [
  { tep: "lib/ops-queries.ts", tu: "note: r.note,", thanh: 'note: "tạm dừng lượt thu {S05}",' },
  { tep: "lib/ops-queries.ts", tu: "lastRunSource: lastSrc,", thanh: 'lastRunSource: "{s03}",' },
]
test("TV19-AC-3 máy thu: Thu thập, Chất lượng không mang tên; trang Nguồn vẫn hiện tên thật từ sổ", async () => {
  const [html, duLieu, mat] = await Promise.all([
    dung({ lop: "html", cheDo: "may-thu", tin: "moi" }),
    dung({ lop: "du-lieu", cheDo: "may-thu", tin: "moi" }),
    dung({ lop: "html", cheDo: "may-thu", tin: "moi", chi: ["Nguồn"], pha: [{ tep: "components/ops/sources/registry-table.tsx", tu: "{row.original.real_name}", thanh: "{row.original.code}" }] }),
  ])
  for (const r of [html, duLieu]) tienDe("3", r, "máy thu")
  assert.deepEqual([...conTen("3", html, "html", ["Thu thập", "Chất lượng"]), ...conTen("3", duLieu, "du-lieu", ["Thu thập", "Chất lượng"])], [])
  khoiCoHang("3", duLieu, false)
  assert.match(duLieu.trang["Thu thập"].buf, /"s01Snapshots":2200/, "TV19-AC-3 tiền đề: biểu đồ bảy ngày không có hàng")
  assert.match(duLieu.trang["Thu thập"].buf, /"tongBuoc"/, "TV19-AC-3 tiền đề: lượt chạy không có hàng")
  // Sổ nguồn và bộ nạp của máy thu thật có ghi chú và tên bộ nạp mang tên nguồn: hàng «Sức khoẻ nguồn» không được mang chúng xuống trình duyệt.
  const that = await dung({ lop: "du-lieu", cheDo: "may-thu", tin: "moi", chi: ["Thu thập"], pha: SO_CO_TEN })
  assert.ok(that.trung.every((n) => n > 0), "TV19-AC-3 không đặt được tên vào ghi chú và bộ nạp cuối")
  assert.deepEqual(conTen("3", that, "du-lieu", ["Thu thập"]), [])
  const coTen = (r: Ra) => assert.ok([...doc(r.trang["Nguồn"].buf).querySelectorAll("td")].some((o) => o.textContent?.trim() === TEN_BIA), "TV19-AC-3 trang Nguồn máy thu mất tên thật")
  coTen(html)
  assert.ok(che(doc(html.trang["Nguồn"].buf).body.textContent!).includes("Quản trị nguồn: tài khoản ⟦S03⟧, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ."), "TV19-AC-3 câu mô tả máy thu đã đổi")
  assert.equal(mat.trung[0], 1)
  assert.throws(() => coTen(mat), /mất tên thật/)
})

// ---------- mã của thành phần xuống trình duyệt ----------
const SRC = path.join(APP, "src")
const LA_CLIENT = /^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*["']use client["']/
type Doc = (tep: string) => string
const docThat: Doc = (f) => readFileSync(f, "utf8")
function giai(tu: string, ten: string, doc: Doc): string | null {
  const goc = ten.startsWith("@/") ? path.join(SRC, ten.slice(2)) : ten.startsWith(".") ? path.resolve(path.dirname(tu), ten) : null
  if (!goc) return null
  for (const d of ["", ".tsx", ".ts", "/index.ts", "/index.tsx"]) {
    const f = goc + d
    if (!/\.tsx?$/.test(f)) continue
    if (existsSync(f) && statSync(f).isFile()) return f
    try { doc(f); return f } catch { /* không có tệp ấy */ }
  }
  return null
}
/** Tên tệp mà mã kéo theo lúc chạy: bỏ import chỉ lấy kiểu, tính cả `import("…")`. */
function keoTheo(sf: ts.SourceFile): string[] {
  const ra: string[] = []
  const di = (n: ts.Node) => {
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
      const c = n.importClause, b = c?.namedBindings
      const chiKieu = c?.isTypeOnly || (c && !c.name && b && ts.isNamedImports(b) && b.elements.length > 0 && b.elements.every((e) => e.isTypeOnly))
      if (!chiKieu) ra.push(n.moduleSpecifier.text)
    } else if (ts.isExportDeclaration(n) && !n.isTypeOnly && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) ra.push(n.moduleSpecifier.text)
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteralLike(n.arguments[0])) ra.push(n.arguments[0].text)
    ts.forEachChild(n, di)
  }
  di(sf)
  return ra
}
/** Mã còn lại sau khi xoá trắng chú thích và dòng import, giữ nguyên số dòng. */
function maSach(sf: ts.SourceFile): string {
  const s = sf.text
  const ra = s.split("")
  const xoa = (a: number, b: number) => { for (let i = a; i < b; i++) if (ra[i] !== "\n") ra[i] = " " }
  const di = (n: ts.Node) => {
    for (const c of [...(ts.getLeadingCommentRanges(s, n.getFullStart()) ?? []), ...(ts.getTrailingCommentRanges(s, n.getEnd()) ?? [])]) xoa(c.pos, c.end)
    if (ts.isImportDeclaration(n)) xoa(n.getStart(sf), n.getEnd())
    // Chú thích trong JSX nằm trong một biểu thức rỗng.
    if (ts.isJsxExpression(n) && !n.expression) xoa(n.getStart(sf) + 1, n.getEnd() - 1)
    n.getChildren(sf).forEach(di)
  }
  di(sf)
  return ra.join("")
}
/** Đi theo import từ page.tsx: tệp nào nằm trong nhánh «use client» thì xuống trình duyệt, kể cả tệp không tự khai. */
function thanhPhanTrinhDuyet(doc: Doc = docThat): { tep: string[]; loi: string[] } {
  const may = new Set<string>(), duyet = new Set<string>(), cay = new Map<string, ts.SourceFile>()
  const di = (f: string, client: boolean) => {
    if (!cay.has(f)) cay.set(f, ts.createSourceFile(f, doc(f), ts.ScriptTarget.ESNext, true, ts.ScriptKind.TSX))
    const sf = cay.get(f)!
    const c = client || LA_CLIENT.test(sf.text)
    const tap = c ? duyet : may
    if (tap.has(f)) return
    tap.add(f)
    for (const ten of keoTheo(sf)) { const g = giai(f, ten, doc); if (g) di(g, c) }
  }
  for (const t of ["collections", "quality"]) di(path.join(SRC, `app/ops/${t}/page.tsx`), false)
  const tep = [...duyet].filter((f) => f.startsWith(path.join(SRC, "components"))).sort()
  const loi = tep.flatMap((f) => maSach(cay.get(f)!).split("\n").flatMap((d, i) => choMangTen(d).map((h) => `TV19-AC-4 còn tên: ${h.code} · ${che(path.relative(SRC, f))}:${i + 1}`)))
  return { tep, loi }
}

test("TV19-AC-4 mọi thành phần Thu thập và Chất lượng đưa xuống trình duyệt không mang tên nguồn", async () => {
  const { tep, loi } = thanhPhanTrinhDuyet()
  assert.ok(tep.length >= 27, `TV19-AC-4 tiền đề: chỉ thấy ${tep.length} tệp`)
  assert.deepEqual(loi, [])
  const { SERIES, configOf } = await import("../src/components/ops/collections/sync-activity")
  assert.deepEqual(choMangTen(JSON.stringify([SERIES, Object.keys(configOf({}))])), [])
  assert.deepEqual(Object.values(SERIES).flat().sort(), Object.keys(configOf({})).sort())
  // Chiều đỏ: một tệp không khai «use client», mang tên ở dòng 3, được một thành phần client kéo theo.
  const tam = path.join(SRC, "components/ops/tam-tv19.ts"), bang = path.join(SRC, "components/ops/collections-tables.tsx")
  const phep: Doc = (f) => (f === tam ? dienTen("// dòng chú thích {s01}\n\nexport const k = '{s01}Cu'\n") : f === bang ? docThat(f).replace('import Link from "next/link"', 'import Link from "next/link"\nimport { k } from "./tam-tv19"\nvoid k') : docThat(f))
  assert.deepEqual(thanhPhanTrinhDuyet(phep).loi, ["TV19-AC-4 còn tên: S01 · components/ops/tam-tv19.ts:3"])
})

const BANG = "components/ops/collections-tables.tsx", HANG = "components/ops/ma-nguon-hang.ts"
test("TV19-AC-5 cấy lại từng kiểu lọt cũ thì phép đo đỏ đúng mã, đúng trang, không in tên", async () => {
  const CAY: { ten: string; ca: Ca; mong: string }[] = [
    { ten: "câu mô tả", ca: { lop: "html", cheDo: "cloud", tin: "moi", pha: [{ tep: "components/ops/sources/sources-content.tsx", tu: "Quản trị nguồn: tài khoản thu,", thanh: "Quản trị nguồn: tài khoản {S03}," }] }, mong: "S03 · Nguồn · html" },
    { ten: "id cột", ca: { lop: "html", cheDo: "cloud", tin: "moi", pha: [{ tep: BANG, tu: 'id: "s01Seen"', thanh: 'id: "{s01}Seen"' }] }, mong: "S01 · Thu thập · html" },
    { ten: "khoá biểu đồ", ca: { lop: "html", cheDo: "may-thu", tin: "moi", chi: ["Thu thập", "Chất lượng"], pha: [{ tep: "components/ops/collections/sync-activity.tsx", tu: "s03Posts: { label", thanh: "{s03}Posts: { label" }] }, mong: "S03 · Thu thập · html" },
    { ten: "tên trường", ca: { lop: "du-lieu", cheDo: "cloud", tin: "moi", pha: [{ tep: HANG, tu: "s02Active: ", thanh: "{s02}Active: " }] }, mong: "S02 · Chất lượng · du-lieu" },
    { ten: "tên thành phần", ca: { lop: "du-lieu", cheDo: "cloud", tin: "moi", pha: ["components/ops/quality-tables.tsx", "app/ops/quality/page.tsx"].map((tep) => ({ tep, tu: "S02MarketsTable", thanh: "{S02}MarketsTable" })) }, mong: "S02 · Chất lượng · du-lieu" },
    { ten: "ghi chú của sổ nguồn", ca: { lop: "du-lieu", cheDo: "may-thu", tin: "moi", chi: ["Thu thập"], pha: [SO_CO_TEN[0], { tep: HANG, tu: "note: null,", thanh: "" }] }, mong: "S05 · Thu thập · du-lieu" },
    { ten: "tên bộ nạp cuối", ca: { lop: "du-lieu", cheDo: "may-thu", tin: "moi", chi: ["Thu thập"], pha: [SO_CO_TEN[1], { tep: HANG, tu: "lastRunSource: null", thanh: "" }] }, mong: "S03 · Thu thập · du-lieu" },
    { ten: "rải cả hàng cũ", ca: { lop: "du-lieu", cheDo: "cloud", tin: "moi", pha: [{ tep: HANG, tu: "day: r.day,", thanh: "...r, day: r.day," }] }, mong: "S01 · Thu thập · du-lieu" },
  ]
  const ra = await Promise.all(CAY.map(({ ca }) => dungBaTrang(ca)))
  CAY.forEach(({ ten, ca, mong }, i) => {
    assert.ok(ra[i].trung.every((n) => n > 0), `TV19-AC-5 bản phá không đổi gì: ${ten}`)
    const loi = conTen("5", ra[i], ca.lop, ca.chi)
    assert.ok(loi.includes(`TV19-AC-5 còn tên: ${mong}`), `TV19-AC-5 bản phá «${ten}» không làm phép đo đỏ: ${loi.join("; ")}`)
    assert.equal(choMangTen(loi.join()).length, 0)
  })
})

// ---------- AC-6: cột, thứ tự, sắp xếp, JSON ----------
const VI = new Intl.NumberFormat("vi-VN")
const COT_BAY_NGAY = ["day", "s01Seen", "s01Snapshots", "s03Posts", "s03Offers", "s03ActiveOffers"]
/** So từng ô với giá trị của đúng trường; lệch thì nêu cột. */
function soCot(b: Element, cot: string[], mong: string[][]) {
  assert.deepEqual(maCot(b), cot, "TV19-AC-6 thứ tự cột đổi")
  const co = oBang(b)
  assert.equal(co.length, mong.length)
  co.forEach((r, i) => r.forEach((o, j) => assert.ok(o === mong[i][j], `TV19-AC-6 cột ${cot[j]} hiện sai trường: hàng ${i + 1} «${che(o)}», đúng ra «${mong[i][j]}»`)))
}
const BAY_NGAY = Array.from({ length: 7 }, (_, i) => new Date(Date.parse("2027-01-02T00:00:00Z") - i * 864e5).toISOString().slice(0, 10))
const bayNgayCloud = (r: Ra) => soCot(bangCo(doc(r.trang["Thu thập"].buf), "s01Seen")[0], COT_BAY_NGAY,
  // Ngày thứ bảy nằm ngoài khối của bản tin: «—», không 0.
  BAY_NGAY.map((d, i) => [d, VI.format(2100 + i), "Chỉ ở máy thu", ...[3100, 3200, 3300].map((n) => (i === 6 ? "—" : VI.format(n + i)))]))

/** Tên trường của JSON `/api/v1/ops/collections` ghi trước khi sửa: nhánh → các trường lá. */
const JSON_CHUNG: Record<string, string> = {
  "": "generatedAt",
  "funnel.": "lastEventAt",
  "funnel.last7.": "accepted media messages passed skipped",
  "funnel.today.": "accepted media messages passed skipped",
  "jobs[].": "alive id label lastLine lastLogAt schedule",
  "nguonKho.": "doLuc",
  "nguonKho.the[].": "bangKhai code lanThu lyDo status tongDong trangThaiNguon",
  "nguonKho.the[].bienDong.": "dong tiLe",
  "nguonKho.the[].canhBao[].": "lyDo ma muc",
  "nguonKho.the[].lanGan.": "dong luc",
  "nguonKho.the[].lanGan.theoBang.": "stg_thu_0 stg_thu_1",
  "nguonKho.the[].lanTruoc.": "dong luc",
  "rotation.": "cursor total updatedAt",
  "⟦S03⟧Groups[].": "accepted isMockOnly lastEventAt lastSeenAt mockPosts7d name passed realPosts7d seen skipped",
  "⟦S03⟧Health.": "connected driftAlert24h heartbeatAgeMin lastHeartbeatAt lastPostAt silentAlert24h uptime24h",
}
const JSON_RIENG: Record<"cloud" | "may-thu", string> = {
  cloud: "flow[].day flow[].s03ActiveOffers flow[].⟦S01⟧ListingsSeen flow[].⟦S03⟧Offers flow[].⟦S03⟧Posts ⟦S03⟧Accounts[].accountId ⟦S03⟧Accounts[].name ⟦S03⟧Accounts[].profile ⟦S03⟧Accounts[].soNhomBat ⟦S03⟧Allowlist ⟦S03⟧Health.downSince",
  "may-thu": "flow[].day flow[].s03ActiveOffers flow[].⟦S01⟧ListingsSeen flow[].⟦S01⟧Snapshots flow[].⟦S03⟧Offers flow[].⟦S03⟧Posts rotation.next[].id rotation.next[].lastCapturedAt rotation.next[].name ⟦S03⟧Allowlist ⟦S03⟧Groups[].ownerAccount",
}

test("TV19-AC-6 mỗi cột hiện đúng trường của nó, thứ tự cột giữ nguyên, JSON của API nội bộ không đổi", async () => {
  const [cloud, may, apiCloud, apiMay, doiCho] = await Promise.all([
    dung({ lop: "html", cheDo: "cloud", tin: "moi" }),
    dung({ lop: "html", cheDo: "may-thu", tin: "moi" }),
    dungBaTrang({ cheDo: "cloud", chi: [], api: true }),
    dungBaTrang({ cheDo: "may-thu", chi: [], api: true }),
    dungBaTrang({ lop: "html", cheDo: "cloud", tin: "moi", chi: ["Thu thập"], pha: [{ tep: HANG, tu: "s03Posts: ", thanh: "s03Tam: " }, { tep: HANG, tu: "s03Offers: ", thanh: "s03Posts: " }, { tep: HANG, tu: "s03Tam: ", thanh: "s03Offers: " }] }),
  ])
  bayNgayCloud(cloud)
  soCot(bangCo(doc(may.trang["Thu thập"].buf), "s01Seen")[0], COT_BAY_NGAY, BAY_NGAY.map((d, i) => [d, ...[2100, 2200, 3100, 3200, 3300].map((n) => VI.format(n + i))]))
  const chat = doc(cloud.trang["Chất lượng"].buf)
  soCot(bangCo(chat, "universe")[0], ["name", "ratio", "our", "s02", "universe", "history", "captured"], [
    ["Hanoi Thu", "101.5%", "1.361", "1.341 · 2026-10", "1.351", "13 tháng", "2027-01-02"],
    ["Da Nang Thu", "101.5%", "1.362", "1.342 · 2026-11", "1.352", "14 tháng", "2027-01-01"],
  ])
  // Điểm 53, 52, 51: bảng mở ra đã xếp theo điểm giảm.
  soCot(bangCo(chat, "crosswalk")[0], ["name", "score", "crosswalk", "listings"], [["Hue Thu (chưa có tên Việt)", "53", "Chưa nối", "—"], ["Da Nang Thu (chưa có tên Việt)", "52", "Đà Nẵng", "1.362"], ["Hanoi Thu (chưa có tên Việt)", "51", "Hà Nội", "1.361"]])
  soCot(bangCo(chat, "ours")[0], ["metric", "ours", "s02", "ratio"], [["ADR", "1.290.000 ₫", "1.330.000 ₫", "0.97× · Khớp"], ["Công suất", "44,0%", "57,0%", "0.77× · Lệch"], ["Listing", "1.361", "1.310", "1.04× · Khớp"]])

  for (const [cheDo, r] of [["cloud", apiCloud], ["may-thu", apiMay]] as const) {
    assert.deepEqual(r.loi, [])
    const mong = [...Object.entries(JSON_CHUNG).flatMap(([n, l]) => l.split(" ").map((x) => n + x)), ...JSON_RIENG[cheDo].split(" ")].sort()
    assert.deepEqual(r.api, mong, `TV19-AC-6 tên trường JSON của API nội bộ đổi (${cheDo})`)
  }
  assert.ok(doiCho.trung.every((n) => n > 0), "TV19-AC-6 bản phá không đổi gì")
  assert.throws(() => bayNgayCloud(doiCho), /TV19-AC-6 cột s03Posts hiện sai trường/)
})

// Bấm tiêu đề cột trên bảng thật, trong trình duyệt giả.
const cuaSo = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3462/ops/collections", pretendToBeVisual: true }).window
function datTrinhDuyet() {
  Object.assign(cuaSo, { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  for (const k of ["window", "self", "document", "HTMLElement", "Element", "Node", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "matchMedia"] as const) {
    Object.defineProperty(globalThis, k, { value: k === "window" || k === "self" ? cuaSo : (cuaSo as unknown as Record<string, unknown>)[k], configurable: true, writable: true })
  }
  Object.defineProperty(globalThis, "navigator", { value: cuaSo.navigator, configurable: true })
  Object.assign(cuaSo.Element.prototype, { getAnimations: () => [] })
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, ResizeObserver: class { observe() {} unobserve() {} disconnect() {} } })
}
after(() => cuaSo.close())

test("TV19-AC-6 sắp xếp của bốn bảng giữ nguyên", async () => {
  datTrinhDuyet()
  const React = await import("react")
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const bay = await import("../src/components/ops/collections-tables")
  const chat = await import("../src/components/ops/quality-tables")
  const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} }
  /** Cột đầu của bảng sau khi bấm tiêu đề `cot` một lần (tăng) và hai lần (giảm). */
  async function xep(bang: ReactNode, cot: string): Promise<[string, string]> {
    const el = cuaSo.document.createElement("div")
    cuaSo.document.body.append(el)
    const goc = createRoot(el)
    await React.act(async () => goc.render(<AppRouterContext.Provider value={router as never}>{bang}</AppRouterContext.Provider>))
    const ra: string[] = []
    for (let i = 0; i < 2; i++) {
      await React.act(async () => el.querySelector<HTMLElement>(`th[data-col-id="${cot}"] button`)!.click())
      ra.push([...el.querySelectorAll("tbody tr")].map((r) => r.children[0].textContent!.trim().split(" ")[0]).join(" "))
    }
    await React.act(async () => goc.unmount())
    return ra as [string, string]
  }
  const ngay = (day: string, a: number, b: number, c: number, d: number, e: number) => ({ day, s01Seen: a, s01Snapshots: b, s03Posts: c, s03Offers: d, s03ActiveOffers: e })
  const may = [ngay("n1", 1, 3, 2, 3, 2), ngay("n2", 2, 1, 3, 1, 1), ngay("n3", 3, 2, 1, 2, 3)]
  // Ô trống của bản tin xếp dưới số nhỏ nhất.
  const cloud = [{ day: "n1", s01Seen: 2, s03Posts: null, s03Offers: 5, s03ActiveOffers: 1 }, { day: "n2", s01Seen: 3, s03Posts: 0, s03Offers: null, s03ActiveOffers: 2 }, { day: "n3", s01Seen: 1, s03Posts: 4, s03Offers: 0, s03ActiveOffers: null }]
  const phu = (name: string, s02Active: number, s02Universe: number, historyMonths: number) => ({ areaId: name, name, ourListings: 5, s02Active, s02Period: null, s02Universe, historyMonths, capturedAt: null, ratio: null, nMarkets: 1 })
  const doPhu = [phu("k1", 2, 3, 1), phu("k2", 3, 1, 2), phu("k3", 1, 2, 3)]
  const thiTruong = [["t1", 2, 1], ["t2", null, 3], ["t3", 9, 2]].map(([name, score, n]) => ({ s02Id: `9${name}`, name: String(name), score: score as number | null, ourAreaId: null, ourListings: n as number }))
  const CA: [string, ReactNode, string, string][] = [
    ["s01Seen", <bay.FlowTable key="a" days={may} />, "n1 n2 n3", "n3 n2 n1"],
    ["s01Snapshots", <bay.FlowTable key="b" days={may} />, "n2 n3 n1", "n1 n3 n2"],
    ["s03Posts", <bay.FlowTable key="c" days={may} />, "n3 n1 n2", "n2 n1 n3"],
    ["s03Offers", <bay.FlowTable key="d" days={may} />, "n2 n3 n1", "n1 n3 n2"],
    ["s01Seen", <bay.CloudFlowTable key="e" days={cloud} stale={false} />, "n3 n1 n2", "n2 n1 n3"],
    ["s03Posts", <bay.CloudFlowTable key="f" days={cloud} stale={false} />, "n1 n2 n3", "n3 n2 n1"],
    ["s03Offers", <bay.CloudFlowTable key="g" days={cloud} stale={false} />, "n2 n3 n1", "n1 n3 n2"],
    ["s02", <chat.TruthfulCoverageTable key="h" rows={doPhu} />, "k3 k1 k2", "k2 k1 k3"],
    ["universe", <chat.TruthfulCoverageTable key="i" rows={doPhu} />, "k2 k3 k1", "k1 k3 k2"],
    ["listings", <chat.S02MarketsTable key="j" rows={thiTruong} />, "t1 t3 t2", "t2 t3 t1"],
  ]
  for (const [cot, bang, tang, giam] of CA) assert.deepEqual(await xep(bang, cot), [tang, giam], `TV19-AC-6 sắp xếp cột ${cot} đổi`)
})
