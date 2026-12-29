// luot-chay-thuan.test.tsx — BT6b xem lượt chạy trên Ops (_acceptance/luot-chay-tren-ops E3, E4, E6): phần không cần DB.
import { after, test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { CHUA_IN, MUC } from "../../pipeline/so-luot-chay/job-theo-lich.mjs"
import { KET_QUA, LuotChay } from "../src/components/ops/collections/luot-chay"
import * as lib from "../src/lib/luot-chay"
import { CHUA_DO, TAC_VU } from "../src/lib/luot-chay-danh-muc"
import { SCAN_FILES, visibleStrings } from "./ops-nhan/visible-strings"

Object.assign(globalThis, { React })
const APP = path.join(import.meta.dirname, "..")
const CHEP = path.join(APP, ".next", "cache", `lco-thuan-${process.pid}`)
after(() => rmSync(CHEP, { recursive: true, force: true }))

const GIO = 3_600_000
const NGAY = 24 * GIO
const NOW = Date.parse("2026-12-24T05:00:00Z") // 12:00 giờ VN
type Luot = lib.LuotChay
type So = lib.SoLuotChay
const luot = (ketQua: Luot["ketQua"], truocNgay: number, them: Partial<Luot> = {}): Luot => ({ khoa: `${ketQua}-${truocNgay}`, luc: NOW - truocNgay * NGAY, giay: 60, ketQua, buoc: null, ma: null, chay: null, ...them })
const tacVu = (ds: Luot[], them: Partial<lib.TacVuChay> = {}): lib.TacVuChay => ({ id: "tv-1", nguon: "S03", ten: "Nạp mẫu", tongBuoc: 6, luot: ds, coGioTu: NOW - 6 * NGAY, ...them })
const chuaDo = CHUA_DO.map((k, i) => ({ id: `cd-${i + 1}`, nguon: k.nguon, ten: k.ten, lyDo: k.lyDo }))
const so = (them: Partial<So> = {}): So => ({ nowMs: NOW, napLuc: NOW - 60_000, tacVu: TAC_VU.map((t, i) => tacVu([luot("ok", 0)], { id: `tv-${i + 1}`, nguon: t.nguon, ten: t.ten })), chuaDo, ...them })
const chu = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\s+/g, " ")
const ve = (s: So) => renderToStaticMarkup(<LuotChay ketQua={{ ok: true, data: s }} />)

