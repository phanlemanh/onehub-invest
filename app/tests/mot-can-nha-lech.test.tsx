// mot-can-nha-lech.test.tsx — hồ sơ _acceptance/mot-can-nha-bao-so-lech (DO4), ca «DO4-AC-1» … «DO4-AC-4»: nhãn «Lệch tự soát» của khối
// «Một Căn Nhà». Lượt đo thật của pipeline chạy trong lược đồ tạm của một giao dịch (ROLLBACK), loader thật đọc, khối thật vẽ.
// Bản phá chép ra thư mục tạm của hệ điều hành, không ghi cạnh mã thật. Thông điệp chiều đỏ ghim theo evals.yaml E1–E4.
import { after, test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createRequire } from "node:module"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { JSDOM } from "jsdom"
import pg from "pg"

import { LAT_DO, type LatDo } from "../src/lib/do-hang-ngay"
import { gomMotCanNha, loadMotCanNha, motCanNhaSql, TEN_SOAT, type MotCanNha } from "../src/lib/ops/quality-mot-can-nha"
import { MotCanNha as KhoiThat } from "../src/components/ops/quality/mot-can-nha"
import { doMotCanNha } from "../../pipeline/do-mot-can-nha.mjs"
import { datLai, dungLuocDo, nhan, tin } from "../../_acceptance/do-mot-can-nha/rang/fixture.mjs"

Object.assign(globalThis, { React })
const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const TAM = mkdtempSync(join(tmpdir(), "do4-dot-"))
after(() => rmSync(TAM, { recursive: true, force: true }))
const DB = process.env.DATABASE_URL
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua rang/chay.sh (DB thử của lượt)" }
const ROUTER = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
const NHAN = "Lệch tự soát"
const LAT_LECH = "Tổng các ô theo khu vực khác số chung"
const CHUA_GAN = "Thiếu ô «Chưa gắn»"
const TABS = LAT_DO.map((l) => l.value)
const TAB_KHU_VUC = TABS.filter((t) => t !== "tong")

type Raw = { check_name: string; entity: string; status: string; detail: string; ngay: string }
type Khoi = typeof KhoiThat
/** Tám dòng số, viết trước (hợp đồng): khoá ngắn → (kiểm, đối tượng). */
const DONG_SO = [
  ["can", "do2-gan-dung", "can"], ["truc", "do2-gan-dung", "truc"], ["toa", "do2-gan-dung", "toa"],
  ["tach", "do2-tach-nham", "tat-ca"], ["gop", "do2-gop-nham", "tat-ca"],
  ["S03", "do2-tre-ngung-rao", "S03"], ["S05", "do2-tre-ngung-rao", "S05"], ["S06", "do2-tre-ngung-rao", "S06"],
] as const
type Khoa = (typeof DONG_SO)[number][0]
const KHOA = DONG_SO.map(([k]) => k)
const khoaCua = (r: { check_name: string; entity: string }) => DONG_SO.find(([, c, e]) => c === r.check_name && e === r.entity)![0]
/** Chỉ số trên tab Tổng của mỗi dòng số (viết trước). */
const CHO_TONG: Record<Khoa, string[]> = {
  can: ["nay:can"], truc: ["nay:truc"], toa: ["nay:toa"], tach: ["ghi:tach"], gop: ["ghi:gop"],
  S03: ["nay:S03", "nguon:S03"], S05: ["nay:S05", "nguon:S05"], S06: ["nay:S06", "nguon:S06"],
}
/** Cột tab khu vực và tên phần lệch của mỗi dòng số (viết trước). */
const COT_KHU_VUC: Record<Khoa, { cot: string[]; phan: string | null }> = {
  can: { cot: ["mau"], phan: "Căn" }, truc: { cot: ["mau"], phan: "Trục" }, toa: { cot: ["mau"], phan: "Toà" },
  tach: { cot: ["tach"], phan: null }, gop: { cot: ["gop"], phan: null },
  S03: { cot: ["roi", "ton"], phan: "S03" }, S05: { cot: ["roi", "ton"], phan: "S05" }, S06: { cot: ["roi", "ton"], phan: "S06" },
}

