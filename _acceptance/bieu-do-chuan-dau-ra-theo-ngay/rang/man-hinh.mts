// man-hinh.mts <thư mục ra> [tệp dừng] — bản chạy cho E9 trên DB dùng một lần với 60 ngày dữ liệu giả (chay.sh E9 gọi). Chụp bốn khổ của trang Thu thập và
// trang Chất lượng; có tệp dừng thì giữ bản chạy cho người chấm bấm, tới khi tệp ấy xuất hiện.
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

import { BAY_NGUON, congNgay, dongCu, nhieuNgay } from "../../../app/tests/fixtures/so-thu-dong.mjs"
import { DEFAULT_EMAIL, ensureAccount } from "../../../scripts/dev-ops-account.mjs"
import { capture } from "../../../scripts/ui-capture-login.mjs"
import { ChuaDu, REPO, TEP_TAI_KHOAN, bamUsers, banChay, docTaiKhoan } from "./ban-chay.mts"

const db = new URL(process.env.DATABASE_URL ?? "postgres://trong")
if (!process.env.DB_THU_CONTAINER || db.hostname !== "127.0.0.1" && db.hostname !== "localhost" || !db.port || db.port === "5433") throw new Error("man-hinh: chỉ chạy trên cụm dùng một lần, gọi qua chay.sh E9; không bao giờ trên :5433")
const dauTep = () => existsSync(TEP_TAI_KHOAN) ? statSync(TEP_TAI_KHOAN).mtimeMs : 0
const tepTruoc = dauTep()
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
let hong = 0
// Tài khoản của riêng DB dùng một lần: mật khẩu ở tệp dưới cho người chấm bấm, xoá khi bản chạy dừng. Tệp chung ở .claude/ không bị chạm.
let tk = await ensureAccount(c, { email: DEFAULT_EMAIL })
const tepTk = path.join(REPO, ".acceptance-runs/bieu-do-chuan-dau-ra-theo-ngay/e9-tai-khoan.json")
mkdirSync(path.dirname(tepTk), { recursive: true })
const ghiTk = (password: string) => writeFileSync(tepTk, JSON.stringify({ email: tk.email, password }), { mode: 0o600 })
process.once("exit", () => rmSync(tepTk, { force: true }))
// Đối chứng cho E10: tệp thiếu hay không khớp thì dừng «chưa đo được», mật khẩu trong DB không đổi.
const bam = async () => (await c.query("SELECT password_hash h FROM users WHERE email = $1", [tk.email])).rows[0].h
const bamTruoc = await bam(), tuChoi = async (tep: string) => docTaiKhoan(c, tep).then(() => false, (e) => e instanceof ChuaDu)
ghiTk("sai-mat-khau")
const sai = await tuChoi(tepTk), thieu = await tuChoi(`${tepTk}.khong-co`)
ghiTk(tk.password)
const dung0 = !(await tuChoi(tepTk)), giu = (await bam()) === bamTruoc
if (!(sai && thieu && dung0 && giu)) hong++
console.log(`${sai && thieu && dung0 && giu ? "ĐẠT  " : "HỎNG "} tài khoản: tệp sai bị từ chối ${sai}, tệp thiếu bị từ chối ${thieu}, tệp đúng được nhận ${dung0}, mật khẩu trong DB giữ nguyên ${giu}`)
// Chiều đỏ của dòng «bảng users không đổi» ở E10: đọc tài khoản thì dấu giữ nguyên; làm như bản E10 cũ (không có mật khẩu khớp) thì dấu phải đổi.
const nguoi = await bamUsers(c)
await docTaiKhoan(c, tepTk)
const docGiu = nguoi === (await bamUsers(c))
tk = await ensureAccount(c, { email: DEFAULT_EMAIL })
ghiTk(tk.password)
const xoayLo = tk.action === "rotated" && nguoi !== (await bamUsers(c))
if (!(docGiu && xoayLo)) hong++
console.log(`${docGiu && xoayLo ? "ĐẠT  " : "HỎNG "} dấu bảng users: bản mới giữ nguyên ${docGiu}, bản E10 cũ bị bắt ${xoayLo}`)
await c.end()

const { goc, lay, tat } = await banChay(3469, path.join(ra, "may-chu.log"), tk)
const TRANG = { collections: `${goc}/ops/collections`, quality: `${goc}/ops/quality` }
for (const p of ["/ops/collections", "/ops/quality"]) await lay(p) // biên dịch trước khi chụp
for (const [ten, url, co, sac] of [["step1-1280-sang", TRANG.collections, "1280x2400", "light"], ["step1-1280-toi", TRANG.collections, "1280x2400", "dark"],
  ["step1-375-sang", TRANG.collections, "375x3200", "light"], ["step1-375-toi", TRANG.collections, "375x3200", "dark"], ["step4-chat-luong", TRANG.quality, "1280x2400", "light"]]) {
  // Lệnh chụp trước chặn vòng lặp hơn 5 giây, app đã đóng kết nối giữ sẵn: nhường một nhịp để fetch bỏ kết nối ấy, không thì gặp ECONNRESET.
  await new Promise((r) => setTimeout(r, 100))
  const loi: string[] = [], ghi = (s: string) => { loi.push(s) }
  const ma = await capture({ url, out: path.join(ra, `E9-${ten}.png`), env: { ...process.env, UI_CAPTURE_SIZE: co, UI_CAPTURE_SCHEME: sac }, log: ghi, err: ghi,
    run: (args: string[]) => execFileSync("playwright-cli", [`-s=bt34-${process.pid}`, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }),
    ensureAccount: () => {}, readCred: () => tk,
    tierANames: (dir: string) => { const f = path.join(dir, "names.json"); execFileSync(process.execPath, ["scripts/ui-standards/tier-a-names.mjs", "--out", f], { cwd: REPO, stdio: "ignore" }); return JSON.parse(readFileSync(f, "utf8")) } })
  if (ma !== 0) hong++
  console.log(`${ma === 0 ? "ĐẠT  " : "HỎNG "} ${ten}: mã ${ma} · ${loi.filter((l) => l.startsWith("bề rộng")).join("") || loi.at(-1)}`)
}
if (dauTep() !== tepTruoc) { hong++; console.log("HỎNG  tệp tài khoản chung ở .claude/ bị đổi trong lượt") } else console.log("ĐẠT   tệp tài khoản chung ở .claude/ không bị chạm")
writeFileSync(path.join(ra, "url.txt"), Object.values(TRANG).join("\n") + "\n")
if (dung) { console.log(`bản chạy sẵn sàng: ${Object.values(TRANG).join(" · ")}`); while (!existsSync(dung)) await new Promise((r) => setTimeout(r, 2000)) }
tat()
process.exit(hong ? 1 : 0)
