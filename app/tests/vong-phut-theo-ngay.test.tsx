// vong-phut-theo-ngay.test.tsx — BT37 biểu đồ vòng phút: gộp dòng và dựng hình, KHÔNG cần DB (hồ sơ _acceptance/bieu-do-vong-phut, E2, E3, E6, E7, E8, E11).
// Dòng thử đóng bằng hàm thật của lệnh đo (fixtures/vong-phut-dong.mjs). Phần cần DB ở vong-phut-theo-ngay-db.test.tsx. Tên ca mở đầu bằng mã tiêu chí.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"

import { KHO, chu, dongLai, dung, lam } from "./fixtures/jsdom-hinh"
import { banPha, type Ban } from "./fixtures/vong-phut-ban-pha"
import { doiChieu } from "./fixtures/vong-phut-doi-chieu"
import { congNgay, nhieuNgay } from "./fixtures/vong-phut-dong.mjs"

type Dong = { entity: string; detail: string | null }
type Muc = "p50" | "p90"
const CUOI = "2026-12-29"
const NOW = Date.parse(`${CUOI}T23:00:00Z`) // 06:00 ngày 30/12 giờ VN, vừa đo xong
const O = ["p50", "p90"] as const
let that: Ban
before(async () => {
  that = { lib: await import("../src/lib/vong-phut-theo-ngay"), Khoi: (await import("../src/components/ops/data-flow/vong-phut")).VongPhutKhoi }
})
after(dongLai)

const hinh = (dong: Dong[], b: Ban = that, now = NOW) => dung(<b.Khoi ketQua={{ ok: true, data: b.lib.gomVongPhut(dong, now) }} />)
const oCua = (el: Element, muc: Muc) => el.querySelector(`[data-hinh=${muc}]`)!
const so = (n: Element | null | undefined, a: string) => Number(n?.getAttribute(a))
const hang = (el: Element, day: string) => [...el.querySelectorAll(`tbody tr[data-ngay="${day}"] td`)].map(chu)
const cham = (el: Element, muc: Muc, day: string, k = "chu") => oCua(el, muc).querySelector(`[data-diem=${k}][data-ngay="${day}"]`)
const oMuon = (el: Element, day: string) => el.querySelector(`[data-dai-muon] li[data-ngay="${day}"]`)!
/** Số đoạn rời của một đường liền. */
const doan = (el: Element, muc: Muc, lop = "lien-chu") => (oCua(el, muc).querySelector(`.${lop} path`)?.getAttribute("d")?.match(/M/g) ?? []).length

/** Đưa con trỏ bàn phím vào hình, đứng ở ngày mới nhất, rồi bấm trái phải tới ngày cần; trả nhãn ngày đang hiện. */
async function nhanNgay(el: Element, day: string, muc: Muc = "p50") {
  const svg = oCua(el, muc).querySelector("svg.recharts-surface") as unknown as HTMLElement
  await lam(() => svg.focus())
  for (let i = 0; i < 61; i++) {
    const d = oCua(el, muc).querySelector("[data-nhan-ngay]")
    if (d?.getAttribute("data-nhan-ngay") === day) return d
    await lam(() => { svg.dispatchEvent(new window.KeyboardEvent("keydown", { key: (d?.getAttribute("data-nhan-ngay") ?? day) < day ? "ArrowRight" : "ArrowLeft", bubbles: true })) }, 0)
  }
  throw new Error(`không tới được ngày ${day} bằng phím mũi tên`)
}

// ---------- AC-2: điểm, trục, đích ----------

