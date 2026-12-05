// TT3 — đo chỉ-đọc các chặng của bài S03 theo ngày (giờ VN, bài vào bảng nạp 07–22h). Chỉ in mã nguồn và con số.
// «vào bảng nạp» không có cột: ước bằng nội suy xmin của bài giữa các mốc (xmin → min(created_at)) của giao dịch ghi field_assertions.
// «thành tin» = min(field_assertions.created_at) (clock_timestamp) của S03:<post_id>, method_version transform-*.
// «tệp snapshot» = stg_zalo_posts.captured_at (= airbnb_snapshots.collected_at = manifest.finishedAt). «đăng» = posted_at.
// Chạy: DATABASE_URL=… node probes/uoc-vao-bang-nap.mjs 2026-12-01 2026-12-02 …   (pg mượn từ app/node_modules, PG_FROM ghi đè)
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(process.env.PG_FROM ?? path.join(goc, "app/node_modules"), "/"))("pg");
const c = new pg.Client({
  connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
  options: "-c default_transaction_read_only=on -c statement_timeout=170000 -c timezone=UTC",
});
const VN = 7 * 3600;
const phan = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : null);
const so = (x) => (x == null ? "—" : x.toFixed(1).replace(".", ","));
await c.connect();
console.log(`bắt đầu ${new Date().toISOString()}`);
const dong = [];
for (const ngay of process.argv.slice(2)) {
  const tu = new Date(Date.parse(`${ngay}T00:00:00Z`) - VN * 1000).toISOString();
  const den = new Date(Date.parse(tu) + 86400e3).toISOString();
  const fa = (await c.query(`SELECT substr(subject_key,5) k, extract(epoch from min(created_at))::float8 t FROM field_assertions
    WHERE subject_key LIKE 'S03:%' AND method_version LIKE 'transform-%' GROUP BY 1 HAVING min(created_at) >= $1 AND min(created_at) < $2`, [tu, den])).rows;
  const tx = (await c.query(`SELECT xmin::text::bigint x, extract(epoch from min(created_at))::float8 t FROM field_assertions
    WHERE created_at BETWEEN $1::timestamptz - interval '1 day' AND $2::timestamptz + interval '6 hours' GROUP BY 1 ORDER BY 1`, [tu, den])).rows
    .map((r) => [Number(r.x), r.t]);
  const bai = new Map((await c.query(`SELECT post_id k, xmin::text::bigint x, extract(epoch from captured_at)::float8 tep,
    extract(epoch from posted_at)::float8 dang FROM stg_zalo_posts WHERE captured_at > $1::timestamptz - interval '4 days'`, [tu])).rows
    .map((r) => [r.k, { x: Number(r.x), tep: r.tep, dang: r.dang }]));
  const k = { dangTep: [], tepVao: [], vaoTin: [], tepTin: [] };
  let n = 0, am = 0, dangLoai = 0;
  for (const { k: id, t } of fa) {
    const b = bai.get(id);
    if (!b || !tx.length || b.x < tx[0][0] || b.x > tx[tx.length - 1][0]) continue;
    let lo = 0, hi = tx.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tx[m][0] <= b.x) lo = m; else hi = m; }
    const [x0, t0] = tx[lo], [x1, t1] = tx[hi];
    const vao = x1 === x0 ? t0 : t0 + ((t1 - t0) * (b.x - x0)) / (x1 - x0);
    const gio = new Date((vao + VN) * 1000).getUTCHours();
    if (gio < 7 || gio > 21) continue;
    n++;
    if (t < vao) am++;
    k.tepVao.push((vao - b.tep) / 60); k.vaoTin.push((t - vao) / 60); k.tepTin.push((t - b.tep) / 60);
    // bài đăng lại mang giờ đăng cũ: chỉ tính khi đăng trong 24 giờ trước tệp
    if (b.dang != null && b.dang <= b.tep && b.tep - b.dang <= 86400) k.dangTep.push((b.tep - b.dang) / 60); else dangLoai++;
  }
  for (const a of Object.values(k)) a.sort((x, y) => x - y);
  dong.push({ ngay, n, am, dangLoai, ...Object.fromEntries(Object.entries(k).map(([t, a]) => [t, [phan(a, 0.5), phan(a, 0.9)]])), moc: tx.length });
}
await c.end();
console.log(`xong ${new Date().toISOString()}`);
console.log("| Ngày (VN) | n (S03) | đăng → tệp snapshot | tệp snapshot → vào bảng nạp | vào bảng nạp → thành tin | tệp → thành tin | mốc xid | số âm |");
console.log("|---|---|---|---|---|---|---|---|");
for (const d of dong)
  console.log(`| ${d.ngay} | ${d.n} | ${so(d.dangTep[0])} / ${so(d.dangTep[1])} (loại ${d.dangLoai}) | ${so(d.tepVao[0])} / ${so(d.tepVao[1])} | ${so(d.vaoTin[0])} / ${so(d.vaoTin[1])} | ${so(d.tepTin[0])} / ${so(d.tepTin[1])} | ${d.moc} | ${d.am} |`);
