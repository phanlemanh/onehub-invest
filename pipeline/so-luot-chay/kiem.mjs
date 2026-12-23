// kiem.mjs — so sổ lượt chạy với log, dòng theo dòng (BT5 so-luot-chay-s06). CỐ Ý không nhập doc.mjs: bộ đọc bỏ sót dòng nào
// thì phép đếm riêng ở đây phải gọi ra. Dòng còn trong sổ mà log đã cắt không phải lỗi.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const khoaTrong = async (client, bang, job) =>
  new Set((await client.query(`SELECT line_hash || '#' || repeat_no AS k FROM ${bang} WHERE job = $1`, [job])).rows.map((r) => r.k));

/** `ma`: 0 khi mọi dòng ghim của log nằm trong sổ hay trong bảng dòng lỗi; 1 khi thiếu, hoặc log không có dòng nào để so. */
export async function kiem(client, { job }, { log }) {
  // latin1 giữ nguyên từng byte, nên dòng cụt giữa một chữ có dấu vẫn băm ra đúng khoá trong sổ.
  const dong = readFileSync(log, "latin1").split("\n").slice(0, -1);
  const soLan = new Map();
  const ghim = [];
  dong.forEach((chu, i) => {
    if (!chu.includes(`JOB STEP [${job}]`)) return;
    const byte = Buffer.from(chu, "latin1");
    const bam = createHash("sha256").update(byte).digest("hex");
    soLan.set(bam, (soLan.get(bam) ?? 0) + 1);
    ghim.push({ khoa: `${bam}#${soLan.get(bam)}`, ten: `thiếu dòng ${i + 1}: ${byte.toString("utf8").slice(0, 120)}` });
  });
  const so = await khoaTrong(client, "job_step_runs", job);
  const loi = await khoaTrong(client, "job_step_rejects", job);
  const trongSo = ghim.filter((g) => so.has(g.khoa)).length;
  const thieu = ghim.filter((g) => !so.has(g.khoa) && !loi.has(g.khoa)).map((g) => g.ten);
  return {
    trongLog: ghim.length, trongSo, khongDocDuoc: ghim.length - trongSo - thieu.length, thieu,
    ma: ghim.length === 0 || thieu.length > 0 ? 1 : 0,
  };
}

/** Phần trăm làm tròn XUỐNG một chữ số lẻ: chỉ đủ mọi dòng mới in 100%. */
export function phanTram(co, tong) {
  return co === tong ? "100%" : `${(Math.floor((co * 1000) / tong) / 10).toFixed(1).replace(".", ",")}%`;
}