const PHUT: Record<string, number> = { "10′": 10, "30′": 30, "1 giờ": 60, "3 giờ": 180, "12 giờ": 720, "1 ngày": 1440, "7 ngày": 10080 }
/** Đọc ngược một ô ra số như mắt người đọc trục nén: ngày theo nhãn trục ngang, phút theo hai vạch xa nhau nhất. */
function docO(el: Element, muc: Muc, duong: "chu" | "anh" = "chu") {
  const o = oCua(el, muc)
  const nhan = [...o.querySelectorAll("text[data-truc-ngay]")].map((t) => ({ x: so(t, "x"), ms: Date.parse(`2026-${chu(t).slice(3)}-${chu(t).slice(0, 2)}T00:00:00Z`) }))
  const vach = [...o.querySelectorAll("text[data-truc-phut]")].map((t) => ({ y: so(t, "y") - 4, v: PHUT[chu(t)] })).sort((a, b) => a.v - b.v)
  assert.ok(nhan.length >= 2 && vach.length >= 3 && vach.every((v) => v.v), `${muc}: trục thiếu nhãn`)
  const [n0, n1, v0, v1] = [nhan[0], nhan.at(-1)!, vach[0], vach.at(-1)!]
  const ngay = (x: number) => new Date(Math.round((n0.ms + ((x - n0.x) * (n1.ms - n0.ms)) / (n1.x - n0.x)) / 864e5) * 864e5).toISOString().slice(0, 10)
  const phut = (y: number) => Math.exp(Math.log(v0.v) + ((y - v0.y) * Math.log(v1.v / v0.v)) / (v1.y - v0.y))
  const diem = new Map([...o.querySelectorAll(`[data-diem=${duong}]`)].map((c) => [ngay(so(c, "data-x")), phut(so(c, "data-y"))]))
  return { diem, dich: phut(so(o.querySelector(".dich line"), "y1")) }
}
function lechHinh(el: Element, dong: Dong[]): string[] {
  const lech: string[] = []
  for (const muc of O) {
    const { diem, dich } = docO(el, muc)
    if (Math.abs(dich / { p50: 10, p90: 30 }[muc] - 1) > 0.01) lech.push(`${muc}: đích đứng ở ${dich.toFixed(1)} phút`)
    if (diem.size !== dong.length) lech.push(`${muc}: ${diem.size} điểm, phải ${dong.length}`)
    for (const d of dong) {
      const can = JSON.parse(d.detail!).chu[muc], thay = diem.get(d.entity)
      if (thay === undefined || Math.abs(thay / can - 1) > 0.01) lech.push(`${muc} ngày ${d.entity}: hình ${thay?.toFixed(1) ?? "trống"}, dòng ${can}`)
    }
  }
  return lech
}
/** 30 ngày, mỗi số một giá trị riêng từ 4 tới 20.000 phút. */
const BA_MUOI = () => nhieuNgay(CUOI, 30, (_d: string, k: number) => ({ chu: { p50: Math.round(4 * 1.19 ** k * 10) / 10 + k / 10, p90: Math.round(20000 / 1.19 ** k) } }))

