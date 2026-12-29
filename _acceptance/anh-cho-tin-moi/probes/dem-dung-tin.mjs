#!/usr/bin/env node
// dem-dung-tin.mjs — AC7: ảnh công khai còn thuộc đúng tin không, theo đúng luật ghép ảnh của transform-media (cả bài chỉ có ảnh được nối
// vào tin), so theo NỘI DUNG ảnh. Chỉ đọc, chỉ in số. Chỉ chạy trên bản chép `oneinvest_may_thu` ở M5.
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { dungDong } from "../../../pipeline/transform-media.mjs";
const url = process.env.AC7_DB ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu";
if (!/\/oneinvest_may_thu$/.test(url)) throw new Error("chỉ chạy trên bản chép oneinvest_may_thu");
const c = new pg.Client({ connectionString: url }); await c.connect();
await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
const q = async (s, p) => (await c.query(s, p)).rows;
const [{ luc }] = await q("SELECT shobj_description(oid,'pg_database')::json->>'chep_luc' AS luc FROM pg_database WHERE datname=current_database()");
const dong = (await dungDong(c, ["S03"])).filter((r) => r.local_file);
const tinAnh = new Set((await q("SELECT offer_id FROM s03_image_offer_ids")).map((r) => r.offer_id));
const tin = new Map((await q(`SELECT o.offer_id, o.kind, (SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) vao FROM sale_offers o WHERE o.source='S03'`)).map((r) => [r.offer_id, r]));
const cua = new Map(), noi = new Map(), khoa = new Set();
for (const r of dong) { khoa.add(r.media_key); if (!cua.has(r.resource_record_key)) cua.set(r.resource_record_key, []); cua.get(r.resource_record_key).push(r);
  if (r.sha256) { if (!noi.has(r.sha256)) noi.set(r.sha256, new Set()); noi.get(r.sha256).add(r.resource_record_key); } }
const kiem = await q("SELECT media_key, noi_dung_sha256 sha, ket_qua, public_media_key FROM media_anh_kiem");
const kk = new Map(kiem.map((r) => [r.media_key, r])), ks = new Map(kiem.filter((r) => r.sha && r.ket_qua !== "loi_model").map((r) => [r.sha, r.ket_qua]));
const pk = new Map(kiem.filter((r) => r.public_media_key).map((r) => [r.public_media_key, r]));
const cong = await q("SELECT media_key, resource_record_key tin, object_key FROM media_public");
const d = { dong: cong.length, tin_nghi: 0, dung_khoa: 0, doi_khoa_cung_noi_dung: 0, sang_tin_khac: 0, roi_han: 0 }, giu = new Set(), bo = new Set(), dung = new Set();
for (const p of cong) { const k = pk.get(p.media_key); let loai;
  if (!tin.has(p.tin)) loai = "tin_nghi"; else { const cs = cua.get(p.tin) ?? [];
    loai = cs.some((r) => r.media_key === k?.media_key) ? "dung_khoa" : cs.some((r) => r.sha256 && r.sha256 === k?.sha) ? "doi_khoa_cung_noi_dung" : noi.has(k?.sha) ? "sang_tin_khac" : "roi_han"; }
  d[loai]++; if (loai === "dung_khoa" || loai === "doi_khoa_cung_noi_dung") { giu.add(p.object_key); dung.add(p.tin); } else bo.add(p.object_key); }
d.tep = new Set(cong.map((p) => p.object_key)).size; d.tep_khong_con_ai_dung = [...bo].filter((t) => !giu.has(t)).length;
console.log("bản chép", luc); console.log("A ảnh công khai:", JSON.stringify(d));
const coCong = new Set(cong.map((p) => p.tin)); const moc = new Date(luc).getTime();
const nhom = (ten, loc) => { const r = { tin: 0, co_tep: 0, co_dong_cong_khai: 0, dung_anh_cua_minh: 0, da_xet_moi_anh_bi_loai: 0, chua_xet: 0 };
  for (const [id, t] of tin) { if (tinAnh.has(id) || !t.vao || !loc(t.vao.getTime())) continue; r.tin++; const cs = cua.get(id) ?? []; if (!cs.length) continue; r.co_tep++;
    if (coCong.has(id)) r.co_dong_cong_khai++; if (dung.has(id)) { r.dung_anh_cua_minh++; continue; }
    const xet = cs.filter((x) => kk.has(x.media_key) || ks.has(x.sha256)); if (xet.length) r.da_xet_moi_anh_bi_loai++; else r.chua_xet++; }
  console.log(ten, JSON.stringify(r)); };
nhom("B 7 ngày:", (v) => v > moc - 7 * 864e5); nhom("B sau 18/12 16:17Z:", (v) => v > Date.parse("2026-12-18T16:17Z")); nhom("B mọi tin:", () => true);
const goi = (tran, loc) => { const s = new Set(); let anh = 0; for (const [id, cs] of cua) { if (tinAnh.has(id) || !loc(id)) continue; for (const r of [...cs].sort((a, b) => a.media_order - b.media_order).slice(0, tran)) { anh++; if (!ks.has(r.sha256)) s.add(r.sha256 ?? r.media_key); } } return { anh, noi_dung_chua_xet: s.size }; };
console.log("C cả bộ 8, mọi tin:", JSON.stringify(goi(8, () => true)), "| ảnh đầu, tin chưa có ảnh đúng:", JSON.stringify(goi(1, (id) => !dung.has(id))));
const tuan = (id) => { const v = tin.get(id)?.vao; return v && v >= new Date("2026-12-18T17:00Z") && v < new Date("2026-12-25T17:00Z"); };
console.log("C tin vào 19–25/12: cả bộ 8", JSON.stringify(goi(8, tuan)), "| ảnh đầu", JSON.stringify(goi(1, tuan)));
await c.query("ROLLBACK"); await c.end();
