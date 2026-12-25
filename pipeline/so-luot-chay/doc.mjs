// doc.mjs — tách dòng `JOB STEP [<job>] …` từ byte của log (BT5 so-luot-chay-s06). Hàm thuần: không đọc tệp, không DB.
// Dòng ghim do scripts/lib/job-step.sh in; `luc` (giờ kết thúc, UTC) có từ ZC29, dòng cũ hơn không có nên hai ô giờ để trống.
import { createHash } from "node:crypto";

const DAU_DAI = 120;
// Tệp bọc in dòng kết bằng chữ này khi bỏ một phần chuỗi bước. Dòng ấy không mang tên tác vụ nên chỉ hiểu được theo chỗ đứng.
const CHU_BO_QUA = ", bỏ trong lượt này";
// Số tối đa 9 chữ số (vừa kiểu integer) và tên bước không chứa NUL: giá trị Postgres từ chối sẽ làm hỏng giao dịch của mọi lượt nạp sau.
// eslint-disable-next-line no-control-regex
const DUOI = /^ bước ([^\s\u0000]+) mã (\d{1,9}) giây (\d{1,9}) nhanh ([01])(?: luc (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z))?$/;

/** Giờ ISO tới giây; ngày giờ không có thật (30/02, 25 giờ) → null. */
function docGio(chu) {
  const d = new Date(chu);
  return !Number.isNaN(d.getTime()) && d.toISOString() === chu.replace("Z", ".000Z") ? d : null;
}

function tachDong(chu, ghim) {
  if (!chu.startsWith(ghim)) return null;
  const m = DUOI.exec(chu.slice(ghim.length));
  if (!m) return null;
  const endedAt = m[5] ? docGio(m[5]) : null;
  if (m[5] && !endedAt) return null;
  const seconds = Number(m[3]);
  return {
    step: m[1], exitCode: Number(m[2]), seconds, fastRun: m[4] === "1",
    startedAt: endedAt && new Date(endedAt.getTime() - seconds * 1000), endedAt,
  };
}

/**
 * Mọi dòng CHỨA `JOB STEP [<job>]`: đúng khuôn → `rows`, còn lại → `rejects` (không dòng nào bị bỏ im lặng).
 * Dòng kết bằng `CHU_BO_QUA` vào `boQua` của dòng bước đứng ngay trước nó; khai báo của lịch nói chữ mở đầu nào có nghĩa (gom.mjs).
 * Tách trên byte để `offset` đúng khi log có dấu tiếng Việt. Đoạn cuối chưa có `\n` là dòng đang ghi dở, để lượt sau.
 */
export function docLog(buf, job) {
  const ghim = `JOB STEP [${job}]`;
  const rows = [];
  const rejects = [];
  const soLan = new Map();
  let offset = 0;
  let lineNo = 0;
  let truoc = null;
  for (let cuoi = buf.indexOf(0x0a); cuoi !== -1; cuoi = buf.indexOf(0x0a, offset)) {
    const dong = buf.subarray(offset, cuoi);
    lineNo += 1;
    if (dong.includes(ghim)) {
      const lineHash = createHash("sha256").update(dong).digest("hex");
      const repeatNo = (soLan.get(lineHash) ?? 0) + 1;
      soLan.set(lineHash, repeatNo);
      const chu = dong.toString("utf8");
      const vi = { offset, lineNo, lineHash, repeatNo };
      const tach = tachDong(chu, ghim);
      if (tach) rows.push({ ...tach, ...vi });
      else rejects.push({ head: chu.slice(0, DAU_DAI).replaceAll("\u0000", "\uFFFD"), ...vi });
      truoc = tach ? rows.at(-1) : null;
    } else if (truoc && dong.includes(CHU_BO_QUA)) {
      const chu = dong.toString("utf8");
      if (chu.endsWith(CHU_BO_QUA)) (truoc.boQua ??= []).push(chu);
    }
    offset = cuoi + 1;
  }
  return { rows, rejects };
}
