// may-thu-luot.mjs <tệp sync-cloud.mjs> <JSON: may, cloud, swap, kieu> — HT85 E7: MỘT lượt runMain trong một tiến trình riêng, để đỉnh bộ nhớ
// là của đúng lượt ấy. Mọi địa chỉ DB nhận từ đối số; không đọc môi trường, không gọi mạng ngoài 127.0.0.1. Dòng cuối là JSON số đo.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const [tep, chu] = process.argv.slice(2);
const V = JSON.parse(chu);
for (const u of [V.may, V.cloud]) if (new URL(u).hostname !== "127.0.0.1") throw new Error("chỉ nhận DB ở 127.0.0.1");
globalThis.fetch = async () => { throw new Error("phép đo không được gọi mạng"); };
const pg = createRequire(tep)("pg");
const SC = await import(pathToFileURL(tep).href);
const exec = async (sql) => {
  const c = new pg.Client({ connectionString: V.cloud });
  await c.connect();
  try {
    const r = await c.query(sql);
    return Array.isArray(r) ? ([...r].reverse().find((x) => x.rows?.length)?.rows ?? []) : r.rows;
  } finally {
    await c.end();
  }
};
const local = new pg.Client({ connectionString: V.may, types: SC.localTypes });
await local.connect();
let kq = null;
const log = [];
const t0 = Date.now();
const ma = await SC.runMain({ local, exec, swapConn: SC.swapPgConn(V.swap, { ssl: false }), out: (s) => log.push(s), err: (s) => log.push(s), onKetQua: (r) => (kq = r),
  env: { CLOUD_SYNC_KIEU: V.kieu, CLOUD_SYNC_TRAN_GIAY: "240", CLOUD_SYNC_TRON_GIO: "03" }, now: () => new Date(V.gio) });
await local.end();
const cong = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
// maxRSS tính bằng KB trên mọi hệ điều hành (tài liệu process.resourceUsage của Node).
console.log(JSON.stringify({ ma, giay: (Date.now() - t0) / 1000, rssMB: Math.round(process.resourceUsage().maxRSS / 1024), kieu: kq?.kieu, timings: kq?.timings, counts: kq?.counts,
  gui: cong(kq?.soGui), xoa: cong(kq?.soXoa), soGui: kq?.soGui, dau: log.filter((l) => /kiểu|SYNC FAIL|CHẶN|bỏ qua/.test(l)).map((l) => l.slice(0, 260)) }));
