#!/usr/bin/env node
// label-xuat-xu-ghi.mjs — NB2 xuat-xu-nhan-lop-cho: ghi xuất xứ cho nhãn cũ theo tệp rút gọn của label-xuat-xu-rut-so.mjs. Cần migration 188.
//   node pipeline/label-xuat-xu-ghi.mjs --tep <tệp.csv> --bam <sha256>          chạy thử, hoàn tác
//   node pipeline/label-xuat-xu-ghi.mjs --tep <tệp.csv> --bam <sha256> --ghi    ghi thật
// Chỉ chạm các cột xuất xứ; ô, giá trị, căn cứ, người gắn, giờ lưu so băm trước và sau trong cùng giao dịch, lệch thì hoàn tác. Nhãn của thẻ không
// có trong tệp giữ «không rõ». Lô của sổ không ghi vào batch_id (không có dòng lô). Chạy lại: 0 dòng đổi. Thoát 0 xong · 1 dừng, không đổi gì · 2 gọi sai.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { COT, docCsv } from "./label-xuat-xu-rut-so.mjs";

const loi = (cau) => { throw new Error(`label-xuat-xu-ghi: ${cau}`); };

/** Đọc tệp rút gọn: đúng băm, đúng bảy cột, giá trị trong danh sách, mỗi thẻ một dòng. */
export function docTepRutGon(tep, bam) {
  const chu = readFileSync(tep);
  if (createHash("sha256").update(chu).digest("hex") !== bam) loi("tệp rút gọn sai băm");
  const [dau, ...hang] = docCsv(chu.toString("utf8"));
  if (dau.join() !== COT.join()) loi(`tệp rút gọn phải có đúng bảy cột ${COT.join(", ")}`);
  const dong = hang.map((r) => Object.fromEntries(COT.map((c, i) => [c, r[i] ?? ""])));
  const hong = dong.filter((d) => !/^\d+$/.test(d.item_id) || !["human", "machine"].includes(d.saved_by));
  if (hong.length) loi(`${hong.length} dòng sai giá trị ở tệp rút gọn`);
  if (new Set(dong.map((d) => d.item_id)).size !== dong.length) loi("tệp rút gọn có thẻ lặp");
  return dong;
}

const BAM_COT_CU = `SELECT count(*)::int AS n, md5(coalesce(string_agg(md5(jsonb_build_array(id, item_id, labeler_id, field, value, not_stated, basis,
  labeled_at)::text), '' ORDER BY id), '')) AS bam FROM eval_labels`;

/** @returns {Promise<{ machine: number, human: number, khong_ro: number, doi: number }>} số thẻ theo người lưu và số dòng nhãn đổi */
export async function ghiXuatXu(c, dong, { ghi = false } = {}) {
  await c.query("BEGIN");
  try {
    await c.query("LOCK TABLE eval_labels IN SHARE ROW EXCLUSIVE MODE");
    await c.query(`CREATE TEMP TABLE nb2_rut ON COMMIT DROP AS
      SELECT lat, item_id, saved_by, nullif(draft_source, '') AS draft_source, nullif(model, '') AS model, nullif(reviewed_at, '')::timestamptz AS reviewed_at
        FROM jsonb_to_recordset($1::jsonb) AS x(lat text, item_id bigint, saved_by text, draft_source text, model text, reviewed_at text)`, [JSON.stringify(dong)]);
    const { rows: [k] } = await c.query(
      `SELECT count(*) FILTER (WHERE i.lat IS DISTINCT FROM r.lat)::int AS la,
              count(*) FILTER (WHERE i.lat = r.lat AND n.nguoi IS NULL)::int AS khong_nhan,
              count(*) FILTER (WHERE n.nguoi > 1)::int AS nhieu_nguoi, count(*) FILTER (WHERE n.luc_luu)::int AS luc_luu
         FROM nb2_rut r LEFT JOIN eval_label_items i USING (item_id)
         LEFT JOIN (SELECT item_id, count(DISTINCT labeler_id) AS nguoi, bool_or(provenance_basis IS NOT DISTINCT FROM 'at_save') AS luc_luu
                      FROM eval_labels GROUP BY item_id) n USING (item_id)`);
    if (k.la) loi(`${k.la} thẻ trong tệp không có ở DB hay sai lát`);
    if (k.khong_nhan) loi(`${k.khong_nhan} thẻ trong tệp chưa có nhãn nào`);
    if (k.nhieu_nguoi) loi(`${k.nhieu_nguoi} thẻ có hai người gắn: sổ không nói của ai`);
    if (k.luc_luu) loi(`${k.luc_luu} thẻ đã có xuất xứ ghi lúc lưu`);
    const { rows: [truoc] } = await c.query(BAM_COT_CU);
    const { rowCount: doi } = await c.query(
      `UPDATE eval_labels l SET saved_by = m.saved_by, draft_source = m.draft_source, model = m.model, reviewed_by = m.labeler_id, reviewed_at = m.gio, provenance_basis = 'ledger'
         FROM (SELECT l2.id, l2.labeler_id, r.saved_by, r.draft_source, r.model, CASE r.saved_by WHEN 'human' THEN l2.labeled_at ELSE r.reviewed_at END AS gio
                 FROM nb2_rut r JOIN eval_labels l2 USING (item_id)) m
        WHERE l.id = m.id AND (l.saved_by, l.draft_source, l.model, l.reviewed_by, l.reviewed_at, l.provenance_basis)
              IS DISTINCT FROM (m.saved_by, m.draft_source, m.model, m.labeler_id, m.gio, 'ledger')`);
    const { rows: [sau] } = await c.query(BAM_COT_CU);
    if (sau.n !== truoc.n || sau.bam !== truoc.bam) loi("cột cũ của nhãn bị đổi, đã hoàn tác");
    const { rows: [d] } = await c.query(
      `SELECT count(DISTINCT item_id) FILTER (WHERE provenance_basis = 'ledger' AND saved_by = 'machine')::int AS machine,
              count(DISTINCT item_id) FILTER (WHERE provenance_basis = 'ledger' AND saved_by = 'human')::int AS human,
              count(DISTINCT item_id) FILTER (WHERE saved_by = 'unknown')::int AS khong_ro FROM eval_labels`);
    await c.query(ghi ? "COMMIT" : "ROLLBACK");
    return { ...d, doi };
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

async function main() {
  const a = process.argv.slice(2);
  const lay = (co) => (a.includes(co) ? a[a.indexOf(co) + 1] : null);
  const tep = lay("--tep"), bam = lay("--bam"), ghi = a.includes("--ghi");
  if (!tep || !bam || a.length !== (ghi ? 5 : 4)) {
    console.error("dùng: node pipeline/label-xuat-xu-ghi.mjs --tep <tệp.csv> --bam <sha256> [--ghi]");
    return 2;
  }
  const dong = docTepRutGon(tep, bam);
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    const k = await ghiXuatXu(c, dong, { ghi });
    console.log(`ghi xuất xứ nhãn cũ: máy lưu ${k.machine} thẻ · người lưu ${k.human} thẻ · không rõ ${k.khong_ro} thẻ · ${k.doi} dòng đổi${ghi ? "" : " (chạy thử, đã hoàn tác)"}`);
  } finally {
    await c.end();
  }
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((ma) => { process.exitCode = ma; }, (e) => { console.error(e.message ?? e); process.exitCode = 1; });
}