test("BT37-AC-2/hinh-ve vị trí điểm đọc theo trục nén ra đúng số, đúng ngày của dòng; đích ở 10 và 30; bảng số bằng dòng", async () => {
  const dong = BA_MUOI()
  const el = await hinh(dong)
  const lech = [...lechHinh(el, dong), ...doiChieu(el, dong).lech]
  assert.deepEqual(lech, [])
  assert.equal(doiChieu(el, dong).ngayCoDiem, 30)
  console.log(`# 60 điểm, lệch ${lech.length}`)
  assert.match(chu(el.querySelector("h2, [role=heading]")), /Vòng phút của tin S03, tới lúc hiện chữ/)
  for (const muc of O) assert.match(chu(el.querySelector(`[data-o=${muc}]`)), /Trục nén/)
})
test("BT37-AC-2/chieu-do lệch một ngày, trục đều mà nhãn trục nén, đổi chỗ hai đích: đều đỏ, nêu ngày và số", async () => {
  const dong = BA_MUOI()
  const thu = async (cu: string, moi: string) => lechHinh(await hinh(dong, await banPha("hinh", cu, moi)), dong).join("\n")
  assert.match(await thu("const v = so(d, k, muc)", "const v = so(ngay[i + 1], k, muc)"), /ngày 2026-12-\d\d: hình [\d.]+, dòng/)
  assert.match(await thu('scale="log" type="number"', 'scale="linear" type="number"'), /ngày 2026-12-\d\d: hình [\d.]+, dòng/)
  assert.match(await thu("const dich = DICH[muc]", 'const dich = DICH[muc === "p50" ? "p90" : "p50"]'), /^p50: đích đứng ở 30\.0 phút/)
})
test("BT37-AC-2/chon-khoang 14, 30, 60 ngày đổi tại chỗ; phím mũi tên đi từng ngày", async () => {
  const el = await hinh(nhieuNgay(CUOI, 60))
  const soCham = () => O.map((m) => oCua(el, m).querySelectorAll("[data-diem=chu]").length)
  assert.deepEqual(soCham(), [30, 30])
  for (const n of [14, 60, 30]) {
    await lam(() => ([...el.querySelectorAll("button")].find((b) => chu(b) === `${n} ngày`) as HTMLElement).click())
    assert.deepEqual([...soCham(), el.querySelectorAll("[data-dai-muon] li").length, el.querySelectorAll("tbody tr").length], [n, n, n, n])
  }
  // đúng các bước người chấm làm: vào hình là ngày mới nhất, trái ba lần lùi ba ngày, phải thì tiến lại và dừng ở ngày mới nhất
  const svg = oCua(el, "p50").querySelector("svg.recharts-surface") as unknown as HTMLElement
  const nhan = () => oCua(el, "p50").querySelector("[data-nhan-ngay]")?.getAttribute("data-nhan-ngay")
  await lam(() => svg.focus())
  const qua = [nhan()]
  for (const key of ["ArrowLeft", "ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight"]) {
    await lam(() => { svg.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })) }, 0)
    qua.push(nhan())
  }
  assert.deepEqual(qua, [0, 1, 2, 3, 2, 1, 0, 0].map((k) => congNgay(CUOI, -k)))
  // chuột đứng yên trên hình: nhãn theo chuột, bấm mũi tên thì theo phím
  const bo = svg.closest(".recharts-wrapper")!
  await lam(() => { bo.dispatchEvent(new window.MouseEvent("mousemove", { bubbles: true, clientX: 200, clientY: 120 })) })
  const theoChuot = nhan()
  assert.ok(theoChuot && theoChuot < congNgay(CUOI, -5), `chuột phải chỉ một ngày cũ hơn, có ${theoChuot}`)
  for (const [key, lech] of [["ArrowLeft", -1], ["ArrowLeft", -2], ["ArrowRight", -1]] as const) {
    await lam(() => { svg.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })) })
    assert.equal(nhan(), congNgay(theoChuot, lech), "phím đi tiếp từ ngày chuột đang chỉ")
  }
  assert.equal((await nhanNgay(el, "2026-12-05")).getAttribute("data-nhan-ngay"), "2026-12-05")
})
test("BT37-AC-9/vao-lai rời hình rồi vào lại thì đứng ở ngày cũ; đổi khoảng thì về ngày mới nhất; phím luôn đi đúng một ngày", async () => {
  const el = await hinh(nhieuNgay(CUOI, 60))
  const svg = () => oCua(el, "p50").querySelector("svg.recharts-surface") as unknown as HTMLElement
  const nhan = () => oCua(el, "p50").querySelector("[data-nhan-ngay]")?.getAttribute("data-nhan-ngay")
  const bam = async (key: string, lan = 1) => { for (let i = 0; i < lan; i++) await lam(() => { svg().dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })) }, 0) }
  const nut = (n: number) => [...el.querySelectorAll("button")].find((b) => chu(b) === `${n} ngày`) as HTMLElement
  const chon = (n: number) => lam(() => { nut(n).focus(); nut(n).click() })
  await chon(60)
  await lam(() => svg().focus())
  await bam("ArrowLeft", 20)
  assert.equal(nhan(), congNgay(CUOI, -20))
  await lam(() => nut(60).focus())
  assert.equal(nhan(), undefined, "rời hình thì nhãn tắt")
  await lam(() => svg().focus())
  assert.equal(nhan(), congNgay(CUOI, -20), "vào lại thì đứng ở ngày đang xem")
  await bam("ArrowLeft")
  assert.equal(nhan(), congNgay(CUOI, -21))
  for (const n of [14, 60]) {
    await chon(n)
    await lam(() => svg().focus())
    const qua = [nhan()]
    for (const key of ["ArrowLeft", "ArrowLeft", "ArrowRight"]) { await bam(key); qua.push(nhan()) }
    assert.deepEqual(qua, [0, 1, 2, 1].map((k) => congNgay(CUOI, -k)), `sau khi chọn ${n} ngày`)
  }
})
test("BT37-AC-9/an-hien khung co về bề rộng 0 rồi hiện lại: vào hình vẫn có nhãn ngày mới nhất, phím đi từng ngày", async () => {
  const goc = globalThis.ResizeObserver, bao: ((rong: number, cao: number) => void)[] = []
  globalThis.ResizeObserver = class extends goc {
    constructor(cb: ResizeObserverCallback) { super(cb); bao.push((width, height) => cb([{ contentRect: { width, height } } as ResizeObserverEntry], this)) }
  }
  try {
    const el = await hinh(nhieuNgay(CUOI, 30))
    const svg = () => oCua(el, "p50").querySelector("svg.recharts-surface") as unknown as HTMLElement
    const di = async (keys: string[]) => {
      await lam(() => svg().focus())
      const qua = [oCua(el, "p50").querySelector("[data-nhan-ngay]")?.getAttribute("data-nhan-ngay")]
      for (const key of keys) {
        await lam(() => { svg().dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })) }, 0)
        qua.push(oCua(el, "p50").querySelector("[data-nhan-ngay]")?.getAttribute("data-nhan-ngay"))
      }
      return qua
    }
    await di(["ArrowLeft", "ArrowLeft", "ArrowLeft"])
    await lam(() => bao.forEach((b) => b(0, 0)))
    assert.equal(svg(), null, "khung về 0 thì thư viện gỡ hình")
    await lam(() => bao.forEach((b) => b(KHO.width, KHO.height)))
    assert.deepEqual(await di(["ArrowLeft", "ArrowLeft", "ArrowRight"]), [0, 1, 2, 1].map((k) => congNgay(CUOI, -k)))
  } finally { globalThis.ResizeObserver = goc }
})

// ---------- AC-3: chín trạng thái của một ngày ----------