// ---------------- Dữ liệu dựng (không DB) ----------------
const chieu = (o: Record<string, number>) => ({ o, tong: Object.values(o).reduce((a, b) => a + b, 0) })
const lat0 = { thi_truong: chieu({ "vn-thu": 2, "chua-gan": 1 }), phuong: chieu({ "vn-thu-p1": 2, "chua-gan": 1 }), du_an: chieu({ "7": 2, "chua-gan": 1 }),
  toa: chieu({ bld_OP1: 2, "chua-gan": 1 }), truc: chieu({ stk_a: 2, "chua-gan": 1 }) }
const TI_LE = { k: 2, n: 3, ti_le: 2 / 3, thap: 0.2, cao: 0.95 }
function dong(k: Khoa, { soat = true, status = soat ? "pass" : "skip", ten }: { soat?: boolean; status?: string; ten?: string } = {}): Raw {
  const [, check_name, entity] = DONG_SO.find(([x]) => x === k)!
  const tuan = { tuan: "2026-W52", nay: soat ? TI_LE : null, truoc: soat ? { ...TI_LE, k: 1 } : null, chenh: soat ? 0.33 : null, co_y_nghia: false }
  const tre = soat ? { n: 4, p50: 7, p90: 23.7 } : { n: 0, p50: null, p90: null }
  const than = check_name === "do2-gan-dung" ? { ...tuan, lat: lat0, lat_dung: lat0 }
    : check_name === "do2-tach-nham" ? { ...tuan, cap_nghi_tach: 5, cung_nguoi: 2, khac_nguoi: 1, chua_ro_nguoi: 2, lat: lat0 }
      : check_name === "do2-gop-nham" ? { ...tuan, can_nhieu_tin: 1, cap_cung_can: 3, gt4: null, lat: lat0 }
        : { luat_v6: "chua-ap", nguong_ngay: 21, roi_chao: { ...tre, lat: lat0 }, roi_chao_truoc: tre, ton_dong: { n: 3, p50: 40, p90: 55, lat: lat0 } }
  return { check_name, entity, status, ngay: "2026-12-24", detail: JSON.stringify({ ngay: "2026-12-24", ...than, ...(ten === undefined ? {} : { ten_soat: ten }) }) }
}
const tam = (doi: Partial<Record<Khoa, Parameters<typeof dong>[1]>> = {}, chung: Parameters<typeof dong>[1] = {}) => KHOA.map((k) => dong(k, doi[k] ?? chung))
const lechMot = (k: Khoa, ten: string | undefined = "lat-lech") => gomMotCanNha(tam({ [k]: { status: "fail", ten } }))
/** Đổi trạng thái một dòng thật mà giữ nguyên số. */
const doi = (r: Raw, status: string, ten?: string): Raw => ({ ...r, status, detail: JSON.stringify({ ...JSON.parse(r.detail), ...(ten ? { ten_soat: ten } : {}) }) })

