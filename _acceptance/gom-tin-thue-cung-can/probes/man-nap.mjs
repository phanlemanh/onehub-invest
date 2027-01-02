// man-nap.mjs — E7: dựng DB màn thử của GT21 (mục Thuê) trên cụm dùng một lần (DBV_PG_SERVER), in một dòng DATABASE_URL=. Mọi tên, số là bịa.
// Nhóm ba tin thuê hai người (g1, g2, g3) · tin một mình (le) · 40 tin nền đắt hơn.
import { dbCa, dungMau, duAn, tin, M } from "../../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs";
import { xepHangGia } from "../../../pipeline/xep-hang-gia.mjs";

if (!process.env.DBV_PG_SERVER || /:5433(\/|$)/.test(process.env.DBV_PG_SERVER)) { console.error("man-nap: chỉ chạy trên cụm dùng một lần (DBV_PG_SERVER, không phải :5433)"); process.exit(2); }
await dungMau();
const c = await dbCa();
await c.query("SET jit = off");
const T = "vn-gt21-tinh", W = "vn-gt21-phuong";
await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh Thử', 'vn'), ($2, $1, 'submarket', 'Phường Thử', 'vn')`, [T, W]);
await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt21m-snap', 'vn', 'gt21-thu', '{}'::jsonb)`);
const d = await duAn(c, { ten: "Khu Thử Một" });
const mot = (id, trieu) => tin(c, { id, duAn: d, phuong: W, kind: "rent_lt", pn: 2, gia: trieu * M });
for (let i = 0; i < 40; i++) await mot(`nen-${String(i).padStart(2, "0")}`, 10 + i / 10);
const rieng = (id) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
// Ba tin thiếu m², chữ khác nhau, hai người, chung một tệp ảnh. «le» cùng giá, ảnh khác nên đứng một mình.
for (const [id, nguoi, trieu, anh] of [["g3", "Người Thử Một", 8, "chung"], ["g1", "Người Thử Hai Có Tên Khá Dài Để Soát Chỗ Hẹp", 8.1, "chung"], ["g2", "Người Thử Một", 8, "chung"], ["le", "Người Thử Ba", 8.1, "khac"]]) {
  await mot(id, trieu);
  await c.query(`UPDATE sale_offer_records SET seller_ref = $2, seller_name = $2 WHERE offer_id = $1`, [id, nguoi]);
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at, media_files) VALUES ($1 || '-b0', 'gt21m-snap', $2, 'Nhóm Thử', $3, now(), $4)`, [id, rieng(id), nguoi, JSON.stringify([{ url: "u", sha256: anh }])]);
}
await xepHangGia(c, { log: () => {} });
const { rows: [n] } = await c.query(`SELECT count(*)::int AS n, current_database() AS db FROM offer_price_rank WHERE same_home_group IS NOT NULL`);
if (n.n !== 3) { console.error(`man-nap: nhóm phải có ba tin, đang ${n.n}`); process.exit(3); }
await c.end();
console.log(`DATABASE_URL=${process.env.DBV_PG_SERVER}/${n.db}`);
