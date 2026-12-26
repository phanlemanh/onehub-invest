// chan-mang.mjs — nạp trước mọi tiến trình node của hộp thử (NODE_OPTIONS=--import). Kết nối ra ngoài 127.0.0.1 không bao giờ rời máy:
// nó bị từ chối và ghi vào sổ như một lời gọi, nên một lối thu lọt cổng quyền vẫn không chạm nhà cung cấp thật.
import { appendFileSync } from "node:fs";
import net from "node:net";

const goc = net.Socket.prototype.connect;
const TRONG = new Set([undefined, null, "", "localhost", "127.0.0.1", "::1"]);
net.Socket.prototype.connect = function (...args) {
  const dau = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = dau && typeof dau === "object" ? (dau.path ? null : dau.host) : typeof args[1] === "string" ? args[1] : null;
  if (TRONG.has(host)) return goc.apply(this, args);
  if (process.env.BT12_SO) appendFileSync(process.env.BT12_SO, `${JSON.stringify({ nguon: "NGOAI" })}\n`);
  process.nextTick(() => this.destroy(Object.assign(new Error("bàn thử chặn mạng ngoài"), { code: "ECONNREFUSED" })));
  return this;
};