const N = (k: number) => congNgay(CUOI, -k)
/** k là số ngày lùi. Ngày không nêu ở đây là ngày thường: 20 phút, 40 phút, 20 tin kịp, 0 muộn. */
const CHIN: [ten: string, k: number, sua: Record<string, unknown> | null, dau: { hinh: string; bang: RegExp; nhan: RegExp }][] = [
  ["đã chốt", 16, {}, { hinh: "chot", bang: /^chưa đo 20 chưa đo 40 20 0 chưa đạt đích 10 phút/, nhan: /20 phút.*0 lên muộn/ }],
  ["nhiều tin muộn", 14, { chu: { muon: 30, cho: 2 } }, { hinh: "chot", bang: /32/, nhan: /32 lên muộn \(62%\)/ }],
  ["dưới đích mà chưa đạt", 12, { chu: { p50: 8, kip10: 15, kip30: 20, p90: 12, muon: 20 } }, { hinh: "chua-dat", bang: /chưa đạt đích 10 phút, tính trên mọi tin/, nhan: /8 phút.*Chưa đạt đích 10 phút/i }],
  ["không tin nào lên kịp", 10, { chu: { n: 0, p50: null, p90: null, kip10: 0, kip30: 0, muon: 5 } }, { hinh: "trong", bang: /không có số.*Không tin nào lên kịp/, nhan: /không có số.*Không tin nào lên kịp/ }],
  ["thiếu bài", 8, { bai: 99 }, { hinh: "chot thieu-bai", bang: /Thiếu bài: S03 chỉ nhận 99 bài/, nhan: /Thiếu bài/ }],
  ["đứt", 6, { bai: 0, chu: { n: 0, p50: null, p90: null, kip10: 0, kip30: 0 } }, { hinh: "trong dut", bang: /S03 đứt cả ngày/, nhan: /S03 đứt cả ngày/ }],
  ["chưa đo", 4, null, { hinh: "trong", bang: /Chưa đo ngày này/, nhan: /Chưa đo ngày này/ }],
  ["dựng lại", 2, { dungLai: true }, { hinh: "chot", bang: /Số dựng lại từ dữ liệu cũ/, nhan: /Số dựng lại/ }],
  ["tạm tính", 0, { tam: true, chu: { cho: 3 } }, { hinh: "tam", bang: /không có số.*chưa kết luận.*Tạm tính/, nhan: /chưa kết luận.*Tạm tính/i }],
]
const dongChin = () => nhieuNgay(CUOI, 20, (_d: string, k: number) => { const t = CHIN.find((x) => x[1] === k); return t ? t[2] : {} }) as Dong[]
async function lechChin(el: Element): Promise<string[]> {
  const lech: string[] = []
  for (const [ten, k, , can] of CHIN) for (const muc of O) {
    const c = cham(el, muc, N(k)), dai = oCua(el, muc).querySelector(`[data-dai][data-ngay="${N(k)}"]`)
    const dau = [c?.getAttribute("data-dau") ?? "trong", dai?.getAttribute("data-dai")].filter(Boolean).join(" ")
    if (dau !== can.hinh && !(muc === "p90" && can.hinh === "chua-dat")) lech.push(`${ten}, ${muc}: hình «${dau}», phải «${can.hinh}»`)
    const tenDai = chu(oCua(el, muc).querySelector(`[data-ten-dai="${N(k)}"]`))
    if (dai && tenDai !== { dut: "đứt", "thieu-bai": "thiếu bài" }[dai.getAttribute("data-dai")!]) lech.push(`${ten}: dải ghi «${tenDai}»`)
  }
  for (const [ten, k, , can] of CHIN) {
    const b = hang(el, N(k)).join(" "), n = chu(await nhanNgay(el, N(k)))
    if (!can.bang.test(b)) lech.push(`${ten}: bảng «${b}»`)
    if (!can.nhan.test(n)) lech.push(`${ten}: nhãn «${n}»`)
  }
  return lech
}
test("BT37-AC-3/chin-trang-thai mỗi trạng thái một dấu ở hình, chữ ở nhãn ngày và ở bảng số; ngày trống để hở", async () => {
  const el = await hinh(dongChin())
  assert.deepEqual(await lechChin(el), [])
  for (const muc of O) {
    assert.equal(doan(el, muc), 4, `${muc}: ba ngày trống cắt đường liền thành bốn đoạn`)
    const tam = oCua(el, muc).querySelector(".tam-chu path")
    assert.ok(tam?.getAttribute("stroke-dasharray")?.startsWith("4"), "ngày tạm tính nét đứt")
    assert.equal(oCua(el, muc).querySelectorAll("[data-dai]").length, 2, "chỉ ngày đứt và ngày thiếu bài có dải xám")
  }
  assert.match(chu(el.querySelector("[data-o=p50]")), /tạm tính/)
})
test("BT37-AC-3/chieu-do đổi số trống thành 0 thì đỏ và gọi tên trạng thái", async () => {
  const pha = await banPha("lib", "{ n, p50: dem(o.p50), p90: dem(o.p90),", "{ n, p50: dem(o.p50) ?? 0, p90: dem(o.p90) ?? 0,")
  assert.match((await lechChin(await hinh(dongChin(), pha))).join("\n"), /^không tin nào lên kịp, p50: hình «chua-dat», phải «trong»/)
})

