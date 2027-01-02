// thu-vien.mjs — HT134: pool.end() của pg-pool xong TRƯỚC khi ổ nối đóng; client.end() thì chờ. Máy chủ giả nói giao thức Postgres
// trên cổng ngẫu nhiên, không DB, không Docker. Máy chủ xử lời đóng (X) trễ TRE ms, như phiên Postgres còn bận; «xoá» = gửi FATAL 57P01
// cho mọi phiên còn mở, như DROP … WITH (FORCE). Thoát 0 khi ba nhánh ra đúng như ghi ở mỗi dòng.
// node thu-vien.mjs [<thư mục có node_modules/pg>]   (vắng: pipeline của cây này)
import net from "node:net";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const GOI = resolve(process.argv[2] ?? resolve(import.meta.dirname, "../../../pipeline"));
const pg = createRequire(`${GOI}/package.json`)("pg");
const TRE = 200;
const tin = (loai, than = Buffer.alloc(0)) => { const b = Buffer.alloc(5); b.write(loai, 0); b.writeInt32BE(than.length + 4, 1); return Buffer.concat([b, than]); };
const SAN = tin("Z", Buffer.from("I"));
const FATAL = tin("E", Buffer.from("SFATAL\0VFATAL\0C57P01\0Mterminating connection due to administrator command\0\0"));
const phien = new Set();
const may = net.createServer((s) => {
  let dem = Buffer.alloc(0), khoi = true; phien.add(s);
  s.on("close", () => phien.delete(s)); s.on("error", () => {});
  s.on("data", (d) => {
    dem = Buffer.concat([dem, d]);
    for (;;) {
      if (khoi) { if (dem.length < 4 || dem.length < dem.readInt32BE(0)) return; dem = dem.subarray(dem.readInt32BE(0)); khoi = false; s.write(Buffer.concat([tin("R", Buffer.alloc(4)), SAN])); continue; }
      if (dem.length < 5 || dem.length < 1 + dem.readInt32BE(1)) return;
      const l = String.fromCharCode(dem[0]); dem = dem.subarray(1 + dem.readInt32BE(1));
      if (l === "Q") s.write(Buffer.concat([tin("C", Buffer.from("SELECT 0\0")), SAN]));
      if (l === "X") setTimeout(() => s.end(), TRE);
    }
  });
});
await new Promise((r) => may.listen(0, "127.0.0.1", r));
const noi = { host: "127.0.0.1", port: may.address().port, user: "x", database: "x", ssl: false };
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
let roi = []; process.on("uncaughtException", (e) => roi.push(e.code ?? e.message));
/** «Xoá DB»: cắt mọi phiên còn mở, trả số phiên bị cắt. */
const xoa = () => { const n = phien.size; for (const s of phien) s.end(FATAL); return n; };
async function nhanh(ten, mong, viec) {
  roi = []; const con = await viec(); await ngu(TRE * 2);
  const dat = mong(con, roi); console.log(`${dat ? "ĐẠT " : "HỎNG"} ${ten} — phiên còn mở lúc xoá: ${con} · lỗi rơi ngoài: ${roi.join(", ") || "không"}`); return dat;
}
const mo = async () => { const p = new pg.Pool({ ...noi, max: 3 }); await Promise.all([1, 2, 3].map(() => p.query("SELECT"))); return p; };
const kq = [
  await nhanh("pool.end() rồi xoá ngay: lỗi 57P01 rơi ra ngoài", (c, r) => c === 3 && r.length > 0 && r.every((x) => x === "57P01"), async () => { const p = await mo(); await p.end(); return xoa(); }),
  await nhanh("client.end() rồi xoá ngay: đã đóng, không lỗi", (c, r) => c === 0 && r.length === 0, async () => { const c = new pg.Client(noi); await c.connect(); await c.query("SELECT"); await c.end(); return xoa(); }),
  await nhanh("pool.end(), chờ hết phiên rồi xoá: không lỗi", (c, r) => c === 0 && r.length === 0, async () => { const p = await mo(); await p.end(); while (phien.size) await ngu(10); return xoa(); }),
];
may.close(); console.log(`pg ${createRequire(`${GOI}/package.json`)("pg/package.json").version} · ${kq.every(Boolean) ? "ĐẠT HẾT" : "HỎNG"}`); process.exit(kq.every(Boolean) ? 0 : 1);
