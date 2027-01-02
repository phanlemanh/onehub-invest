// bo-kiem-cu.mjs — TV19 E8: chạy các bộ kiểm cũ của hai trang trên DB của lượt, so số ca và số ca bỏ qua của từng tệp với main. Chỉ chạy trên M5.
// `--ghi <sha> --app <thư mục app của cây main>` đo trên main rồi ghi `so-ca-main.json`. Mỗi tệp một tiến trình, lần lượt, vì các tệp dùng chung DB.
import { spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

const { values: co, positionals: tep } = parseArgs({ options: { ghi: { type: "string" }, app: { type: "string" } }, allowPositionals: true })
const DAY = path.dirname(fileURLToPath(import.meta.url))
const APP = co.app ?? path.resolve(DAY, "../../../app")
const SO = path.join(DAY, "so-ca-main.json")
if (!process.env.DATABASE_URL?.includes("/oneinvest_suite_")) { console.error("TV19 bộ cũ: chỉ chạy trên DB của riêng lượt (db/db-thu.sh … --chay)"); process.exit(2) }
if (!tep.length) { console.error("TV19 bộ cũ: thiếu danh sách tệp"); process.exit(2) }

const do_ = {}, loi = []
for (const t of tep) {
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", "--test-reporter=tap", t], { cwd: APP, encoding: "utf8", maxBuffer: 1 << 28 })
  const so = (k) => Number(r.stdout.match(new RegExp(`^# ${k} (\\d+)$`, "m"))?.[1] ?? NaN)
  do_[t] = { ca: so("tests"), boQua: so("skipped") + so("todo") }
  const dat = r.status === 0 && so("pass") > 0
  console.log(`${dat ? "đạt" : "ĐỎ "} ${t}: ${do_[t].ca} ca, bỏ qua ${do_[t].boQua}, đỏ ${so("fail")}`)
  if (!dat) loi.push(`TV19 bộ cũ đỏ: ${t}\n${(r.stdout.match(/^\s*not ok .*$/gm) ?? [r.stderr.slice(-600)]).slice(0, 8).join("\n")}`)
}
if (co.ghi) {
  if (!loi.length) writeFileSync(SO, `${JSON.stringify({ sha: co.ghi, ca: do_ }, null, 1)}\n`)
} else {
  const main = JSON.parse(readFileSync(SO, "utf8"))
  for (const t of new Set([...tep, ...Object.keys(main.ca)])) {
    const a = main.ca[t], b = do_[t]
    if (!a || !b || !(b.ca >= a.ca) || !(b.boQua <= a.boQua)) loi.push(`TV19 bộ cũ mất ca: ${t} (main ${a?.ca ?? "vắng"} ca, bỏ qua ${a?.boQua ?? "vắng"}; nay ${b?.ca ?? "vắng"}, ${b?.boQua ?? "vắng"})`)
  }
  console.log(`so với main ${main.sha.slice(0, 9)}: ${tep.length} tệp, ${Object.values(do_).reduce((n, x) => n + x.ca, 0)} ca`)
}
for (const l of loi) console.error(l)
process.exit(loi.length ? 1 : 0)