test("LCO-AC-3 màu của ngày theo kết quả xấu nhất, bốn nhãn, đang chạy không tính là hỏng", async () => {
  assert.deepEqual(Object.values(KET_QUA).map((k) => k.label), ["Xong", "Hỏng", "Dừng giữa chừng", "Đang chạy"])
  const t = tacVu([
    luot("open", 0), luot("ok", 0), // hôm nay: xong
    luot("incomplete", 1), luot("ok", 1), // hôm qua: dừng
    luot("ok", 2), luot("incomplete", 2), luot("failed", 2), // hôm kia: hỏng
    luot("open", 3),
  ])
  const kiem = (m: typeof lib) => assert.deepEqual(m.bayNgay(t, NOW).map((n) => n.muc), ["khong-luot", "khong-luot", "khong-luot", "dang-chay", "hong", "do-dang", "dat"], "LCO-AC-3 màu của ngày sai")
  kiem(lib)
  assert.equal(lib.demKetQua(t, "failed"), 1, "đang chạy và dừng giữa chừng không vào số hỏng")
  assert.equal(lib.chuBuoc(luot("incomplete", 0, { buoc: { so: 2, tong: 6, ten: "Chuyển bài" } })), "bước 2/6 «Chuyển bài»")
  assert.ok(chu(ve(so({ tacVu: [tacVu([luot("incomplete", 0, { buoc: { so: 1, tong: 4, ten: "Thu bài" } })])] }))).includes("dừng sau bước 1/4 «Thu bài»"))

  // Màu trên màn: mỗi mức một lớp riêng, đọc từ HTML đã dựng.
  const muoi = ve(so({ chuaDo: [], tacVu: [tacVu([luot("open", 0), luot("ok", 1), luot("incomplete", 2), luot("failed", 3)], { coGioTu: NOW - 5 * NGAY })] }))
  const mau = Object.fromEntries([...muoi.matchAll(/data-muc="([^"]+)" class="([^"]+)"/g)].map((m) => [m[1], m[2].split(" ").filter((c) => /^(bg|border)-(?!dashed)/.test(c)).join(" ")]))
  assert.deepEqual(mau, { "chua-ghi-gio": "border-muted-foreground/40", "khong-luot": "bg-muted-foreground/25", hong: "bg-destructive", "do-dang": "bg-warning", dat: "bg-success", "dang-chay": "bg-info" }, "LCO-AC-3 màu trên màn")

  // Chiều đỏ: đảo thứ tự xấu nhất.
  const goc = readFileSync(path.join(APP, "src/lib/luot-chay.ts"), "utf8")
  const tu = 'hong ? "hong" : doDang ? "do-dang" : ds.some((l) => l.ketQua === "ok") ? "dat" : "dang-chay"'
  assert.equal(goc.split(tu).length, 2, "bản phá: không thấy đúng một chỗ xếp màu")
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, "luot-chay.ts")
  writeFileSync(f, goc.replace(tu, 'ds.some((l) => l.ketQua === "ok") ? "dat" : doDang ? "do-dang" : hong ? "hong" : "dang-chay"').replace(/from "\.\//g, 'from "@/lib/'))
  const pha = (await import(pathToFileURL(f).href)) as typeof lib
  assert.throws(() => kiem(pha), /LCO-AC-3 màu của ngày sai/, "đảo thứ tự xấu nhất phải đỏ")
})

test("LCO-AC-3 tab và cột tách lượt hỏng khỏi lượt dừng giữa chừng", () => {
  const dung = { buoc: { so: 1, tong: 4, ten: "Thu bài" } }
  const html = ve(so({ chuaDo: [], tacVu: [
    tacVu([luot("failed", 0, dung), luot("incomplete", 1, dung)], { id: "tv-1", ten: "Cả hai" }),
    tacVu([luot("incomplete", 0, dung)], { id: "tv-2", ten: "Chỉ dừng" }),
    tacVu([luot("ok", 0)], { id: "tv-3", ten: "Chỉ xong" }),
  ] }))
  const dem = Object.fromEntries([...html.matchAll(/<button[^>]*role="tab"[\s\S]*?<\/button>/g)].map((m) => /^(.*?) (\d+)$/.exec(chu(m[0]).trim())!.slice(1)))
  assert.deepEqual(dem, { "Tất cả": "3", "Có lượt hỏng": "1", "Dừng giữa chừng": "2", "Không hỏng, không dừng": "1", "Không có lượt": "0", "Chưa đo": "0" })
  assert.ok(chu(html).includes("Lượt hỏng, dừng"), "cột nói đủ hai loại nó liệt kê")
})

test("LCO-AC-4 chú thích ô nét đứt có mặt đúng khi bảng có ô «chưa ghi giờ», không nêu một mốc chung", () => {
  const CAU = "Ô nét đứt: ngày ấy nhật ký của tác vụ chưa ghi giờ."
  const cu = tacVu([luot("ok", 0)], { id: "tv-1", ten: "Ghi lâu", coGioTu: NOW - 10 * NGAY })
  const moi = tacVu([luot("ok", 0)], { id: "tv-2", ten: "Ghi muộn", coGioTu: NOW - 2 * NGAY })
  const co = (ds: lib.TacVuChay[]) => { const c = chu(ve(so({ tacVu: ds }))); assert.ok(!c.includes("chỉ ghi giờ từ")); return c.includes(CAU) }
  assert.deepEqual([co([cu, moi]), co([cu]), co([moi]), co([cu, { ...moi, luot: [], coGioTu: null }])], [true, false, true, true])
})

test("LCO-AC-4 mỗi lịch chưa đo một hàng kèm lý do; chú thích tách hai nhóm; «chưa ghi giờ» khác «không có lượt»", () => {
  const LY_DO = { "chua-ghi-gio": "Nhật ký chưa ghi giờ từng bước", "canh-rieng": "Chạy quá dày, có cảnh báo riêng", "khi-can": "Chỉ chạy khi cơ sở dữ liệu chưa lên", "lien-tuc": "Chạy liên tục, không chia lượt" }
  const hang = [...ve(so({ tacVu: [] })).split("<tbody")[1].matchAll(/<tr[\s\S]*?<\/tr>/g)].map((m) => chu(m[0]))
  assert.equal(hang.length, 6)
  for (const id of ["do-chi-tieu-thu", "sao-luu-ssd", "sao-luu-ssd-kiem", "sao-luu-ssd-kiem-db"]) {
    const { ten } = TAC_VU.find((t) => t.id === id)!
    assert.ok(!hang.some((h) => h.includes(ten)), `BT31 «${ten}» đã có sổ, không còn là hàng «Chưa đo»`)
  }
  for (const k of CHUA_DO) assert.ok(hang.some((h) => h.includes(k.ten) && h.includes("Chưa đo") && h.includes(LY_DO[k.lyDo])), `lịch «${k.ten}» phải có hàng «Chưa đo» kèm lý do`)

  // Trước lượt đầu của ba lịch ZC37: S09, S10 chưa có lịch nào có sổ, S06 còn thiếu lịch thu số.
  const cho = so()
  const truoc = { ...cho, tacVu: cho.tacVu.map((t, i) => (["thu-so-s06", "s09-danh-ba", "s10-bang-hang"].includes(TAC_VU[i].id) ? { ...t, luot: [], coGioTu: null } : t)) }
  assert.deepEqual(lib.nguonThieuSo(truoc), { chua: ["S09", "S10"], motPhan: ["S03", "S06"] })
  const chuTruoc = chu(ve(truoc))
  assert.ok(chuTruoc.includes("Chưa đo tác vụ nào của S09, S10.") && chuTruoc.includes("Mới đo một phần: S03, S06."), "chú thích nêu riêng hai nhóm, không nêu S01, S02, S05, S08")
  // Mọi lịch có sổ đã có lượt: không còn nguồn nào «chưa đo», chỉ S03 còn hai lịch canh riêng.
  assert.deepEqual(lib.nguonThieuSo(cho), { chua: [], motPhan: ["S03"] })
  const chuThich = chu(ve(cho))
  assert.ok(!chuThich.includes("Chưa đo tác vụ nào của") && chuThich.includes("Mới đo một phần: S03."), "chú thích bỏ nhóm «chưa đo tác vụ nào» khi nhóm ấy rỗng")

  const html = ve(so({ tacVu: [tacVu([luot("ok", 0)], { coGioTu: NOW - 2 * NGAY })], chuaDo: [] }))
  const nhan = /aria-label="Nạp mẫu, bảy ngày: ([^"]*)"/.exec(html)?.[1].split("; ")
  assert.deepEqual(nhan, ["18/12 chưa ghi giờ", "19/12 chưa ghi giờ", "20/12 chưa ghi giờ", "21/12 chưa ghi giờ", "22/12 không có lượt", "23/12 không có lượt", "24/12 1 lượt"])
})

