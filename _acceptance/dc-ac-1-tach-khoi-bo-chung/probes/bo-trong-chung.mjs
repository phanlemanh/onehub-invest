#!/usr/bin/env node
// dc-ac-1-tach-khoi-bo-chung E2 — chạy CHÍNH `cd app && npm test` (scripts.test nguyên văn) và soát: bộ chung thoát 0; ca
// «DC-AC-1 thời gian thật» VẮNG trên toàn đầu ra; mọi ca khác của dong-chay-cloud.test.tsx có mặt (số ca chạy = tổng − 1).
// node 24 lọc ca theo --test-skip-pattern ra khỏi đầu ra (không in # SKIP), nên «bị bỏ qua» đo bằng vắng mặt + phép đếm.
// Tổng lấy từ lượt chạy riêng tệp KHÔNG cờ bỏ qua (DB lượt oneinvest_suite_dc1b).
// --thu-pha: chỉ chạy lượt riêng không cờ rồi soát chính đầu ra ấy bằng cùng hàm → phải đỏ «ca không bị bỏ».
import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..")
const APP = join(ROOT, "app")
const CA = /^DC-AC-1 thời gian thật/

/** Tên ca (không phải describe) trong đầu ra reporter spec hoặc tap. */
export function tenCa(out) {
  const ra = []
  for (const d of out.split("\n")) {
    const s = d.match(/^\s*[✔✖﹣]\s+(.*?)(?:\s+\([\d.]+m?s\))?(?:\s+#\s+\w+.*)?$/)
    if (s) { ra.push(s[1]); continue }
    const t = d.match(/^\s*(?:not )?ok \d+ - (.*?)(?:\s+#\s+\w+.*)?$/)
    if (t) ra.push(t[1])
  }
  return ra
}

/** Soát đầu ra bộ chung so danh sách tên ca của tệp. */
export function soat(outChung, tenTep) {
  const co = new Set(tenCa(outChung))
  const loi = []
  const caDo = tenTep.filter((t) => CA.test(t))
  if (caDo.length !== 1) loi.push(`tệp có ${caDo.length} ca khớp mẫu`)
  if ([...co].some((t) => CA.test(t))) loi.push("ca không bị bỏ")
  const thieu = tenTep.filter((t) => !CA.test(t) && !co.has(t))
  if (thieu.length) loi.push(`thiếu ${thieu.length} ca khác của tệp: ${thieu.join(" | ")}`)
  const chay = tenTep.filter((t) => co.has(t)).length
  return { loi, chay, tong: tenTep.length }
}

// Chỉ chạy khi gọi trực tiếp: import để thử hàm thuần KHÔNG được dựng DB hay chạy npm test.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main()

function chay(lenh) {
  const r = spawnSync("bash", ["-c", lenh], { cwd: APP, encoding: "utf8", maxBuffer: 1 << 28 })
  return { rc: r.status, out: `${r.stdout}\n${r.stderr}` }
}

function main() {
  const rieng = chay(`bash ../db/db-thu.sh oneinvest_suite_dc1b --chay node --import tsx --test --test-reporter=spec tests/dong-chay-cloud.test.tsx`)
  const tenTep = [...new Set(tenCa(rieng.out))]
  console.log(`# lượt riêng không cờ: thoát ${rieng.rc}, ${tenTep.length} ca trong dong-chay-cloud.test.tsx`)
  if (!tenTep.length) { console.error("lượt riêng không ra ca nào"); console.error(rieng.out.slice(-3000)); process.exit(2) }

  if (process.argv.includes("--thu-pha")) {
    const r = soat(rieng.out, tenTep)
    console.log(`# thu-pha: ${r.loi.join("; ") || "không lỗi"}`)
    if (r.loi.length) { console.error(r.loi.join("; ")); process.exit(1) }
    process.exit(0)
  }

  // node 24.21 LỌC ca theo --test-skip-pattern: không in dòng `# SKIP`, đếm `skipped` không tăng (sổ quyết định, fix S2).
  console.log("# đo «bị bỏ qua» bằng: tên ca vắng trên toàn đầu ra bộ chung + số ca của tệp = tổng − 1 (node lọc, không in # SKIP)")
  const chung = chay("npm test")
  const r = soat(chung.out, tenTep)
  console.log(`# bộ chung: thoát ${chung.rc}; ca của tệp chạy ${r.chay}/${r.tong} (tổng − 1 = ${r.tong - 1})`)
  for (const d of chung.out.split("\n").filter((x) => /^ℹ (tests|suites|pass|fail|skipped|todo|duration_ms) /.test(x))) console.log(d)
  if (chung.rc !== 0) r.loi.unshift(`bộ chung thoát ${chung.rc}`)
  if (r.chay !== r.tong - 1) r.loi.push(`số ca chạy ${r.chay} ≠ tổng − 1 (${r.tong - 1})`)
  if (r.loi.length) { console.error(r.loi.join("; ")); if (chung.rc !== 0) console.error(chung.out.slice(-4000)); process.exit(1) }
  console.log("# bo-trong-chung: đúng một ca bị bỏ, là DC-AC-1 thời gian thật")
}
