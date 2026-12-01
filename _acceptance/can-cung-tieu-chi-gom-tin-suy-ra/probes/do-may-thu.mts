// do-may-thu.mts — E6 (AC-6) của CG22, chạy bởi do-may-thu.sh trên DB thử chép từ máy thu (DATABASE_URL trỏ DB thử, không bao giờ
// `oneinvest`). Áp 121 nếu thiếu, chấm bằng xepHangGia, rồi đi hết danh sách bán không lọc (cỡ 50): với từng căn, hai chế độ, so số
// dòng của tab với min(số trên dòng, 20) ở bản trước hàng (bản chép lib/deals.ts đảo phần sửa) và bản sau hàng. Đếm độc lập tin suy
// ra của danh sách bằng SQL viết riêng. Thoát 0 khi sau hàng 0 căn lệch và đếm độc lập khớp. `--truoc-hang`: đối chứng, dùng bản trước
// hàng làm bản «sau» — phải thoát khác 0 khi danh sách có căn suy ra.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const GOC = join(import.meta.dirname, "../../..");
// pg mượn từ app/ (thư mục hồ sơ không có node_modules).
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_cg22_do_\d+$/.test(url)) { console.error(`do-may-thu: DATABASE_URL phải là DB thử oneinvest_cg22_do_<pid>, có «${url}»`); process.exit(2); }
const doiChung = process.argv.includes("--truoc-hang");
const bd = Date.now();

const c = new pg.Client({ connectionString: url });
await c.connect();
const { rows: [co] } = await c.query(`SELECT to_regclass('offer_inferred_price_range') IS NOT NULL AS co`);
if (!co.co) {
  await c.query(readFileSync(join(GOC, "db/migrations/121_offer_inferred_price_range.sql"), "utf8"));
  console.log("áp 121 trên bản chép: xong");
} else console.log("bản chép đã có 121");
const { xepHangGia } = await import(pathToFileURL(join(GOC, "pipeline/xep-hang-gia.mjs")).href);
await xepHangGia(c, { log: (s: string) => { if (/suy ra/.test(s)) console.log(`chấm: ${s}`); } });

