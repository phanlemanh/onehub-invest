#!/usr/bin/env node
// kiem-ap.mjs: kiểm sau khi thử khoá trợ lý trên DB máy thu (NB6). Chỉ đọc DB, chỉ in số đếm.
//   node kiem-ap.mjs chup <tệp>   trước khi áp     node kiem-ap.mjs so <tệp>   sau khi áp. Thoát 0 khớp · 1 lệch · 2 gọi sai
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KHOA = "tro-ly-gan-nhan-thu";
const [viec, tep] = process.argv.slice(2);
if (!["chup", "so"].includes(viec) || !tep || !process.env.DATABASE_URL) { console.error("dùng: DATABASE_URL=… node kiem-ap.mjs chup|so <tệp>"); process.exit(2); }
const pg = createRequire(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on" });
await c.connect();
/** Nhãn đã có lúc chụp phải còn nguyên; người vẫn có thể lưu thêm trong lúc áp, nên nhãn mới chỉ đếm nhãn do máy lưu. */
const doc = async (toiId) => (await c.query(
  `SELECT (SELECT count(*)::int FROM eval_label_batches) AS lo, (SELECT count(*)::int FROM ops_audit WHERE action = 'label.batch_submit') AS so,
          (SELECT count(*)::int FROM machine_tokens WHERE 'labels:submit' = ANY (scopes) AND revoked_at IS NULL) AS song,
          (SELECT count(*)::int FROM eval_labels WHERE saved_by = 'machine') AS may, n.dong, n.toi_id, n.bam
     FROM (SELECT count(*)::int AS dong, coalesce(max(id), 0)::text AS toi_id, md5(coalesce(string_agg(md5(l::text), '' ORDER BY id), '')) AS bam FROM eval_labels l WHERE $1::bigint IS NULL OR id <= $1) n`, [toiId])).rows[0];
try {
  if (viec === "chup") {
    const x = await doc(null);
    writeFileSync(tep, JSON.stringify(x));
    console.log(`trước khi áp: ${x.dong} dòng nhãn, ${x.lo} lô, ${x.song} khoá nộp nhãn còn hiệu lực`);
  } else {
    const cu = JSON.parse(readFileSync(tep, "utf8")), x = await doc(cu.toi_id);
    const { rows: [k] } = await c.query("SELECT count(*) FILTER (WHERE revoked_at IS NOT NULL AND last_used_at IS NOT NULL)::int AS xong FROM machine_tokens WHERE name = $1", [KHOA]);
    console.log(`${k.xong} khoá thử đã thu hồi, có giờ dùng · ${x.song} khoá nộp nhãn còn hiệu lực · ${x.lo - cu.lo} lô thêm · ${x.may - cu.may} nhãn máy lưu thêm · ${x.so - cu.so} dòng sổ nộp lô thêm`);
    const lech = [];
    if (k.xong !== 1) lech.push("khoá thử chưa dùng hoặc chưa thu hồi");
    if (x.song !== 0) lech.push("còn khoá nộp nhãn sống");
    if (x.lo !== cu.lo || x.may !== cu.may || x.so !== cu.so) lech.push("lô, nhãn máy hay sổ nộp lô tăng");
    if (x.bam !== cu.bam || x.dong !== cu.dong) lech.push("nhãn cũ đổi");
    if (existsSync(path.join(homedir(), ".oneinvest", `${KHOA}.token`))) lech.push("tệp khoá thử còn trên đĩa");
    console.log(lech.length ? `LỆCH: ${lech.join("; ")}` : "khớp: khoá thử đã chết, không lô nào vào, nhãn cũ còn nguyên");
    process.exitCode = lech.length ? 1 : 0;
  }
} finally { await c.end(); }
