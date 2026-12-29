// GT17: việc nhỏ của các phép đo trên DB thử oneinvest_gt6_*. Chỉ in số đếm, id và offer_id.
//   dem-cong-tac                         số dòng ops_audit của hai công tắc (đếm trước và sau mỗi lần gọi lệnh bật)
//   cay-059 <chụp lúc bật> <tệp ra>      chèn một dòng không khoá bài cùng giá cũ, giá mới với một lần đổi có trong ảnh chụp, giờ = now(); ghi dòng ra tệp
//   con-059 <tệp ra>                     dòng ấy còn nguyên id và mọi cột; khác thì thoát 1
//   phat-bieu luu | tra                  chép bảng phát biểu dự án, số phòng ngủ của S03; trả về đúng bản chép
//   doi-gia                              đổi giá một tin S03 sống, in offer_id (chiều đỏ của phép so)
//   cho-khoa <giây>                      chờ tới khi một phiên khác trên DB giữ khoá tư vấn dạng chung (lượt nạp thật vừa giữ khoá); hết giờ thì thoát 1
//   cho-ghi <giây>                       chờ tới khi một lượt nạp đang GHI bảng tin trong giao dịch mở; hết giờ thì thoát 1
//   cho-ranh <giây>                      chờ tới khi không còn phiên nào khác trên DB (tiến trình bị SIGKILL đã lùi xong)
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

if (!/\/oneinvest_gt6_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("LỖI: cần DB thử oneinvest_gt6_*"); process.exit(2); }
const pg = createRequire(`${process.cwd()}/pipeline/`)("pg"), [lenh, ...a] = process.argv.slice(2);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const DONG = "SELECT to_jsonb(h) AS j FROM history_transactional h WHERE id = $1";
const cho = async (giay, dk) => { const han = Date.now() + giay * 1000; while (!(await dk())) { if (Date.now() > han) return false; await new Promise((r) => setTimeout(r, 300)); } return true; };
const PB = "subject_key LIKE 'S03:%' AND field IN ('project_node_id', 'bedrooms')";
let ma = 0;
if (lenh === "dem-cong-tac") console.log((await q("SELECT count(*)::int AS n FROM ops_audit WHERE action IN ('gom-tin:hai-tang', 'gom-tin:doi-gia')"))[0].n);
else if (lenh === "cay-059") {
  // Chọn một lần đổi của tin đang có ở DB này (DB chưa bật: offer_id của tin chứa bài mang giá mới).
  const ds = JSON.parse(readFileSync(a[0], "utf8")).ls.filter((d) => d.bai != null);
  let id = null;
  for (const d of ds) {
    const co = (await q("SELECT 1 FROM sale_offer_records WHERE offer_id = $1 AND source = 'S03' AND retired_at IS NULL", [d.offer_id])).length;
    if (!co) continue;
    id = (await q(`INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type, modification_timestamp)
      VALUES ($1, 'ListPrice', $2, $3, 'price_change', now()) RETURNING id::text`, [d.offer_id, d.cu, d.moi]))[0].id;
    console.log(`  cấy dòng 059 ${id} cho ${d.offer_id}, trùng giá cũ và giá mới với một lần đổi`);
    break;
  }
  if (!id) { console.log("ĐỎ: không có lần đổi giá nào để cấy dòng trùng"); ma = 1; } else writeFileSync(a[1], JSON.stringify((await q(DONG, [id]))[0].j));
} else if (lenh === "con-059") {
  const cu = JSON.parse(readFileSync(a[0], "utf8")), nay = (await q(DONG, [cu.id]))[0]?.j;
  const khac = nay ? Object.keys({ ...cu, ...nay }).filter((k) => JSON.stringify(cu[k]) !== JSON.stringify(nay[k])) : null;
  if (!nay || khac.length) { console.log(`ĐỎ: dòng 059 ${cu.id} ${nay ? `đổi cột ${khac.join(", ")}` : "đã mất"}`); ma = 1; } else console.log(`  đạt: dòng 059 ${cu.id} nguyên id và mọi cột`);
} else if (lenh === "phat-bieu") {
  if (a[0] === "luu") {
    await c.query(`DROP TABLE IF EXISTS gt17_phat_bieu; CREATE TABLE gt17_phat_bieu AS SELECT id, field FROM field_assertions WHERE retracted_at IS NULL AND ${PB}`);
    console.log(`  chép ${(await q("SELECT count(*)::int AS n FROM gt17_phat_bieu"))[0].n} phát biểu sống`);
  } else {
    await c.query("BEGIN; SET LOCAL session_replication_role = replica");
    const rut = await c.query(`UPDATE field_assertions f SET retracted_at = clock_timestamp(), retract_reason = 'gt17 lùi trọn' WHERE retracted_at IS NULL AND ${PB}
      AND NOT EXISTS (SELECT 1 FROM gt17_phat_bieu t WHERE t.id = f.id)`);
    const song = await c.query("UPDATE field_assertions f SET retracted_at = NULL, retract_reason = NULL FROM gt17_phat_bieu t WHERE t.id = f.id AND f.retracted_at IS NOT NULL");
    await c.query("COMMIT");
    console.log(`  trả bảng phát biểu: rút ${rut.rowCount} dòng mới · dựng lại ${song.rowCount} dòng cũ`);
  }
} else if (lenh === "doi-gia") {
  console.log((await q(`UPDATE sale_offer_records SET price_vnd = price_vnd + 1000000 WHERE offer_id = (SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL
    AND price_vnd IS NOT NULL ORDER BY offer_id LIMIT 1) RETURNING offer_id`))[0].offer_id);
} else if (lenh === "cho-khoa") {
  const giu = async () => (await q(`SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND mode = 'ShareLock' AND granted AND pid <> pg_backend_pid()
    AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`)).length > 0;
  if (!(await cho(Number(a[0]), giu))) { console.log("ĐỎ: hết giờ chờ lượt nạp giữ khoá"); ma = 1; }
} else if (lenh === "cho-ghi") {
  const dang = async () => (await q(`SELECT 1 FROM pg_locks l JOIN pg_stat_activity s USING (pid) WHERE l.relation = 'sale_offer_records'::regclass AND l.mode = 'RowExclusiveLock'
    AND l.granted AND s.datname = current_database() AND l.pid <> pg_backend_pid()`)).length > 0;
  if (!(await cho(Number(a[0]), dang))) { console.log("ĐỎ: hết giờ chờ lượt nạp ghi bảng tin"); ma = 1; }
} else if (lenh === "cho-ranh") {
  if (!(await cho(Number(a[0]), async () => !(await q("SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND backend_type = 'client backend'")).length))) { console.log("ĐỎ: hết giờ chờ phiên cũ đóng"); ma = 1; }
} else { console.error(`LỖI: lệnh lạ ${lenh}`); ma = 2; }
await c.end();
process.exitCode = ma;
