#!/usr/bin/env node
// PL46 S1 (probe, không phải thước S4) — đếm bài S03 có chữ kiểu Unicode (Mathematical Alphanumeric, toàn khổ) và lệch loại/giá khi đọc NFKC. Chỉ đọc.
import { createRequire } from "node:module";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
import { loadStgPosts } from "../../../pipeline/lib/test-posts.mjs";
import { parsePost } from "../../../pipeline/transform-zalo.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const MATH = /[\u{1D400}-\u{1D7FF}]/u;
const FULL = /[！-～]/u;

const c = new pg.Client({ connectionString: DB_URL });
await c.connect();
await c.query("SET default_transaction_read_only = on");
const { posts } = await loadStgPosts(c, "zalo");
const { rows: offers } = await c.query("SELECT offer_id, kind, price_vnd::float8 AS gia, post_ids FROM sale_offers WHERE source = 'S03' AND retired_at IS NULL");
await c.end();
const offerCuaBai = new Map();
for (const o of offers) for (const p of o.post_ids ?? []) offerCuaBai.set(p, o);

const dem = { bai: posts.length, coMath: 0, coFull: 0, coKieu: 0, kieuTrongTin: 0, lechLoai: 0, lechGia: 0, oTable: {} , tinKieuTheoLoai: {} };
const mau = [];
for (const p of posts) {
  const t = p.text ?? "";
  const m = MATH.test(t), f = FULL.test(t);
  if (m) dem.coMath++;
  if (f) dem.coFull++;
  if (!m && !f) continue;
  dem.coKieu++;
  const cu = parsePost(t);
  const moi = parsePost(t.normalize("NFKC"));
  const o = offerCuaBai.get(p.post_id);
  if (o) { dem.kieuTrongTin++; dem.tinKieuTheoLoai[o.kind] = (dem.tinKieuTheoLoai[o.kind] ?? 0) + 1; }
  const khoa = `${cu.kind ?? "null"}→${moi.kind ?? "null"} | tin:${o ? o.kind : "—"}`;
  dem.oTable[khoa] = (dem.oTable[khoa] ?? 0) + 1;
  if (cu.kind !== moi.kind) dem.lechLoai++;
  if (cu.priceVnd !== moi.priceVnd) dem.lechGia++;
  if ((cu.kind !== moi.kind || cu.priceVnd !== moi.priceVnd) && mau.length < 40)
    mau.push({ post: p.post_id.slice(0, 8), tin: o ? `${o.kind}/${o.gia}` : "—", cu: `${cu.kind}/${cu.priceVnd}`, moi: `${moi.kind}/${moi.priceVnd}`, chu: t.normalize("NFKC").replace(/\s+/g, " ").slice(0, 110) });
}
// Theo TIN sống: tin thuê có bài kiểu chữ mà đọc NFKC ra giá tỷ hoặc chữ «bán» (bài bán đọc nhầm thành thuê).
const tin = new Map();
for (const p of posts) {
  const o = offerCuaBai.get(p.post_id);
  const t = p.text ?? "";
  if (!o || !(MATH.test(t) || FULL.test(t))) continue;
  const moi = parsePost(t.normalize("NFKC")), cu = parsePost(t);
  const x = tin.get(o.offer_id) ?? { kind: o.kind, gia: o.gia, nBai: o.post_ids.length, nKieu: 0, banNfkc: 0, tyNfkc: 0, giaDoi: 0 };
  x.nKieu++;
  if (moi.kind === "sale") x.banNfkc++;
  if (moi.priceVnd >= 1e9) x.tyNfkc++;
  if (cu.priceVnd !== moi.priceVnd) x.giaDoi++;
  tin.set(o.offer_id, x);
}
const theoTin = {};
for (const [id, x] of tin) {
  const nhom = x.kind === "rent_lt"
    ? (x.tyNfkc || x.banNfkc ? (x.nKieu === x.nBai ? "thue-ma-bai-ban (moi bai kieu chu)" : "thue-tron-bai-ban (co bai thuong)") : "thue-giu")
    : (x.giaDoi ? "ban-doi-gia" : "ban-giu");
  theoTin[nhom] = (theoTin[nhom] ?? 0) + 1;
  if (process.argv.includes("--tin") && x.kind === "rent_lt" && (x.tyNfkc || x.banNfkc)) console.log(JSON.stringify({ id: id.slice(0, 10), ...x }));
}
dem.tinSong = offers.length; dem.tinCoBaiKieu = tin.size; dem.theoTin = theoTin;
console.log(JSON.stringify(dem, null, 1));
if (process.argv.includes("--mau")) for (const x of mau) console.log(JSON.stringify(x));