// ---------------- Vẽ và đọc màn ----------------
function ve(data: MotCanNha | null, lat: LatDo = "tong", Khoi: Khoi = KhoiThat): { html: string; q: (s: string) => Element[] } {
  const html = renderToStaticMarkup(<AppRouterContext.Provider value={ROUTER as never}><Khoi data={data} lat={lat} /></AppRouterContext.Provider>)
  assert.ok(html.includes("Một Căn Nhà") && html.includes("<table"), "khối rỗng — phép đếm nhãn không có nghĩa")
  const frag = JSDOM.fragment(html)
  return { html, q: (s) => [...frag.querySelectorAll(s)] }
}
type Man = ReturnType<typeof ve>
const chuCua = (e: Element) => [...e.querySelectorAll(":scope > span")].slice(1).map((x) => x.textContent ?? "")
/** Nhãn trên màn theo chỗ đứng → các dòng chữ dưới nhãn. Đếm cả chữ «Lệch tự soát» trong HTML để không sót nhãn ngoài data-lech. */
function nhanTren(v: Man): Map<string, string[]> {
  const ra = new Map<string, string[]>()
  for (const e of v.q("[data-lech]")) {
    assert.ok(e.textContent?.startsWith(NHAN), "nhãn sai chữ")
    const o = (s: string, a: string) => e.closest(s)?.getAttribute(a)
    const cot = o("[data-cot]", "data-cot")
    const cho = o("[data-cot-lat]", "data-cot-lat") ? `${o("[data-bang]", "data-bang")}:${o("[data-cot-lat]", "data-cot-lat")}`
      : o("[data-nguon]", "data-nguon") ? `nguon:${o("[data-nguon]", "data-nguon")}`
        : cot ? `${cot}:${o("[data-phan]", "data-phan")}` : o("[data-hang]", "data-hang") ? `ghi:${o("[data-hang]", "data-hang")}` : "ngoai-bang"
    assert.ok(!ra.has(cho), `hai nhãn cùng chỗ ${cho}`)
    ra.set(cho, chuCua(e))
  }
  assert.equal(v.html.split(NHAN).length - 1, ra.size, "có nhãn nằm ngoài data-lech")
  return ra
}

let soBan = 0
/** Bản chép một tệp nguồn ra thư mục tạm, đổi đúng một chỗ; import trỏ về tệp thật, trừ các tệp đã phá trong `thay`. */
function banChep(tep: string, tu: string | null, thanh = "", thay: Record<string, string> = {}): string {
  const goc = readFileSync(join(APP, tep), "utf8")
  if (tu !== null) assert.equal(goc.split(tu).length, 2, `đột biến phải khớp đúng một chỗ: ${tu}`)
  const giai = (ten: string) => {
    if (!ten.startsWith(".") && !ten.startsWith("@/")) {
      try { return pathToFileURL(createRequire(join(APP, "package.json")).resolve(ten)).href } catch { return ten }
    }
    const g = ten.startsWith("@/") ? join(APP, "src", ten.slice(2)) : join(dirname(join(APP, tep)), ten)
    const f = [".ts", ".tsx", "/index.ts", "/index.tsx", ""].map((d) => g + d).find((x) => existsSync(x) && !statSync(x).isDirectory()) ?? g
    return pathToFileURL(thay[f] ?? f).href
  }
  const ban = (tu === null ? goc : goc.replace(tu, () => thanh)).replace(/from "([^"]+)"/g, (_m, ten: string) => `from "${giai(ten)}"`)
  const f = join(TAM, `${++soBan}-${tep.split("/").pop()}`)
  writeFileSync(f, ban)
  return f
}
const LIB = "src/lib/ops/quality-mot-can-nha.ts", BANG = "src/components/ops/quality/mot-can-nha-bang.tsx", KHOI = "src/components/ops/quality/mot-can-nha.tsx"
/** Khối với một chỗ phá ở bên đọc hay ở bảng. */
async function khoiPha(tep: typeof LIB | typeof BANG, tu: string, thanh: string): Promise<Khoi> {
  const thay: Record<string, string> = { [join(APP, tep)]: banChep(tep, tu, thanh) }
  if (tep === LIB) thay[join(APP, BANG)] = banChep(BANG, null, "", { ...thay })
  return ((await import(pathToFileURL(banChep(KHOI, null, "", thay)).href)) as { MotCanNha: Khoi }).MotCanNha
}

