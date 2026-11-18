// Đo trên bản chép oneinvest_u1_gt10: chạy transform hiện tại rồi nguyên mẫu, so tin. Chỉ in số.
import { execFileSync } from "node:child_process";
import pg from "<goc-kho>/pipeline/node_modules/pg/lib/index.js";
import * as cu from "<goc-kho>/pipeline/transform-zalo.mjs";
import * as moi from "<thu-muc-nguyen-mau>/proto.mjs";
const BAN = "oneinvest_u1_gt10";
execFileSync("bash", ["<goc-kho>/db/db-thu.sh", BAN], { stdio: ["ignore", "ignore", "inherit"] });
const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/" + BAN }); await c.connect();
const log = console.log; const chay = async (m) => { console.log = () => {}; await c.query("BEGIN"); try { await m.runTransformZalo(c); await c.query("COMMIT"); } catch (e) { await c.query("ROLLBACK"); throw e; } finally { console.log = log; } };
const chup = async () => new Map((await c.query("SELECT o.offer_id, o.kind, o.price_vnd::text price, o.area_m2::text dt, o.bedrooms, o.offer_status status, o.retired_at::text nghi, o.first_seen::date::text ngay, p.project_node_id::text du_an FROM sale_offers o LEFT JOIN offer_project p ON p.offer_id=o.offer_id AND p.status='mot_du_an' WHERE o.source='S03'")).rows.map((r) => [r.offer_id, r]));
await chay(cu); const A = await chup(); await chay(cu); const A2 = await chup(); await chay(moi); const B = await chup();
const song = (r) => r && r.nghi == null; const kq = { tin_A: A.size, tin_B: B.size, on_dinh_A_A2_khac: [...A].filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(A2.get(k))).length };
const khu = { "1": "OP1", "16": "GP" }; const dem = (k) => (kq[k] = (kq[k] ?? 0) + 1);
for (const [id, a] of A2) { const b = B.get(id); const k = khu[a.du_an]; if (song(a) && !song(b)) { dem("tin_song_mat"); if (k) dem("tin_song_mat_" + k); } if (b && a.price !== b.price) { dem("doi_gia_giu_ma"); if (k) dem("doi_gia_giu_ma_" + k); } if (b && a.bedrooms !== b.bedrooms) dem("doi_pn_giu_ma"); if (b && a.kind !== b.kind) dem("doi_loai_giu_ma"); }
const ngay = {}; for (const [id, b] of B) if (!A2.has(id)) { dem("tin_moi"); if (song(b)) dem("tin_moi_song"); const k = khu[b.du_an]; if (k) dem("tin_moi_" + k); ngay[b.ngay] = (ngay[b.ngay] ?? 0) + 1; }
const d14 = Object.entries(ngay).sort().slice(-14); kq.tin_moi_14_ngay_gan_nhat = d14.reduce((s, [, n]) => s + n, 0); kq.so_ngay = d14.length;
log(JSON.stringify(kq, null, 1)); await c.end();
