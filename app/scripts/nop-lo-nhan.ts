// nop-lo-nhan.ts: nộp một lô nhãn máy vào lớp chờ bằng khoá riêng của trợ lý (NB2 xuat-xu-nhan-lop-cho, NB6 danh-tinh-rieng-tro-ly-gan-nhan). Chạy ở máy thu,
// không cần app đang mở: lệnh gọi chính hàm của cửa nộp POST /api/v1/ops/labels/batches nên qua cùng cổng khoá và cùng dòng sổ kiểm toán. Lô thành nhãn khi
// người chấp thuận qua POST /api/v1/ops/labels/batches/<mã lô>. Chỉ nhận ô đã ký nấc 2 (src/lib/autonomy-levels.ts, hôm nay rỗng nên mọi lô bị từ chối).
//   cd app && node --import tsx scripts/nop-lo-nhan.ts --tep <lô.json> [--khoa <tệp khoá>]     mặc định ~/.oneinvest/tro-ly-gan-nhan.token
// Tệp lô: { batch_id, lat, model, prompt_version, autonomy_level: 2, items: [{ item_id, values: { <ô>: { value | not_stated, basis? } }, reason? }] }
// Thoát 0 đã nộp hoặc đã có y hệt · 1 bị từ chối, không ghi dòng nào · 2 gọi sai hoặc thiếu khoá. Không bao giờ in khoá.
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import { parseArgs } from "node:util"

import { POST } from "../src/app/api/v1/ops/labels/batches/route"
import { pool } from "../src/lib/db"

/** Đọc tệp lô và tệp khoá. Lời báo không trích nội dung tệp nào: gọi nhầm tệp khoá vào --tep thì khoá cũng không lên màn. */
function docVao(): { lo: Record<string, unknown>; khoa: string } {
  const { tep, khoa: tepKhoa = path.join(homedir(), ".oneinvest", "tro-ly-gan-nhan.token") } = parseArgs({ options: { tep: { type: "string" }, khoa: { type: "string" } } }).values
  if (!tep) throw new Error("thiếu --tep")
  const chu = readFileSync(tep, "utf8")
  let lo: unknown
  try { lo = JSON.parse(chu) } catch { throw new Error(`tệp lô không phải JSON: ${tep}`) }
  if (typeof lo !== "object" || lo === null || Array.isArray(lo)) throw new Error("tệp không phải một lô")
  let khoa: string
  try { khoa = readFileSync(tepKhoa, "utf8").trim() } catch { throw new Error(`không có tệp khoá ${tepKhoa}; cấp bằng scripts/cap-token-may.mjs`) }
  if (!/^[A-Za-z0-9_-]{16,200}$/.test(khoa)) throw new Error(`tệp khoá ${tepKhoa} không chứa đúng một khoá`)
  return { lo: lo as Record<string, unknown>, khoa }
}

async function main(): Promise<number> {
  let vao: ReturnType<typeof docVao>
  try {
    vao = docVao()
  } catch (e) {
    console.error(`nop-lo-nhan: ${(e as Error).message}\ndùng: node --import tsx scripts/nop-lo-nhan.ts --tep <lô.json> [--khoa <tệp khoá>]`)
    return 2
  }
  try {
    const res = await POST(new Request("http://localhost/api/v1/ops/labels/batches", { method: "POST", headers: { authorization: `Bearer ${vao.khoa}` }, body: JSON.stringify(vao.lo) }))
    const kq = (await res.json()) as { added?: number; status?: string; errors?: string[]; error?: string }
    if (res.status !== 200) {
      const loi = kq.errors ?? [res.status === 401 ? "khoá lạ hoặc đã thu hồi" : res.status === 403 ? "khoá không có quyền nộp lô" : String(kq.error)]
      console.error(`nop-lo-nhan: từ chối cả lô (${res.status}), không ghi dòng nào\n${loi.map((x) => `  ${x}`).join("\n")}`)
      return 1
    }
    console.log(kq.added ? `nop-lo-nhan: lô ${vao.lo.batch_id} vào lớp chờ, ${kq.added} thẻ` : `nop-lo-nhan: lô ${vao.lo.batch_id} đã có y hệt, 0 dòng thêm, trạng thái ${kq.status}`)
    return 0
  } finally {
    await pool.end()
  }
}

main().then((ma) => { process.exitCode = ma }, (e) => { console.error(e); process.exitCode = 1 })