// ---------------- Lượt đo thật ----------------
const NGAY = "2026-12-24"
const truoc = (n: number) => new Date(Date.parse(`${NGAY}T05:00:00Z`) - n * 86400000).toISOString()
/** Dựng tin, chạy doMotCanNha thật (ghi dq_check_results), trả dòng câu SQL của loader đọc ra và khối loader dựng. */
async function luotThat({ soat, dotBien }: { soat: boolean; dotBien?: string }): Promise<{ dong: Raw[]; m: MotCanNha }> {
  const c = new pg.Client({ connectionString: DB })
  await c.connect()
  try {
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db")
    assert.match(db, /^oneinvest_suite_/, "chỉ chạy trên DB thử")
    await c.query("BEGIN")
    datLai()
    await dungLuocDo(c)
    for (const dt of [64.6, 64.8]) await tin(c, { muc: "can", toa: "OP1", truc: "05A", tang: dt === 64.6 ? "11" : "12", dt, duAn: 7 }) // cặp nghi tách
    for (let i = 0; i < 2; i++) await tin(c, { muc: "can", toa: "OP2", truc: "06", tang: "9", dt: 90, pn: 3 }) // hai tin một căn
    for (let i = 0; i < 2; i++) await tin(c, { muc: "truc", toa: "OP3", truc: `0${i + 1}`, dt: 40 + 9 * i })
    for (let i = 0; i < 3; i++) await tin(c, { muc: "toa", toa: `T${i}`, dt: 120 + 9 * i })
    await tin(c, { muc: "toa", toa: "T9", duAn: 7, thay: truoc(5), nghi: truoc(2) })
    await tin(c, { nguon: "S06", thay: truoc(40) })
    if (soat) {
      await doMotCanNha(c, NGAY, { write: true })
      for (const r of (await c.query("SELECT item_id FROM eval_label_items")).rows) await nhan(c, Number(r.item_id), { building: "OP1", stack: "05A", floor: "11" })
    }
    await doMotCanNha(c, NGAY, { write: true, ...(dotBien ? { dotBien } : {}) })
    const m = await loadMotCanNha(c)
    assert.ok(m)
    const dongDoc = (await c.query(motCanNhaSql())).rows as Raw[]
    assert.deepEqual(new Set(dongDoc.map(khoaCua)), new Set(KHOA), "lượt thật ghi đủ tám dòng số")
    return { dong: dongDoc, m }
  } finally {
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
  }
}

// ---------------- DO4-AC-1 ----------------
/** Tập chỉ số có nhãn trên tab Tổng bằng đúng tập suy từ các dòng lệch; chữ dưới nhãn là tên phép soát của dòng ấy. */
function kiemTong(v: Man, lech: Map<Khoa, string[]>) {
  const co = nhanTren(v)
  if (co.has("nay:tach") || co.has("nay:gop")) throw new Error("NHAN SAI O")
  const mong = new Map([...lech].flatMap(([k, chu]) => CHO_TONG[k].map((cho) => [cho, chu] as const)))
  for (const cho of co.keys()) if (!mong.has(cho)) throw new Error(`NHAN SAI CHI SO: ${cho}`)
  for (const cho of mong.keys()) if (!co.has(cho)) throw new Error(cho.startsWith("nguon:") ? `THIEU NHAN BANG NGUON: ${cho}` : `THIEU NHAN LECH: ${cho}`)
  for (const [cho, chu] of mong) assert.deepEqual(co.get(cho), chu, `chữ dưới nhãn ở ${cho}`)
}

