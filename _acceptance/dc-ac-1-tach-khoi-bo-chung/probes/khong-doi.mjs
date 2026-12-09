#!/usr/bin/env node
// dc-ac-1-tach-khoi-bo-chung E6 — nhánh không đổi tệp ca, 600, suite-neu-doi.mjs; trần trong tệp ca giữ nguyên.
// --thu-pha: cấy dòng diff giả app/tests/dong-chay-cloud.test.tsx → thoát 1 nêu tên tệp.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")
const CAM = [/^app\/tests\/dong-chay-cloud\.test\.tsx$/, /^pipeline\/sql\/600/, /^scripts\/suite-neu-doi\.mjs$/]
const TEP_CA = "app/tests/dong-chay-cloud.test.tsx"
const TRAN = ["const TRAN_GIAY = 45", "while (lanDo.length < 3)"]

export function kiem(tenTep, srcCa) {
  const loi = tenTep.filter((t) => CAM.some((r) => r.test(t))).map((t) => `tệp cấm bị đổi: ${t}`)
  for (const s of TRAN) if (!srcCa.includes(s)) loi.push(`tệp ca mất trần: ${s}`)
  return loi
}

const tenTep = execFileSync("git", ["diff", "--name-only", "origin/main...HEAD"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean)
if (process.argv.includes("--thu-pha")) tenTep.push(TEP_CA)
const loi = kiem(tenTep, readFileSync(join(ROOT, TEP_CA), "utf8"))
console.log(`# khong-doi: ${tenTep.length} tệp đổi so origin/main; vi phạm ${loi.length}`)
if (loi.length) { for (const l of loi) console.error(l); process.exit(1) }
