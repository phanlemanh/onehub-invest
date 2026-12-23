// HT83 — đo bổ sung sau phản biện: mở lọc trên CẢ KHO như bản cũ (tin rơi vào mồi có nằm trọn trong tập S06 không, bản cũ nêu tin mồi nào), cho nghỉ bằng câu gộp
// so với để bộ nạp tự cho nghỉ, và hạn cắt giao dịch. Chạy: bash db/db-thu.sh oneinvest_suite_ht83m --chay node <tệp này>
// Đo giờ và kết quả từng chiều để chốt thiết kế; mọi ghi trong một giao dịch ROLLBACK. Không phải mã của sản phẩm.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const N = (f) => import(path.join(ROOT, f));
const { napPhatBieu } = await N("pipeline/lib/nap-045.mjs");
const { runTransformZalo } = await N("pipeline/transform-zalo.mjs");
const { runTransformFb } = await N("pipeline/transform-fb.mjs");
const { runTransformChotot } = await N("pipeline/transform-chotot.mjs");
const { luocDoRieng } = await N("pipeline/lib/luoc-do-rieng.mjs");
const { chup, khongHopLe, lech } = await N("scripts/kiem-tin-rao-gan-khu-vuc.mjs");
const { coDanhBa, phuongHopLe } = await N("pipeline/lib/osm.mjs");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("chỉ chạy trên DB của lượt"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const log = console.log; const im = async (f) => { console.log = () => {}; try { return await f(); } finally { console.log = log; } };
const do_ = async (ten, f) => { const t = performance.now(); const r = await im(f); log(`${new Date().toISOString().slice(11, 19)} ${ten}: ${((performance.now() - t) / 1000).toFixed(1)} s`); return r; };
const NG = ["S03", "S05", "S06"];
const coMa = await coDanhBa(c);
await c.query("BEGIN");
await c.query("SELECT pg_advisory_xact_lock(33033)");
await napPhatBieu(c);
await do_("nền S03", () => runTransformZalo(c));
await do_("nền S05", () => runTransformFb(c));
await do_("nền S06", () => runTransformChotot(c));
const { rows: ung } = await c.query(`SELECT o.offer_id, o.source, o.area_id, a.name, o.post_ids, r.originating_system_key osk FROM sale_offers o JOIN sale_offer_records r USING (offer_id)
  JOIN areas a ON a.id = o.area_id WHERE o.source = ANY($1) AND a.parent_id = 'vn-hanoi' AND ${phuongHopLe("a.")} ORDER BY o.source, o.offer_id`, [NG]);
const moi = NG.flatMap((s) => ung.filter((r) => r.source === s).slice(0, 2).map((r, i) => ({ ...r, lac: i === 0 })));
for (const m of moi) {
  m.moiArea = m.lac ? `vn-hanoi-0-moi-lac-${m.offer_id}` : `vn-hanoi-zz-moi-khong-osm-${m.offer_id}`;
  m.meta = m.lac ? { source: "osm-phuong", lac: true } : { source: "moi-khong-osm" };
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code, geom, meta)
    SELECT $1, 'vn-hanoi', 'submarket', a.name, 'vn', a.geom, $2::jsonb FROM areas a WHERE a.id = $3`, [m.moiArea, JSON.stringify(m.meta), m.area_id]);
  await c.query("UPDATE sale_offer_records SET area_id = $1 WHERE offer_id = $2", [m.moiArea, m.offer_id]);
}
const truoc = await chup(c, coMa);
await c.query("SAVEPOINT sau_moi");
const osk06 = moi.filter((m) => m.source === "S06").map((m) => m.osk);
/** Tin S06 có thể rơi vào khu vực mồi: tin đang ở khu vực trùng tên với một phường mồi, ở mọi thị trường; thêm 5.000 tin rải đều. */
async function tapS06() {
  const { rows } = await c.query(`SELECT r.originating_system_key osk FROM sale_offers o JOIN sale_offer_records r USING (offer_id) LEFT JOIN areas a ON a.id = o.area_id
    WHERE o.source = 'S06' AND (a.name = ANY($1) OR r.originating_system_key = ANY($2) OR o.offer_id IN
      (SELECT offer_id FROM sale_offers WHERE source = 'S06' ORDER BY md5(offer_id) LIMIT 5000))`, [[...new Set(moi.map((m) => m.name))], osk06]);
  return rows.map((r) => r.osk);
}
async function tapBai(gop) {
  const bai = moi.filter((m) => m.source !== "S06").flatMap((m) => m.post_ids);
  const sc = await luocDoRieng(c, ["stg_zalo_posts"], { tienTo: "ht83" });
  const r = await c.query(`INSERT INTO ${sc}.stg_zalo_posts SELECT t.* FROM public.stg_zalo_posts t WHERE t.post_id = ANY($1)
    OR t.conversation_id IN (SELECT conversation_id FROM public.stg_zalo_posts WHERE post_id = ANY($1))`, [bai]);
  await c.query(`ANALYZE ${sc}.stg_zalo_posts`);
  const n = !gop ? { rowCount: 0 } : await c.query(`UPDATE sale_offer_records o SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE o.source IN ('S03', 'S05') AND o.retired_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) u JOIN ${sc}.stg_zalo_posts t ON t.post_id = u)`);
  return { bai: r.rowCount, nghi: n.rowCount };
}
async function ket(ten) {
  const sau = await chup(c, coMa); const bo = new Set(moi.map((m) => m.offer_id)); const vung = new Set(moi.map((m) => m.moiArea));
  log(`   ${ten}: không hợp lệ ${(await khongHopLe(c, sau)).length} · vào mồi ${[...sau.values()].filter((o) => vung.has(o.area_id)).length} (${moi.map((m) => `${m.source}${m.lac ? "L" : "K"}:${sau.has(m.offer_id) ? (vung.has(sau.get(m.offer_id).area_id) ? "mồi" : sau.get(m.offer_id).area_id === m.area_id ? "về" : "khác") : "mất"}`).join(" ")}) · lệch ${lech(truoc, sau, bo).length}`);
  await c.query("ROLLBACK TO SAVEPOINT sau_moi");
}
const ds = new Set(await tapS06()); log("tập S06", ds.size);
// 1. Mở lọc trên cả kho.
const moLoc = () => c.query(`UPDATE areas SET meta = '{"source":"osm-phuong"}'::jsonb WHERE id = ANY($1)`, [moi.map((m) => m.moiArea)]);
await moLoc();
await do_("cả kho mở lọc S03", () => runTransformZalo(c));
await do_("cả kho mở lọc S05", () => runTransformFb(c));
await do_("cả kho mở lọc S06", () => runTransformChotot(c));
const { rows: roi } = await c.query(`SELECT o.source, r.originating_system_key osk FROM sale_offers o JOIN sale_offer_records r USING (offer_id) WHERE o.area_id = ANY($1)`, [moi.map((m) => m.moiArea)]);
const s06 = roi.filter((r) => r.source === "S06");
log(`rơi vào mồi: ${NG.map((s) => `${s} ${roi.filter((r) => r.source === s).length}`).join(" · ")}; S06 ngoài tập: ${s06.filter((r) => !ds.has(r.osk)).length}`);
await ket("cả kho mở lọc");
// 2. Cho nghỉ: câu gộp so với bộ nạp tự làm, trên cùng tập bài.
const COT = (await c.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'sale_offer_records' AND table_schema = 'public' AND column_name NOT IN ('retired_at')")).rows.map((r) => `"${r.column_name}"`).join(", ");
const bamBang = async () => {
  const o = {};
  o.tin = (await c.query(`SELECT md5(string_agg(x, '|' ORDER BY x)) h FROM (SELECT md5(ROW(${COT}, retired_at IS NULL)::text) x FROM sale_offer_records WHERE source IN ('S03', 'S05')) y`)).rows[0].h;
  for (const t of ["property_offers", "property_candidates", "enrichment_proposals"]) o[t] = (await c.query(`SELECT md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) h FROM ${t} t`)).rows[0].h;
  o.the = (await c.query("SELECT status, count(*)::int n FROM review_queue WHERE item_type = 'agent_output' GROUP BY 1 ORDER BY 1")).rows.map((r) => `${r.status}:${r.n}`).join(" ");
  return o;
};
const so = {};
for (const gop of [true, false]) {
  const t = await im(() => tapBai(gop));
  await do_(`cho nghỉ ${gop ? "câu gộp" : "bộ nạp tự làm"} (${JSON.stringify(t)})`, () => runTransformZalo(c));
  so[gop] = await bamBang();
  await c.query("ROLLBACK TO SAVEPOINT sau_moi");
}
for (const k of Object.keys(so.true)) log(`  ${k}: ${so.true[k] === so.false[k] ? "bằng" : `KHÁC ${k === "the" ? `${so.true[k]} ≠ ${so.false[k]}` : ""}`}`);
await c.query("ROLLBACK");
// 3. Hạn cắt giao dịch, đặt giữa giao dịch: đếm từ lúc đặt, nhả khoá.
c.on("error", () => {});
await c.query("BEGIN"); await c.query("SELECT pg_advisory_xact_lock(33033)"); await c.query("SET LOCAL transaction_timeout = '6s'");
const t0 = performance.now(); let loi = "";
try { for (;;) await c.query("SELECT pg_sleep(0.05)"); } catch (e) { loi = e.message.slice(0, 80); }
const c2 = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c2.connect();
const { rows: [{ ok }] } = await c2.query("SELECT pg_try_advisory_lock(33033) ok");
log(`hạn giao dịch 6 giây, vòng câu ngắn: cắt sau ${((performance.now() - t0) / 1000).toFixed(1)} s «${loi}», khoá lấy lại được: ${ok}`);
await c2.end(); await c.end().catch(() => {});
