// man-hinh.mts <thư mục ra> [tệp dừng] — bản chạy cho E9 trên DB dùng một lần với 60 ngày dữ liệu giả (chay.sh E9 gọi). Chụp bốn khổ của trang Thu thập và
// trang Chất lượng; có tệp dừng thì giữ bản chạy cho người chấm bấm, tới khi tệp ấy xuất hiện.
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

import { BAY_NGUON, congNgay, dongCu, nhieuNgay } from "../../../app/tests/fixtures/so-thu-dong.mjs"
import { REPO, banChay } from "./ban-chay.mts"

if (!/oneinvest_suite_|_thu/.test(process.env.DATABASE_URL ?? "")) throw new Error("man-hinh: chỉ chạy trên DB của riêng lượt, gọi qua chay.sh E9")
const ra = path.resolve(process.argv[2]), dung = process.argv[3]
mkdirSync(ra, { recursive: true })
const HOM_NAY = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const song = (k: number, b: number, a: number) => Math.round(b * (1 + a * Math.sin(k * 1.7) + a * 0.6 * Math.cos(k * 0.9)))
const THU: Record<string, number> = { S01: 300, S02: 40, S03: 1800, S06: 9000, S08: 950, S09: 500, S10: 60 }
const DU: Record<string, number> = { S01: 1400, S02: 40, S03: 320, S06: 28000, S08: 960, S09: 500, S10: 60 }
/** 34 ngày đo, số cũ dựng lại cho ngày trước nữa. S03: ba ngày lệch, hai ngày không đo. S06: một ngày không đọc được, một ngày sai khuôn. */
const dong = nhieuNgay(HOM_NAY, 34, { sua: (code: string, _d: string, k: number) => {
  if (code === "S03" && (k === 12 || k === 13)) return null
  const tuan = ["S01", "S08", "S09", "S10"].includes(code)
  const n = code === "S03" ? 90 : 1
  const t: Record<string, unknown> = { du: song(k, DU[code] * 1.08, 0.04), thu: tuan && k % 7 ? { items: 0, runs: 0, snapshots: 0 } : { items: song(k, THU[code], 0.25), runs: n, snapshots: n } }
  if (code === "S03" && k >= 4 && k <= 6) Object.assign(t, { du: 140, tuoi: 80, thu: { items: 120, runs: 90, snapshots: 90 } })
  if (code === "S06" && k === 9) t.hong = 2
  if (code === "S06" && k === 10) t.thu = { runs: 1, items: null, snapshots: 4, unreadable: 4 }
  return t
} })
dong.push(...BAY_NGUON.map((code) => dongCu(code, Array.from({ length: 60 }, (_, i) => ({ day: congNgay(HOM_NAY, i - 60), runs: 1, items: song(i, THU[code], 0.3), snapshots: 1, unreadable: 0 })), `${HOM_NAY}T04:30:00Z`)))

const pg = createRequire(path.join(REPO, "app/package.json"))("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
for (const d of dong) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,$4,$5)", [d.checked_at, d.check_name, d.entity, d.status, d.detail])
await c.end()

const { goc, lay, tat } = await banChay(3469, path.join(ra, "may-chu.log"))
let hong = 0
const TRANG = { collections: `${goc}/ops/collections`, quality: `${goc}/ops/quality` }
for (const p of ["/ops/collections", "/ops/quality"]) await lay(p) // biên dịch trước khi chụp
for (const [ten, url, co, sac] of [["step1-1280-sang", TRANG.collections, "1280x2400", "light"], ["step1-1280-toi", TRANG.collections, "1280x2400", "dark"],
  ["step1-375-sang", TRANG.collections, "375x3200", "light"], ["step1-375-toi", TRANG.collections, "375x3200", "dark"], ["step4-chat-luong", TRANG.quality, "1280x2400", "light"]]) {
  const r = spawnSync("bash", ["scripts/ui-capture.sh", url, path.join(ra, `E9-${ten}.png`)], { encoding: "utf8", env: { ...process.env, UI_CAPTURE_SIZE: co, UI_CAPTURE_SCHEME: sac } })
  if (r.status !== 0) hong++
  console.log(`${r.status === 0 ? "ĐẠT  " : "HỎNG "} ${ten}: ${(r.stdout + r.stderr).trim().split("\n").at(-1)}`)
}
writeFileSync(path.join(ra, "url.txt"), Object.values(TRANG).join("\n") + "\n")
if (dung) { console.log(`bản chạy sẵn sàng: ${Object.values(TRANG).join(" · ")}`); while (!existsSync(dung)) await new Promise((r) => setTimeout(r, 2000)) }
tat()
process.exit(hong ? 1 : 0)