// ---------- AC-6: vạch công tắc ----------

const doi = (tu: string, toi: string, day: string, gio = "09:00") => ({ ten: "s03:lan-nhanh", tu, toi, luc: new Date(`${day}T${gio}:00+07:00`).toISOString() })
const DOI: Record<number, [string, string][]> = { 20: [["tat", "nap"]], 11: [["nap", "tat"]], 5: [["tat", "nap"], ["nap", "tat"]], 1: [["tat", "day"]] }
const dongDoi = () => nhieuNgay(CUOI, 30, (d: string, k: number) => ({ doi: (DOI[k] ?? []).map(([a, b]) => doi(a, b, d)) }))
const vachDoi = (el: Element, muc: Muc) => [...oCua(el, muc).querySelectorAll("[data-cong-tac]")].map((g) => `${g.getAttribute("data-ngay")} ${g.getAttribute("data-cong-tac")}`)
test("BT37-AC-6/vach ngày đổi công tắc có vạch kèm tên và chiều đổi, đứng trước điểm của ngày ấy; ngày khác không có", async () => {
  const el = await hinh(dongDoi())
  for (const muc of O) {
    assert.deepEqual(vachDoi(el, muc), [`${N(20)} đường nhanh: tắt → nạp nhanh`, `${N(11)} đường nhanh: nạp nhanh → tắt`, `${N(5)} đổi công tắc 2 lần`, `${N(1)} đường nhanh: tắt → nạp nhanh và đẩy riêng`])
    for (const g of oCua(el, muc).querySelectorAll("[data-cong-tac]")) {
      const day = g.getAttribute("data-ngay")!, x = so(g.querySelector("line"), "x1")
      assert.ok(x < so(cham(el, muc, day), "data-x") && x > so(cham(el, muc, congNgay(day, -1)), "data-x"), `${day}: vạch lệch ngày`)
    }
  }
  assert.match(chu(await nhanNgay(el, N(5))), /Đổi công tắc đường nhanh: tắt → nạp nhanh.*nạp nhanh → tắt/)
  assert.match(hang(el, N(20)).at(-1)!, /tắt → nạp nhanh/)
})
/** Chữ trên hình tràn khung hay đè nhau, bề rộng ước 6,2 mỗi chữ như mã vẽ. */
function loiChuHinh(el: Element, muc: Muc, rong: number): string[] {
  const o = [...oCua(el, muc).querySelectorAll("[data-nhan-cong-tac], [data-ten-dai]")].map((t) => ({ chu: chu(t), a: so(t, "x"), b: so(t, "x") + chu(t).length * 6.2, y: so(t, "y") }))
  return o.flatMap((x, i) => [
    ...(x.a < 0 || x.b > rong + 0.5 ? [`«${x.chu}» tràn khung`] : []),
    ...o.slice(i + 1).filter((y) => y.y === x.y && y.a < x.b && x.a < y.b).map((y) => `«${x.chu}» đè «${y.chu}»`),
  ])
}
test("BT37-AC-6/kho-hep khổ hẹp và khổ rộng: nhãn công tắc nằm trọn trong khung, tên hai dải xám không đè nhau, không số NaN nào", async () => {
  const dong = nhieuNgay(CUOI, 30, (d: string, k: number) => ({
    doi: k === 1 ? [doi("nap", "day", d)] : k === 12 ? [doi("tat", "nap", d)] : k === 23 ? [doi("tat", "nap", d), doi("nap", "tat", d)] : [],
    ...(k === 10 ? { chu: { n: 0, p50: null, p90: null, kip10: 0, kip30: 0 }, bai: 0 } : k === 7 ? { bai: 80 } : {}),
  }))
  const rong = KHO.width, keu: string[] = [], loi = console.error
  console.error = (...x: unknown[]) => { keu.push(x.map(String).join(" ")) }
  try {
    for (const w of [292, 444]) {
      KHO.width = w
      const el = await hinh(dong)
      for (const muc of O) {
        assert.equal(oCua(el, muc).querySelectorAll("[data-nhan-cong-tac]").length, 3)
        assert.deepEqual([...oCua(el, muc).querySelectorAll("[data-ten-dai]")].map(chu), ["đứt", "thiếu bài"])
        // chữ vẽ sau mọi vạch công tắc thì viền nền của chữ ngắt được vạch
        const vach = [...oCua(el, muc).querySelectorAll("[data-cong-tac]")].at(-1)!
        for (const t of oCua(el, muc).querySelectorAll("[data-ten-dai]")) assert.ok(vach.compareDocumentPosition(t) & 4 && t.getAttribute("paint-order") === "stroke", `«${chu(t)}» phải đứng trên vạch`)
        assert.deepEqual(loiChuHinh(el, muc, w), [], `khổ ${w}`)
      }
    }
    assert.deepEqual(keu.filter((x) => x.includes("NaN")), [])
    // ngày đầu tiên có công tắc và dải, ô mỗi ngày rộng: vạch và dải không lấn sang nhãn trục phút
    KHO.width = 900
    const dauTien = nhieuNgay(CUOI, 14, (d: string, k: number) => ({ doi: k === 13 ? [doi("tat", "nap", d)] : [], ...(k === 13 ? { bai: 80 } : {}) }))
    const lan = (o: Element) => [so(o.querySelector("[data-cong-tac] line"), "x1"), so(o.querySelector("[data-dai]"), "x")].filter((x) => x < 56)
    const bam14 = async (el: Element, xem: (el: Element) => void) => { await lam(() => ([...el.querySelectorAll("button")].find((b) => chu(b) === "14 ngày") as HTMLElement).click()); xem(el) }
    await bam14(await hinh(dauTien), (el) => { for (const muc of O) assert.deepEqual(lan(oCua(el, muc)), []) })
    await bam14(await hinh(dauTien, await banPha("hinh", "Math.max(o.x, cho(i) - rong / 2)", "cho(i) - rong / 2")), (el) => assert.equal(lan(oCua(el, "p50")).length, 2))
    KHO.width = 292
    assert.match(loiChuHinh(await hinh(dong, await banPha("hinh", "Math.max(0, mep - dai)", "vx - 4 - dai")), "p50", 292).join(), /tràn khung/)
    assert.match(loiChuHinh(await hinh(dong, await banPha("hinh", "hetDai + 5)", "-Infinity)")), "p50", 292).join(), /«đứt» đè «thiếu bài»/)
    await hinh(dong, await banPha("hinh", "if (!Number.isFinite(rong)) return null", ""))
    assert.ok(keu.some((x) => x.includes("NaN")), "bản bỏ rào nhịp đầu phải kêu NaN")
  } finally { KHO.width = rong; console.error = loi }
})
test("BT37-AC-6/chieu-do bên đọc đổi tên khoá thì mất vạch", async () => {
  const pha = await banPha("lib", '"s03:lan-nhanh": "đường nhanh"', '"s03:duong-nhanh": "đường nhanh"')
  assert.deepEqual(vachDoi(await hinh(dongDoi(), pha), "p50"), [])
})

