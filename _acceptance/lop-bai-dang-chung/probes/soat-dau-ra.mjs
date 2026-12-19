// soat-dau-ra.mjs — E11 (AC-9): bộ soát đầu ra lệnh đo. Đọc tệp đầu ra, đối chiếu chữ bài, tên nhóm, tên người của DB thử
// oneinvest_gt2_*. Đỏ khi: có chuỗi kết nối dạng scheme://…@; có đoạn ≥ 20 ký tự trùng chữ một bài; có tên nhóm hay tên người
// (≥ 8 ký tự) nằm trong đầu ra. Chỉ in cờ, số đếm và post_id — không in đoạn trùng. Rào main theo argv[1].
//   node soat-dau-ra.mjs <tệp đầu ra>
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
export const DO_DAI = 20;
const CHUOI_KET_NOI = /[a-z][a-z0-9+.-]*:\/\/[^\s/@]+@/i;
const chuan = (s) => String(s ?? "").normalize("NFC");

/** Soát một đầu ra với các dòng bài: trả cờ và post_id đầu tiên trùng. */
export function soat(ra, bai) {
  const out = chuan(ra);
  const co = { ket_noi: CHUOI_KET_NOI.test(out), chu_bai: 0, ten: 0, dau: null };
  const cua = new Set();
  for (let i = 0; i + DO_DAI <= out.length; i++) cua.add(out.slice(i, i + DO_DAI));
  for (const b of bai) {
    const t = chuan(b.text);
    let trung = false;
    for (let i = 0; i + DO_DAI <= t.length && !trung; i++) if (cua.has(t.slice(i, i + DO_DAI))) trung = true;
    if (trung) { co.chu_bai++; co.dau ??= b.post_id; }
    for (const n of [b.group_name, b.sender_name]) {
      const x = chuan(n).trim();
      if (x.length >= 8 && out.includes(x)) { co.ten++; co.dau ??= b.post_id; }
    }
  }
  return co;
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_gt2_[a-z0-9_]+$/.test(ten)) { console.error(`soat-dau-ra: DATABASE_URL phải trỏ DB thử oneinvest_gt2_* (đang: localhost:5433/${ten || "?"})`); process.exit(2); }
  const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  let bai;
  try {
    ({ rows: bai } = await c.query(`SELECT DISTINCT ON (post_id) post_id, text, group_name, sender_name FROM stg_zalo_posts ORDER BY post_id, captured_at DESC`));
  } finally { await c.end(); }
  const co = soat(readFileSync(process.argv[2], "utf8"), bai);
  console.log(`  soát đầu ra: ${bai.length} bài đối chiếu · chuỗi kết nối ${co.ket_noi ? 1 : 0} · trùng chữ bài ${co.chu_bai} · trùng tên ${co.ten}${co.dau ? ` · post_id đầu ${co.dau}` : ""}`);
  process.exit(co.ket_noi || co.chu_bai || co.ten ? 1 : 0);
}
