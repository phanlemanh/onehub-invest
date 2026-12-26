// ban-chay.mts — chạy app của worktree này ở một cổng riêng trên DB của DATABASE_URL, đăng nhập bằng tài khoản ops thử. Dùng cho E9 và E10.
// Buộc Turbopack (Tailwind chỉ khai ở đó), nên app/node_modules phải là thư mục thật, không phải liên kết ra checkout chính.
import { execFileSync, spawn } from "node:child_process"
import { createWriteStream, lstatSync, readFileSync } from "node:fs"
import path from "node:path"

import { loginState } from "../../../scripts/ui-capture-login.mjs"

export const REPO = process.cwd()
export const CHINH = path.dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim())
export class ChuaDu extends Error {}

export async function banChay(cong: number, nhatKy: string) {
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
  execFileSync(process.execPath, ["scripts/dev-ops-account.mjs"], { cwd: REPO, stdio: "ignore" })
  const { email, password } = JSON.parse(readFileSync(path.join(REPO, ".claude/ops-test-account.json"), "utf8"))
  const { cookies: [c] } = await loginState({ base: goc, email, password })
  const lay = async (duong: string) => {
    const r = await fetch(goc + duong, { headers: { cookie: `${c.name}=${c.value}` }, redirect: "manual" })
    if (r.status !== 200) throw new Error(`${duong} trả ${r.status}`)
    return r.text()
  }
  return { goc, lay, tat }
}
