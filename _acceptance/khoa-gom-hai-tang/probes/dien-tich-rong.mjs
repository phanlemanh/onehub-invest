#!/usr/bin/env node
// GT5 vòng 5, mục ngoài hợp đồng (high): khi bật gom hai tầng, tin gộp lấy diện tích, giá/m², độ tin cậy từ bài đầu theo thứ tự đọc,
// nên tin có thể ra diện tích rỗng dù một bài khác của tin có diện tích. Probe ĐẾM số tin bị ảnh hưởng trên bản chép DB máy thu.
//
// Chạy trên DB lượt (M5): db/db-thu.sh oneinvest_suite_<x> --chay node _acceptance/khoa-gom-hai-tang/probes/dien-tich-rong.mjs [--ra <json>]
// Cả lượt nạp chạy trong BEGIN … ROLLBACK: không để lại gì trên DB lượt. Từ chối DB không mang tên oneinvest_suite_* / oneinvest_gt5_*.
// Đầu ra chỉ có con số (không mã tin, không chữ bài, không tên, không số điện thoại).
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const URL_ = process.env.DATABASE_URL ?? "";
const ten = URL_.replace(/\?.*$/, "").split("/").pop();
if (!/^oneinvest_(suite|gt5)_[a-z0-9_]+$/.test(ten)) { console.error(`từ chối: DB «${ten}» không phải DB lượt`); process.exit(2); }
const iRa = process.argv.indexOf("--ra");
const RA = iRa > 0 ? process.argv[iRa + 1] : null;

const pg = (await import(join(ROOT, "pipeline/node_modules/pg/lib/index.js"))).default;
const T = await import(join(ROOT, "pipeline/transform-zalo.mjs"));
const { writeOffers } = await import(join(ROOT, "pipeline/lib/write-offers.mjs"));

const c = new pg.Client({ connectionString: URL_ });
await c.connect();
let rows = null;
const dem = {};
const cong = (k, n = 1) => { dem[k] = (dem[k] ?? 0) + n; };
try {
  await c.query("BEGIN");
  await T.runTransformZalo(c, {
    gom: "bat",
    bangDoi: join(mkdtempSync(join(tmpdir(), "gt5-dtr-")), "doi.tsv"),
    ghiTin: async (cl, src, r, opts) => { rows = r; return writeOffers(cl, src, r, opts); },
  });
  // Diện tích của từng bài theo đúng bộ đọc của transform (docBaiS03, mặc định như runTransformZalo).
  const ids = [...new Set(rows.flatMap((r) => r.post_ids ?? []))];
  const bai = (await c.query(
    `SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts WHERE post_id = ANY($1) ORDER BY post_id, captured_at DESC`, [ids])).rows;
  const dtBai = new Map(bai.map((b) => [b.post_id, T.docBaiS03(b.text ?? "").pr.areaM2 ?? null]));
  for (const r of rows) {
    const n = (r.post_ids ?? []).length;
    cong("tin_s03");
    if (n < 2) continue;
    cong("tin_tu_hai_bai");
    const coDt = r.post_ids.map((p) => dtBai.get(p)).filter((x) => x != null);
    if (r.area_m2 == null && coDt.length) {
      cong("tin_dt_rong_ma_co_bai_co_dt");
      if (r.price_perm2 == null) cong("tin_dt_rong_va_gia_m2_rong");
    }
    if (r.area_m2 == null && !coDt.length) cong("tin_dt_rong_moi_bai_deu_thieu");
    if (r.area_m2 != null && new Set(coDt).size > 1) cong("tin_bai_dt_khac_nhau");
  }
} finally {
  await c.query("ROLLBACK").catch(() => {});
  await c.end();
}
const ra = { db: ten, luc: new Date().toISOString(), dem };
console.log(JSON.stringify(ra));
if (RA) writeFileSync(RA, `${JSON.stringify(ra, null, 2)}\n`);