type Muc = { schedule: string; job: string; source: string | null; steps: string[] }
/** Một bên ghi chữ thường, bên kia ghi băm của chính chữ ấy thì vẫn là một tên. */
const bam = (c: string) => (c.startsWith("sha256:") ? c : `sha256:${createHash("sha256").update(c).digest("hex")}`)
const cung = (a: string, b: string) => bam(a) === bam(b)
/** Mục lệch giữa danh mục của bên ghi sổ và danh mục của app, gọi bằng tên lịch và tên việc của app. */
function lech(muc: Muc[], chuaIn: { schedule: string }[]): string[] {
  const ra: string[] = []
  for (const m of muc) {
    const t = TAC_VU.find((x) => cung(x.schedule, m.schedule) && cung(x.job, m.job))
    if (!t) { ra.push(`${m.schedule}: bên ghi có, app thiếu`); continue }
    if (t.nguon !== m.source) ra.push(`${m.schedule}: mã nguồn lệch`)
    if (t.buoc.length !== m.steps.length) ra.push(`${m.schedule}: ${m.steps.length} bước, app khai ${t.buoc.length}`)
    else t.buoc.forEach(([k], i) => { if (!cung(k, m.steps[i])) ra.push(`${m.schedule}: bước ${i + 1} lệch`) })
  }
  for (const t of TAC_VU) if (!muc.some((m) => cung(m.schedule, t.schedule) && cung(m.job, t.job))) ra.push(`${t.schedule}: app có, bên ghi không`)
  const khai = new Set(CHUA_DO.map((k) => k.schedule))
  for (const c of chuaIn) if (!khai.has(c.schedule)) ra.push(`${c.schedule}: chưa đo, app thiếu`)
  for (const k of khai) if (!chuaIn.some((c) => c.schedule === k)) ra.push(`${k}: app khai chưa đo, bên ghi không`)
  return ra
}

