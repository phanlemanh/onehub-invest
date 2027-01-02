// dung-trang-ops.mjs — TV19 (_acceptance/ops-cloud-nhan-nguon-bang-ma): dựng ba trang Nguồn, Thu thập, Chất lượng ngoài máy chủ Next, không DB, không mạng, giờ cố
// định. Mỗi lần dựng là một tiến trình con vì lớp HTML và lớp dữ liệu cần hai bản React khác nhau. Lớp dữ liệu đi qua đúng bộ tuần tự hoá Next dùng ở production.
// Tệp này không mang tên nguồn: tên lấy từ các migration đã commit, và mọi chuỗi trả về để in đều đã che.
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs"
import { createRequire, registerHooks } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { findSourceNames, sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs"

const TEP = fileURLToPath(import.meta.url)
export const APP = path.resolve(path.dirname(TEP), "../..")
const SRC = path.join(APP, "src")
export const TRANG = ["Nguồn", "Thu thập", "Chất lượng"]
/** 10:00 ngày 02/01/2027 giờ VN. */
export const GIO = Date.parse("2027-01-02T03:00:00Z")
/** Tên bịa của sổ nguồn giả ở máy thu. */
export const TEN_BIA = "Zorvanegia"

const SEEDS = sourceRegistrySeeds().filter((s) => s.realName)
export const SO_TEN = [...SEEDS.map(({ code, realName }) => ({ code, realName })), { code: "S99", realName: TEN_BIA }]
/** Mã có tên trong phép đo; sổ đầy đủ chỉ có ở DB máy thu. */
export const MA_DUOC_PHU = SEEDS.map((s) => s.code)
/** Từ đầu của tên, chữ thường: dạng dùng trong tên cột và tên biến. */
const TU = Object.fromEntries(SEEDS.map((s) => [s.code, s.realName.toLowerCase().split(/\s+/)[0]]))
const hoa = (s) => s[0].toUpperCase() + s.slice(1)
/** «{S01}», «{s02}» trong một mẫu → tên ấy, viết hoa hay thường theo mẫu. */
export const dienTen = (s) => s.replace(/\{([Ss])(0\d)\}/g, (_m, c, so) => (c === "S" ? hoa(TU[`S${so}`]) : TU[`S${so}`]))

/** Chữ có tên → mã trong ngoặc. */
export function che(text) {
  let ra = "", a = 0
  for (const h of findSourceNames(text, SO_TEN)) {
    if (h.start < a) continue
    ra += text.slice(a, h.start) + `⟦${h.code}⟧`
    a = h.end
  }
  return ra + text.slice(a)
}
/** Các chỗ mang tên: mã và cụm quanh nó, đã che. */
export const choMangTen = (text) => findSourceNames(text, SO_TEN).map((h) => {
  let a = h.start, b = h.end
  while (a > 0 && /[\w-]/.test(text[a - 1])) a--
  while (b < text.length && /[\w-]/.test(text[b])) b++
  return { code: h.code, cum: che(text.slice(a, b)) }
})

/** @typedef {{ tep: string, tu: string, thanh: string }} Pha `tep` tương đối app/src; `thanh` điền được «{s01}». */
/** @returns {Promise<{ trang: Record<string, { buf: string, loi: string[] }>, loi: string[], trung: number[], api: string[] }>}
 * @param {{ lop?: "html" | "du-lieu", cheDo?: "cloud" | "may-thu", tin?: "moi" | "cu" | "chua-co", pha?: Pha[], chi?: string[], api?: boolean }} ca */
export function dungBaTrang(ca = {}) {
  const nha = mkdtempSync(path.join(tmpdir(), "tv19-nha-"))
  const env = { PATH: process.env.PATH, HOME: nha, TMPDIR: process.env.TMPDIR, NODE_ENV: "production", TZ: "UTC", CI: "true", DATABASE_URL: "postgres://127.0.0.1:1/khong", TV19_CA: JSON.stringify(ca) }
  return new Promise((duoc, hong) => {
    execFile(process.execPath, [...(ca.lop === "du-lieu" ? ["--conditions=react-server"] : []), "--no-warnings", TEP], { cwd: APP, env, maxBuffer: 64 * 2 ** 20, timeout: 60_000 }, (e, ra, err) => {
      if (e) return hong(new Error(`không dựng được trang: ${che(String(err || e.message)).slice(0, 900)}`))
      duoc(JSON.parse(ra))
    })
  })
}

// ---------- dữ liệu giả ----------
const gio = (h) => new Date(GIO - h * 3600e3).toISOString()
const ngay = (i) => new Date(GIO + 7 * 3600e3 - i * 864e5).toISOString().slice(0, 10)
const VAI = { S01: "Vai thử một", S02: "Vai thử hai", S03: "Vai thử ba", S05: "Vai thử năm", S06: "Vai thử sáu", S08: "Vai thử tám" }
const dem = (k) => ({ messages: 9100 + k, passed: 9200 + k, skipped: 9300 + k, accepted: 9400 + k, media: 9500 + k })
const nhomS03 = (i, them = {}) => ({ name: `Nhóm thử ${i}`, seen: 7100 + i, passed: 7200 + i, skipped: 7300 + i, accepted: i === 2 ? null : 7400 + i, realPosts7d: 7500 + i, mockPosts7d: 7600 + i, isMockOnly: false, lastSeenAt: gio(i === 1 ? 90 : 5), lastEventAt: gio(4), ...them })

/** Bản tin máy thu đẩy lên; đủ khoá của bộ dựng (`thieuKhoaBanTin`). Ngày thứ bảy nằm ngoài khối `luong7`. */
function banTin(tin) {
  const cu = tin === "cu" ? 30 : 0.1
  const khoi = (d) => ({ measured_at: gio(cu), ...d })
  const nhom = [nhomS03(0), nhomS03(1), nhomS03(2)]
  return {
    pushedAt: gio(cu), funnel: { lastEventAt: gio(1), today: dem(1), last7: dem(7) },
    health: { connected: false, downSince: gio(2), lastHeartbeatAt: gio(2), heartbeatAgeMin: 120, silentAlert24h: true, driftAlert24h: true, uptime24h: 0.91, lastPostAt: gio(3) },
    jobs: ["s02-daily", "collector-api", "cloud-sync"].map((id) => ({ id, label: `Tác vụ thử ${id}`, schedule: "mỗi đêm", alive: "yes", lastLogAt: gio(1), lastLine: "xong" })),
    sourceRuns: Object.entries(VAI).map(([code, label_vi]) => ({ code, label_vi, status: "active", last_run: gio(5), items_24h: 1, offers: 1 })),
    rotation: { cursor: 0, total: 3, next: [], updatedAt: gio(1) },
    [`${TU.S03}Groups`]: nhom, [`${TU.S03}Flow`]: {}, [`${TU.S03}Accounts`]: [{ accountId: "tk-thu", name: null, profile: "tk-thu", enabledGroups: [], soNhomBat: 3 }],
    blocks: {
      freshness: khoi({ rows: Object.keys(VAI).map((code) => ({ code, city: "hanoi", last: gio(5), ageHours: 5, sloHours: code === "S06" ? 3 : 24, status: code === "S06" ? "stale" : "fresh" })) }),
      jobs: khoi({ items: [] }),
      lockdown: khoi({ layers: [{ layer: "L1", desc: "Lớp thử một", ok: false }, { layer: "Hạ tầng", desc: "Cổng nhận tin :9210", ok: true }], lastWatchdogAt: gio(0.1), agentTurnsToday: 1 }),
      records24h: khoi({ bySource: [{ code: "S01", n: 8101 }, { code: "S03", n: 8103 }] }),
      reviewQueue: khoi({ byType: [{ type: "data_quality", n: 2 }], total: 2 }),
      luong7: khoi({ days: [0, 1, 2, 3, 4, 5].map((i) => ({ day: ngay(i), s03Posts: 3100 + i, s03Offers: 3200 + i, s03ActiveOffers: 3300 + i })) }),
      s03: khoi({ allowlistEnabled: 3, groups: nhom }),
      dataFlow: khoi({ windows: {} }), aiCalls: khoi({ rows: [] }), liveness: khoi({}),
    },
  }
}

/** Khoá của một đối tượng viết tại chỗ trong một tệp .mjs: `const <ten> = {…}`, hay đối tượng trả về mang khoá `<ten>`. */
function khoaDoiTuong(ts, tep, laDich) {
  const sf = ts.createSourceFile(tep, readFileSync(tep, "utf8"), ts.ScriptTarget.ESNext, true)
  let ra = null
  const di = (n) => {
    if (ra === null && ts.isObjectLiteralExpression(n) && laDich(n)) ra = n
    ts.forEachChild(n, di)
  }
  di(sf)
  return ra?.properties.filter((p) => p.name).map((p) => p.name.text) ?? null
}
/** Khoá mà bộ dựng bản tin của máy thu ghi mà bản tin giả thiếu. */
function thieuKhoaBanTin(ts) {
  const tep = path.join(APP, "../pipeline/push-ops-facts.mjs")
  const t = banTin("moi")
  const co = (n, ten) => n.properties.some((p) => p.name?.text === ten)
  const so = [
    ["payload", khoaDoiTuong(ts, tep, (n) => co(n, "pushedAt") && co(n, "blocks")), t],
    ["blocks", khoaDoiTuong(ts, tep, (n) => co(n, "freshness") && co(n, "lockdown")), t.blocks],
    ["blocks.s03", khoaDoiTuong(ts, tep, (n) => co(n, "allowlistEnabled") && co(n, "groups")), t.blocks.s03],
    ["blocks.s03.groups", khoaDoiTuong(ts, tep, (n) => co(n, "realPosts7d") && co(n, "lastEventAt") && !co(n, "ownerAccount")), t.blocks.s03.groups[0]],
  ]
  return so.flatMap(([ten, khoa, vat]) => (khoa === null ? [`không đọc được khoá của ${ten}`] : khoa.filter((k) => !(k in vat)).map((k) => `bản tin giả thiếu ${ten}.${che(k)}`)))
}

const wilson = { thap: 0.61, cao: 0.72 }
const lat1 = (n) => ({ o: { "vn-hanoi": n, "chua-gan": 1 }, tong: n + 1 })
const lat4 = (n) => ({ thi_truong: lat1(n), phuong: lat1(n), du_an: lat1(n), toa: lat1(n), truc: lat1(n) })
const tuan = (n) => ({ tuan: "2026-W53", n, giu: n - 1, bo: 1, thieu_nhap: 0, ty_le: 0.66, wilson })
const tiLe = (k, n) => ({ k, n, ti_le: k / n, thap: 0.2, cao: 0.95 })
const dq = (check_name, entity, status, detail) => ({ check_name, entity, status, detail: typeof detail === "string" ? detail : JSON.stringify(detail), checked_at: gio(6) })
const CACH = "doc-gop:gateway:thu/may-doc-thu:dg9"
const oGan = (nguon, vung, loai, k) => ({ nguon, vung, loai, tong: 5150 + k, n: [5151 + k, 11, 12, 13, 14, 15, 16, 17] })

const DO1 = () => [
  dq("do1-giu-nhap", "S03", "pass", { dong: [{ cach_doc: CACH, o: "price_min_vnd", nhom: "A", tuan_nay: tuan(41), tuan_truoc: tuan(42), chenh: 0.01, co_y_nghia: false, nguong_phat_hien: 0.1 }], ty_le_soat: { tuan_nay: { rut: 50, soat: 40, ty_le: 0.8 } }, canh_bao_soat: false, phien_ban_thuoc: "abc", lat: { thi_truong: lat1(3) } }),
  dq("do1-bo-sot", "S03", "pass", { cach_doc: [{ cach_doc: CACH, tuan_nay: tuan(43), tuan_truoc: tuan(44), chenh: 0.02, co_y_nghia: false }] }),
  dq("do1-tin-hieu", "S03", "pass", { ngay: ngay(0), cach_doc: [{ cach_doc: CACH, status: "pass", n_goi: 451, json_hong: 1, trich_lac: 0.01, phu: { price_min_vnd: { co: 5, giao: 6, sai_khuon: 0 } } }] }),
  dq("do1-chuyen-bac", "S03", "pass", { don_vi: 9, thang: { ma: "b0-b5", tu_ngay: "2026-11-20" }, so_dong: 2, doi_khoa: 0, theo_nguon: { S03: { "B1→B2": 461 } }, theo_huong_ly_do: {} }),
  dq("do1-so-sanh", "cap-thu", "pass", { cu: CACH, o: { price_min_vnd: { n_cap: 471, giu_cu: 400, giu_moi: 410, chenh_cap: 0.02, khoang: wilson, co_y_nghia: false } } }),
]
const MUC_GAN = () => [dq("do1-muc-gan", "tat-ca", "pass", { ngay: ngay(0), o: [oGan("S03", "vn-hanoi", "apartment", 1)], gop: [oGan("S03", "*", "*", 2), oGan("S03", "vn-hanoi", "*", 3), oGan("S03", "*", "apartment", 4)], canh_bao: [], bo_qua: {}, so_ngay_ls: 9, nguong: { diem: 5, tin_toi_thieu: 30, ngay_toi_thieu: 3, cua_so: 7 } })]
const DO2 = () => [
  ...["can", "truc", "toa"].map((m, i) => dq("do2-gan-dung", m, "pass", { ngay: ngay(0), tuan: "2026-W53", nay: tiLe(61 + i, 97), truoc: tiLe(1, 2), chenh: 0.1, co_y_nghia: false, lat: lat4(2), lat_dung: lat4(2) })),
  dq("do2-tach-nham", "tat-ca", "pass", { ngay: ngay(0), tuan: "2026-W53", nay: tiLe(1, 2), truoc: null, chenh: null, co_y_nghia: false, cap_nghi_tach: 651, cung_nguoi: 2, khac_nguoi: 1, chua_ro_nguoi: 2, lat: lat4(2) }),
  dq("do2-gop-nham", "tat-ca", "pass", { ngay: ngay(0), tuan: "2026-W53", nay: tiLe(1, 3), truoc: null, chenh: null, co_y_nghia: false, can_nhieu_tin: 652, cap_cung_can: 3, gt4: null, ly_do_gt4: "chua-co-dong-gt4", lat: lat4(2) }),
  ...["S03", "S05", "S06"].map((s) => dq("do2-tre-ngung-rao", s, "pass", { ngay: ngay(0), tuan: "2026-W53", luat_v6: "chua-ap", nguong_ngay: 21, roi_chao: { n: 653, p50: 7, p90: 23.7, lat: lat4(2) }, roi_chao_truoc: { n: 2, p50: 9, p90: 12 }, ton_dong: { n: 3, p50: 40, p90: 55, lat: lat4(2) } })),
].map((r) => ({ ...r, ngay: ngay(0) }))
const DO3 = () => ["so-qua-nguoi-dang", "quy-uoc-nhom"].flatMap((d, i) => [
  dq("do3-thay-doi", d, "pass", { ngay: ngay(0), song: 6610 + i, them: 21, doi: 3, may_rut: 1, nguoi_sua: 2, nhan_da_so: 30, nguoi_rut: 0, lat: { song: lat4(5) } }),
  dq("do3-kiem-nguoc", d, "pass", { tuan: "2026-W53", tap_do: "bai-co-chu-loai", n: 100, dung: 90, sai: 10, khong_ra: 0, ty_le_dung: 0.9, wilson, phu: 0.5, chenh: null, co_y_nghia: false, nguong_phat_hien: 0.1 }),
])
const GOM_MU = (coThe) => ["gop-nham", "tach-nham"].map((entity, i) => ({ tuan: "2026-W53", entity, dt: { k: 11 + i, n: 83, thap: 0.1, cao: 0.3 }, so_the: coThe ? 5 : null, da_duyet: coThe ? 2 : null, cung_can: coThe ? 1 : null }))
const KHO = () => ["S08", "S10"].map((code, i) => dq("kho-luot-thu", code, i ? "warn" : "pass", { trang_thai_nguon: "active", bang_khai: 2, bang_thieu: [], lan_thu: 3, lan_gan: { luc: gio(9), dong: 6710 + i, theo_bang: { [`stg_thu_${i}`]: 6710 + i } }, lan_truoc: { luc: gio(99), dong: 6700 }, bien_dong: { dong: 10, ti_le: 0.01 }, tong_dong: 6790 + i, canh_bao: i ? [{ ma: "co-rut", muc: "vang", ly_do: "Cảnh báo kho thử" }] : [] }))
const DQ_CHUNG = () => [
  dq("truthful-coverage", "vn-hanoi", "pass", "Số tham chiếu thử 6810"),
  dq("do-day-thu", "khu-thu", "fail", "Chi tiết kiểm thử 6811"),
]

/** Tên cột ngoài cùng của một câu SELECT; null khi câu lấy «*» hay không phải SELECT. */
export function cotSelect(sql) {
  const s = sql.replace(/--.*$/gm, " ").replace(/\s+/g, " ").trim()
  const sau = []
  for (let i = 0, d = 0, nhay = false; i < s.length; i++) {
    if (s[i] === "'") nhay = !nhay
    else if (!nhay && s[i] === "(") d++
    else if (!nhay && s[i] === ")") d--
    sau[i] = nhay ? 99 : d
  }
  const tim = (re, tu) => { re.lastIndex = tu; for (let m; (m = re.exec(s)); ) if (sau[m.index] === 0) return m; return null }
  const dau = tim(/\bSELECT\b/gi, 0)
  if (!dau) return null
  let tu = dau.index + 6
  const on = s.slice(tu).match(/^ DISTINCT ON \(/i)
  if (on) { tu += on[0].length; while (sau[tu] > 0) tu++; tu++ }
  const den = tim(/\bFROM\b/gi, tu)?.index ?? s.length
  const cot = []
  let a = tu
  for (let i = tu; i <= den; i++) if (i === den || (s[i] === "," && sau[i] === 0)) { cot.push(s.slice(a, i).trim()); a = i + 1 }
  if (cot.some((c) => /(^|\.)\*$/.test(c))) return null
  return cot.map((c) => c.match(/\bAS\s+"?(\w+)"?$/i)?.[1] ?? c.replace(/(::\w+(\[\])?)+$/, "").match(/(\w+)\)?$/)?.[1] ?? c)
}

const bam = (s) => `sha256:${createHash("sha256").update(s).digest("hex")}`
/** Bảng câu đọc → dòng giả, theo thứ tự; câu khớp nhiều mẫu thì mẫu đứng trước thắng. */
async function bangCauDoc({ cheDo, tin }) {
  const mt = cheDo === "may-thu"
  const { nhieuNgay, nhuSql } = await import("../fixtures/so-thu-dong.mjs")
  const { LUAT, dungDong } = await import("../../../pipeline/lib/luat-danh-ba.mjs")
  const soThu = nhieuNgay(ngay(0), 14, { sua: (_c, _d, k) => ({ thu: { items: 68100 + k } }) })
  const luat = []
  for (let i = 3, cu = []; i >= 0; i--) {
    const vao = LUAT.map(({ ma, ban }) => ({ ma, ban, khoa: [0, 1].map((v) => ({ k: `${ma}:${v}`, ten: `Vật ${ma} số ${v + 1}` })), daXet: 100, phu: {}, lyDo: null }))
    for (const r of dungDong(vao, cu, ngay(i))) {
      cu = [...cu, { ma: r.check_name.split(":")[1], ngay: ngay(i), detail: r.detail }]
      luat.push({ check_name: r.check_name, status: r.status, detail: JSON.stringify(r.detail), ngay_ghi: ngay(i) })
    }
  }
  const id = `${TU.S02}_id`
  const TT = [["1", "Hanoi Thu", "vn-hanoi"], ["2", "Da Nang Thu", "vn-danang"], ["3", "Hue Thu", null]]
  const so = Object.entries(VAI).map(([code, label_vi]) => ({ code, label_vi, status: "active", note: null, real_name: `Tên thử ${code}`, since: "2026-10-01", retired_at: null, ids: [], match_whole: false, source_ids: [`nguon-${code}`], cadence_hours: 24, slo_hours: null, stg_tables: [], measured_markets: null }))
  so.push({ ...so[0], code: "S99", label_vi: "Vai thử cuối", real_name: TEN_BIA })
  const luotChay = ["collector", "smoke"].map((s, i) => ({ schedule: bam(s), job: bam(s), started_at: new Date(GIO - (i + 1) * 3600e3), ended_at: new Date(GIO - (i + 1) * 3600e3 + 61e3), status: i ? "failed" : "ok", steps_seen: 1, steps_expected: 1, failed_step: i ? bam("thu-br") : null, failed_exit_code: i ? 3 : null, last_step: bam(i ? "thu-br" : "thu-tuan"), step_no: 1 }))
  const d = (n) => [0, 1, 2, 3, 4, 5, 6].map((i) => ({ d: ngay(i), n: n + i }))
  return [
    [/to_regclass\('review_queue'\)/, [{ r: mt ? "review_queue" : null }]],
    [/to_regclass\(\$1\)/, [{ r: mt ? "co" : null }]],
    [/to_regclass\('source_registry'\)/, [{ bang: mt, cot: mt }]],
    [/to_regclass\('collection_units'\)/, [{ co: true, co_142: true }]],
    [/payload->'sourceRuns'/, tin === "chua-co" ? [] : [{ runs: banTin(tin).sourceRuns }]],
    [/FROM ops_heartbeat/, tin === "chua-co" ? [] : [{ payload: banTin(tin), pushed_at: banTin(tin).pushedAt, id: "primary" }]],
    // trang Chất lượng
    [/AS ruler/, [{ ruler: 1237, total: 1239, sellers: 4243, gaps: 4247, tiers: [{ tier: "P1", offers: 4251 }, { tier: "P2", offers: 4253 }] }]],
    [/check_name = 'do1-muc-gan'/, MUC_GAN()],
    [/LIKE 'do1-%' AND checked_at/, DO1()],
    [/LIKE 'do2-%' AND checked_at/, DO2()],
    [/LIKE 'do3-%' AND checked_at/, DO3()],
    [/check_name = 'gt4-gom-mu'/, GOM_MU(mt)],
    [/entity = 'danh-ba'/, luat],
    [/entity = ANY\(\$1::text\[\]\) AND/, nhuSql(soThu, (c) => c === "S02")],
    [/entity <> ALL\(\$1::text\[\]\)/, nhuSql(soThu, (c) => c !== "S02")],
    [/check_name = 'kho-luot-thu'/, KHO()],
    [/check_name NOT LIKE 'do1-%'/, DQ_CHUNG()],
    [/SELECT x\.area_id, a\.name, x\.source_area_key/, TT.filter((t) => t[2]).map(([k, name, area_id]) => ({ area_id, name, source_area_key: k }))],
    [/SELECT x\.source_area_key AS/, [{ [id]: "1", listing_count: 1310 }]],
    [/am\.name,/, TT.map(([k, name, our_area_id], i) => ({ [id]: k, name, score: 51 + i, our_area_id }))],
    [/_submarket_metrics/, [{ n: 1320 }]],
    [/count\(DISTINCT period\)/, TT.map(([k], i) => ({ [id]: k, m: 13 + i }))],
    [/SELECT metric, period, value/, [{ metric: "adr", period: "2026-12", value: 1330000 }, { metric: "occupancy", period: "2026-12", value: 0.57 }]],
    [/_scores WHERE/, [{ [id]: "1", total: 50, seasonality: 21, revenue_growth: 22, regulation: 23, rental_demand: 24, captured_at: new Date(GIO) }]],
    [/SELECT DISTINCT ON \(\w+_id\) \w+_id, value, period/, TT.map(([k], i) => ({ [id]: k, value: 1341 + i, period: `2026-1${i}` }))],
    [/_market_id, count/, TT.map(([k], i) => ({ [`${TU.S02}_market_id`]: k, n: 1351 + i }))],
    [/_markets WHERE country_code|_markets\s+WHERE country_code/, TT.map(([k, name]) => ({ [id]: k, name, captured_at: null }))],
    [/_id, captured_at FROM/, TT.map(([k], i) => ({ [id]: k, captured_at: new Date(GIO - i * 864e5) }))],
    [/FROM market_metrics WHERE area_id/, [{ adr: 1290000, occupancy: 0.44, listing_count: 4 }]],
    [/FROM listings l JOIN areas sa/, TT.filter((t) => t[2]).map(([, , market], i) => ({ market, n: 1361 + i }))],
    // danh mục chung
    [/region_type IN \('country', 'market'\)/, [{ id: "vn-hanoi", name: "Thành phố Hà Nội" }, { id: "vn-danang", name: "Thành phố Đà Nẵng" }]],
    [/region_type = 'market'/, [{ id: "vn-hanoi", name: "Thành phố Hà Nội" }, { id: "vn-danang", name: "Thành phố Đà Nẵng" }]],
    [/FROM listings WHERE last_seen/, d(2100)],
    ...(mt ? [
      [/GROUP BY s\.schedule/, luotChay.map((l) => ({ schedule: l.schedule, job: l.job, source_code: "S01", tu: l.started_at, nap: new Date(GIO) }))],
      [/FROM luot l/, luotChay],
      [/FROM source_groups/, [{ id: 1, source_code: "S05", group_key: "khoa-thu", name: "Nhóm thu thử", enabled: true, note: null, mode: null, burst_until: null, mode_since: null, fb_posts: 6 }]],
      [/FROM collection_units/, [{ unit_code: "S03-01", source_code: "S03", unit_type: "group", original_name: "Đơn vị thử", market_codes: [], project_node_ids: [], status: "active", reason: null, title: null, description: null, meta_version: 0 }]],
      [/FROM asset_nodes/, [{ id: 1, name: "Dự án thử" }]],
      [/FROM source_registry/, so],
      [/AS n24/, [{ source: "nguon-thu", last: new Date(GIO - 3600e3), n24: "5" }]],
      [/UNION ALL SELECT 'S06'/, [{ code: "S01", n: 8201 }, { code: "S03", n: 8203 }]],
      [/count\(\*\)::int n FROM sale_offers GROUP BY source/, [{ source: "S03", n: 8303 }]],
      [/max\(captured_at\) AS last/, [{ city: "vn", last: new Date(GIO - 5 * 3600e3), first: new Date(GIO - 6 * 3600e3) }]],
      [/max\((s\.)?collected_at\)/, [{ city: "hanoi", last: new Date(GIO - 5 * 3600e3), first: new Date(GIO - 6 * 3600e3) }]],
      [/collected_at .*GROUP BY 1/, d(2200)],
      [/count\(DISTINCT o\.offer_id\)/, d(3300)],
      [/FROM sale_offers WHERE first_seen/, d(3200)],
      [/posted_at .*GROUP BY 1/, d(3100)],
      [/GROUP BY group_name/, [0, 1].map((i) => ({ group_name: `Nhóm thử ${i}`, real7: 7500 + i, mock7: 7600 + i, last_real: new Date(GIO - 90 * 3600e3 * i), mock_only: false }))],
    ] : []),
  ]
}

/** Pool giả. Cloud: bảng chỉ có ở máy thu thì báo 42P01 như Postgres. Câu không có dòng giả vào `loi`, nên khối mới thêm vào trang không lọt phép đo. */
function dungPool(bang, { cheDo }, loi) {
  const hoi = async (a) => {
    const s = (typeof a === "string" ? a : a.text).replace(/\s+/g, " ").trim()
    if (/^(BEGIN|COMMIT|ROLLBACK|SET )/.test(s)) return { rows: [], rowCount: 0 }
    if (cheDo === "cloud" && !/to_regclass/.test(s) && /source_registry|source_groups|collection_units|stg_|_snapshots|review_queue/.test(s)) throw Object.assign(new Error("relation does not exist"), { code: "42P01" })
    const dong = bang.find(([re]) => re.test(s))?.[1]
    if (!dong) { loi.push(`câu đọc chưa có dòng giả: ${che(s).slice(0, 160)}`); return { rows: [], rowCount: 0 } }
    const cot = cotSelect(typeof a === "string" ? a : a.text)
    for (const k of cot ?? []) if (dong.some((r) => !(k in r))) loi.push(`hàng giả thiếu cột ${che(k)}: ${che(s).slice(0, 110)}`)
    // Câu lấy «*»: không đọc được danh sách cột, nên ghi cột nào mã đọc mà hàng giả không có.
    const rows = cot ? dong.map((r) => (cot.length ? Object.fromEntries(cot.map((k) => [k, r[k]])) : r)) : dong.map((r) => new Proxy(r, { get(t, k) { if (typeof k === "string" && !(k in t) && k !== "then" && k !== "toJSON") loi.push(`hàng giả thiếu cột ${che(k)}: ${che(s).slice(0, 110)}`); return t[k] } }))
    return { rows, rowCount: rows.length }
  }
  const goi = (a, p, cb) => { const f = [p, cb].find((x) => typeof x === "function"); const k = hoi(a); if (!f) return k; k.then((r) => f(null, r), (e) => f(e)) }
  const khach = { query: goi, release() {}, on() {}, off() {} }
  return { query: goi, connect: (f) => (typeof f === "function" ? f(null, khach, () => {}) : Promise.resolve(khach)), on() {}, end: async () => {} }
}

// ---------- tiến trình con ----------
const LA_CLIENT = /^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*["']use client["']/
async function con() {
  const ca = { lop: "html", cheDo: "cloud", tin: "moi", pha: [], chi: TRANG, ...JSON.parse(process.env.TV19_CA) }
  const html = ca.lop === "html"
  const req = createRequire(path.join(APP, "package.json"))
  const ts = req("typescript")
  const RSC = path.join(APP, "node_modules/next/dist/compiled/react-server-dom-turbopack/server.node.js")
  const trung = ca.pha.map(() => 0)
  const loi = thieuKhoaBanTin(ts)

  // Giờ cố định; mạng và lệnh ngoài tắt hẳn.
  const Goc = Date
  globalThis.Date = class extends Goc { constructor(...a) { if (a.length) super(...a); else super(GIO) } static now() { return GIO } }
  globalThis.fetch = async () => { throw new Error("phép đo không gọi mạng") }
  if (ca.cheDo === "cloud") process.env.VERCEL = "1"

  const xuat = (src, file) => {
    const ra = new Set()
    for (const s of ts.createSourceFile(file, src, ts.ScriptTarget.ESNext, true, ts.ScriptKind.TSX).statements) {
      const m = s.modifiers?.map((x) => x.kind) ?? []
      if (ts.isExportDeclaration(s) && s.exportClause && ts.isNamedExports(s.exportClause) && !s.isTypeOnly) s.exportClause.elements.forEach((e) => !e.isTypeOnly && ra.add(e.name.text))
      if (!m.includes(ts.SyntaxKind.ExportKeyword)) continue
      if (m.includes(ts.SyntaxKind.DefaultKeyword)) ra.add("default")
      else if (ts.isVariableStatement(s)) s.declarationList.declarations.forEach((d) => ts.isIdentifier(d.name) && ra.add(d.name.text))
      else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name) ra.add(s.name.text)
    }
    return [...ra]
  }
  const thamChieu = (url, ten) => `import { registerClientReference as r } from "ao:rsc";\n` + ten.map((n) => `export ${n === "default" ? "default" : `const ${n} =`} r(() => {}, ${JSON.stringify(url)}, ${JSON.stringify(n)});`).join("\n")
  const ao = (ten) => ({ url: `ao:${ten}`, shortCircuit: true, format: "module" })
  const AO = {
    "ao:db": `export const pool = globalThis.__tv19Pool; export default pool`,
    "ao:log": `export const logsDir = () => "/khong-co"; export const treeRoot = () => "/khong-co"; export const logRoot = () => "/khong-co"`,
    "ao:lenh": `const ngung = (...a) => { const f = a.find((x) => typeof x === "function"); if (f) queueMicrotask(() => f(new Error("phép đo không chạy lệnh ngoài"))); return { on() {}, unref() {}, kill() {} } };
      export const execFile = ngung, exec = ngung, spawn = ngung; export const execFileSync = () => { throw new Error("phép đo không chạy lệnh ngoài") }, spawnSync = execFileSync, execSync = execFileSync; export default { execFile, exec, spawn, execFileSync, spawnSync, execSync }`,
    "ao:next-link": thamChieu("next/link", ["default"]),
    "ao:next-error": `export const catchError = () => ({ children }) => children; export default () => null`,
    // next/dynamic trong máy chủ Next tải thành phần rồi dựng như thường; ngoài Next thì làm đúng việc ấy bằng lazy của React.
    "ao:next-dynamic": `import { lazy, createElement } from "react"; export default (tai) => { const C = lazy(async () => { const m = await tai(); return m.default ? m : { default: m } }); return (p) => createElement(C, p) }`,
  }
  const laSrc = (u) => u?.startsWith("file:") && u.includes("/src/")
  registerHooks({
    resolve(spec, ctx, next) {
      if (spec === "ao:rsc") return { url: pathToFileURL(RSC).href, shortCircuit: true, format: "commonjs" }
      if (laSrc(ctx.parentURL)) {
        if (/^(node:)?child_process$/.test(spec)) return ao("lenh")
        if (/(^|\/)log-root$/.test(spec)) return ao("log")
        if (/(^@\/lib|^\.|\/lib)\/db$/.test(spec)) return ao("db")
      }
      if (spec === "next/dynamic") return ao("next-dynamic")
      if (spec === "next/error" && html) return ao("next-error")
      if (spec === "next/link" && !html) return ao("next-link")
      if (spec === "lucide-react" && !html) return { url: pathToFileURL(["mjs", "js"].map((x) => path.join(APP, `node_modules/lucide-react/dist/esm/lucide-react.${x}`)).find(existsSync)).href, shortCircuit: true, format: "module" }
      if (/^next\/[a-z]+$/.test(spec)) return next(`${spec}.js`, ctx)
      const goc = spec.startsWith("@/") ? path.join(SRC, spec.slice(2)) : spec.startsWith(".") && laSrc(ctx.parentURL) ? path.join(path.dirname(fileURLToPath(ctx.parentURL)), spec) : null
      const f = goc && ["", ".ts", ".tsx", "/index.ts", "/index.tsx", ".mjs", ".js", ".json"].map((x) => goc + x).find((x) => existsSync(x) && statSync(x).isFile())
      if (f) return { url: pathToFileURL(f).href, shortCircuit: true, format: f.endsWith(".json") ? "json" : "module", ...(f.endsWith(".json") ? { importAttributes: { type: "json" } } : {}) }
      // Mô-đun ảo không có thư mục, nên tìm gói như thể từ gốc app.
      return next(spec, ctx.parentURL?.startsWith("ao:") ? { ...ctx, parentURL: pathToFileURL(`${APP}/package.json`).href } : ctx)
    },
    load(url, ctx, next) {
      if (AO[url]) return { format: "module", shortCircuit: true, source: AO[url] }
      if (/node_modules\/victory-vendor\/lib-vendor\/.*\.js/.test(url)) return { format: "commonjs", shortCircuit: true, source: readFileSync(fileURLToPath(url), "utf8") }
      if (laSrc(url) && /\.tsx?$/.test(url)) {
        const f = fileURLToPath(url), ten = path.relative(SRC, f)
        let s = readFileSync(f, "utf8")
        ca.pha.forEach((p, i) => { if (p.tep === ten) { trung[i] += s.split(p.tu).length - 1; s = s.replaceAll(p.tu, dienTen(p.thanh)) } })
        if (LA_CLIENT.test(s) && !html) return { format: "module", shortCircuit: true, source: thamChieu(ten, xuat(s, f)) }
        return { format: "module", shortCircuit: true, source: ts.transpileModule(s, { fileName: f, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText }
      }
      if (!html && url.startsWith("file:") && url.includes("node_modules") && url.endsWith(".mjs")) {
        const s = readFileSync(fileURLToPath(url), "utf8")
        if (/^["']use client["'];?$/m.test(s.slice(0, 1500))) return { format: "module", shortCircuit: true, source: thamChieu("goi-ngoai", xuat(s, "x.tsx")) }
      }
      return next(url, ctx)
    },
  })
  globalThis.__tv19Pool = dungPool(await bangCauDoc(ca), ca, loi)

  const h = req("react").createElement
  const nap = (f) => import(pathToFileURL(path.join(SRC, f)).href)
  const CAY = {
    "Nguồn": async () => h((await nap("components/ops/sources/sources-content.tsx")).SourcesContent),
    "Thu thập": async () => h((await nap("components/ops/collections/collections-content.tsx")).CollectionsContent, { nowMs: GIO, getUser: async () => ({ id: 1, email: "ops-test@local.test", role: "admin" }) }),
    "Chất lượng": async () => h((await nap("app/ops/quality/page.tsx")).default, { searchParams: Promise.resolve({}) }),
  }
  async function dung(cay) {
    const hong = []
    let buf = ""
    if (html) {
      const lay = async (f, k) => { const m = await import(path.join(APP, "node_modules/next/dist/shared/lib", f)); return m[k] ?? m.default[k] }
      const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} }
      const boc = [[await lay("app-router-context.shared-runtime.js", "AppRouterContext"), router], [await lay("hooks-client-context.shared-runtime.js", "PathnameContext"), "/ops"], [await lay("hooks-client-context.shared-runtime.js", "SearchParamsContext"), new URLSearchParams()]]
      const { prelude } = await req("react-dom/static").prerenderToNodeStream(boc.reduceRight((c, [C, value]) => h(C.Provider, { value }, c), cay), { onError: (e) => void hong.push(che(String(e?.message ?? e))) })
      for await (const c of prelude) buf += c
    } else {
      const { PassThrough } = await import("node:stream")
      const bang = new Proxy({}, { get: (_t, k) => (typeof k === "string" && k.includes("#") ? { id: k.split("#")[0], chunks: [], name: k.split("#").pop() } : undefined) })
      const ra = new PassThrough()
      req(RSC).renderToPipeableStream(cay, bang, { onError: (e) => { hong.push(che(String(e?.message ?? e))); return "loi" } }).pipe(ra)
      for await (const c of ra) buf += c
    }
    return { buf, loi: hong }
  }
  // Tên mọi trường trong JSON của GET /api/v1/ops/collections, đã che.
  const duong = new Set()
  const di = (v, ten) => {
    if (Array.isArray(v)) v.forEach((x) => di(x, `${ten}[]`))
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) di(x, ten ? `${ten}.${k}` : k)
    else duong.add(che(ten))
  }
  if (ca.api) di(JSON.parse(JSON.stringify(await (await nap("lib/collections-api.ts")).docThuThap(7))), "")
  const trang = {}
  for (const t of ca.chi) trang[t] = await dung(await CAY[t]())
  process.stdout.write(JSON.stringify({ trang, loi: [...new Set(loi)], trung, api: [...duong].sort() }), () => process.exit(0))
}

// Không dùng await ở ngoài hàm: tsx nạp tệp này theo kiểu CommonJS khi test gọi.
if (process.env.TV19_CA && process.argv[1] === TEP) con().catch((e) => { console.error(e); process.exit(1) })

/** Số chỗ mang tên của từng trang, đọc tay: `node tests/helpers/dung-trang-ops.mjs --xem`. Chỉ in mã và cụm đã che. */
async function xem() {
  const ca = [["cloud", "moi"], ["cloud", "cu"], ["cloud", "chua-co"], ["may-thu", "moi"]].flatMap(([cheDo, tin]) => ["html", "du-lieu"].map((lop) => ({ lop, cheDo, tin })))
  const ra = await Promise.all(ca.map((c) => dungBaTrang(c)))
  ra.forEach((r, i) => {
    console.log(`\n${JSON.stringify(ca[i])}`, r.loi)
    for (const [t, { buf, loi }] of Object.entries(r.trang)) {
      const gom = {}
      for (const c of choMangTen(buf)) gom[`${c.code} ${c.cum}`] = (gom[`${c.code} ${c.cum}`] ?? 0) + 1
      console.log(`  ${t}: ${buf.length} ký tự, lỗi dựng ${loi.length}`, [...new Set(loi)].slice(0, 5), gom)
    }
  })
}
if (process.argv[1] === TEP && process.argv.includes("--xem")) void xem()
