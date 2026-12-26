// HT98: vì sao lượt thật không ra xã nào qua tên cũ? Đếm theo từng bước loại, chỉ in số đếm. Chạy qua do.sh trên bản chép riêng.
import { createRequire, registerHooks } from "node:module";
import { matchXaCuCoTienTo as moi } from "./moi.mjs";
const goi = (globalThis.__HT98 = { n: 0, tt: new Map() });
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx); if (!url.endsWith("/pipeline/lib/dvhc.mjs")) return r;
  return { ...r, source: String(r.source).replace("export function matchXaCuCoTienTo(", "function matchCu(") + "\nexport function matchXaCuCoTienTo(t, b) { globalThis.__HT98.xet(t, b); return globalThis.__HT98.moi(t, b); }" };
} });
const { runTransformZalo } = await import("../../../pipeline/transform-zalo.mjs");
const { docBiDanhAnToan, docThiTruongCoPhuong, docThiTruongCoXa } = await import("../../../pipeline/lib/osm.mjs");
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
const bd = await docBiDanhAnToan(c, await docThiTruongCoXa(c)), tenTT = new Map();
const GOI = /(?<![\p{L}\d])(?:phường|xã|thị trấn|p\.|x\.)\s*/u;
goi.moi = moi;
goi.xet = (t, b) => { const k = b ? JSON.stringify([b.size, [...b.keys()].slice(0, 3)]) : "không danh sách"; const v = goi.tt.get(k) ?? { goi: 0, coTienTo: 0, coTenTran: 0, ra: 0 }; v.goi++;
  const chu = t.normalize("NFC").toLowerCase(); if (GOI.test(chu)) v.coTienTo++; if (b && moi(t, b)) v.ra++; goi.tt.set(k, v); };
const l = console.log; console.log = () => {}; console.warn = () => {};
await c.query("BEGIN"); await runTransformZalo(c, { bangDoi: "/tmp/ht98-bang-doi.tsv" }); await c.query("ROLLBACK"); console.log = l;
for (const [m, b] of bd) tenTT.set(JSON.stringify([b.size, [...b.keys()].slice(0, 3)]), m);
for (const [k, v] of goi.tt) console.log(`${tenTT.get(k) ?? k}: ${v.goi} lần gọi, ${v.coTienTo} bài có tiền tố, ${v.ra} ra xã`);
console.log("thị trường có phường S04:", (await docThiTruongCoPhuong(c)).join(", "));
console.log("bài theo thị trường nhóm khai:", JSON.stringify((await c.query("SELECT coalesce(array_to_string(u.market_codes, '+'), 'chưa khai') k, count(*)::int n FROM stg_zalo_posts z LEFT JOIN collection_units u ON u.group_key = z.conversation_id GROUP BY 1 ORDER BY 2 DESC LIMIT 12").catch((e) => ({ rows: e.message }))).rows));
await c.end();
