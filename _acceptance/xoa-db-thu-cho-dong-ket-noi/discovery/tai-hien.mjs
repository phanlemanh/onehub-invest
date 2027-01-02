// tai-hien.mjs — HT134: tái hiện trên Postgres thật, qua đúng xoaDbThu của cây này. Chạy trên cụm dùng một lần, chỉ ở M5:
//   bash db/db-thu.sh oneinvest_suite_ht134 --chay-trong node _acceptance/xoa-db-thu-cho-dong-ket-noi/discovery/tai-hien.mjs
// Bốn nhánh, mỗi vòng một DB trống (không dựng lược đồ):
//   tu-nhien  pool năm phiên, pool.end(), xoá ngay, nối thẳng            → tỉ lệ đỏ thật của máy này
//   tre       như trên nhưng lời đóng đi qua cổng trung gian trễ 300 ms  → phải đỏ với mã cũ, hết đỏ với mã sửa
//   client    pg.Client qua cùng cổng trễ, client.end() rồi xoá           → không đỏ (chỉ pool mới hở)
//   bo-quen   một pool không ai đóng                                      → xoá vẫn xong, in số giây
// Chỉ đo và in số; thoát 0 khi đo trọn, 2 khi không chạy được. Đạt hay không do bước đọc quyết, chưa phải phép chấm.
import net from "node:net";
import { createRequire } from "node:module";
import { join } from "node:path";
const GOC = join(import.meta.dirname, "../../..");
const u = new URL(process.env.DATABASE_URL ?? "postgres://x/x");
if (!/^\/oneinvest_suite_ht134/.test(u.pathname) || u.port === "5433") { console.error("tai-hien: chỉ chạy qua db-thu.sh --chay-trong (cụm dùng một lần)"); process.exit(2); }
process.env.DBV_PG_SERVER = `postgres://${u.username}:${u.password}@${u.host}`;
const { xoaDbThu } = await import(join(GOC, "pipeline/scripts/db-thu-dbv.mjs"));
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const TRE = 300, ngu = (ms) => new Promise((r) => setTimeout(r, ms));

// Cổng trung gian: chuyển nguyên byte, riêng lời đóng (X, dài 4) và FIN của client giữ lại TRE ms.
const DONG = Buffer.from([0x58, 0, 0, 0, 4]);
const cong = net.createServer({ allowHalfOpen: true }, (a) => {
  const b = net.connect({ host: u.hostname, port: Number(u.port), allowHalfOpen: true });
  a.on("data", (d) => (d.subarray(-5).equals(DONG) ? setTimeout(() => b.write(d), TRE) : b.write(d)));
  a.on("end", () => setTimeout(() => b.end(), TRE + 5));
  b.on("data", (d) => a.write(d)); b.on("end", () => a.end());
  for (const s of [a, b]) s.on("error", () => {});
  a.on("close", () => b.destroy());
});
await new Promise((r) => cong.listen(0, "127.0.0.1", r));
const thang = (ten) => `${process.env.DBV_PG_SERVER}/${ten}`;
const quaCong = (ten) => `postgres://${u.username}:${u.password}@127.0.0.1:${cong.address().port}/${ten}`;

let roi = []; process.on("uncaughtException", (e) => roi.push(e.code ?? e.message));
const qt = new pg.Client({ connectionString: thang("postgres") }); await qt.connect();
const conPhien = async (ten) => (await qt.query("SELECT count(*)::int n FROM pg_stat_activity WHERE datname = $1", [ten])).rows[0].n;
const moPool = async (url) => { const p = new pg.Pool({ connectionString: url, max: 5 }); await Promise.all(Array.from({ length: 5 }, () => p.query("SELECT pg_sleep(0.005)"))); return p; };

async function nhanh(ten, vong, viec) {
  let vongDo = 0, tong = 0, con = 0, ms = 0; const ma = new Map();
  for (let i = 0; i < vong; i++) {
    const db = `oneinvest_dbv_ht134_${process.pid}_${i}`;
    await qt.query(`CREATE DATABASE ${db} TEMPLATE template0`);
    roi = []; const xong = await viec(db);
    con += await conPhien(db); const t = performance.now(); await xoaDbThu(db); ms = Math.max(ms, performance.now() - t);
    await ngu(ten === "tu-nhien" ? 30 : TRE + 100); await xong?.();
    if (roi.length) vongDo++; tong += roi.length; for (const m of roi) ma.set(m, (ma.get(m) ?? 0) + 1);
  }
  console.log(`${ten}: ${vongDo}/${vong} vòng có lỗi rơi ngoài · ${tong} lỗi ${JSON.stringify(Object.fromEntries(ma))} · phiên còn mở trước khi xoá ${con} · xoá lâu nhất ${ms.toFixed(0)} ms`);
}
await nhanh("tu-nhien", Number(process.env.VONG ?? 200), async (db) => { const p = await moPool(thang(db)); await p.end(); });
await nhanh("tre", 10, async (db) => { const p = await moPool(quaCong(db)); await p.end(); });
await nhanh("client", 10, async (db) => { const c = new pg.Client({ connectionString: quaCong(db) }); await c.connect(); await c.query("SELECT 1"); await c.end(); });
await nhanh("bo-quen", 2, async (db) => { const p = await moPool(thang(db)); p.on("error", () => {}); return () => p.end().catch(() => {}); });
const sot = (await qt.query("SELECT count(*)::int n FROM pg_database WHERE datname LIKE 'oneinvest_dbv_ht134_%'")).rows[0].n;
console.log(`DB thử còn sót: ${sot}`);
await qt.end(); cong.close(); setTimeout(() => process.exit(0), 200);
