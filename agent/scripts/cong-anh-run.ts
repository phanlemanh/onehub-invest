// cong-anh-run.ts — AC1: cầu nối pipeline → cổng ảnh. Đọc mỗi dòng stdin một JSON {id, model, cau_hoi, anh_webp_base64}, in mỗi dòng
// stdout một JSON {id, tra} hoặc {id, loi} (lỗi trần chung kèm lop và thong_diep). Mỗi lời gọi ghi một dòng ai_spend và một dòng ai_calls, không ghi gì
// khác. Logic ở src/agents/cong-anh.ts.
//   printf '%s\n' '<json>' | npx tsx scripts/cong-anh-run.ts
import { createInterface } from "node:readline";
import { hoiCong } from "../src/agents/cong-anh.js";
import { timLoiTran } from "../src/runtime/tran-chung.js";

const rl = createInterface({ input: process.stdin });
for await (const dong of rl) {
  if (!dong.trim()) continue;
  const { id, ...than } = JSON.parse(dong) as { id: string; model: string; cau_hoi: string; anh_webp_base64: string };
  try {
    process.stdout.write(`${JSON.stringify({ id, tra: await hoiCong(than) })}\n`);
  } catch (e) {
    const tran = timLoiTran(e); // bên gọi dừng cả lượt: ảnh kế cũng bị từ chối
    if (tran) { process.stdout.write(`${JSON.stringify({ id, loi: tran.name, lop: tran.lop, thong_diep: tran.message })}\n`); continue; }
    process.stdout.write(`${JSON.stringify({ id, loi: (e as Error).name || "loi" })}\n`);
  }
}