// ---------- AC-7: đường đủ ảnh ----------

const CAU_API = "Đủ ảnh tính trên API; cổng Invest chưa có ô ảnh."
/** Chữ «đạt đích» nào không nằm trong «chưa đạt đích». */
const noiDat = (el: Element) => /(?<!chưa )đạt đích/i.test(chu(el))
const CHU_8 = { chu: { n: 20, p50: 8, p90: 9, kip10: 20, kip30: 20 } }
function loiAnhTrong(el: Element): string[] {
  const loi: string[] = []
  for (const muc of O) {
    if (oCua(el, muc).querySelector("[data-diem=anh]")) loi.push(`${muc}: có điểm đủ ảnh`)
    if (oCua(el, muc).querySelector(".lien-anh path")?.getAttribute("d")) loi.push(`${muc}: có đường đủ ảnh`)
    if (!/đủ ảnh.*chưa đo/.test(chu(el.querySelector(`[data-o=${muc}] [data-so-lon=anh]`)))) loi.push(`${muc}: số lớn không ghi chưa đo`)
  }
  if (!/đích, tính tới lúc đủ ảnh/.test(chu(el.querySelector("[data-chu-giai]")))) loi.push("chú giải không nói đích tính tới lúc đủ ảnh")
  if (!chu(el).includes(CAU_API)) loi.push("thiếu câu về API")
  if (noiDat(el)) loi.push("có chữ «đạt đích» đi với số chữ hiện")
  return loi
}
test("BT37-AC-7/anh-chua-do đủ ảnh ghi «chưa đo», không vẽ gì; 8 phút chỉ là «chữ kịp 10 phút, chưa tính ảnh»", async () => {
  const el = await hinh(nhieuNgay(CUOI, 20, () => CHU_8))
  assert.deepEqual(loiAnhTrong(el), [])
  assert.deepEqual(hang(el, N(3)).slice(6, 8), ["chữ kịp 10 phút, chưa tính ảnh", "chữ kịp 30 phút, chưa tính ảnh"])
  assert.match(chu(await nhanNgay(el, N(3))), /Chữ kịp 10 phút, chưa tính ảnh/i)
  assert.ok(!noiDat(el))
})
test("BT37-AC-7/anh-co-so dòng có đủ ảnh: điểm đúng số, phân vị chưa tới ghi «chưa tới» và không nối qua, ngày không có thì không có điểm", async () => {
  const anh = (p50: number, p90: number | null, them = {}) => ({ n: 20, p50, p90, kip10: 20, kip30: 20, muon: 0, cho: 0, khong_anh: 2, ...them })
  const dong = nhieuNgay(CUOI, 20, (_d: string, k: number) => ({ ...CHU_8, anh: k >= 15 ? null : k === 7 ? anh(40, null, { kip10: 0, kip30: 5 }) : anh(9 + k, 25 + k) }))
  const el = await hinh(dong)
  assert.equal(doiChieu(el, dong).lech.length, 0)
  // điểm đủ ảnh đọc ngược theo trục ra đúng số của dòng
  for (const muc of O) {
    const { diem } = docO(el, muc, "anh")
    const co = dong.flatMap((d) => { const v = JSON.parse(d.detail!).anh?.[muc]; return v == null ? [] : [[d.entity, v] as const] })
    assert.ok(co.length >= 14 && diem.size === co.length, `${muc}: ${diem.size} điểm, phải ${co.length}`)
    assert.deepEqual(co.filter(([day, v]) => !(Math.abs(diem.get(day)! / v - 1) <= 0.01)), [], `${muc}: điểm đủ ảnh lệch số`)
  }
  for (const muc of O) for (const d of dong) {
    const v = JSON.parse(d.detail!).anh?.[muc] ?? null
    assert.equal(cham(el, muc, d.entity, "anh") !== null, v !== null, `${muc} ${d.entity}`)
  }
  assert.ok(oCua(el, "p90").querySelector(`[data-chua-toi=anh][data-ngay="${N(7)}"]`))
  assert.deepEqual([doan(el, "p50", "lien-anh"), doan(el, "p90", "lien-anh")], [1, 2])
  assert.equal(hang(el, N(7))[2], "chưa tới")
  assert.deepEqual([hang(el, N(3))[6], hang(el, N(7))[6], hang(el, N(17))[6]], ["đạt đích 10 phút", "chưa đạt đích 10 phút, tính trên mọi tin", "chữ kịp 10 phút, chưa tính ảnh"])
  assert.ok(chu(el).includes(CAU_API))
  assert.ok(!/tới lúc hiện chữ/.test(chu(el.querySelector("[role=heading]"))))
  // hai đường chung trục: cùng số phút thì cùng chiều cao
  const cao = (k: string, day: string) => so(cham(el, "p50", day, k), "data-y")
  assert.ok(cao("anh", N(0)) < cao("chu", N(0)) && cao("anh", N(10)) < cao("anh", N(0)))
})
test("BT37-AC-7/chieu-do lấy số chữ thay số ảnh trống, bỏ câu về đích: đều đỏ", async () => {
  const dong = nhieuNgay(CUOI, 20, () => CHU_8)
  assert.match(loiAnhTrong(await hinh(dong, await banPha("lib", "const anh = docDuong(o.anh), chot", "const anh = docDuong(o.anh) ?? chu, chot"))).join("\n"), /p50: có điểm đủ ảnh/)
  assert.deepEqual(loiAnhTrong(await hinh(dong, await banPha("khoi", "đích, tính tới lúc đủ ảnh", "đích"))), ["chú giải không nói đích tính tới lúc đủ ảnh"])
})

