#!/usr/bin/env node
// do-truy-van.mjs — PB22 AC-1 (eval E1): trên bản chép DB (db/db-thu.sh), bắt đúng câu SQL mà getPublicOffer và getOfferComps phát ra
// ở cây nền 8061db367 (trước) và cây hôm nay (sau), EXPLAIN (ANALYZE, FORMAT JSON) mỗi câu ở hai lượt: work_mem của bản chép và
// SET LOCAL work_mem = '4MB'. Đo: số dòng vào bước gom nhóm của nhieu_ten (dòng × vòng của nút Sort dưới GroupAggregate), thời gian
// thực thi, kiểu sắp xếp. «Dòng vào» = đầu ra của nút con dưới Sort × số vòng. Ngưỡng: trước ≥ 100000; sau ≤ 0,3 × trước; thời gian sau ≤ 0,5 × trước và < 1000 ms; lượt 4MB sau không
// external. Bản chép cây ở thư mục tạm, không ghi cây nguồn.
import { chay, dungCay, NEN, trangThaiCay } from "./_cay.mjs";

if (!process.env.DATABASE_URL?.includes("_suite_")) { console.log("do-truy-van: cần DATABASE_URL trỏ DB thử — chạy qua db/db-thu.sh"); process.exit(2); }
const truocCay = trangThaiCay();

const MA = (id) => `
const { pool } = await import("./src/lib/db.ts");
const m = await import("./src/lib/offers-public.ts");
const cau: { text: string; values: unknown[] }[] = [];
const goc = pool.query.bind(pool);
let id = ${JSON.stringify(id)};
if (!id) {
  const { rows } = await goc("SELECT offer_id FROM sale_offers WHERE kind = 'sale' AND seller_ref <> '' AND last_seen > now() - interval '20 days' AND area_m2 BETWEEN 40 AND 120 ORDER BY last_seen DESC, offer_id LIMIT 60");
  for (const r of rows) { const o = await m.getPublicOffer(r.offer_id); if (o && !o.atMarketLevel && (await m.getOfferComps(o)).length >= 3) { id = r.offer_id; break; } }
}
(pool as any).query = (text: any, values?: any[]) => { if (typeof text === "string" && /nhieu_ten/.test(text)) cau.push({ text, values: values ?? [] }); return goc(text, values); };
const o = await m.getPublicOffer(id); await m.getOfferComps(o);
(pool as any).query = goc;
const tim = (n: any, f: (x: any) => boolean): any => f(n) ? n : (n.Plans ?? []).map((c: any) => tim(c, f)).find(Boolean);
const ra: any[] = [];
for (const [i, c] of cau.slice(0, 2).entries()) for (const luot of ["mac-dinh", "4MB"]) {
  const cl = await pool.connect();
  try {
    await cl.query("BEGIN");
    if (luot === "4MB") await cl.query("SET LOCAL work_mem = '4MB'");
    const { rows } = await cl.query("EXPLAIN (ANALYZE, FORMAT JSON) " + c.text, c.values);
    await cl.query("ROLLBACK");
    const p = rows[0]["QUERY PLAN"][0];
    const g = tim(p.Plan, (x) => /Aggregate/.test(x["Node Type"]) && x.Strategy !== "Plain" && x["Group Key"]?.some((k: string) => /seller_ref/.test(k)));
    const s = g && tim(g, (x) => x["Node Type"] === "Sort");
    // Dòng VÀO bước sắp xếp/gom nhóm = đầu ra của nút con × số vòng (Merge Join có thể ngừng kéo đầu ra của Sort sớm, nên số
    // dòng Sort nhả ra không phải số dòng nó phải sắp).
    const con = (s ?? g)?.Plans?.[0];
    const vao = con ? con["Actual Rows"] * con["Actual Loops"] : -1;
    ra.push({ cau: i === 0 ? "trang-tin" : "so-sanh", luot, vao, ms: p["Execution Time"], sort: s?.["Sort Method"] ?? "khong-sort" });
  } finally { cl.release(); }
}
await pool.end();
console.log("KQ " + JSON.stringify({ id, ra }));
`;

let ma = 0;
const truoc = dungCay(NEN), sau = dungCay(null);
try {
  const s = chay(sau.app, MA(null));
  const t = chay(truoc.app, MA(s.id));
  console.log(`do-truy-van: tin ${s.id}`);
  for (const x of s.ra) {
    const y = t.ra.find((z) => z.cau === x.cau && z.luot === x.luot);
    const dat = y && y.vao >= 100000 && x.vao <= 0.3 * y.vao && x.ms <= 0.5 * y.ms && x.ms < 1000 && !(x.luot === "4MB" && /external/i.test(x.sort));
    console.log(`${x.cau}·${x.luot}: dòng vào gom nhóm ${x.vao} (trước ${y?.vao}), ${x.ms.toFixed(1)} ms (trước ${y?.ms.toFixed(1)}), sort ${x.sort} (trước ${y?.sort})${dat ? "" : " — CHƯA ĐẠT"}`);
    if (!dat) ma = 1;
  }
  if (s.ra.length !== 4 || t.ra.length !== 4) { console.log(`do-truy-van: thiếu câu (sau ${s.ra.length}, trước ${t.ra.length}, mong 4)`); ma = 1; }
} finally { truoc.don(); sau.don(); }
if (trangThaiCay() !== truocCay) { console.log("do-truy-van: probe để tạo phẩm trong cây app/"); ma = 1; }
console.log(ma ? "do-truy-van: đỏ" : "do-truy-van: đạt");
process.exit(ma);
