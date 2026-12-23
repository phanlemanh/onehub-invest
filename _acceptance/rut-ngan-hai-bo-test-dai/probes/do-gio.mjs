// HT83 — bài đo nền, chạy trên DB của riêng lượt: bash db/db-thu.sh oneinvest_suite_ht83 --chay node <tệp này>
// Tách giờ của một lượt nạp theo phần, rồi thử hai lối rút: lượt nền dùng chung, và tập bài nhỏ. Mọi ghi trong giao dịch ROLLBACK. Chỉ in số.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const N = (f) => import(path.join(ROOT, f));
const { napPhatBieu } = await N("pipeline/lib/nap-045.mjs");
const { runTransformZalo } = await N("pipeline/transform-zalo.mjs");
const { runTransformFb } = await N("pipeline/transform-fb.mjs");
const { runTransformChotot } = await N("pipeline/transform-chotot.mjs");
const { refreshBaitGap } = await N("pipeline/refresh-bait-gap.mjs");
const { measureResidue } = await N("pipeline/scripts/test-data-residue.mjs");
const { luocDoRieng } = await N("pipeline/lib/luoc-do-rieng.mjs");
const { chup, khongHopLe, BANG_GHI } = await N("scripts/kiem-tin-rao-gan-khu-vuc.mjs");
const { coDanhBa, phuongHopLe } = await N("pipeline/lib/osm.mjs");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("do-gio: chỉ chạy trên DB của lượt"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
// Đồng hồ câu lệnh: cộng giờ theo 60 ký tự đầu của câu, để biết phần nào là DB, phần nào là mã.
let so = new Map(), tongSql = 0;
const goc = c.query.bind(c);
c.query = async (...a) => { const t = performance.now(); try { return await goc(...a); } finally { const d = performance.now() - t; tongSql += d; const k = String(a[0]?.text ?? a[0]).replace(/\s+/g, " ").trim().slice(0, 70); const x = so.get(k) ?? [0, 0]; x[0] += d; x[1]++; so.set(k, x); } };
const log = console.log; const im = async (f) => { console.log = () => {}; try { return await f(); } finally { console.log = log; } };
const s = (ms) => (ms / 1000).toFixed(1);
async function do_(ten, f, top = 0) {
  so = new Map(); tongSql = 0; const t = performance.now(); let loi = "";
  let r; try { r = await im(f); } catch (e) { loi = ` LỖI ${e.message.slice(0, 160)}`; }
  const d = performance.now() - t;
  log(`${new Date().toISOString().slice(11, 19)} ${ten}: ${s(d)} s (DB ${s(tongSql)} · mã ${s(d - tongSql)})${loi}`);
  if (top) for (const [k, [ms, n]] of [...so].sort((a, b) => b[1][0] - a[1][0]).slice(0, top)) log(`     ${s(ms)} s ×${n} ${k}`);
  return r;
}
let kqMoLoc = null;
/** Sáu tin mồi như thước KDM, rồi ba transform chỉ trên bài của tin mồi (cả nhóm của bài) với khu vực mồi mang meta hợp lệ. */
async function moLocNho(coMa) {
  const { rows: ung } = await c.query(`SELECT o.offer_id, o.source, o.area_id, o.post_ids, r.originating_system_key AS osk FROM sale_offers o JOIN sale_offer_records r USING (offer_id) JOIN areas a ON a.id = o.area_id
    WHERE o.source = ANY('{S03,S05,S06}') AND a.parent_id = 'vn-hanoi' AND ${phuongHopLe("a.")} ORDER BY o.source, o.offer_id`);
  const moi = ["S03", "S05", "S06"].flatMap((s) => ung.filter((r) => r.source === s).slice(0, 2).map((r, i) => ({ ...r, lac: i === 0 })));
  for (const m of moi) {
    m.moiArea = m.lac ? `vn-hanoi-0-moi-lac-${m.offer_id}` : `vn-hanoi-zz-moi-khong-osm-${m.offer_id}`;
    await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code, geom, meta)
      SELECT $1, 'vn-hanoi', 'submarket', a.name, 'vn', a.geom, '{"source":"osm-phuong"}'::jsonb FROM areas a WHERE a.id = $2`, [m.moiArea, m.area_id]);
    await c.query("UPDATE sale_offer_records SET area_id = $1 WHERE offer_id = $2", [m.moiArea, m.offer_id]);
  }
  const bai = moi.filter((m) => m.source !== "S06").flatMap((m) => m.post_ids);
  const sc = await luocDoRieng(c, ["stg_zalo_posts"], { tienTo: "ht83" });
  const r = await c.query(`INSERT INTO ${sc}.stg_zalo_posts SELECT t.* FROM public.stg_zalo_posts t WHERE t.post_id = ANY($1)
    OR t.conversation_id IN (SELECT conversation_id FROM public.stg_zalo_posts WHERE post_id = ANY($1))`, [bai]);
  await c.query(`ANALYZE ${sc}.stg_zalo_posts`);
  await runTransformZalo(c);
  await runTransformFb(c);
  await runTransformChotot(c, { listIds: moi.filter((m) => m.source === "S06").map((m) => m.osk) });
  const sau = await chup(c, coMa);
  const vung = new Set(moi.map((m) => m.moiArea));
  kqMoLoc = { bai: r.rowCount, moi: moi.map((m) => ({ nguon: m.source, con: sau.has(m.offer_id), roiVaoMoi: vung.has(sau.get(m.offer_id)?.area_id) })), khongHopLe: (await khongHopLe(c, sau)).length };
}
const dem = async (q) => (await goc(q)).rows[0].n;
try {
  log("bài S03+S05", await dem("SELECT count(*)::int n FROM stg_zalo_posts"), "· bài S06", await dem("SELECT count(*)::int n FROM stg_chotot_ads"),
    "· tin sống", JSON.stringify((await goc("SELECT source, count(*)::int n FROM sale_offers GROUP BY 1 ORDER BY 1")).rows.map((r) => `${r.source}:${r.n}`)));
  const coMa = await coDanhBa(c);
  await do_("băm sáu bảng", async () => { for (const t of BANG_GHI) await c.query(`SELECT count(*)::int n, md5(coalesce(string_agg(t::text, E'\\n' ORDER BY t::text), '')) h FROM ${t} t`); }, 6);
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(33033)");
  await do_("nạp phát biểu", () => napPhatBieu(c));
  await do_("chụp", () => chup(c, coMa));
  await do_("nền S03", () => runTransformZalo(c), 8);
  await do_("nền S05", () => runTransformFb(c), 3);
  await do_("nền S06", () => runTransformChotot(c), 8);
  await c.query("SAVEPOINT sau_nen");
  await do_("lượt hai S03", () => runTransformZalo(c), 4);
  await do_("lượt hai S05", () => runTransformFb(c));
  await do_("lượt hai S06", () => runTransformChotot(c), 4);
  await do_("lùi về sau nền", () => c.query("ROLLBACK TO SAVEPOINT sau_nen"));
  await do_("lượt ba S03 (sau lùi)", () => runTransformZalo(c));
  await c.query("ROLLBACK TO SAVEPOINT sau_nen");
  await do_("chiều mo-loc trên tập nhỏ", () => moLocNho(coMa), 8);
  log("   kết quả mo-loc:", JSON.stringify(kqMoLoc));
  await c.query("ROLLBACK TO SAVEPOINT sau_nen");
  await do_("bait gap", () => refreshBaitGap(c), 3);
  await do_("đo dư lượng", () => measureResidue(c), 3);
  await c.query("ROLLBACK");

} finally { await c.end(); }
