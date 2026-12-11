// nhan-ghep-sai.mjs — E11 (AC-9): cấy hay bớt một nhãn «Ghép sai» (case_kind ghep-sai) trên DB thử oneinvest_gt2_*. Rào main theo argv[1].
//   node nhan-ghep-sai.mjs cay <lát>   thêm một dòng eval_label_cases ghep-sai lên thẻ đầu tiên của lát có ảnh ghép; in item_id
//   node nhan-ghep-sai.mjs bot         xoá một dòng ghep-sai trên thẻ có ảnh ghép (dòng mới nhất); in item_id
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const [lenh, lat] = process.argv.slice(2);
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_gt2_[a-z0-9_]+$/.test(ten)) { console.error(`nhan-ghep-sai: DATABASE_URL phải trỏ DB thử oneinvest_gt2_* (đang: localhost:5433/${ten || "?"})`); process.exit(2); }
  const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const CO_GHEP = `i.ghep->>'chu_ref' IS NOT NULL AND jsonb_array_length(coalesce(i.ghep->'anh_refs', '[]'::jsonb)) > 0`;
  try {
    let r;
    if (lenh === "cay") {
      r = await c.query(
        `INSERT INTO eval_label_cases (item_id, labeler_id, case_kind, note)
         SELECT i.item_id, 'gt2-probe', 'ghep-sai', NULL FROM eval_label_items i WHERE i.lat = $1 AND ${CO_GHEP}
         ORDER BY i.item_id LIMIT 1 RETURNING item_id::text`, [lat]);
    } else if (lenh === "bot") {
      r = await c.query(
        `DELETE FROM eval_label_cases WHERE id = (
           SELECT k.id FROM eval_label_cases k JOIN eval_label_items i USING (item_id)
           WHERE k.case_kind = 'ghep-sai' AND ${CO_GHEP} ORDER BY k.id DESC LIMIT 1) RETURNING item_id::text`);
    } else throw new Error(`lệnh lạ: ${lenh}`);
    if (!r.rowCount) { console.error(`  ${lenh}: không có dòng nào`); process.exitCode = 1; }
    else console.log(`  ${lenh} một nhãn Ghép sai · item_id ${r.rows[0].item_id}`);
  } finally {
    await c.end();
  }
}
