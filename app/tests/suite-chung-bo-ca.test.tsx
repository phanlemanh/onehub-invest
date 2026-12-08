// suite-chung-bo-ca.test.tsx — hồ sơ app-test-chap-chon-e4b-sap AC-1, AC-2: bộ test app chung bỏ đúng bốn ca đo theo
// tải (E4B-AC-3, E4B-AC-4, E4B-AC-7, CGT-DC); chạy riêng thì ca chạy thật với nguyên trần đã ký. Không cần DB.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

import { BIEN_SUITE_CHUNG, boQuaTrongSuiteChung } from "./helpers/suite-chung"

const TESTS = join(import.meta.dirname)
const HAI_TEP = ["tin-rao-doi-chieu.test.tsx", "can-gia-tot-doi-chieu.test.tsx"]

type BoQua = (executor: string, env: Record<string, string | undefined>) => string | false

/** Hàm bỏ qua đúng hai chiều: bộ chung → lý do gọi tên executor; chạy riêng → không bỏ qua. */
function kiemHamBoQua(f: BoQua) {
  const chung = f("tir_doi_chieu", { [BIEN_SUITE_CHUNG]: "1" })
  if (chung !== "chạy riêng qua executor tir_doi_chieu") throw new Error(`BO QUA SAI LY DO: ${String(chung)}`)
  if (f("tir_doi_chieu", {}) !== false) throw new Error("BO QUA KHI CHAY RIENG")
  if (f("tir_doi_chieu", { [BIEN_SUITE_CHUNG]: "0" }) !== false) throw new Error("BO QUA KHI CHAY RIENG")
}

// Gốc của vòng (cha của commit thi công đầu a219089c) — mốc CỐ ĐỊNH, không dùng gốc nhánh động: sau khi gộp, gốc nhánh
// bằng chính HEAD và phép so mất nghĩa (Ngoài hợp đồng vòng 2–3). Đổi khuôn theo lời Mạnh 11/11.
const GOC_VONG = "07af8ca9c5194244d47fdd12c31252975a059163"

/** Các trần CÓ TÊN của một tệp test, theo thứ tự: timeout của ca, ngưỡng ms, số lượt đo, giới hạn song song, lock_timeout.
 *  Số khác (chú thích, offset, số tổ hợp) không vào đây, nên sửa chúng không làm đỏ. */