test("LCO-AC-6 danh mục app khớp danh mục bên ghi sổ; thêm, bớt, đổi lịch hay bước thì đỏ nêu mục", () => {
  const muc = MUC as Muc[]
  const chuaIn = CHUA_IN as { schedule: string }[]
  assert.deepEqual(lech(muc, chuaIn), [])
  assert.equal(new Set(TAC_VU.map((t) => t.id)).size, TAC_VU.length)
  const sua = (lich: string, f: (steps: string[]) => string[]) => muc.map((m) => (m.schedule === lich ? { ...m, steps: f(m.steps) } : m))
  assert.deepEqual(lech([...muc, { schedule: "lich-moi", job: "x", source: null, steps: ["a"] }], chuaIn), ["lich-moi: bên ghi có, app thiếu"])
  assert.deepEqual(lech(muc, [...chuaIn, { schedule: "lich-moi" }]), ["lich-moi: chưa đo, app thiếu"])
  assert.deepEqual(lech(muc.filter((m) => m.schedule !== "cloud-sync"), chuaIn), ["cloud-sync: app có, bên ghi không"])
  assert.deepEqual(lech(sua("nap-s05", (s) => [...s, "moi"]), chuaIn), ["nap-s05: 5 bước, app khai 4"])
  assert.deepEqual(lech(sua("nap-s05", (s) => s.slice(0, 3)), chuaIn), ["nap-s05: 3 bước, app khai 4"])
  assert.deepEqual(lech(sua("nap-s05", ([a, b, c, d]) => [a, b, d, c]), chuaIn), ["nap-s05: bước 3 lệch", "nap-s05: bước 4 lệch"])
  // Mỗi kiểu lệch, trên TỪNG mục của danh mục: nhánh báo nào hỏng cũng lộ.
  for (const [i, m] of muc.entries()) {
    const thay = (moi: Partial<Muc>) => lech(muc.map((x, j) => (j === i ? { ...x, ...moi } : x)), chuaIn)
    assert.deepEqual(lech(muc.filter((_, j) => j !== i), chuaIn), [`${m.schedule}: app có, bên ghi không`])
    assert.deepEqual(thay({ source: m.source === "S01" ? null : "S01" }), [`${m.schedule}: mã nguồn lệch`])
    assert.deepEqual(thay({ schedule: "ten-moi" }), ["ten-moi: bên ghi có, app thiếu", `${m.schedule}: app có, bên ghi không`])
    assert.deepEqual(thay({ job: "ten-moi" }), [`${m.schedule}: bên ghi có, app thiếu`, `${m.schedule}: app có, bên ghi không`])
    for (const k of m.steps.keys()) assert.deepEqual(thay({ steps: m.steps.map((b, n) => (n === k ? "ten-moi" : b)) }), [`${m.schedule}: bước ${k + 1} lệch`])
  }
  for (const c of chuaIn) assert.deepEqual(lech(muc, chuaIn.filter((x) => x !== c)), [`${c.schedule}: app khai chưa đo, bên ghi không`])
})

test("LCO-AC-6 bộ quét chữ của cổng Ops đọc đủ nhãn trong hai tệp lib của vùng, không đọc khoá của sổ", () => {
  const DM = "src/lib/luot-chay-danh-muc.ts"
  const LIB = "src/lib/luot-chay.ts"
  for (const t of [DM, LIB]) assert.ok((SCAN_FILES as readonly string[]).includes(t), `${t} phải nằm trong phạm vi quét`)
  const doc = (t: string) => new Set(visibleStrings(t, readFileSync(path.join(APP, t), "utf8")).map((s) => s.text))
  const nhan = doc(DM)
  const phai = new Set([...TAC_VU.flatMap((t) => [t.ten, ...t.buoc.map(([, n]) => n)]), ...CHUA_DO.map((k) => k.ten)])
  assert.deepEqual([...nhan].sort(), [...phai].sort(), "đọc đúng mọi nhãn, không thừa khoá, không thiếu nhãn")
  const lib2 = [...doc(LIB)].join(" | ")
  for (const c of ["chạy / bước", "chưa có nhãn", "không rõ bước"]) assert.ok(lib2.includes(c), `phải đọc thấy «${c}»`)
  // BT33: lượt ngắn đã kết là «Xong», không còn ca nào phải nói vòng.
  // Bỏ tệp ẩn: test khác chạy song song đặt bản sao tạm «.…-mut-…» trong src rồi xoá, đọc trúng lúc xoá là ENOENT.
  const nguon = fs.readdirSync(path.join(APP, "src"), { recursive: true, encoding: "utf8" }).filter((t) => /\.tsx?$/.test(t) && !path.basename(t).startsWith("."))
  assert.ok(nguon.includes("lib/luot-chay.ts"))
  for (const c of ["có thể đã xong", "coTheXong"]) assert.deepEqual(nguon.filter((t) => readFileSync(path.join(APP, "src", t), "utf8").includes(c)), [], `còn «${c}» trong app/src`)
})
