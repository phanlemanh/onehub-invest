// soat-thieu-khong-chu.mjs — GT2 vòng 6 (phán GS): soát ảnh mà luật so transform CŨ của do-lan-dang đòi thêm vì đọc lần đăng theo
// mọi post_id của tin, không chỉ bài chữ. Mỗi ảnh như vậy phải thuộc một tin mà MỌI post_id là bài chỉ có ảnh (tin GT9 đúc từ bài
// chỉ-ảnh) và thuộc lần đăng không bài chữ; ảnh nào khác là lỗi thật của transform. Chỉ đọc (READ ONLY, statement_timeout 60 s).
// Chỉ in số, offer_id, post_id — không chữ bài, tên nhóm, tên người. Thoát 0 = mọi ảnh thuộc tin GT9 chỉ-ảnh; 1 = có ảnh khác; 3 = 0 ảnh.
//   DATABASE_URL=<bản chép trên M5> node _acceptance/lop-bai-dang-chung/probes/soat-thieu-khong-chu.mjs
// Rào main theo argv[1]: chỉ chạy khi gọi thẳng; kiểm cú pháp bằng node --check, không import.
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const nap = (p) => import(pathToFileURL(join(GOC, p)).href);

async function soat(c) {
  const { loadStgPosts } = await nap("pipeline/lib/test-posts.mjs");
  const { docAlbum, kemAlbum, lanDang } = await nap("pipeline/lib/lan-dang.mjs");
  const { laChiAnh } = await nap("pipeline/lib/gop-anh.mjs");
  const { posts: bai } = await loadStgPosts(c, "zalo");
  const posts = kemAlbum(bai, await docAlbum(c));
  const theoId = new Map(posts.map((p) => [p.post_id, p]));
  const kq = lanDang(posts);
  const { rows: tin } = await c.query(`SELECT offer_id::text AS offer_id, post_ids FROM sale_offers WHERE source = 'S03' ORDER BY offer_id`);
  const { rows: media } = await c.query(
    `SELECT resource_record_key::text AS offer_id, originating_system_resource_record_key AS post_id
     FROM media WHERE resource_record_key::text = ANY($1::text[])`, [tin.map((t) => t.offer_id)]);
  const coMedia = new Set(media.map((m) => `${m.offer_id}|${m.post_id}`));
  let so = 0, gt9 = 0, khac = 0, dau = null, tinGt9 = new Set();
  for (const t of tin) {
    const rieng = new Set(t.post_ids ?? []);
    const cu = new Set(), moi = new Set();
    for (const id of rieng) {
      const l = kq.lan.get(id);
      for (const a of l?.anh_refs ?? []) { cu.add(a); if (l.chu_ref === id) moi.add(a); }
    }
    for (const a of cu) {
      if (moi.has(a) || rieng.has(a) || coMedia.has(`${t.offer_id}|${a}`)) continue;
      so++;
      const l = kq.lan.get(kq.theoBai.get(a)?.lan_id);
      const chiAnh = [...rieng].every((id) => theoId.has(id) && laChiAnh(theoId.get(id).text));
      if (l && l.chu_ref == null && chiAnh) { gt9++; tinGt9.add(t.offer_id); } else { khac++; dau ??= `${t.offer_id}/${a}`; }
    }
  }
  return { so, gt9, khac, dau, so_tin_gt9: tinGt9.size };
}

async function main() {
  const require = createRequire(join(GOC, "pipeline/package.json"));
  const pg = require("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  let r;
  try {
    await c.query("BEGIN READ ONLY");
    await c.query("SET LOCAL statement_timeout = '60s'");
    r = await soat(c);
    await c.query("COMMIT");
  } finally {
    await c.end();
  }
  console.log(`ảnh luật cũ đòi thêm (chưa trừ ảnh không tệp hay trùng ảnh riêng): ${r.so} · thuộc tin GT9 chỉ-ảnh, lần không chữ: ${r.gt9} (${r.so_tin_gt9} tin) · khác: ${r.khac}${r.dau ? ` · đầu ${r.dau}` : ""}`);
  if (r.so === 0) process.exit(3);
  if (r.khac > 0) process.exit(1);
}

const laMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (laMain) {
  if (!process.env.DATABASE_URL) { console.error("soat-thieu-khong-chu: cần DATABASE_URL trỏ bản chép trên M5"); process.exit(2); }
  main().catch((e) => { console.error(`soat-thieu-khong-chu: ${e.message}`); process.exit(2); });
}