test("DO4-AC-1 lượt thật: chỉ số có nhãn trên màn bằng dòng do2-* fail trong DB; lượt không phá không nhãn nào", coDb, async () => {
  const mongTu = (ds: Raw[]) => new Map<Khoa, string[]>(ds.filter((r) => r.status === "fail").map((r) => [khoaCua(r), [TEN_SOAT[JSON.parse(r.detail).ten_soat]]]))
  const sach = await luotThat({ soat: true })
  assert.equal(mongTu(sach.dong).size, 0, "đối chứng: lượt không phá không dòng nào lệch")
  kiemTong(ve(sach.m), new Map())
  const roi = await luotThat({ soat: true, dotBien: "roi-o-lat" })
  const mong = mongTu(roi.dong)
  assert.ok(mong.size >= 1, "bản phá phải ghi ít nhất một dòng lệch")
  // Bản phá rơi một ô: nguồn có tin thì tổng lát lệch, nguồn chỉ có ô «Chưa gắn» thì mất chính ô ấy — cả hai tên đều phải có chữ.
  assert.ok([...mong.values()].every(([t]) => Object.values(TEN_SOAT).includes(t)), "dòng lệch mang mã chưa có chữ")
  assert.ok([...mong.values()].some(([t]) => t === LAT_LECH), "không dòng nào lệch tổng lát")
  kiemTong(ve(roi.m), mong)
  console.log(`DO4-AC-1 lượt thật: ${mong.size} dòng lệch (${[...mong].map(([k, [t]]) => `${k}: ${t}`).join(", ")}) → đúng ${[...mong.keys()].flatMap((k) => CHO_TONG[k]).length} nhãn`)
})

test("DO4-AC-1 từng dòng: một dòng lệch thì chỉ chỉ số ấy có nhãn, 8/8; bốn bản phá đều đỏ", async () => {
  let dat = 0
  const mot = (k: Khoa) => new Map([[k, [LAT_LECH]]])
  for (const k of KHOA) { kiemTong(ve(lechMot(k)), mot(k)); dat++ }
  assert.equal(dat, 8)
  console.log(`DO4-AC-1 từng dòng: ${dat}/8`)
  const khongVe = await khoiPha(BANG, "if (!lech.length) return null", "if (lech) return null")
  for (const k of KHOA) assert.throws(() => kiemTong(ve(lechMot(k), "tong", khongVe), mot(k)), /THIEU NHAN LECH/)
  const moiMuc = await khoiPha(BANG, "dotBien, label), lech: lechCua(m.ganDung[value]) }))", "dotBien, label), lech: Object.values(m.ganDung).flatMap((d) => lechCua(d)) }))")
  for (const k of ["can", "truc", "toa"] as const) assert.throws(() => kiemTong(ve(lechMot(k), "tong", moiMuc), mot(k)), /NHAN SAI CHI SO/)
  const saiO = await khoiPha(BANG, `lech: lechCua(t), phan: [phanTiLe("tach", t, DUYET_CAP, dotBien)]`, `phan: [{ ...phanTiLe("tach", t, DUYET_CAP, dotBien), lech: lechCua(t) }]`)
  assert.throws(() => kiemTong(ve(lechMot("tach"), "tong", saiO), mot("tach")), /NHAN SAI O/)
  const boNguon = await khoiPha(BANG, "<NhanLech lech={lechCua(t)} />", "")
  for (const k of ["S03", "S05", "S06"] as const) assert.throws(() => kiemTong(ve(lechMot(k), "tong", boNguon), mot(k)), /THIEU NHAN BANG NGUON/)
})

// ---------------- DO4-AC-2 ----------------
const kiemKhongNhan = (v: Man) => { if (nhanTren(v).size) throw new Error("NHAN KHI KHONG LECH") }
/** HTML sau khi gỡ mọi phần tử nhãn lệch. */
function goNhan(v: Man): string {
  const d = new JSDOM(`<div id=g>${v.html}</div>`).window.document
  d.querySelectorAll("[data-lech]").forEach((e) => e.remove())
  return d.getElementById("g")!.innerHTML
}
const chuanHoa = (v: Man) => new JSDOM(`<div id=g>${v.html}</div>`).window.document.getElementById("g")!.innerHTML
function kiemGiuNguyen(lech: Man, khop: Man, chuaSoat: boolean) {
  assert.ok(lech.q("[data-lech]").length, "bản lệch phải có nhãn")
  if (chuaSoat && lech.q("[data-chua-soat]").length < khop.q("[data-chua-soat]").length) throw new Error("MAT CHUA SOAT KHI LECH")
  if (goNhan(lech) !== chuanHoa(khop)) throw new Error("SO DOI KHI LECH")
}

