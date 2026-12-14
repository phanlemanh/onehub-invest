#!/usr/bin/env node
// dc-ac-1-tach-khoi-bo-chung E4 — mọi dòng đổi của scripts/suite-neu-doi.test.mjs so origin/main nằm trong khối S4V-AC-6, trừ
// đúng ba dòng NGOAI_LE «_acceptance» của app, app_ui (Mạnh 06/12 «dc-ac-1: thêm ngoại lệ _acceptance, sửa E4»): một dòng chú thích
// và hai dòng ngoại lệ, so nguyên văn cả dòng.
// --thu-pha: cấy một hunk giả ở dòng 1 → phải đỏ «diff ngoài khối S4V-AC-6: dòng 1».
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")
const TEP = "scripts/suite-neu-doi.test.mjs"

/** Khoảng dòng [đầu, cuối] (đếm từ 1) của khối test S4V-AC-6 trong nguồn. */
export function khoiS4v(src) {
  const dong = src.split("\n")
  const dau = dong.findIndex((d) => d.startsWith('test("S4V-AC-6'))
  if (dau < 0) throw new Error("không thấy khối S4V-AC-6")
  const cuoi = dong.findIndex((d, i) => i > dau && d === "});")
  return [dau + 1, cuoi + 1]
}

/** Dòng mới bị đổi theo các đầu hunk `@@ -a,b +c,d @@` của git diff -U0. */
export function dongDoi(diff) {
  const ra = []
  for (const m of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const c = Number(m[1]), d = m[2] === undefined ? 1 : Number(m[2])
    ra.push(c) // hunk chỉ xoá (d = 0) neo ở dòng c
    for (let i = 1; i < d; i++) ra.push(c + i)
  }
  return ra
}

/** Ba dòng được đổi ngoài khối S4V-AC-6, so nguyên văn (không mẫu, không tiền tố). */
export const NGOAI_KHOI = [
  '  // dc-ac-1 (Mạnh 06/12 «dc-ac-1: thêm ngoại lệ _acceptance, sửa E4»): ca bỏ DC-AC-1 khỏi bộ chung đọc _acceptance/config.yaml để soát khoá suite.',
  '  { suite: "app", duong: "_acceptance", ly_do: "app/tests/suite-chung-bo-ca.test.tsx: mảnh của join(…, \\"_acceptance\\", \\"config.yaml\\") — đọc khoá suite của config, không phải mã suite nạp" },',
  '  { suite: "app_ui", duong: "_acceptance", ly_do: "như app" },',
]

export function kiem(diff, src) {
  const [a, b] = khoiS4v(src)
  const dong = src.split("\n")
  return dongDoi(diff).filter((n) => (n < a || n > b) && !NGOAI_KHOI.includes(dong[n - 1]))
}

const src = readFileSync(join(ROOT, TEP), "utf8")
let diff = execFileSync("git", ["diff", "-U0", "origin/main...HEAD", "--", TEP], { cwd: ROOT, encoding: "utf8" })
if (process.argv.includes("--thu-pha")) diff += "\n@@ -1,0 +1,1 @@\n+// cấy\n"
const [a, b] = khoiS4v(src)
const ngoai = kiem(diff, src)
console.log(`# diff-s4v: khối S4V-AC-6 dòng ${a}–${b}; dòng đổi ${dongDoi(diff).length}; ngoài khối ${ngoai.length}`)
if (ngoai.length) { console.error(`diff ngoài khối S4V-AC-6: dòng ${ngoai.join(", ")}`); process.exit(1) }