function soTran(src: string): string[] {
  const re = /(timeout:\s*|\bms\w*\s*[<>]=?\s*|\blan\s*<\s*|GIOI_HAN_SONG_SONG\s*=\s*|lock_timeout = ')([\d_]+)/g
  return [...src.matchAll(re)].map((m) => `${m[1].replace(/\s+/g, "")}${m[2]}`)
}

function kiemTran(truoc: string, sau: string, tep: string) {
  if (JSON.stringify(soTran(truoc)) !== JSON.stringify(soTran(sau))) throw new Error(`TRAN BI DOI ${tep}`)
}

/** Đúng bốn ca dùng hàm bỏ qua, mỗi ca gọi đúng executor riêng của hồ sơ mình. */
function demCaBoQua(src: string, executor: string): string[] {
  const ca: string[] = []
  for (const m of src.matchAll(/test\("([^"]+)",\s*\{[^}]*boQuaTrongSuiteChung\("([^"]+)"\)/g)) {
    if (m[2] !== executor) throw new Error(`BO QUA SAI EXECUTOR ${m[1]}: ${m[2]}`)
    ca.push(m[1].split(" ")[0] === "CGT-DC" ? "CGT-DC" : m[1].split(" ")[0])
  }
  return ca
}

test("SCB-AC-1 bộ chung bỏ đúng bốn ca đo theo tải, mỗi ca gọi tên executor riêng", () => {
  const e4b = demCaBoQua(readFileSync(join(TESTS, HAI_TEP[0]), "utf8"), "tir_doi_chieu")
  const cgt = demCaBoQua(readFileSync(join(TESTS, HAI_TEP[1]), "utf8"), "can_gia_tot_doi_chieu")
  assert.deepEqual(e4b.sort(), ["E4B-AC-3", "E4B-AC-4", "E4B-AC-7"], "SAI SO CA BO QUA E4b")
  assert.deepEqual(cgt, ["CGT-DC"], "SAI SO CA BO QUA CGT-DC")
  const pkg = JSON.parse(readFileSync(join(TESTS, "..", "package.json"), "utf8"))
  assert.match(pkg.scripts.test, new RegExp(`^bash \\.\\./db/db-thu\\.sh \\S+ --chay env ${BIEN_SUITE_CHUNG}=1 `), "npm test không đặt biến bộ chung")
  // Đối chứng: ca thứ năm dùng hàm bỏ qua thì bộ đếm phải thấy.
  const them = `test("E4b đối chiếu DB máy thu", { skip: boQuaTrongSuiteChung("tir_doi_chieu") }, () => {})\n`
  assert.notDeepEqual(demCaBoQua(them + readFileSync(join(TESTS, HAI_TEP[0]), "utf8"), "tir_doi_chieu").sort(), ["E4B-AC-3", "E4B-AC-4", "E4B-AC-7"])
})

test("SCB-AC-2 chạy riêng thì không bỏ qua; trần đã ký không đổi; bản phá đỏ đúng thông điệp", () => {
  kiemHamBoQua(boQuaTrongSuiteChung)
  // Đột biến: bỏ qua cả khi chạy riêng — phải đỏ BO QUA KHI CHAY RIENG.
  assert.throws(() => kiemHamBoQua((ex) => `chạy riêng qua executor ${ex}`), /BO QUA KHI CHAY RIENG/)

  // Đột biến trần: đổi trần 700 → 1000 trong bản sao phải đỏ TRAN BI DOI.
  const src = readFileSync(join(TESTS, HAI_TEP[0]), "utf8")
  assert.ok(src.includes("msMoi >= 700"), "tệp E4b không còn trần 700")
  assert.throws(() => kiemTran(src, src.replace("msMoi >= 700", "msMoi >= 1000"), HAI_TEP[0]), /TRAN BI DOI/)
})

test("SCB-AC-2 trần có tên của hai tệp bằng bản ở gốc vòng", { skip: process.env.CI ? "CI kho chép nông, không có commit gốc vòng" : false }, () => {
  for (const tep of HAI_TEP) {
    const truoc = execFileSync("git", ["show", `${GOC_VONG}:app/tests/${tep}`], { cwd: TESTS, encoding: "utf8" })
    kiemTran(truoc, readFileSync(join(TESTS, tep), "utf8"), tep)
  }
  // Đối chứng dương: sửa một số không phải trần (chú thích đo 04/11) KHÔNG đỏ; đổi timeout của ca thì đỏ.
  const src = readFileSync(join(TESTS, HAI_TEP[1]), "utf8")
  assert.ok(src.includes("632 giây") && src.includes("timeout: 1_200_000"), "tệp CGT-DC đổi khuôn: không đo được")
  kiemTran(src, src.replace("632 giây", "999 giây"), HAI_TEP[1])
  assert.throws(() => kiemTran(src, src.replace("timeout: 1_200_000", "timeout: 2_400_000"), HAI_TEP[1]), /TRAN BI DOI/)
})

// ── dc-ac-1-tach-khoi-bo-chung AC-1, AC-3: bộ chung bỏ ca «DC-AC-1 thời gian thật» bằng --test-skip-pattern; ca chạy riêng ở
// executor dc1_thoi_gian_that cùng mẫu. node khớp mẫu với tên RIÊNG của ca (không ghép tên describe), nên ở đây cũng vậy.
const TEP_DC = "dong-chay-cloud.test.tsx"
const KEY_DC1 = "dc1_thoi_gian_that"

/** Mẫu bỏ qua trong scripts.test (một và chỉ một cờ). */
function mauBoQua(lenh: string): string {
  const m = [...lenh.matchAll(/--test-skip-pattern=\\?"((?:[^"\\]|\\[^"])*)\\?"/g)]
  if (m.length !== 1) throw new Error(`có ${m.length} cờ --test-skip-pattern trong scripts.test`)
  return m[0][1]
}

/** Tên ca khớp mẫu trên các tệp test (đọc nguồn lúc chạy). */
function demKhop(mau: string, tep: { ten: string; src: string }[]): { tep: string; ten: string }[] {
  const re = new RegExp(mau)
  const ra: { tep: string; ten: string }[] = []
  for (const t of tep) for (const m of t.src.matchAll(/\b(?:test|it)\(\s*"((?:[^"\\]|\\.)*)"/g)) if (re.test(m[1])) ra.push({ tep: t.ten, ten: m[1] })
  return ra
}

function kiemKhop(khop: { tep: string }[]) {
  if (khop.length !== 1) throw new Error(`mẫu bỏ qua khớp ${khop.length} ca`)
  if (khop[0].tep !== TEP_DC) throw new Error(`mẫu bỏ qua khớp ca ở ${khop[0].tep}, không phải ${TEP_DC}`)
}

const tepTest = () =>
  readdirSync(TESTS).filter((f) => f.endsWith(".test.tsx")).map((ten) => ({ ten, src: readFileSync(join(TESTS, ten), "utf8") }))

test("SCB-AC-3 mẫu bỏ qua của bộ chung khớp đúng một ca, là DC-AC-1 thời gian thật", () => {
  const pkg = JSON.parse(readFileSync(join(TESTS, "..", "package.json"), "utf8"))
  assert.match(pkg.scripts.test, new RegExp(`--chay env ${BIEN_SUITE_CHUNG}=1 `), "npm test không còn đặt biến bộ chung")
  const mau = mauBoQua(pkg.scripts.test)
  const tep = tepTest()
  const khop = demKhop(mau, tep)
  kiemKhop(khop)
  assert.match(khop[0].ten, /^DC-AC-1 thời gian thật/)
  console.log(`# SCB-AC-3 mẫu ${mau} khớp: ${khop[0].tep} · ${khop[0].ten}`)
  // Đối chứng đỏ: mẫu đổi một chữ (khớp 0) và tên ca chép thêm một bản (khớp 2).
  assert.throws(() => kiemKhop(demKhop(mau.replace("thật", "that"), tep)), /^Error: mẫu bỏ qua khớp 0 ca$/)
  const gia = [...tep, { ten: "gia.test.tsx", src: `test("${khop[0].ten}", () => {})` }]
  assert.throws(() => kiemKhop(demKhop(mau, gia)), /^Error: mẫu bỏ qua khớp 2 ca$/)
})

/** Lệnh của một key trong khối executors.<loai> của config (chuỗi nháy kép, một dòng). */
function lenhCfg(cfg: string, loai: string, key: string): string | null {
  const khoi = cfg.match(new RegExp(`^  ${loai}:\\n((?:    .*\\n|\\s*#.*\\n|\\s*\\n)*)`, "m"))?.[1] ?? ""
  const m = khoi.match(new RegExp(`^    ${key}: "((?:[^"\\\\]|\\\\.)*)"`, "m"))
  return m ? m[1] : null
}

function kiemExecutor(cfg: string, mau: string): string[] {
  const sai: string[] = []
  const t = lenhCfg(cfg, "test", KEY_DC1)
  const s = lenhCfg(cfg, "suite", KEY_DC1)
  if (!t || !s) return ["executor vắng"]
  if (t !== s) sai.push("lệnh test và suite khác nhau")
  if (!t.includes("db-thu.sh oneinvest_suite_dc1 --chay ")) sai.push("không chạy trên DB lượt oneinvest_suite_dc1")
  const m = t.match(/--test-name-pattern=\\"((?:[^"\\]|\\[^"])*)\\"/)
  if (!m || m[1] !== mau) sai.push("mẫu lệch")
  const keys = cfg.match(/^  suite_keys: \[([^\]]*)\]/m)?.[1].split(",").map((x) => x.trim()) ?? []
  if (!keys.includes(`executors.suite.${KEY_DC1}`)) sai.push("suite_keys thiếu key")
  return sai
}

test("SCB-AC-4 executor riêng chạy đúng ca bằng cùng mẫu, trên DB lượt riêng, có trong suite_keys", () => {
  const cfg = readFileSync(join(TESTS, "..", "..", "_acceptance", "config.yaml"), "utf8")
  const mau = mauBoQua(JSON.parse(readFileSync(join(TESTS, "..", "package.json"), "utf8")).scripts.test)
  assert.deepEqual(kiemExecutor(cfg, mau), [], "SCB-AC-4 executor dc1_thoi_gian_that sai")
  // Đối chứng đỏ: mẫu của executor lệch một chữ so package.json.
  const lech = cfg.replaceAll(`--test-name-pattern=\\"${mau}\\"`, `--test-name-pattern=\\"${mau.replace("thật", "that")}\\"`)
  assert.notEqual(lech, cfg)
  assert.ok(kiemExecutor(lech, mau).includes("mẫu lệch"), "đối chứng mẫu lệch không đỏ")
})
