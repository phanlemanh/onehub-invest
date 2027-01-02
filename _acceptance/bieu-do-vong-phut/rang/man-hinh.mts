// man-hinh.mts <thư mục ra> [tệp dừng] — bản chạy cho E9 trên cụm dùng một lần với 60 ngày dữ liệu giả đủ chín trạng thái (chay.sh E9 gọi). Chụp sáu ảnh của
// trang Dòng chảy dữ liệu: hai khổ lúc chưa đo đường đủ ảnh (trạng thái sẽ lên trước), rồi bốn khổ đủ hai đường; có tệp dừng thì giữ bản chạy cho người chấm bấm, tới khi tệp ấy xuất hiện.
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

import { congNgay, dongVp, nhieuNgay } from "../../../app/tests/fixtures/vong-phut-dong.mjs"
import { DEFAULT_EMAIL, ensureAccount } from "../../../scripts/dev-ops-account.mjs"
import { capture } from "../../../scripts/ui-capture-login.mjs"
import { REPO, banChay } from "../../bieu-do-chuan-dau-ra-theo-ngay/rang/ban-chay.mts"

const db = new URL(process.env.DATABASE_URL ?? "postgres://trong")
if (!process.env.DB_THU_CONTAINER || !["127.0.0.1", "localhost"].includes(db.hostname) || !db.port || db.port === "5433") throw new Error("man-hinh: chỉ chạy trên cụm dùng một lần, gọi qua chay.sh E9; không bao giờ trên :5433")
const ra = path.resolve(process.argv[2]), dung = process.argv[3]
mkdirSync(ra, { recursive: true })
const HOM_NAY = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), CUOI = congNgay(HOM_NAY, -1)
const song = (k: number, b: number, a: number) => Math.round(b * (1 + a * Math.sin(k * 1.7) + a * 0.6 * Math.cos(k * 0.9)))
const doi = (d: string, tu: string, toi: string) => ({ ten: "s03:lan-nhanh", tu, toi, luc: `${d}T02:00:00.000Z` })
const anh = (k: number) => (k >= 9 ? null : { n: 70, p50: 9 + k, p90: k === 6 ? null : 26 + 4 * k, kip10: k < 2 ? 50 : 20, kip30: k < 2 ? 66 : 40, muon: 2, cho: 1, khong_anh: 3 })
/** Chín trạng thái nằm trong 14 ngày cuối, để khổ 14 ngày cũng thấy đủ. */
const dong = nhieuNgay(CUOI, 60, (d: string, k: number) => {
  const thuong = { chu: { n: song(k, 75, 0.3), p50: k > 12 ? song(k, 35, 0.3) : song(k, 14, 0.3), p90: k > 12 ? song(k, 240, 0.45) : song(k, 44, 0.3), kip10: 20, kip30: 50, muon: k % 4 ? 3 : 14, cho: 0 }, anh: anh(k), dungLai: k > 8, chuaHien: 2 }
  if (k === 0) return { ...thuong, tam: true, chu: { ...thuong.chu, muon: 0, cho: 9 } }
  if (k === 3) return { ...thuong, chu: { ...thuong.chu, n: 61, p50: 8, p90: 21, kip10: 50, kip30: 61, muon: 46 }, anh: null }
  if (k === 5) return { ...thuong, chu: { n: 0, p50: null, p90: null, kip10: 0, kip30: 0, muon: 7 }, anh: null }
  if (k === 7) return { ...thuong, bai: 80 }
  if (k === 10) return { chu: { n: 0, p50: null, p90: null, kip10: 0, kip30: 0 }, bai: 0 }
  if (k === 11) return null
  if (k === 13) return { ...thuong, doi: [doi(d, "tat", "nap")] }
  if (k === 2) return { ...thuong, doi: [doi(d, "nap", "day")] }
  if (k === 24) return { ...thuong, doi: [doi(d, "tat", "nap"), doi(d, "nap", "tat")] }
  return thuong
}) as ReturnType<typeof dongVp>[]

const pg = createRequire(path.join(REPO, "app/package.json"))("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
const nap = async (coAnh: boolean) => {
  await c.query("DELETE FROM dq_check_results WHERE check_name = 's03-vong-phut'")
  for (const d of dong) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,$4,$5)", [d.checked_at, d.check_name, d.entity, d.status, coAnh ? d.detail : JSON.stringify({ ...JSON.parse(d.detail!), anh: null })])
}
await nap(false)
const tk = await ensureAccount(c, { email: DEFAULT_EMAIL })
// Tài khoản của riêng cụm này: mật khẩu ở tệp dưới cho người chấm bấm, xoá khi bản chạy dừng.
const tepTk = path.join(process.env.BT37_RA ?? path.join(REPO, ".acceptance-runs/bieu-do-vong-phut"), "e9-tai-khoan.json")
mkdirSync(path.dirname(tepTk), { recursive: true })
writeFileSync(tepTk, JSON.stringify({ email: tk.email, password: tk.password }), { mode: 0o600 })
process.once("exit", () => rmSync(tepTk, { force: true }))

const { goc, lay, tat } = await banChay(3471, path.join(ra, "may-chu.log"), tk)
const url = `${goc}/ops/data-flow`
await lay("/ops/data-flow") // biên dịch trước khi chụp
let hong = 0
for (const [ten, co, sac] of [["chua-anh-1280", "1280x2000", "light"], ["chua-anh-375", "375x3000", "light"], ["1280-sang", "1280x2000", "light"], ["1280-toi", "1280x2000", "dark"], ["375-sang", "375x3000", "light"], ["375-toi", "375x3000", "dark"]]) {
  if (ten === "1280-sang") await nap(true)
  await new Promise((r) => setTimeout(r, 100)) // nhường một nhịp để fetch bỏ kết nối app đã đóng (xem man-hinh.mts của BT34)
  const loi: string[] = [], ghi = (s: string) => { loi.push(s) }
  const ma = await capture({ url, out: path.join(ra, `E9-step1-${ten}.png`), env: { ...process.env, UI_CAPTURE_SIZE: co, UI_CAPTURE_SCHEME: sac }, log: ghi, err: ghi,
    run: (args: string[]) => execFileSync("playwright-cli", [`-s=bt37-${process.pid}`, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }),
    ensureAccount: () => {}, readCred: () => tk,
    tierANames: (dir: string) => { const f = path.join(dir, "names.json"); execFileSync(process.execPath, ["scripts/ui-standards/tier-a-names.mjs", "--out", f], { cwd: REPO, stdio: "ignore" }); return JSON.parse(readFileSync(f, "utf8")) } })
  if (ma !== 0) hong++
  console.log(`${ma === 0 ? "ĐẠT  " : "HỎNG "} ${ten}: mã ${ma} · ${loi.filter((l) => l.startsWith("bề rộng")).join("") || loi.at(-1)}`)
}
await c.end()
writeFileSync(path.join(ra, "url.txt"), `${url}\n`)
if (dung) { console.log(`bản chạy sẵn sàng: ${url}`); while (!existsSync(dung)) await new Promise((r) => setTimeout(r, 2000)) }
tat()
process.exit(hong ? 1 : 0)