// ---------- AC-8: trạng thái của khối ----------

test("BT37-AC-8/trong-cu-hong chưa có dòng, dòng cũ ba ngày, đọc lỗi, một dòng hỏng: mỗi ca đúng chữ", async () => {
  assert.match(chu(await hinh([])), /Chưa có ngày nào được đo.*lệnh dựng lại được chạy lần đầu/)
  const ba = nhieuNgay(CUOI, 10)
  const sauBa = await hinh(ba, that, NOW + 2 * 864e5)
  assert.match(chu(sauBa.querySelector("[data-vong-phut-dung-do]")), /Chưa đo từ ngày 30\/12.*dừng ở ngày đăng 29\/12/)
  assert.ok(cham(sauBa, "p50", N(0)), "hình cũ vẫn vẽ")
  // sáng chưa tới giờ đo: dòng mới nhất là hôm kia, chưa phải đứng
  assert.equal((await hinh(ba, that, NOW + 864e5)).querySelector("[data-vong-phut-dung-do]"), null)
  const el = await dung(<that.Khoi ketQua={{ ok: false }} />)
  assert.match(chu(el), /Không đọc được số vòng phút.*Thử lại/)
  const hong = nhieuNgay(CUOI, 10)
  hong[4] = { ...hong[4], detail: "{hỏng" }
  const h = await hinh(hong)
  assert.equal(cham(h, "p50", hong[4].entity), null)
  assert.match(hang(h, hong[4].entity).join(" "), /Không đọc được số của ngày này/)
  assert.equal(oCua(h, "p50").querySelectorAll("[data-diem=chu]").length, 9)
})

