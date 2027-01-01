// do-that.mts — E10 (AC-10): trang thật trên DB máy thu, dưới khoá s4. So từng điểm ở bảng số của hai trang với dòng đã lưu. Không ghi vào dq_check_results;
// chỉ thêm một phiên cho tài khoản ops thử, đọc từ tệp có sẵn; tệp thiếu hay không khớp thì thoát 2, không xoay mật khẩu. Không in tên nguồn, mã tin hay số của S02. Thoát 0 đạt · 1 hỏng · 2 chưa đo được (chưa có dòng C2, thiếu điều kiện).
import { spawnSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"

import { doiChieu, type Dong } from "../../../app/tests/fixtures/so-thu-doi-chieu"
import { CHINH, ChuaDu, REPO, bamUsers, banChay, docTaiKhoan } from "./ban-chay.mts"

process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const nk = path.join(REPO, ".acceptance-runs/bieu-do-chuan-dau-ra-theo-ngay")
mkdirSync(nk, { recursive: true })
let hong = 0
const xet = (ten: string, dat: boolean, so: string) => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}: ${so}`) }
const pg = createRequire(path.join(REPO, "app/package.json"))("pg")
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on -c statement_timeout=30000" })
const demDong = async () => { const { rows: [r] } = await c.query("SELECT count(*)::int n, coalesce(max(id), 0) m FROM dq_check_results WHERE check_name IN ('scorecard:chuan-dau-ra', 'scorecard:so-thu-cu')"); return `${r.n} dòng, mã lớn nhất ${r.m}` }
await c.connect()
try {
  const nguoiTruoc = await bamUsers(c)
  const dangThu: string[] = (await c.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY code")).rows.map((r: { code: string }) => r.code)
  const thu = spawnSync(process.execPath, ["scripts/so-thu-cu.mjs", "--thu", "--goc", CHINH], { encoding: "utf8", timeout: 120e3 })
  xet("dựng số cũ, chạy thử", thu.status === 0, `mã ${thu.status} ${thu.stderr.trim()}`)
  // Dòng S02 chỉ in số ngày: số của S02 không vào hồ sơ (luật 5).
  console.log(thu.stdout.replace(/^(S02 {2}\d+ ngày).*$/m, "$1, số để trong máy"))

  const doc = async (): Promise<Dong[]> => (await c.query("SELECT entity, check_name, detail FROM dq_check_results WHERE check_name IN ('scorecard:chuan-dau-ra', 'scorecard:so-thu-cu') ORDER BY checked_at, id")).rows
  if (!(await doc()).some((d) => d.check_name === "scorecard:chuan-dau-ra")) throw new ChuaDu("chưa có dòng nào của bước đo mỗi đêm (C2)")
  const { lay, tat } = await banChay(3468, path.join(nk, "e10-may-chu.log"), await docTaiKhoan(c))
  try {
    const truoc = await demDong(), dong = await doc()
    const [a, b] = [await lay("/ops/collections"), await lay("/ops/quality")]
    xet("bảng kết quả không đổi trong lúc đọc", truoc === (await demDong()), truoc)
    const [ra, rb] = [doiChieu(a, dong, { chi: (m) => m !== "S02" }), doiChieu(b, dong, { chi: (m) => m === "S02" })]
    const co = [...ra.nguon, ...rb.nguon].sort()
    xet("số nguồn có hình", co.join() === dangThu.join(), `${co.length} trên ${dangThu.length}`)
    const lech = [...ra.lech, ...rb.lech]
    xet("từng điểm trùng dòng đã lưu", lech.length === 0 && ra.diem + rb.diem > 0, `${ra.diem + rb.diem} điểm, lệch ${lech.length}`)
    for (const l of lech.slice(0, 20)) console.log(`       ${l.startsWith("S02") ? "S02: có điểm lệch" : l}`)
    const bo = ra.nguon[0], thieu = doiChieu(a.replaceAll(`data-so-thu-nguon="${bo}"`, ""), dong, { chi: (m) => m !== "S02" })
    xet("chiều đỏ: gỡ một mã khỏi trang", thieu.lech.some((l) => l.startsWith(`${bo}:`)), `${thieu.nguon.length + rb.nguon.length} trên ${dangThu.length}, nêu ${bo}`)
  } finally { tat() }
  xet("bảng users không đổi", nguoiTruoc === (await bamUsers(c)), `${nguoiTruoc.split(" ")[0]} người dùng`)
} catch (e) {
  if (e instanceof ChuaDu) { console.log(`CHƯA ĐO ĐƯỢC: ${e.message}`); process.exitCode = 2 } else { hong++; console.log(`HỎNG  ${(e as Error).message}`) }
} finally { await c.end() }
if (hong) process.exitCode = 1
process.exit()
