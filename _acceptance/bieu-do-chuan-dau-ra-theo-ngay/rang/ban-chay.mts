// ban-chay.mts — chạy app của worktree này ở một cổng riêng trên DB của DATABASE_URL, đăng nhập bằng tài khoản ops thử do bên gọi đưa. Dùng cho E9 và E10.
// KHÔNG gọi scripts/dev-ops-account.mjs hay scripts/ui-capture.sh: hai lệnh ấy đặt lại mật khẩu tài khoản thử của DB đang trỏ và ghi đè tệp chung
// .claude/ops-test-account.json (29/12: lượt E10 đầu đã xoay mật khẩu trên DB máy thu). E9 tự tạo tài khoản trong DB dùng một lần; E10 chỉ đọc tệp có sẵn.
// Buộc Turbopack (Tailwind chỉ khai ở đó), nên app/node_modules phải là thư mục thật, không phải liên kết ra checkout chính.
import { execFileSync, spawn } from "node:child_process"
import { createWriteStream, lstatSync, readFileSync } from "node:fs"
import path from "node:path"

import { DEFAULT_EMAIL, verifyPassword } from "../../../scripts/dev-ops-account.mjs"
import { loginState } from "../../../scripts/ui-capture-login.mjs"

export const REPO = process.cwd()
export const CHINH = path.dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim())
export class ChuaDu extends Error {}
export type TaiKhoan = { email: string; password: string }
export const TEP_TAI_KHOAN = path.join(REPO, ".claude/ops-test-account.json")

/** Tài khoản thử đã có sẵn: đọc tệp rồi so với DB. Chỉ đọc; thiếu hay không khớp thì ném ChuaDu, không bao giờ đặt lại mật khẩu. */
export async function docTaiKhoan(c: { query: (q: string, p: unknown[]) => Promise<{ rows: { password_hash: string }[] }> }, tep = TEP_TAI_KHOAN): Promise<TaiKhoan> {
  let tk: TaiKhoan | null = null
  try { tk = JSON.parse(readFileSync(tep, "utf8")) } catch { /* báo ở dưới */ }
  if (tk?.email !== DEFAULT_EMAIL || !tk.password) throw new ChuaDu("chưa có tệp tài khoản ops thử ở worktree này; phép đo không tự tạo hay xoay")
  const { rows: [u] } = await c.query("SELECT password_hash FROM users WHERE email = $1", [tk.email])
  if (!u || !verifyPassword(tk.password, u.password_hash)) throw new ChuaDu("tệp tài khoản ops thử không khớp DB; phép đo không tự xoay")
  return { email: tk.email, password: tk.password }
}

/** Dấu vân tay cả bảng users: E10 so trước và sau; E9 chứng rằng một lần xoay mật khẩu làm dấu đổi. */
export async function bamUsers(c: { query: (q: string) => Promise<{ rows: { n: number; h: string }[] }> }) {
  const { rows: [r] } = await c.query("SELECT count(*)::int n, md5(coalesce(string_agg(u::text, '|' ORDER BY id), '')) h FROM users u")
  return `${r.n} ${r.h}`
}

export async function banChay(cong: number, nhatKy: string, { email, password }: TaiKhoan) {
  const goc = `http://localhost:${cong}`, app = path.join(REPO, "app")
  if (!process.env.DATABASE_URL) throw new ChuaDu("thiếu DATABASE_URL")
  if (!lstatSync(path.join(app, "node_modules")).isDirectory()) throw new ChuaDu("app/node_modules phải là thư mục thật: cp -Rc từ checkout chính")
  if (await fetch(goc).then(() => true, () => false)) throw new ChuaDu(`cổng ${cong} đang bận`)
  const mc = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(cong)], { cwd: app, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, SNAPSHOTS_DIR: path.join(CHINH, "collector/snapshots") } })
  const ra = createWriteStream(nhatKy)
  mc.stdout.pipe(ra); mc.stderr.pipe(ra)
  const tat = () => { try { process.kill(-mc.pid!, "SIGTERM") } catch { /* đã dừng */ } }
  process.once("exit", tat)
  for (const s of ["SIGINT", "SIGTERM"] as const) process.once(s, () => process.exit(1))
  let len = false
  for (let i = 0; i < 90 && !(len = await fetch(`${goc}/login`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 1000))
  if (!len) throw new Error(`app không lên sau 90 giây, xem ${nhatKy}`)
  const { cookies: [c] } = await loginState({ base: goc, email, password })
  const lay = async (duong: string) => {
    const r = await fetch(goc + duong, { headers: { cookie: `${c.name}=${c.value}` }, redirect: "manual" })
    if (r.status !== 200) throw new Error(`${duong} trả ${r.status}`)
    return r.text()
  }
  return { goc, lay, tat }
}
