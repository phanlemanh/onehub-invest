// may-chu-ten-im.mjs — nạp trước bằng --import: giả máy chủ tên miền không bao giờ trả lời. Tên nào phải hỏi máy chủ (không phải IP, không phải
// localhost, mọi nhãn ≤ 63 ký tự) thì chờ mãi; tên còn lại đi qua getaddrinfo thật của máy.
import dns from "node:dns";
import { isIP } from "node:net";
const that = dns.lookup;
dns.lookup = (ten, ...r) => {
  const phaiHoi = !isIP(ten) && ten !== "localhost" && ten.split(".").every((n) => n.length <= 63);
  if (phaiHoi) { process.stderr.write(`may-chu-ten-im: giữ ${ten}\n`); return; }
  return that(ten, ...r);
};
