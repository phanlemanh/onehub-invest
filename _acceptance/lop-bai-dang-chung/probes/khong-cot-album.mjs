// khong-cot-album.mjs — E12 (AC-10) vòng 2: docAlbum chạy câu SQL thật trên DB của lượt (db-thu --chay, chép từ bản mẫu — trên M5
// là bản chép DB máy thu), không client giả. Mỗi ca một giao dịch BEGIN…ROLLBACK nên DB của lượt không đổi sau ca:
//   nguyen-trang  — DB như bản chép: docAlbum không lỗi, in số bài có khoá album.
//   chua-co-cot   — DROP COLUMN album_meta trong giao dịch: Map rỗng, không lỗi.
//   co-cot-null   — áp 077 (IF NOT EXISTS) rồi đặt NULL mọi giá trị: Map rỗng.
//   co-gia-tri    — cấy khoá album qua bộ nạp GT0 (albumMetaOf) vào hai bài ảnh, và một bài chỉ dòng CŨ có khoá (dòng mới nhất NULL):
//                   Map đúng hai bài, giá trị bằng đúng khoá đã cấy; bài dòng cũ vắng (đối chứng dương, DISTINCT ON dòng mới nhất).
// Chỉ in tên ca, số đếm, mã bài giả. Rào main theo argv[1]: import tệp này không chạy gì.
//   node khong-cot-album.mjs --goc <thư mục kho có lib cần đo>   (DATABASE_URL phải là DB oneinvest_suite_gt2_*)
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CA = ["nguyen-trang", "chua-co-cot", "co-cot-null", "co-gia-tri"];

async function moiCa(c, ca, { docAlbum, albumMetaOf, mig }) {
  if (ca === "nguyen-trang") {
    const m = await docAlbum(c);
    return { ok: m instanceof Map, so: m.size };
  }
  if (ca === "chua-co-cot") {
    await c.query("ALTER TABLE stg_zalo_posts DROP COLUMN IF EXISTS album_meta");
    const m = await docAlbum(c);
    return { ok: m instanceof Map && m.size === 0, so: m.size };
  }
  await c.query(mig);
  await c.query("UPDATE stg_zalo_posts SET album_meta = NULL WHERE album_meta IS NOT NULL");
  if (ca === "co-cot-null") {
    const m = await docAlbum(c);
    return { ok: m.size === 0, so: m.size };
  }
  // co-gia-tri: ba bài ảnh có thật trong bản chép (bài có ≥ 2 dòng thu cho ca dòng cũ).
  const { rows: anh } = await c.query(`SELECT post_id FROM stg_zalo_posts GROUP BY post_id ORDER BY post_id LIMIT 2`);
  const { rows: cu } = await c.query(`SELECT post_id FROM stg_zalo_posts GROUP BY post_id HAVING count(DISTINCT captured_at) >= 2
    ORDER BY post_id LIMIT 1`);
  if (anh.length < 2 || !cu.length) return { ok: false, so: 0, ly_do: "bản chép thiếu bài để cấy" };
  const meta = (i) => albumMetaOf({ meta: { albumMeta: { group_layout_id: `gt2-e12-${i}`, id_in_group: String(i + 1), total_item_in_group: 2 } } });
  const mong = new Map();
  for (const [i, r] of anh.entries()) {
    if (r.post_id === cu[0].post_id) continue;
    await c.query("UPDATE stg_zalo_posts SET album_meta = $2 WHERE post_id = $1", [r.post_id, meta(i)]);
    mong.set(r.post_id, meta(i));
  }
  await c.query(`UPDATE stg_zalo_posts SET album_meta = $2 WHERE post_id = $1 AND captured_at < (
    SELECT max(captured_at) FROM stg_zalo_posts WHERE post_id = $1)`, [cu[0].post_id, meta(9)]);
  const m = await docAlbum(c);
  const dung = m.size === mong.size && mong.size > 0 && [...mong].every(([k, v]) => JSON.stringify(m.get(k)) === JSON.stringify(v));
  return { ok: dung && !m.has(cu[0].post_id), so: m.size, ly_do: m.has(cu[0].post_id) ? "đọc khoá ở dòng cũ" : dung ? null : "giá trị đọc khác khoá đã cấy" };
}

export async function chay(goc, url = process.env.DATABASE_URL ?? "") {
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_suite_gt2_[a-z0-9_]+$/.test(ten)) throw new Error(`DATABASE_URL phải trỏ DB của lượt oneinvest_suite_gt2_* (đang: ${ten || "?"})`);
  const { docAlbum } = await import(pathToFileURL(join(goc, "pipeline/lib/lan-dang.mjs")).href);
  const { albumMetaOf } = await import(pathToFileURL(join(process.cwd(), "pipeline/import-airbnb.mjs")).href);
  const mig = readFileSync(join(process.cwd(), "db/migrations/077_stg_s03_album_meta.sql"), "utf8");
  const pg = createRequire(join(process.cwd(), "pipeline/package.json"))("pg");
  let do_ = 0;
  for (const ca of CA) {
    const c = new pg.Client({ connectionString: url });
    await c.connect();
    try {
      await c.query("BEGIN");
      const r = await moiCa(c, ca, { docAlbum, albumMetaOf, mig });
      console.log(`  ca ${ca}: ${r.ok ? "xanh" : "ĐỎ"} · số bài có khoá ${r.so}${r.ly_do ? ` · ${r.ly_do}` : ""}`);
      if (!r.ok) do_++;
    } catch (e) {
      console.log(`  ca ${ca}: ĐỎ · lỗi ${String(e.message).slice(0, 80)}`);
      do_++;
    } finally {
      await c.query("ROLLBACK").catch(() => {});
      await c.end();
    }
  }
  return do_;
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const a = process.argv.slice(2);
  const goc = a[a.indexOf("--goc") + 1];
  process.exitCode = (await chay(goc)) ? 1 : 0;
}
