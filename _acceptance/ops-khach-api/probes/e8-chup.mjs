// Bộ chụp E8 PB16 (ops-khach-api) — chạy TRONG cụm db-thu dùng một lần (DATABASE_URL của cụm), next dev :3460 đã bật.
// Dữ liệu khách là dữ liệu giả. Không in mật khẩu. Che email đăng nhập và khoá vừa cấp trước mỗi ảnh.
import { execFileSync } from "node:child_process"
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"

const [W, O] = process.argv.slice(2)
const URL_DB = process.env.DATABASE_URL ?? ""
if (!URL_DB || /:5433\//.test(URL_DB)) { console.error("DATABASE_URL sai — dừng"); process.exit(9) }
const { loginState } = await import(path.join(W, "scripts/ui-capture-login.mjs"))
const pg = createRequire(path.join(W, "app/package.json"))("pg")
const db = new pg.Client({ connectionString: URL_DB }); await db.connect()
const cred = JSON.parse(readFileSync(path.join(W, ".claude/ops-test-account.json"), "utf8"))
const BASE = "http://localhost:3460", TRANG = `${BASE}/ops/api-clients`, S = "pb16e8"
const ANH = path.join(O, "anh"); mkdirSync(ANH, { recursive: true })
const pw = (...a) => execFileSync("playwright-cli", [`-s=${S}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
const ngu = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = (fn) => pw("eval", fn)
const so = []
const ghi = (s) => { console.log(`[e8] ${new Date().toISOString()} ${s}`) }
const CHE = `() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0;
  while (w.nextNode()) { const t = w.currentNode; if (/[^\\s@]+@local\\.test/.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace(/[^\\s@]+@local\\.test/g, "•••@•••"); n++ } }
  for (const el of document.querySelectorAll("[data-khoa-moi]")) { el.textContent = "ohk_" + "•".repeat(20) + " (che trong ảnh chứng)"; n++ }
  return n }`
async function chup(ten, moTa) {
  const n = ev(CHE); await ngu(300)
  const f = path.join(ANH, `E8-${ten}.png`)
  pw("screenshot", "--filename", f)
  so.push({ anh: `E8-${ten}.png`, mo_ta: moTa, luc: new Date().toISOString() }); ghi(`chụp ${ten} (che: ${(n.match(/\d+/) ?? ["?"])[0]})`)
}
const bam = (chu, pham = "button") => ev(`() => { const b = [...document.querySelectorAll(${JSON.stringify(pham)})].filter(x => x.offsetParent !== null && x.textContent.trim() === ${JSON.stringify(chu)}); if (!b.length) return "khong-thay"; b[b.length - 1].click(); return "bam" }`)
const dien = (sel, v) => ev(`() => { const el = document.querySelector(${JSON.stringify(sel)}); const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; s.call(el, ${JSON.stringify(v)}); el.dispatchEvent(new Event("input", { bubbles: true })); return "ok" }`)
const toi = async (url, cho = 4000) => { pw("goto", url); await ngu(cho) }
const vai = (v) => db.query("UPDATE users SET role = $2 WHERE email = $1", [cred.email, v])
async function dangNhap() {
  const st = await loginState({ base: BASE, email: cred.email, password: cred.password })
  const d = mkdtempSync(path.join(tmpdir(), "e8-")); chmodSync(d, 0o700); const f = path.join(d, "s.json")
  writeFileSync(f, JSON.stringify(st), { mode: 0o600 }); try { pw("state-load", f) } finally { rmSync(d, { recursive: true, force: true }) }
}
let ma = 0
try {
  await vai("owner")
  pw("open"); pw("resize", "1440", "900"); await dangNhap()
  await toi(TRANG, 15000); await toi(TRANG, 5000)   // lượt đầu next dev biên dịch
  await chup("01-rong-owner-1440", "owner, chưa có khách: lời «Chưa có khách API nào» + nút «Thêm khách»")
  ghi(bam("Thêm khách")); await ngu(1000)
  dien("#ac-org", "Công ty Mẫu A (dữ liệu giả)"); dien("#ac-ten", "Người Thử"); dien("#ac-email", "lienhe@vi-du.test"); await ngu(500)
  await chup("02-dialog-them-khach-1440", "Dialog «Thêm khách» đã điền (dữ liệu giả)")
  await db.query("ALTER TABLE ops_audit RENAME TO ops_audit_e8")
  ghi(bam("Tạo và cấp khoá")); await ngu(2500)
  await chup("03-loi-ghi-1440", "lỗi ghi (bảng audit tạm đổi tên trên cụm): hộp vẫn mở, chữ đã nhập giữ nguyên, toast lỗi")
  await db.query("ALTER TABLE ops_audit_e8 RENAME TO ops_audit")
  ghi(bam("Tạo và cấp khoá")); await ngu(3000)
  await chup("04-dialog-khoa-moi-1440", "Dialog khoá mới: khoá (che trong ảnh), nút «Chép khoá», câu «Khoá chỉ hiện lần này»")
  ghi(bam("Đã chép, đóng")); await ngu(1000)
  ev(`async () => { const r = await fetch("/api/v1/ops/api-clients", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create", orgName: "Đối tác Mẫu B (dữ liệu giả)", kind: "partner", contactName: "", contactEmail: "" }) }); return r.status }`)
  await db.query(`INSERT INTO api_usage_daily (key_id, day, calls, contact_listings)
    SELECT k.id, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 1234, 56 FROM api_keys k JOIN api_clients c ON c.id = k.client_id WHERE c.org_name LIKE 'Công ty Mẫu A%'`)
  await toi(TRANG, 5000)
  await chup("05-co-khach-1440", "owner, có hai khách: ô đếm, bảng, badge trạng thái, lượt hôm nay")
  ghi(bam("Chi tiết")); await ngu(1500)
  await chup("06-sheet-owner-1440", "Sheet chi tiết (owner): thoả thuận, khoá, nút cấp, xoay, thu hồi, sửa thoả thuận, tắt khách")
  ghi(bam("Thu hồi")); await ngu(1000)
  await chup("07-alert-thu-hoi-1440", "AlertDialog «Thu hồi khoá?»")
  ghi(bam("Huỷ")); await ngu(800); pw("press", "Escape"); await ngu(800)
  pw("resize", "390", "844"); await toi(TRANG, 5000)
  await chup("08-co-khach-390", "khổ 390, owner, có khách")
  ghi(bam("Chi tiết")); await ngu(1500)
  await chup("09-sheet-owner-390", "khổ 390, Sheet chi tiết")
  pw("press", "Escape"); await ngu(800)
  ghi(bam("Thêm khách")); await ngu(1000)
  await chup("10-dialog-them-khach-390", "khổ 390, Dialog «Thêm khách» (form trắng khi mở lại)")
  ghi(bam("Huỷ")); await ngu(800)
  pw("resize", "1440", "900")
  await db.query("ALTER TABLE api_clients RENAME COLUMN contact_name TO contact_name_e8")
  await toi(TRANG, 5000)
  await chup("11-loi-doc-1440", "lỗi đọc (một cột tạm đổi tên trên cụm): Alert + «Thử lại»")
  await db.query("ALTER TABLE api_clients RENAME COLUMN contact_name_e8 TO contact_name")
  await db.query("ALTER TABLE api_usage_daily RENAME TO api_usage_daily_e8")
  await toi(TRANG, 5000)
  await chup("12-kho-chua-dung-1440", "kho chưa dựng (một bảng của 141 tạm đổi tên trên cụm): thông báo, không nút ghi")
  await db.query("ALTER TABLE api_usage_daily_e8 RENAME TO api_usage_daily")
  const khoa = new pg.Client({ connectionString: URL_DB }); await khoa.connect()
  await khoa.query("BEGIN"); await khoa.query("LOCK TABLE api_clients IN ACCESS EXCLUSIVE MODE")
  ev(`() => { setTimeout(() => { location.href = ${JSON.stringify(TRANG)} }, 50); return 1 }`); await ngu(3500)
  await chup("13-dang-tai-1440", "đang tải (bảng khách tạm bị khoá trên cụm): Skeleton theo bố cục")
  await khoa.query("COMMIT"); await khoa.end(); await ngu(3000)
  await vai("admin"); await toi(TRANG, 5000)
  await chup("14-admin-1440", "đăng nhập admin: không nút «Thêm khách»")
  ghi(bam("Chi tiết")); await ngu(1500)
  await chup("15-sheet-admin-1440", "Sheet chi tiết (admin): có «Thu hồi», «Tắt khách»; không cấp, xoay, sửa thoả thuận")
  pw("resize", "390", "844"); await toi(TRANG, 5000)
  await chup("16-admin-390", "khổ 390, admin")
} catch (e) {
  ma = 1; console.error(`[e8] LỖI: ${String(e?.message ?? e).replace(/password\S*/gi, "***").slice(0, 600)}`)
} finally {
  try { pw("close") } catch {}
  for (const q of ["ALTER TABLE IF EXISTS ops_audit_e8 RENAME TO ops_audit", "ALTER TABLE IF EXISTS api_usage_daily_e8 RENAME TO api_usage_daily"]) await db.query(q).catch(() => {})
  await db.end()
  writeFileSync(path.join(O, "anh.json"), JSON.stringify(so, null, 1) + "\n")
}
process.exit(ma)
