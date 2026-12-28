// day-cloud.mjs <co|thieu> — E11: chạy syncOnce thật của sync-cloud.mjs với riêng bảng hạng và một cloud GIẢ trong bộ nhớ. Hàm `exec` giả trả lời câu
// catalog rồi chặn ở câu nạp đầu tiên; không lời gọi nào ra ngoài máy, env truyền vào là rỗng.
import { createRequire } from "node:module";
import path from "node:path";
import * as S from "../../../pipeline/sync-cloud.mjs";
if (!/\/oneinvest_suite_gt19_[a-z_]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
const che = process.argv[2], BANG = "offer_price_rank", COT = "same_home_group";
if (!["co", "thieu"].includes(che)) { console.log("ĐỎ: dùng day-cloud.mjs <co|thieu>"); process.exit(2); }
const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, types: S.localTypes });
await c.connect();
const cot = (await c.query(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [BANG])).rows.map((r) => r.c);
const n = (await c.query(`SELECT count(*)::int AS n FROM ${BANG}`)).rows[0].n;
const nhom = (await c.query(`SELECT count(*)::int AS n FROM ${BANG} WHERE ${COT} IS NOT NULL`)).rows[0].n;
const goi = [];
const exec = async (q) => {
  if (/^INSERT INTO sync_stage\.rows/.test(q)) { goi.push(q); throw new Error("cloud giả dừng ở câu nạp"); }
  if (/to_regclass\('sync_stage\.rows'\)/.test(q)) return [{ r: "x", s: "x" }];
  if (/relkind::text AS kind\b[\s\S]*FROM pg_class/.test(q) && !/WITH rel/.test(q)) return [{ t: BANG, kind: "r" }];
  if (/is_generated = 'ALWAYS'/.test(q)) return cot.filter((x) => che === "co" || x !== COT).map((x) => ({ t: BANG, c: x, gen: false }));
  if (/indisprimary/.test(q)) return [{ t: BANG, c: "offer_id" }];
  if (/count\(\*\)::bigint AS n FROM public\./.test(q)) return [{ t: BANG, n }];
  if (/rolname = 'anon'/.test(q)) return [{ n: 1 }];
  return [];
};
const log = [];
let loi = null;
try {
  await S.syncOnce({ local: c, exec, log: (s) => log.push(s), fill: [BANG], env: {}, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, ghiSoBat: false });
} catch (e) { loi = e; }
await c.end();
const sai = (s) => { console.log(`ĐỎ: ${s}`); process.exitCode = 1; };
if (!goi.length) sai(`lượt đẩy dừng trước câu nạp: ${loi?.phase ?? ""} ${loi?.message ?? "không lỗi"}`);
else {
  const dong = goi.flatMap((q) => JSON.parse(q.slice(q.indexOf("$", q.indexOf("jsonb_array_elements(")) + q.match(/\$sync_\w+\$/)[0].length, q.lastIndexOf("$sync_"))));
  const mang = dong.filter((r) => COT in r).length, co = dong.filter((r) => r[COT] != null).length;
  const bao = log.filter((s) => s.includes(`lệch schema: cloud thiếu cột ${BANG}.${COT}`)).length;
  console.log(`  cloud ${che === "co" ? "có" : "chưa có"} cột: đọc ${dong.length} dòng nạp đầu, ${mang} dòng mang cột, ${co} dòng có mã nhóm (DB có ${nhom}); dòng «lệch schema» ${bao}`);
  if (che === "co" && (mang !== dong.length || !dong.length || bao)) sai("lượt đẩy phải mang cột ở mọi dòng và không cảnh báo");
  if (che === "co" && dong.some((r) => r[COT] != null && !/^offer_[0-9a-z]+$/.test(r[COT]))) sai("mã nhóm gửi đi không phải mã tin");
  if (che === "thieu" && (mang || bao !== 1)) sai("lượt đẩy phải bỏ cột kèm đúng một dòng cảnh báo");
}
