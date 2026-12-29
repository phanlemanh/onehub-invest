// nop-lo-nhan.ts — NB2 xuat-xu-nhan-lop-cho: nộp một lô nhãn máy vào lớp chờ. Chạy ở máy thu; lô thành nhãn khi người chấp thuận qua
// POST /api/v1/ops/labels/batches/<mã lô>. Chỉ nhận ô đã ký nấc 2 (src/lib/autonomy-levels.ts, hôm nay rỗng nên mọi lô bị từ chối).
//   cd app && node --import tsx scripts/nop-lo-nhan.ts --tep <lô.json>
// Tệp: { batch_id, lat, model, prompt_version, autonomy_level: 2, items: [{ item_id, values: { <ô>: { value | not_stated, basis? } }, reason? }] }
// Thoát 0 đã nộp hoặc đã có y hệt · 1 bị từ chối, không ghi dòng nào · 2 gọi sai.
import { readFileSync } from "node:fs"

import { pool } from "../src/lib/db"
import { nopLo, type LoVao } from "../src/lib/labels-batches"

async function main(): Promise<number> {
  const a = process.argv.slice(2)
  let lo: LoVao
  try {
    if (a.length !== 2 || a[0] !== "--tep") throw new Error("thiếu --tep")
    lo = JSON.parse(readFileSync(a[1], "utf8"))
    if (typeof lo !== "object" || lo === null) throw new Error("tệp không phải một lô")
  } catch (e) {
    console.error(`nop-lo-nhan: ${(e as Error).message}\ndùng: node --import tsx scripts/nop-lo-nhan.ts --tep <lô.json>`)
    return 2
  }
  const c = await pool.connect()
  try {
    const kq = await nopLo(c, lo)
    if (!kq.ok) {
      console.error(`nop-lo-nhan: từ chối cả lô, không ghi dòng nào\n${kq.errors.map((x) => `  ${x}`).join("\n")}`)
      return 1
    }
    console.log(kq.added ? `nop-lo-nhan: lô ${lo.batch_id} vào lớp chờ, ${kq.added} thẻ` : `nop-lo-nhan: lô ${lo.batch_id} đã có y hệt, 0 dòng thêm, trạng thái ${kq.status}`)
    return 0
  } finally {
    c.release()
    await pool.end()
  }
}

main().then((ma) => { process.exitCode = ma }, (e) => { console.error(e); process.exitCode = 1 })