test("DO4-AC-2 không lệch: mọi dòng khớp, mọi dòng chưa soát, vắng từng dòng × năm tab đều không nhãn", async () => {
  const bo = [tam(), tam({}, { soat: false }), ...KHOA.map((k) => tam().filter((r) => khoaCua(r) !== k))]
  let dat = 0
  for (const b of bo) for (const t of TABS) { kiemKhongNhan(ve(gomMotCanNha(b), t)); dat++ }
  assert.equal(dat, 50)
  console.log(`DO4-AC-2 không lệch: ${dat}/50`)
  const skipLaLech = await khoiPha(LIB, `if (dong?.status !== "fail") return []`, `if (!dong || dong.status === "pass") return []`)
  for (const t of TABS) assert.throws(() => kiemKhongNhan(ve(gomMotCanNha(bo[1]), t, skipLaLech)), /NHAN KHI KHONG LECH/)
})

test("DO4-AC-2 số giữ nguyên: gỡ nhãn thì HTML bằng bản không lệch, có số và chưa soát (dòng pipeline ghi thật), 80/80", coDb, async () => {
  const chuaSoat = (await luotThat({ soat: false })).dong
  for (const r of chuaSoat) if (r.check_name !== "do2-tre-ngung-rao") assert.equal(r.status, "skip", `${khoaCua(r)}: lượt chưa soát phải ghi skip`)
  const cap = (k: Khoa, soat: boolean) => {
    const goc = soat ? tam() : chuaSoat.map((r) => doi(r, "skip"))
    return { khop: gomMotCanNha(goc), lech: gomMotCanNha(goc.map((r) => (khoaCua(r) === k ? doi(r, "fail", "lat-lech") : r))) }
  }
  let dat = 0, conChu = 0
  for (const k of KHOA) for (const soat of [true, false]) for (const t of TABS) {
    const { khop, lech } = cap(k, soat), v = ve(lech, t)
    kiemGiuNguyen(v, ve(khop, t), !soat)
    dat++
    if (!soat && t === "tong" && ["can", "truc", "toa", "tach", "gop"].includes(k)) {
      const o = v.q(["tach", "gop"].includes(k) ? `[data-hang="${k}"] [data-cot="nay"]` : `[data-cot="nay"] [data-phan="${k}"]`)[0]
      assert.match(o?.textContent ?? "", /chưa soát/, `${k}: mất chữ «chưa soát»`)
      conChu++
    }
  }
  assert.equal(dat, 80)
  assert.equal(conChu, 5)
  console.log(`DO4-AC-2 số giữ nguyên: ${dat}/80 · còn «chưa soát» ${conChu}/5`)
  const DONG_VE = "{p[cot]}\n"
  const matChu = await khoiPha(BANG, DONG_VE, `{p.lech?.length && cot === "nay" ? null : p[cot]}\n`)
  for (const k of ["can", "truc", "toa"] as const) {
    const cs = cap(k, false), so = cap(k, true)
    assert.throws(() => kiemGiuNguyen(ve(cs.lech, "tong", matChu), ve(cs.khop, "tong", matChu), true), /MAT CHUA SOAT KHI LECH/)
    assert.throws(() => kiemGiuNguyen(ve(so.lech, "tong", matChu), ve(so.khop, "tong", matChu), false), /SO DOI KHI LECH/)
  }
})

