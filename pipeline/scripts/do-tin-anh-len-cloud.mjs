// do-tin-anh-len-cloud.mjs — HT69 chan-tin-anh-len-cloud E8 · AC-8: số dòng lượt đồng bộ sẽ gửi ở media_public và offer_area_band, trước và
// sau bộ lọc tin ảnh, đo bằng câu đọc THẬT của sync-cloud (localReadSql). CHỈ ĐỌC (giao dịch REPEATABLE READ READ ONLY), không gọi cloud,
// chỉ in số đếm.
//   node pipeline/scripts/do-tin-anh-len-cloud.mjs --db oneinvest_may_thu      (bản chép ở M5)
//   node pipeline/scripts/do-tin-anh-len-cloud.mjs --db oneinvest              (DB máy thu, dưới khoá s4, ngay trước khi gộp)
// «Dòng tin ảnh» đếm độc lập: lấy bài đã nhận từ s03_image_post_reads rồi so mảng bài của tin bằng JS — không qua view 119, không qua
// IMAGE_ONLY_ROWS. Thoát 0 đạt · 1 lệch (nêu bảng) · 2 gọi sai · 3 không đo được (media_public không có dòng tin ảnh nào).
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import * as SYNC from "../sync-cloud.mjs";

const BANG = { media_public: "resource_record_key", offer_area_band: "offer_id" };

/**
 * @param {import("pg").Client} client
 * @param {{ sync?: typeof SYNC }} [o] `sync`: mô-đun đồng bộ (bản sao cho chiều đỏ)
 * @returns {Promise<{ bang: Array<{ bang: string, truoc: number, sau: number, tinAnh: number, sot: number, mat: number }>, tinAnhSong: number, moc: string|null, ma: 0|1|3, lech: string[] }>}
 */
export async function doTinAnh(client, { sync = SYNC } = {}) {
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const nhan = new Set((await client.query("SELECT post_id FROM s03_image_post_reads WHERE outcome = 'accepted'")).rows.map((r) => r.post_id));
    const { rows: tin } = await client.query("SELECT offer_id, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL");
    const laAnh = new Set(tin.filter((t) => t.post_ids?.length && t.post_ids.every((p) => nhan.has(p))).map((t) => t.offer_id));
    const moc = (await client.query("SELECT max(last_seen)::text AS t FROM sale_offer_records")).rows[0].t;
    const loc = await sync.locTinAnh(client);
    const doc = async (t, coAnh) => (await client.query(sync.localReadSql(t, "*", { coAnh }))).rows.map((r) => JSON.parse(r.j)[BANG[t]]);
    const bang = [];
    for (const t of Object.keys(BANG)) {
      const truoc = await doc(t, false);
      const sau = await doc(t, loc.coAnh);
      const dem = (ds, anh) => ds.filter((x) => laAnh.has(x) === anh).length;
      bang.push({ bang: t, truoc: truoc.length, sau: sau.length, tinAnh: dem(truoc, true), sot: dem(sau, true), mat: dem(truoc, false) - dem(sau, false) });
    }
    const lech = bang.filter((b) => b.sot !== 0 || b.mat !== 0 || b.truoc - b.sau !== b.tinAnh).map((b) => b.bang);
    const mu = bang.find((b) => b.bang === "media_public").tinAnh === 0;
    return { bang, tinAnhSong: laAnh.size, moc, lech, ma: lech.length ? 1 : mu ? 3 : 0 };
  } finally { await client.query("ROLLBACK"); }
}

async function main() {
  const i = process.argv.indexOf("--db");
  const db = i > 0 ? process.argv[i + 1] : "";
  if (!/^oneinvest(_[a-z0-9_]+)?$/.test(db ?? "")) { console.error("do-tin-anh-len-cloud: cần --db <oneinvest | oneinvest_…>"); process.exitCode = 2; return; }
  const u = new URL(process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest");
  u.pathname = `/${db}`;
  const client = new pg.Client({ connectionString: u.toString(), options: "-c default_transaction_read_only=on" });
  await client.connect();
  try {
    const r = await doTinAnh(client);
    console.log(`DB ${db}, tin mới nhất ${r.moc}; tin đọc từ ảnh đang chào: ${r.tinAnhSong}`);
    for (const b of r.bang) console.log(`${b.bang}: trước ${b.truoc} → sau ${b.sau} · dòng tin ảnh (đếm độc lập) ${b.tinAnh} · còn sót ${b.sot} · tin thường mất ${b.mat}`);
    if (r.ma === 1) console.error(`LỆCH ở ${r.lech.join(", ")}`);
    if (r.ma === 3) console.error("không đo được: media_public không có dòng tin ảnh nào — thước không thấy lỗi để bắt");
    process.exitCode = r.ma;
  } finally { await client.end(); }
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