// ---------- AC-11: điểm đẹp không che tin chậm ----------

const D13 = "2026-12-13"
const mot = (chuSo: Record<string, number>, them = {}) => nhieuNgay(CUOI, 30, (d: string) => (d === D13 ? { chu: chuSo, ...them } : {}))
const phanQuyet = (el: Element) => hang(el, D13).slice(6, 8)
const CHUA = (n: number) => `chưa đạt đích ${n} phút, tính trên mọi tin`
const KIP = (n: number) => `chữ kịp ${n} phút, chưa tính ảnh`
const KIP_8 = { p50: 6, p90: 8 }

test("BT37-AC-11/tam-muoi-ba 61 kịp và 46 muộn: số và tỉ lệ hiện sẵn, hai kết luận chưa đạt", async () => {
  const el = await hinh(mot({ n: 61, p50: 35, p90: 48, kip10: 3, kip30: 20, muon: 46 }))
  assert.deepEqual([chu(oMuon(el, D13)), oMuon(el, D13).hasAttribute("data-nhieu")], ["13/124643%", true])
  assert.deepEqual(phanQuyet(el), [CHUA(10), CHUA(30)])
  const g = await hinh(mot({ n: 61, ...KIP_8, kip10: 61, kip30: 61, muon: 46 }))
  assert.deepEqual(phanQuyet(g), [KIP(10), CHUA(30)])
  assert.deepEqual(O.map((m) => cham(g, m, D13)!.getAttribute("data-dau")), ["chot", "chua-dat"])
  const tron = await hinh(mot({ n: 100, ...KIP_8, kip10: 100, kip30: 100 }))
  assert.deepEqual([phanQuyet(tron), O.map((m) => cham(tron, m, D13)!.getAttribute("data-dau"))], [[KIP(10), KIP(30)], ["chot", "chot"]])
  const phutTron = hang(tron, D13).slice(0, 4) // dựng hình kế là hình này bị gỡ
  const them = await hinh(mot({ n: 100, ...KIP_8, kip10: 100, kip30: 100, muon: 20 }))
  assert.deepEqual(phanQuyet(them), [KIP(10), CHUA(30)])
  assert.deepEqual(hang(them, D13).slice(0, 4), phutTron, "số phút không đổi")
})
test("BT37-AC-11/nguong 90 trên 100 là đủ, 89 là chưa; muộn 10 trên 100 tô đậm, 9 thì không; ngày chưa chốt không kết luận", async () => {
  const q = async (n: number, kip: number, muon: number) => { const el = await hinh(mot({ n, ...KIP_8, kip10: n, kip30: kip, muon })); return [phanQuyet(el)[1], oMuon(el, D13).hasAttribute("data-nhieu")] }
  assert.deepEqual(await q(90, 90, 10), [KIP(30), true])
  assert.deepEqual(await q(91, 90, 9), [KIP(30), false])
  assert.deepEqual(await q(91, 89, 9), [CHUA(30), false])
  const el = await hinh(nhieuNgay(CUOI, 5, (_d: string, k: number) => (k ? {} : { tam: true, chu: { ...KIP_8, n: 9, kip10: 9, kip30: 9, cho: 30 } })))
  assert.deepEqual(hang(el, CUOI).slice(5, 8), ["không có số", "chưa kết luận", "chưa kết luận"])
  assert.equal(chu(oMuon(el, CUOI)), "29/12…chờ")
  assert.equal(cham(el, "p50", CUOI)!.getAttribute("data-dau"), "tam")
})
test("BT37-AC-11/chieu-do tính đạt chỉ trên tin lên kịp, số muộn chỉ hiện khi rê chuột: đều đỏ", async () => {
  const dong = mot({ n: 61, ...KIP_8, kip10: 61, kip30: 61, muon: 46 })
  const kip = await hinh(dong, await banPha("lib", "const tong = (d: SoDuong): number => d.n + d.muon + d.cho", "const tong = (d: SoDuong): number => d.n"))
  assert.deepEqual([phanQuyet(kip)[1], cham(kip, "p90", D13)!.getAttribute("data-dau")], [KIP(30), "chot"], "bản sao phải cho kết luận sai để ca trên đỏ")
  const an = await hinh(dong, await banPha("khoi", "      <DaiMuon ngay={ngay} />\n", ""))
  assert.equal(oMuon(an, D13), null)
  assert.match(chu(await nhanNgay(an, D13)), /46 lên muộn \(43%\)/)
})