// ---------------- DO4-AC-3 ----------------
function kiemTen(v: Man, chu: string[], la: string | null) {
  assert.ok(!v.html.includes("undefined"), "màn có chữ undefined")
  const co = [...nhanTren(v).values()]
  assert.ok(co.length, "không có nhãn")
  for (const c of co) {
    if (la && !c.includes(la)) throw new Error("MAT TEN PHEP LA")
    assert.deepEqual(c, chu)
  }
}
/** Mọi mã tên phép soát mà soatLat, soatDong có thể ghi, rút từ chính tệp pipeline. */
function maPipeline(nguon: string): Set<string> {
  const than = ["export function soatLat(", "function soatDong("].map((dau) => {
    const i = nguon.indexOf(dau)
    assert.ok(i >= 0, `không thấy ${dau} trong pipeline`)
    return nguon.slice(i, nguon.indexOf("\n}\n", i))
  })
  return new Set([...than[0].matchAll(/return "([^"]+)"/g), ...than[1].matchAll(/ten_soat: "([^"]+)"/g)].map((m) => m[1]))
}
function kiemMa(ma: Set<string>, bang: Readonly<Record<string, string>>) {
  for (const m of ma) if (!Object.hasOwn(bang, m)) throw new Error(`MA CHUA CO CHU: ${m}`)
  assert.deepEqual([...ma].sort(), Object.keys(bang).sort(), "bảng chữ có mã pipeline không ghi")
}

test("DO4-AC-3 tên phép: hai mã có chữ, mã lạ hiện nguyên mã, thiếu tên chỉ có nhãn, 4/4; mã trong bảng chữ khớp pipeline", async () => {
  const CA: [string | undefined, string[]][] = [["lat-lech", [LAT_LECH]], ["chua-gan-mat", [CHUA_GAN]], ["phep-la-xyz", ["phep-la-xyz"]], [undefined, []]]
  const cua = (ten: string | undefined, k: Khoa) => gomMotCanNha(tam({ [k]: { status: "fail", ...(ten === undefined ? {} : { ten }) } }))
  let dat = 0
  for (const [ten, chu] of CA) {
    for (const k of KHOA) kiemTen(ve(cua(ten, k)), chu, null)
    for (const t of TAB_KHU_VUC) kiemTen(ve(cua(ten, "gop"), t), chu, null)
    dat++
  }
  assert.equal(dat, 4)
  kiemTen(ve(cua("constructor", "can")), ["constructor"], null) // tên trùng thuộc tính có sẵn của object
  const nguon = readFileSync(join(APP, "../pipeline/do-mot-can-nha.mjs"), "utf8")
  const ma = maPipeline(nguon)
  assert.ok(ma.size >= 2)
  kiemMa(ma, TEN_SOAT)
  console.log(`DO4-AC-3 tên phép: ${dat}/4 · mã pipeline ${[...ma].join(", ")}`)
  const boLa = await khoiPha(LIB, "TEN_SOAT[ma] : ma)", "TEN_SOAT[ma] : null)")
  assert.throws(() => kiemTen(ve(cua("phep-la-xyz", "can"), "tong", boLa), ["phep-la-xyz"], "phep-la-xyz"), /MAT TEN PHEP LA/)
  const tu = `ten_soat: "chua-gan-mat" } };`
  assert.ok(nguon.includes(tu))
  assert.throws(() => kiemMa(maPipeline(nguon.replace(tu, `${tu}\n  if (d.la) return { ...r, status: "fail", detail: { ...d, ten_soat: "phep-thu-ba" } };`)), TEN_SOAT), /MA CHUA CO CHU: phep-thu-ba/)
})

// ---------------- DO4-AC-4 ----------------
/** Nhãn ở đầu cột bằng đúng tập khai trước, chữ so nguyên văn. `mong`: cột → các dòng chữ. */
function kiemKhuVuc(v: Man, t: LatDo, mong: Map<string, string[]>) {
  const co = nhanTren(v)
  const day = new Map([...mong].map(([cot, chu]) => [`do2-lat:${cot}`, chu]))
  if (t === "toa" && mong.has("mau")) day.set("do2-lat-truc:mau", mong.get("mau")!)
  for (const cho of co.keys()) if (!day.has(cho)) throw new Error(`NHAN SAI COT: ${cho}`)
  for (const cho of day.keys()) if (!co.has(cho)) throw new Error(`THIEU NHAN TAB KHU VUC: ${cho}`)
  for (const [cho, chu] of day) if (co.get(cho)!.join("|") !== chu.join("|")) throw new Error(`TEN PHEP SAI PHAN: ${cho} «${co.get(cho)!.join("|")}»`)
}

