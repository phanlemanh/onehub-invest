// moc-gio.mjs — cố định mốc giờ cho cả lượt E6 (CG22), ở phía probe: tập danh sách lọc theo `now() − 45 ngày`, lượt dài nên tin rời
// tập giữa chừng. Cách: hàm now() trong lược đồ riêng của DB thử, đứng trước pg_catalog ở search_path của mọi kết nối (PGOPTIONS, cả
// tiến trình con). Không sửa mã sản phẩm. search_path không che CURRENT_DATE, CURRENT_TIMESTAMP… và không che now() đã gắn trong view,
// nên hai thứ đó được kiểm riêng: quetGio (mã) và kiemView (view).
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const LUOC_DO = "cg22_moc";
export const PGOPTIONS = `-c search_path=${LUOC_DO},pg_catalog,public`;
/** Mã trên đường đọc của probe: câu SQL và mã dựng dòng. */
export const TEP_DOC = ["app/src/lib/deals.ts", "app/src/lib/deals-chi-tiet.ts", "app/src/lib/db.ts", "app/src/lib/ops/review-media.ts",
  "app/src/lib/source-roles.ts", "app/src/lib/mask-source-names.ts", "app/src/lib/ten-tin.ts", "app/src/lib/ops/people.ts"];
export const VIEW_DOC = ["sale_offers", "sellers"];
const KHONG_CHE = /\b(current_date|current_time|current_timestamp|localtime|localtimestamp|clock_timestamp|statement_timestamp|transaction_timestamp|timeofday)\b|Date\.now\s*\(|new Date\s*\(\s*\)|pg_catalog\.now/i;

/** Chỗ lấy giờ mà search_path không che được, theo dòng. */
export function quetGio(ma) {
  return ma.split("\n").flatMap((d, i) => {
    const m = d.replace(/\/\/.*$/, "").match(KHONG_CHE);
    return m ? [`dòng ${i + 1}: ${m[0]}`] : [];
  });
}
export function kiemMa(goc, doc = (f) => readFileSync(join(goc, f), "utf8")) {
  const loi = TEP_DOC.flatMap((f) => quetGio(doc(f)).map((x) => `${f} ${x}`));
  if (loi.length) throw new Error(`mốc giờ không che được: ${loi.join("; ")}`);
}
/** View trên đường đọc mang giờ trong định nghĩa thì không che được — now() trong view đã gắn cứng với pg_catalog. */
export async function kiemView(c) {
  for (const v of VIEW_DOC) {
    const { rows: [r] } = await c.query("SELECT pg_get_viewdef(to_regclass($1)) AS d", [`public.${v}`]);
    if (!r?.d) throw new Error(`mốc giờ: không có view ${v}`);
    if (KHONG_CHE.test(r.d) || /\bnow\s*\(/i.test(r.d)) throw new Error(`mốc giờ không che được: view ${v} lấy giờ hiện tại`);
  }
}
export function soIso(s) {
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}(:?\d{2})?)$/.test(s)) throw new Error(`mốc giờ phải có múi giờ, có «${s}»`);
  return s;
}
/** Đặt (hay đổi) mốc của DB thử; chỉ chạy trên kết nối của probe. Dời mốc là gọi lại với giờ khác. */
export async function datMoc(c, iso) {
  soIso(iso);
  await c.query(`CREATE SCHEMA IF NOT EXISTS ${LUOC_DO}`);
  await c.query(`CREATE OR REPLACE FUNCTION ${LUOC_DO}.now() RETURNS timestamptz LANGUAGE sql STABLE AS $$ SELECT '${iso}'::timestamptz $$`);
  await c.query(`SET search_path = ${LUOC_DO}, pg_catalog, public`);
}
/** Kết nối này phải thấy đúng mốc (và giờ thật vẫn khác mốc — không thì phép che không đo được gì). */
export async function kiemMoc(q, iso) {
  const { rows: [r] } = await q("SELECT now() = $1::timestamptz AS dung, pg_catalog.now() <> $1::timestamptz AS khac", [iso]);
  if (!r.dung) throw new Error("mốc giờ: kết nối không thấy mốc cố định");
  if (!r.khac) throw new Error("mốc giờ: giờ thật bằng mốc, phép kiểm không phân biệt được");
}
