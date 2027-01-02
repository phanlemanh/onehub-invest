// do-trang.mts [tệp dòng] [giờ chép] — mở trang «Dòng chảy dữ liệu» thật rồi so bảng số của khối vòng phút với dòng trong DB.
//   có tệp dòng (E10): cụm dùng một lần; nạp các ngày đã chốt lúc chép, tự tạo tài khoản thử trong cụm ấy.
//   không tham số (sau-ap): Ops máy thu, dưới khoá s4; chỉ đọc, tài khoản ops thử lấy từ tệp có sẵn, thêm đúng một phiên đăng nhập.
// Thoát 0 đạt · 1 hỏng · 2 chưa đo được. Chỉ in số đếm và số phút theo ngày.
import { mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

import { doiChieu, type Dong } from "../../../app/tests/fixtures/vong-phut-doi-chieu"
import { DEFAULT_EMAIL, ensureAccount } from "../../../scripts/dev-ops-account.mjs"
import { daChot } from "../../../scripts/vong-phut/dong.mjs"
import { ChuaDu, REPO, bamUsers, banChay, docTaiKhoan } from "../../bieu-do-chuan-dau-ra-theo-ngay/rang/ban-chay.mts"

const [tepDong, gioChep] = process.argv.slice(2)
const E10 = tepDong !== undefined
/** Bảng đo 30/12 của bản thiết kế, cắt ở hết ngày kế tiếp: n, một nửa, 90%. Chỉ so khi cùng bản chép. */
const BANG_3012: Record<string, [number, number, number]> = { "2026-12-13": [61, 35, 48], "2026-12-20": [136, 1080, 1756], "2026-12-23": [204, 47, 139] }
const CHEP_3012 = "2026-12-30T06:14:14.792Z"
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
if (E10) {
  const u = new URL(process.env.DATABASE_URL)
  if (!process.env.DB_THU_CONTAINER || !["127.0.0.1", "localhost"].includes(u.hostname) || !u.port || u.port === "5433") throw new Error("do-trang: E10 chỉ nạp vào cụm dùng một lần, gọi qua chay.sh E10")
}
let hong = 0
const xet = (ten: string, dat: boolean, so: string) => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}: ${so}`) }
const nk = path.join(REPO, ".acceptance-runs/bieu-do-vong-phut")
mkdirSync(nk, { recursive: true })
const pg = createRequire(path.join(REPO, "app/package.json"))("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ...(E10 ? {} : { options: "-c default_transaction_read_only=on -c statement_timeout=30000" }) })
const doc = async (): Promise<Dong[]> => (await c.query("SELECT entity, detail FROM dq_check_results WHERE check_name = 's03-vong-phut' ORDER BY checked_at, id")).rows
await c.connect()
try {
  const nguoi = E10 ? "" : await bamUsers(c)
  const tk = E10 ? await ensureAccount(c, { email: DEFAULT_EMAIL }) : await docTaiKhoan(c)
  if (!E10 && !(await doc()).length) throw new ChuaDu("0 ngày: chưa có dòng nào, lệnh dựng lại chưa chạy")
  const { lay, tat } = await banChay(E10 ? 3470 : 3468, path.join(nk, `${E10 ? "e10" : "sau-ap"}-may-chu.log`), tk)
  try {
    if (E10) {
      const trong = doiChieu(await lay("/ops/data-flow"), await doc())
      xet("chiều đỏ: DB không có dòng thì đếm ra 0 ngày, dưới 14", trong.ngayCoDiem === 0, `${trong.ngayCoDiem} ngày`)
      const dong = readFileSync(tepDong, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((d) => daChot(d.ngay, Date.parse(gioChep)))
      for (const d of dong) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, 's03-vong-phut', $2, 'pass', $3)", [d.do_luc, d.ngay, JSON.stringify(d)])
      const s = (x: number | null) => (x === null ? "—" : String(Math.round(x)))
      console.log(`${dong.length} ngày đã chốt lúc chép: ngày, lên kịp, một nửa, 90%, lên muộn hay còn chờ`)
      for (const d of dong) console.log(`       ${d.ngay}  ${d.chu.n}  ${s(d.chu.p50)}  ${s(d.chu.p90)}  ${d.chu.muon + d.chu.cho}${d.thieu_bai ? "  thiếu bài" : ""}`)
      if (gioChep === CHEP_3012) {
        // Bảng 30/12 tròn thẳng về phút, dòng lưu tròn về một số lẻ trước (47,46 thành 47,5): hai số khớp khi cách nhau không quá nửa phút cộng nửa số lẻ.
        const lechBang = (them: number) => Object.entries(BANG_3012).filter(([ngay, [n, p50, p90]]) => { const x = dong.find((d) => d.ngay === ngay)?.chu; return !x || x.n !== n || Math.abs(x.p50 - p50 - them) > 0.551 || Math.abs(x.p90 - p90 - them) > 0.551 }).map(([d]) => d)
        const lech = lechBang(0)
        xet("khớp bảng đo 30/12", lech.length === 0, `${Object.keys(BANG_3012).length} ngày, lệch ${lech.length}${lech.length ? `: ${lech.join(", ")}` : ""}`)
        xet("chiều đỏ: bảng dời hai phút thì mọi ngày đều lệch", lechBang(2).length === Object.keys(BANG_3012).length, `lệch ${lechBang(2).length}`)
      } else console.log("       bản chép khác bản đo 30/12: bỏ phép so bảng")
    }
    const dong = await doc(), html = await lay("/ops/data-flow"), r = doiChieu(html, dong)
    xet("số ngày có điểm chữ hiện, ít nhất 14", r.ngayCoDiem >= 14, `${r.ngayCoDiem} ngày`)
    xet("mọi số trên trang bằng dòng đã lưu", r.diem > 0 && r.lech.length === 0, `${r.diem} số, lệch ${r.lech.length}`)
    for (const l of r.lech.slice(0, 20)) console.log(`       ${l}`)
    if (!E10) {
      const homQua = new Date(Date.now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10), ngay = new Set(dong.map((d) => d.entity))
      xet("bước hằng ngày đã đo tới hôm qua (chạy lại hôm sau thì số ngày tăng một)", ngay.has(homQua), `${ngay.size} ngày, mới nhất ${[...ngay].sort().at(-1)}`)
    }
    const mau = new RegExp(`(<tr data-ngay="${dong.at(-1)!.entity}"><th scope="row">[^<]*</th><td>[^<]*</td><td>)([^<]*)(</td>)`) // hàng của một ngày có dòng
    const sua = html.replace(mau, (_m, a, _so, b) => `${a}123456${b}`)
    xet("chiều đỏ: cấy một số lệch vào trang", sua !== html && doiChieu(sua, dong).lech.length === 1, `lệch ${doiChieu(sua, dong).lech.length}`)
  } finally { tat() }
  if (!E10) xet("bảng users không đổi", nguoi === (await bamUsers(c)), `${nguoi.split(" ")[0]} người dùng`)
} catch (e) {
  if (e instanceof ChuaDu) { console.log(`CHƯA ĐO ĐƯỢC: ${e.message}`); process.exitCode = 2 } else { hong++; console.log(`HỎNG  ${(e as Error).message}`) }
} finally { await c.end() }
if (hong) process.exitCode = 1
process.exit()
