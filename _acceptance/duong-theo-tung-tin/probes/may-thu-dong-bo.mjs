// may-thu-dong-bo.mjs <JSON: viec, may, cloud, swap> — PL22 E5: MỘT lượt đồng bộ trong một tiến trình riêng, như lúc chạy thật: `thuong` (runMain) hay
// `rieng` (runRieng). Mọi địa chỉ DB nhận từ đối số; không đọc khoá, không gọi mạng ngoài 127.0.0.1. Dòng cuối là JSON số đo.
import { createRequire } from "node:module";
import * as SC from "../../../pipeline/sync-cloud.mjs";

const V = JSON.parse(process.argv[2]);
for (const u of [V.may, V.cloud]) if (new URL(u).hostname !== "127.0.0.1") throw new Error("chỉ nhận DB ở 127.0.0.1");
globalThis.fetch = async () => { throw new Error("phép đo không được gọi mạng"); };
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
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
const log = [];
let kq = null;
const ma = await SC[V.viec === "rieng" ? "runRieng" : "runMain"]({ local, exec, swapConn: SC.swapPgConn(V.swap, { ssl: false }), out: (s) => log.push(s), err: (s) => log.push(s),
  onKetQua: (r) => { kq = r; }, env: { CLOUD_SYNC_KIEU: "tang-dan", CLOUD_SYNC_TRAN_GIAY: "900", CLOUD_SYNC_TRON_GIO: "03" } });
await local.end();
console.log(JSON.stringify({ ma, kieu: kq?.kieu ?? null, nhuong: kq?.nhuong ?? null, gui: kq?.gui ?? null, rut: kq?.rut ?? null, dong: kq?.counts ? Object.values(kq.counts).reduce((a, b) => a + b, 0) : null,
  dau: log.filter((l) => /kiểu|FAIL|HỎNG|CHẶN|ĐẨY RIÊNG|đẩy riêng/.test(l)).map((l) => l.slice(0, 260)) }));
