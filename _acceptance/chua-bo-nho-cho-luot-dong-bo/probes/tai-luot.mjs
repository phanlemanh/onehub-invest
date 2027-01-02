// tai-luot.mjs <JSON: may, cloud, swap, gio, ra, tron?, tuDien?, goiNap?> — HT130 E3b, E6: MỘT lượt runMain trong tiến trình riêng, để số bộ nhớ là
// của đúng lượt ấy. Mọi địa chỉ DB nhận từ đối số và phải ở 127.0.0.1; không đọc khoá cloud, không gọi mạng. Nhật ký in ra đầu ra và đầu ra lỗi
// như lượt thật; kết quả ghi vào tệp `ra`. Cờ bộ nhớ và tệp đo đến từ NODE_OPTIONS của bên gọi (khối trong scripts/cloud-sync.sh).
import { createHash } from "node:crypto";
import { writeFileSync, writeSync } from "node:fs";
import v8 from "node:v8";
import { createRequire } from "node:module";

const V = JSON.parse(process.argv[2]);
for (const u of [V.may, V.cloud]) if (new URL(u).hostname !== "127.0.0.1") throw new Error("chỉ nhận DB ở 127.0.0.1");
if (V.swap.host !== "127.0.0.1") throw new Error("chỉ nhận DB ở 127.0.0.1");
globalThis.fetch = async () => { throw new Error("phép đo không được gọi mạng"); };
writeSync(1, `tai-luot: tran that ${Math.round(v8.getHeapStatistics().heap_size_limit / 1048576)} MB\n`);
const GOC = new URL("../../../pipeline/sync-cloud.mjs", import.meta.url);
const pg = createRequire(GOC)("pg");
const SC = await import(GOC.href);

// Từng gói nạp theo đúng thứ tự gọi: tên bảng và băm phần dữ liệu, bỏ mã lượt và thẻ bao (đổi theo lượt).
const goi = [];
const exec = async (sql) => {
  if (V.goiNap && /INSERT INTO sync_stage\.rows/.test(sql)) {
    const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
    const t = sql.match(/SELECT '[^']*', '([^']+)', x FROM/);
    if (!m || !t) throw new Error("không đọc được gói nạp: khuôn câu INSERT đã đổi");
    goi.push(`${t[1]} ${createHash("sha256").update(m[2]).digest("hex")}`);
  }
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
const t0 = Date.now();
process.exitCode = await SC.runMain({
  local, exec, swapConn: SC.swapPgConn(V.swap, { ssl: false }), onKetQua: (r) => (kq = r), co: { tron: !!V.tron }, now: () => new Date(V.gio),
  env: { CLOUD_SYNC_KIEU: "tang-dan", CLOUD_SYNC_TRON_GIO: "03", CLOUD_SYNC_TRAN_GIAY: "240" }, ...(V.tuDien ? { sourceEntries: V.tuDien } : {}),
});
await local.end();
const cong = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
writeFileSync(V.ra, JSON.stringify({ giay: (Date.now() - t0) / 1000, kieu: kq?.kieu, counts: kq?.counts, gui: cong(kq?.soGui), xoa: cong(kq?.soXoa), goi }));
