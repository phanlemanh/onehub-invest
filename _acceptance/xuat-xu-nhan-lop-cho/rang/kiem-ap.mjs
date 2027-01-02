#!/usr/bin/env node
// kiem-ap.mjs — kiểm sau khi áp NB2: nhãn cũ còn nguyên, xuất xứ ghi đúng số. Chỉ đọc DB, chỉ in số đếm.
//   node kiem-ap.mjs chup <tệp>   trước khi áp: số thẻ, số dòng, băm các cột cũ
//   node kiem-ap.mjs so <tệp>     sau khi áp: so với tệp đã chụp. Thoát 0 khớp · 1 lệch · 2 gọi sai
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pg = createRequire(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../pipeline/package.json"))("pg");
const MAY = 564, NGUOI = 134;
const [viec, tep] = process.argv.slice(2);
if (!["chup", "so"].includes(viec) || !tep || !process.env.DATABASE_URL) { console.error("dùng: DATABASE_URL=… node kiem-ap.mjs chup|so <tệp>"); process.exit(2); }

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const cotCu = async (toiId) => (await c.query(
  `SELECT count(*)::int AS dong, count(DISTINCT item_id)::int AS the, coalesce(max(id), 0)::text AS toi_id,
          md5(coalesce(string_agg(md5(jsonb_build_array(id, item_id, labeler_id, field, value, not_stated, basis, labeled_at)::text), '' ORDER BY id), '')) AS bam
     FROM eval_labels WHERE $1::bigint IS NULL OR id <= $1`, [toiId])).rows[0];
try {
  if (viec === "chup") {
    const x = await cotCu(null);
    writeFileSync(tep, JSON.stringify(x));
    console.log(`trước khi áp: ${x.the} thẻ có nhãn, ${x.dong} dòng nhãn`);
  } else {
    const cu = JSON.parse(readFileSync(tep, "utf8")), nay = await cotCu(cu.toi_id);
    const { rows: [x] } = await c.query(
      `SELECT count(DISTINCT item_id) FILTER (WHERE id <= $1 AND saved_by = 'machine')::int AS may, count(DISTINCT item_id) FILTER (WHERE id <= $1 AND saved_by = 'human')::int AS nguoi,
              count(DISTINCT item_id) FILTER (WHERE id <= $1 AND saved_by = 'unknown')::int AS khong_ro, count(DISTINCT item_id) FILTER (WHERE id > $1)::int AS moi,
              count(DISTINCT item_id) FILTER (WHERE id > $1 AND saved_by = 'unknown')::int AS moi_khong_ro, (SELECT count(*)::int FROM eval_label_batches) AS lo FROM eval_labels`, [cu.toi_id]);
    console.log(`máy lưu ${x.may} thẻ · người lưu ${x.nguoi} thẻ · không rõ ${x.khong_ro} thẻ · ${x.lo} lô · nhãn mới sau lúc chụp ${x.moi} thẻ, ${x.moi_khong_ro} thẻ không rõ`);
    const lech = [];
    if (JSON.stringify(nay) !== JSON.stringify(cu)) lech.push("nhãn cũ đổi");
    if (x.may !== MAY || x.nguoi !== NGUOI || x.khong_ro !== cu.the - MAY - NGUOI) lech.push("số thẻ theo người lưu khác số chạy thử");
    if (x.lo !== 0) lech.push("đã có lô");
    console.log(lech.length ? `LỆCH: ${lech.join("; ")}` : "khớp: nhãn cũ còn nguyên, xuất xứ đúng số chạy thử");
    process.exitCode = lech.length ? 1 : 0;
  }
} finally {
  await c.end();
}
