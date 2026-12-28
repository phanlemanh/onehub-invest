// man-nap.mjs — E7, E9: dựng DB màn thử của GT19 trên cụm dùng một lần (DBV_PG_SERVER), in một dòng DATABASE_URL=. Mọi tên, số là bịa.
// Nhóm máy gom ba tin hai người (g1, g2, g3) · căn S06 nối nhà hai tin (s06a, s06b) · tin một mình (le) · 40 tin nền đắt hơn.
import { dbCa, dungMau, duAn, can, tin, tinS06, M } from "../../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs";
import { xepHangGia } from "../../../pipeline/xep-hang-gia.mjs";

if (!process.env.DBV_PG_SERVER || /:5433(\/|$)/.test(process.env.DBV_PG_SERVER)) { console.error("man-nap: chỉ chạy trên cụm dùng một lần (DBV_PG_SERVER, không phải :5433)"); process.exit(2); }
await dungMau();
const c = await dbCa();
await c.query("SET jit = off");
const T = "vn-gt19-tinh", W = "vn-gt19-phuong";
await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh Thử', 'vn'), ($2, $1, 'submarket', 'Phường Thử', 'vn')`, [T, W]);
await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt19m-snap', 'vn', 'gt19-thu', '{}'::jsonb)`);
const d = await duAn(c, { ten: "Khu Thử Một" });
const mot = (id, tr) => tin(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: tr * M });
for (let i = 0; i < 40; i++) await mot(`nen-${String(i).padStart(2, "0")}`, 50 + i / 2);
const rieng = (id) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
for (const [id, chu, nguoi, tr, toa] of [["g3", "Mã Z12345", "Người Thử Một", 39.5, "T2"], ["g1", "căn góc #Z12345", "Người Thử Hai Có Tên Khá Dài Để Soát Chỗ Hẹp", 40.5, null], ["g2", "Z12345", "Người Thử Một", 40, "T2"], ["le", "", "Người Thử Ba", 41, "T5"]]) {
  await mot(id, tr);
  await c.query(`UPDATE sale_offer_records SET seller_ref = $2, seller_name = $2, block_raw = $3 WHERE offer_id = $1`, [id, nguoi, toa]);
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, sender_id, posted_at) VALUES ($1 || '-b0', 'gt19m-snap', $2, 'Nhóm Thử', $3, now())`, [id, `${chu} ${rieng(id)}`, nguoi]);
}
for (const [id, nguoi, tr] of [["s06a", "Người Thử Bốn", 40], ["s06b", "Người Thử Năm", 40.2]]) {
  await tinS06(c, { id, duAn: d, phuong: W, m2: 60, pn: 2, perm2: tr * M });
  await c.query(`UPDATE sale_offer_records SET seller_name = $2 WHERE offer_id = $1`, [id, nguoi]);
}
await can(c, ["s06a", "s06b"]);
await xepHangGia(c, { log: () => {} });
const { rows: [n] } = await c.query(`SELECT count(*)::int AS n, current_database() AS db FROM offer_price_rank WHERE same_home_group IS NOT NULL`);
if (n.n !== 3) { console.error(`man-nap: nhóm phải có ba tin, đang ${n.n}`); process.exit(3); }
await c.end();
console.log(`DATABASE_URL=${process.env.DBV_PG_SERVER}/${n.db}`);
