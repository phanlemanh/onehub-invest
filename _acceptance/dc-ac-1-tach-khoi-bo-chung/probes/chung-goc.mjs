#!/usr/bin/env node
// dc-ac-1-tach-khoi-bo-chung E5 — đọc đầu ra của executors.test.dc1_thoi_gian_that (stdin) và chứng gốc:
// đúng một ca chạy (pass 1, skip 0), lần hai ≤ 2 × lần một và ≤ 45 s, trung vị ≤ 45 s.
// --thu-pha: dùng đầu ra giả bản ghi 04/12 (24.5, 198.4, 31.7) → phải nêu «gốc sai» dù trung vị 31,7 ≤ 45.
import { readFileSync } from "node:fs"

const TRAN = 45

export function xetGoc(out) {
  const m = out.match(/# DC-AC-1 thời gian thật: trung vị ([\d.]+) giây \(lần đo: ([\d., ]+)\)/)
  if (!m) return { ok: false, loi: "không thấy dòng «# DC-AC-1 thời gian thật: trung vị … (lần đo: …)»" }
  const tv = Number(m[1]), lan = m[2].split(",").map((x) => Number(x.trim()))
  const so = (re) => { const k = out.match(re); return k ? Number(k[1]) : null }
  const pass = so(/(?:ℹ|#) pass (\d+)/), skip = so(/(?:ℹ|#) skipped (\d+)/) ?? so(/# skip (\d+)/)
  const [a, b] = lan
  const loi = []
  if (pass !== 1 || (skip ?? 0) !== 0) loi.push(`số ca sai: pass ${pass}, skip ${skip}`)
  if (b === undefined) loi.push("chỉ có một lần đo")
  else if (!(b <= 2 * a && b <= TRAN)) loi.push(`gốc sai: lần hai ${b} s so lần một ${a} s`)
  if (!(tv <= TRAN)) loi.push(`trung vị ${tv} s > ${TRAN} s`)
  return { ok: loi.length === 0, a, b, tv, lan, loi: loi.join("; ") }
}

const GIA = "# DC-AC-1 thời gian thật: trung vị 31.700 giây (lần đo: 24.500, 198.400, 31.700) · 3 dòng\nℹ tests 1\nℹ pass 1\nℹ skipped 0\n"
const out = process.argv.includes("--thu-pha") ? GIA : readFileSync(0, "utf8")
const r = xetGoc(out)
console.log(`# chung-goc: lần đo ${r.lan?.join(", ") ?? "?"} · trung vị ${r.tv ?? "?"} · ${r.ok ? "gốc đúng" : r.loi}`)
if (!r.ok) { console.error(r.loi); process.exit(1) }