test("DO4-AC-4 tab khu vực: tám dòng × bốn tab, nhãn ở đúng cột kèm tên phần, 32/32; hai phần cùng lệch 4/4", async () => {
  assert.equal(TAB_KHU_VUC.length, 4)
  const mongCua = (k: Khoa) => {
    const { cot, phan } = COT_KHU_VUC[k]
    return new Map<string, string[]>(cot.map((c) => [c, [phan ? `${phan}: ${LAT_LECH}` : LAT_LECH]]))
  }
  let dat = 0
  for (const k of KHOA) for (const t of TAB_KHU_VUC) {
    const v = ve(lechMot(k), t)
    kiemKhuVuc(v, t, mongCua(k))
    if (t === "toa") assert.equal(v.q('[data-bang="do2-lat-truc"] thead th').length, 3, "bảng phụ theo trục phải có mặt")
    dat++
  }
  assert.equal(dat, 32)
  const HAI: [Khoa, Khoa, string, string, string[], string[]][] = [
    ["can", "toa", "lat-lech", "lat-lech", ["mau"], [`Căn, Toà: ${LAT_LECH}`]],
    ["can", "toa", "lat-lech", "chua-gan-mat", ["mau"], [`Căn: ${LAT_LECH}`, `Toà: ${CHUA_GAN}`]],
    ["S03", "S06", "lat-lech", "lat-lech", ["roi", "ton"], [`S03, S06: ${LAT_LECH}`]],
    ["S03", "S06", "chua-gan-mat", "lat-lech", ["roi", "ton"], [`S03: ${CHUA_GAN}`, `S06: ${LAT_LECH}`]],
  ]
  const hai = ([a, b, ta, tb]: (typeof HAI)[number]) => gomMotCanNha(tam({ [a]: { status: "fail", ten: ta }, [b]: { status: "fail", ten: tb } }))
  let datHai = 0
  for (const ca of HAI) {
    for (const t of TAB_KHU_VUC) kiemKhuVuc(ve(hai(ca), t), t, new Map(ca[4].map((c) => [c, ca[5]])))
    datHai++
  }
  assert.equal(datHai, 4)
  console.log(`DO4-AC-4 tab khu vực: ${dat}/32 · hai phần cùng lệch ${datHai}/4`)
  const chiTong = await khoiPha(BANG, "<NhanLech lech={c.lech} dauCot />", "")
  for (const k of KHOA) assert.throws(() => kiemKhuVuc(ve(lechMot(k), "phuong", chiTong), "phuong", mongCua(k)), /THIEU NHAN TAB KHU VUC/)
  const tenDau = await khoiPha(LIB, "return [...new Set(ds.map((d) => d.ten))]", "ds = ds.map((d) => ({ ...d, ten: ds[0].ten }))\n  return [...new Set(ds.map((d) => d.ten))]")
  for (const ca of [HAI[1], HAI[3]]) assert.throws(() => kiemKhuVuc(ve(hai(ca), "phuong", tenDau), "phuong", new Map(ca[4].map((c) => [c, ca[5]]))), /TEN PHEP SAI PHAN/)
  const saiCot = await khoiPha(BANG, "lat: gop(g.map((x) => x?.lat_dung)), lech: [] }", "lat: gop(g.map((x) => x?.lat_dung)), lech: lechGan }")
  for (const k of ["can", "truc", "toa"] as const) assert.throws(() => kiemKhuVuc(ve(lechMot(k), "phuong", saiCot), "phuong", mongCua(k)), /NHAN SAI COT/)
})
