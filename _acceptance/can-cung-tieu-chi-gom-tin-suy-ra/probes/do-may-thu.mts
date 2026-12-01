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
const { xetCan } = (await import(pathToFileURL(join(import.meta.dirname, "doi-chieu.mjs")).href)) as {
  xetCan: (so: number, moTab: () => Promise<{ tong: number; rows: unknown[] }>, docLaiSo: () => Promise<number | null>) =>
    Promise<{ ket: "khop" | "doi-tap" | "roi-tap" | "lech"; chi?: string }>;
};
const { CO_TRANG_DEAL } = await import(pathToFileURL(join(GOC, "app/src/lib/deals-chi-tiet.ts")).href);
const CO_TRANG = CO_TRANG_DEAL[0] as number;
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
/** Một pha đo: đi hết danh sách, đếm căn lệch trước/sau hàng; trả true khi pha hỏng. */
async function pha(ten: string, phaiCo = false): Promise<boolean> {
const bdPha = Date.now();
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
// Tập đổi giữa lượt đi trang và lượt mở tab (tin qua mốc 45 ngày theo now(), lượt dài cỡ 3 giờ): đọc lại số trên dòng rồi mới xét
// (doi-chieu.mjs). Đếm riêng để không nuốt im.
const doiTap: string[] = [];
let tren20 = 0;
/** Số trên dòng của căn đọc lại lúc này (bản sau hàng — số trên dòng là đích của cả hai bản); null khi căn đã rời danh sách. */
const docLaiSo = async (id: string, chiPhuong: boolean): Promise<number | null> => {
  const tc = await sau.trangCuaCan(id);
  if (!tc || tc.can !== id) return null;
  const t = (await sau.getDealsTrang({ ...TS, size: CO_TRANG, page: tc.page }))!;
  const cung = t.trang.cungTieuChi?.[id];
  return cung ? (chiPhuong ? cung.phuong : cung.tieuChi) : null;
};
const chay = async (d: (typeof dong)[number]) => {
  for (const chiPhuong of [false, true]) {
    const so = chiPhuong ? d.cung.phuong : d.cung.tieuChi;
    if (so > 20) tren20++;
    const k = chiPhuong ? "phuong" : "tieuChi";
    const cheDo = chiPhuong ? "chỉ phường" : "cùng tiêu chí";
    const [a, b] = await Promise.all([truoc, banSau].map((lib) =>
      xetCan(so, async () => (await lib.getCanCungTieuChi(d.id, TS, chiPhuong))!, () => docLaiSo(d.id, chiPhuong))));
    if (a.ket === "lech") lech.truoc[k]++;
    if (b.ket === "lech") { lech.sau[k]++; if (viDu.length < 10) viDu.push(`${d.id} ${cheDo}: ${b.chi}`); }
    if (b.ket === "doi-tap" || b.ket === "roi-tap") doiTap.push(`${d.id} ${cheDo}: ${b.ket} (${b.chi})`);
  }
};
for (let i = 0; i < dong.length; i += 4) await Promise.all(dong.slice(i, i + 4).map(chay));

console.log(`\n### Pha: ${ten}\n\n| Ô | Số |\n|---|---:|`);
console.log(`| Căn trên danh sách bán không lọc | ${dong.length} |`);
console.log(`| Căn suy ra trên danh sách · đếm độc lập | ${coSuy.size} · ${kySuy.size}${lechDem.length ? ` (lệch: ${lechDem.slice(0, 10).join(", ")})` : " (không mã lệch)"} |`);
console.log(`| Lượt tab có số > 20 (căn × chế độ) | ${tren20} |`);
console.log(`| Căn lệch trước hàng · cùng tiêu chí / chỉ phường | ${lech.truoc.tieuChi} / ${lech.truoc.phuong} |`);
console.log(`| Căn lệch sau hàng${doiChung ? " (đối chứng: bản trước hàng)" : ""} · cùng tiêu chí / chỉ phường | ${lech.sau.tieuChi} / ${lech.sau.phuong} |`);
console.log(`| Căn × chế độ tập đổi giữa lượt (đọc lại số trên dòng rồi khớp) | ${doiTap.length} |`);
console.log(`| Thời gian | ${Math.round((Date.now() - bdPha) / 1000)} s |`);
if (viDu.length) console.log(`Ví dụ lệch: ${viDu.join(" · ")}`);
if (doiTap.length) console.log(`Tập đổi giữa lượt: ${doiTap.join(" · ")}`);
// Thoát khác 0 khi còn căn lệch hay đếm độc lập lệch. Với --truoc-hang, pha có căn suy ra phải lệch: thoát 0 ở đó nghĩa là phép đo mù.
// Đối chứng dương trong chính lượt chấm (S4 vòng 1, finding AC-6): pha có nhãn bật mà không căn suy ra nào lên danh sách, hay bản
// trước hàng không lệch căn nào, thì phép đo mù — «0 lệch sau hàng» khi ấy không chứng gì.
const mu = phaiCo && (coSuy.size === 0 || lech.truoc.tieuChi + lech.truoc.phuong === 0);
if (mu) console.error(`do-may-thu: ĐỎ — pha «${ten}» đo mù: ${coSuy.size} căn suy ra, ${lech.truoc.tieuChi + lech.truoc.phuong} căn lệch trước hàng (cần > 0)`);
return mu || lech.sau.tieuChi + lech.sau.phuong > 0 || lechDem.length > 0;
}
// Pha 1: nhãn suy ra như bước chấm vừa ghi (kiểm ngược quyết bật hay tắt). Pha 2 (chỉ khi pha 1 không có nhãn nào): giả lập nhãn bật
// trên DB thử — gắn nhãn cho mọi tin bán đạt ngưỡng — để đo đường có căn suy ra (GS 01/12: ghi cả hai trạng thái).
const { rows: [n1] } = await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range WHERE nhan = 'gia-tot-suy-ra'`);
console.log(`Nhãn suy ra sau chấm: ${n1.n} tin (${n1.n ? "bật" : "tắt"})`);
let hong = await pha(`nhãn như bước chấm (${n1.n ? "bật" : "tắt"})`, n1.n > 0);
if (!n1.n) {
  const { rowCount } = await c.query(`UPDATE offer_inferred_price_range SET nhan = 'gia-tot-suy-ra' WHERE kind = 'sale' AND dat_nguong`);
  console.log(`\nGiả lập nhãn bật trên DB thử: gắn ${rowCount} tin bán đạt ngưỡng`);
  hong = (await pha("giả lập nhãn bật", true)) || hong;
}
rmSync(nha, { recursive: true, force: true });
await c.end();
await (await import(pathToFileURL(join(GOC, "app/src/lib/db.ts")).href)).pool.end().catch(() => {});
process.exit(hong ? 1 : 0);
