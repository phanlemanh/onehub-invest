#!/usr/bin/env node
// khop-nen.mjs — PB22 AC-2 (eval E2b): trên cùng bản chép DB (db/db-thu.sh), getPublicOffer và getOfferComps của cây hôm nay cho
// đầu ra KHỚP SÂU cây nền 8061db367 (danh sách offer_id theo thứ tự cùng mọi trường) trên ≥ 12 tin thật — 3 tin mỗi loại người bán
// của tin được xem (một tên · nhiều tên · tên «unknown») cộng tin mới nhất bất kỳ cho đủ. Lệch → «PB22 đổi kết quả: <hàm>·<offer_id>».
// Chiều đỏ cùng lượt: bản chép cây hôm nay đảo thứ tự trong khoa của tin so sánh → ≥ 1 dòng «PB22 đổi kết quả: so-sanh·…».
import { chay, dungCay, NEN, trangThaiCay } from "./_cay.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

if (!process.env.DATABASE_URL?.includes("_suite_")) { console.log("khop-nen: cần DATABASE_URL trỏ DB thử — chạy qua db/db-thu.sh"); process.exit(2); }
const truocCay = trangThaiCay();

const CHON = `
const { pool } = await import("./src/lib/db.ts");
const m = await import("./src/lib/offers-public.ts");
const { OFFER_MANY_NAMES } = await import("./src/lib/offers-filters.ts");
const nhieu = (await pool.query("SELECT seller_ref FROM sale_offers WHERE seller_ref <> '' AND lower(btrim(seller_name)) NOT IN ('unknown','') GROUP BY 1 HAVING count(DISTINCT seller_name) >= $1", [OFFER_MANY_NAMES])).rows.map((r: any) => r.seller_ref);
const DK = { "mot-ten": "seller_ref <> '' AND lower(btrim(seller_name)) NOT IN ('unknown','') AND NOT (seller_ref = ANY($1))", "nhieu-ten": "seller_ref = ANY($1)", "ten-unknown": "seller_ref <> '' AND lower(btrim(seller_name)) IN ('unknown','')", "moi-nhat": "TRUE" };
const ids: string[] = [];
for (const [ten, dk] of Object.entries(DK)) {
  const { rows } = await pool.query("SELECT offer_id FROM sale_offers WHERE " + dk + " AND last_seen > now() - interval '30 days' ORDER BY last_seen DESC, offer_id LIMIT 80", dk.includes("$1") ? [nhieu] : []);
  let lay = 0;
  for (const r of rows) { if (ids.includes(r.offer_id)) continue; const o = await m.getPublicOffer(r.offer_id); if (o) { ids.push(r.offer_id); if (++lay >= 3) break; } }
}
await pool.end();
console.log("KQ " + JSON.stringify(ids));
`;
const GOI = (ids) => `
const { pool } = await import("./src/lib/db.ts");
const m = await import("./src/lib/offers-public.ts");
const ra: any = {};
for (const id of ${JSON.stringify(ids)}) { const o = await m.getPublicOffer(id); ra[id] = { o, cs: o ? await m.getOfferComps(o) : null }; }
await pool.end();
console.log("KQ " + JSON.stringify(ra));
`;
const so = (a, b) => {
  const loi = [];
  for (const id of Object.keys(a)) {
    if (!isDeepStrictEqual(a[id].o, b[id].o)) loi.push(`PB22 đổi kết quả: trang-tin·${id}`);
    if (!isDeepStrictEqual(a[id].cs, b[id].cs)) loi.push(`PB22 đổi kết quả: so-sanh·${id}`);
  }
  return loi;
};

let ma = 0;
const nen = dungCay(NEN), nay = dungCay(null);
const dao = dungCay(null, (app) => {
  const f = path.join(app, "src", "lib", "offers-public.ts");
  const s = readFileSync(f, "utf8");
  const a = "         ORDER BY o.last_seen DESC, o.offer_id\n         LIMIT ${OFFER_COMPS_MAX}";
  if (s.split(a).length !== 2) throw new Error("khop-nen: không cấy được đảo thứ tự (khuôn khoa đổi)");
  writeFileSync(f, s.replace(a, "         ORDER BY o.last_seen ASC, o.offer_id DESC\n         LIMIT ${OFFER_COMPS_MAX}"));
});
try {
  const ids = chay(nay.app, CHON);
  const a = chay(nen.app, GOI(ids)), b = chay(nay.app, GOI(ids));
  const loi = so(a, b);
  const soCs = Object.values(b).reduce((t, x) => t + (x.cs?.length ?? 0), 0);
  for (const l of loi) console.log(l);
  if (ids.length < 12) { console.log(`khop-nen: chỉ ${ids.length} tin (mong ≥ 12)`); ma = 1; }
  if (loi.length) ma = 1;
  const loiDao = so(a, chay(dao.app, GOI(ids)));
  const doDung = loiDao.some((l) => l.startsWith("PB22 đổi kết quả: so-sanh·"));
  console.log(`chieu-do: dao-thu-tu-khoa → ${loiDao.length} dòng lệch (${doDung ? "đúng" : "SAI"})`);
  if (!doDung) { console.log("khop-nen: thước không đỏ ở dao-thu-tu-khoa"); ma = 1; }
  if (!ma) console.log(`khop-nen: ${ids.length} tin, ${soCs} tin so sánh — đầu ra getPublicOffer và getOfferComps khớp sâu cây nền ${NEN.slice(0, 9)}`);
} finally { nen.don(); nay.don(); dao.don(); }
if (trangThaiCay() !== truocCay) { console.log("khop-nen: probe để tạo phẩm trong cây app/"); ma = 1; }
process.exit(ma);