type Deals = typeof import("../../../app/src/lib/deals.ts");
const sau: Deals = await import(pathToFileURL(join(GOC, "app/src/lib/deals.ts")).href);
let goc = readFileSync(join(GOC, "app/src/lib/deals.ts"), "utf8");
for (const [tu, thanh] of [
  [`  const suyRa = await coBangSuyRa();
  const { rows: nhe, mayThu } = await truyVan((o) => dealsNheSql({ ...o, suyRa }), [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`,
  `  const { rows: nhe, mayThu } = await truyVan(dealsNheSql, [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`],
  [`await hoanTat(await ganKhoangSuyRa(await ganMatBang(rows)), mayThu);
  return { moTa, bo, tong: can.length`, `await hoanTat(await ganMatBang(rows), mayThu);
  return { moTa, bo, tong: can.length`],
] as const) {
  if (goc.split(tu).length !== 2) { console.error(`do-may-thu: bản trước hàng không áp được: ${tu.slice(0, 60)}`); process.exit(2); }
  goc = goc.replace(tu, thanh);
}
const lib = join(GOC, "app/src/lib");
const nha = mkdtempSync(join(tmpdir(), "cg22-do-"));
writeFileSync(join(nha, "deals.ts"), goc.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
const truoc: Deals = await import(pathToFileURL(join(nha, "deals.ts")).href);
const banSau = doiChung ? truoc : sau;

const TS = { location: null, project: null, type: null, kind: "sale" as const, tab: "all" as const, page: 1, size: 50 };
const dau = (await sau.getDealsTrang(TS))!;
const soTrang = Math.max(1, Math.ceil(dau.trang.tong / 50));
const dong: { id: string; suy: boolean; cung: { tieuChi: number; phuong: number } }[] = [];
for (let p = 1; p <= soTrang; p++) {
  const t = p === 1 ? dau : (await sau.getDealsTrang({ ...TS, page: p }))!;
  for (const d of t.rows) dong.push({ id: d.offerId, suy: d.khoangSuyRa?.nhan === "gia-tot-suy-ra" && !d.areaM2, cung: t.trang.cungTieuChi![d.offerId] });
}
// Đếm độc lập: căn của danh sách mà đại diện là tin suy ra (căn có tin hạng thật lấy tin hạng thật làm đại diện).
const { rows: docLap } = await c.query(`
  WITH tin AS (
    SELECT h.offer_id, false AS suy, o.last_seen, coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can
      FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
     WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
    UNION ALL
    SELECT r.offer_id, true, o.last_seen, coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id)
      FROM offer_inferred_price_range r JOIN sale_offers o ON o.offer_id = r.offer_id
     WHERE r.kind = 'sale' AND r.nhan = 'gia-tot-suy-ra' AND r.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
  )
  SELECT offer_id FROM (SELECT DISTINCT ON (can) * FROM tin ORDER BY can, suy, last_seen DESC, offer_id) x WHERE suy`);
const kySuy = new Set(docLap.map((r) => r.offer_id as string));
const coSuy = new Set(dong.filter((d) => d.suy).map((d) => d.id));
const lechDem = [...kySuy].filter((x) => !coSuy.has(x)).concat([...coSuy].filter((x) => !kySuy.has(x)));

const lech = { truoc: { tieuChi: 0, phuong: 0 }, sau: { tieuChi: 0, phuong: 0 } };
const viDu: string[] = [];
let tren20 = 0;
const chay = async (d: (typeof dong)[number]) => {
  for (const chiPhuong of [false, true]) {
    const so = chiPhuong ? d.cung.phuong : d.cung.tieuChi;
    if (so > 20) tren20++;
    const k = chiPhuong ? "phuong" : "tieuChi";
    const [a, b] = await Promise.all([truoc.getCanCungTieuChi(d.id, TS, chiPhuong), banSau.getCanCungTieuChi(d.id, TS, chiPhuong)]);
    if (a!.rows.length !== Math.min(so, 20)) lech.truoc[k]++;
    if (b!.rows.length !== Math.min(so, 20)) { lech.sau[k]++; if (viDu.length < 10) viDu.push(`${d.id} ${chiPhuong ? "chỉ phường" : "cùng tiêu chí"}: tab ${so}, dòng ${b!.rows.length}`); }
  }
};
for (let i = 0; i < dong.length; i += 4) await Promise.all(dong.slice(i, i + 4).map(chay));

console.log(`| Ô | Số |\n|---|---:|`);
console.log(`| Căn trên danh sách bán không lọc | ${dong.length} |`);
console.log(`| Căn suy ra trên danh sách · đếm độc lập | ${coSuy.size} · ${kySuy.size}${lechDem.length ? ` (lệch: ${lechDem.slice(0, 10).join(", ")})` : " (không mã lệch)"} |`);
console.log(`| Lượt tab có số > 20 (căn × chế độ) | ${tren20} |`);
console.log(`| Căn lệch trước hàng · cùng tiêu chí / chỉ phường | ${lech.truoc.tieuChi} / ${lech.truoc.phuong} |`);
console.log(`| Căn lệch sau hàng${doiChung ? " (đối chứng: bản trước hàng)" : ""} · cùng tiêu chí / chỉ phường | ${lech.sau.tieuChi} / ${lech.sau.phuong} |`);
console.log(`| Thời gian | ${Math.round((Date.now() - bd) / 1000)} s |`);
if (viDu.length) console.log(`Ví dụ lệch: ${viDu.join(" · ")}`);
rmSync(nha, { recursive: true, force: true });
await c.end();
await (await import(pathToFileURL(join(GOC, "app/src/lib/db.ts")).href)).pool.end().catch(() => {});
const hong = lech.sau.tieuChi + lech.sau.phuong > 0 || lechDem.length > 0;
if (doiChung && coSuy.size > 0 && !hong) { console.error("do-may-thu: đối chứng --truoc-hang không đỏ dù có căn suy ra"); process.exit(1); }
process.exit(hong ? 1 : 0);
