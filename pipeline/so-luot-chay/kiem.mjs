// kiem.mjs — so sổ lượt chạy với log, dòng theo dòng (BT5 so-luot-chay-s06). CỐ Ý không nhập doc.mjs hay lich.mjs: bộ đọc bỏ sót dòng nào
// thì phép đếm riêng ở đây phải gọi ra. Dòng còn trong sổ mà log đã cắt không phải lỗi.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Lượt nạp chạy 15 phút một lần, và dòng của chính nó in ra sau khi nạp xong: dòng mới hơn mức này là chờ nạp, chưa phải thiếu.
const CHO_NAP_MS = 30 * 60 * 1000;

const bam = (b) => createHash("sha256").update(b).digest("hex");
const khoaTrong = async (client, bang, schedule, job) =>
  new Set((await client.query(`SELECT line_hash || '#' || repeat_no AS k FROM ${bang} WHERE schedule = $1 AND job = $2`, [schedule, job])).rows.map((r) => r.k));

/**
 * `ma`: 0 khi mọi dòng ghim của log nằm trong sổ, trong bảng dòng lỗi, hay còn chờ nạp; 1 khi thiếu, hoặc log không có dòng nào để so.
 * Khai báo ghi băm thì tên dòng thiếu chỉ có số dòng, vì chữ dòng mang tên nguồn.
 */
export async function kiem(client, { schedule, job, steps = [] }, { log, bayGio = Date.now() }) {
  // latin1 giữ nguyên từng byte, nên dòng cụt giữa một chữ có dấu vẫn băm ra đúng khoá trong sổ.
  const dong = readFileSync(log, "latin1").split("\n").slice(0, -1);
  const che = [job, ...steps].some((x) => x.startsWith("sha256:"));
  const khop = new Map();
  let tenThat = job;
  const laCuaJob = (chuTen) => {
    if (!khop.has(chuTen)) {
      const ten = Buffer.from(chuTen, "latin1").toString("utf8");
      khop.set(chuTen, ten === job || `sha256:${bam(ten)}` === job);
      if (khop.get(chuTen)) tenThat = ten;
    }
    return khop.get(chuTen);
  };
  const soLan = new Map();
  const ghim = [];
  dong.forEach((chu, i) => {
    if (!chu.includes("JOB STEP [") || ![...chu.matchAll(/JOB STEP \[([^\]]*)\]/g)].some((m) => laCuaJob(m[1]))) return;
    const byte = Buffer.from(chu, "latin1");
    const khoa = bam(byte);
    soLan.set(khoa, (soLan.get(khoa) ?? 0) + 1);
    const luc = Date.parse(/ luc (\S+)$/.exec(chu)?.[1] ?? "");
    ghim.push({
      khoa: `${khoa}#${soLan.get(khoa)}`, moi: bayGio - luc < CHO_NAP_MS,
      ten: `thiếu dòng ${i + 1}${che ? "" : `: ${byte.toString("utf8").slice(0, 120)}`}`,
    });
  });
  const so = await khoaTrong(client, "job_step_runs", schedule, tenThat);
  const loi = await khoaTrong(client, "job_step_rejects", schedule, tenThat);
  const trongSo = ghim.filter((g) => so.has(g.khoa)).length;
  const chua = ghim.filter((g) => !so.has(g.khoa) && !loi.has(g.khoa));
  const thieu = chua.filter((g) => !g.moi).map((g) => g.ten);
  const [dem] = (await client.query(`SELECT count(*) FILTER (WHERE started_at >= now() - interval '7 days')::int AS bay_ngay,
    count(*) FILTER (WHERE started_at IS NULL)::int AS khong_gio FROM job_runs WHERE schedule = $1 AND job = $2`, [schedule, tenThat])).rows;
  return {
    trongLog: ghim.length, trongSo, khongDocDuoc: ghim.length - trongSo - chua.length, choNap: chua.length - thieu.length, thieu,
    luot7Ngay: dem.bay_ngay, khongRoNgay: dem.khong_gio, ma: ghim.length === 0 || thieu.length > 0 ? 1 : 0,
  };
}

/** Phần trăm làm tròn XUỐNG một chữ số lẻ: chỉ đủ mọi dòng mới in 100%. */
export function phanTram(co, tong) {
  return co === tong ? "100%" : `${(Math.floor((co * 1000) / tong) / 10).toFixed(1).replace(".", ",")}%`;
}
