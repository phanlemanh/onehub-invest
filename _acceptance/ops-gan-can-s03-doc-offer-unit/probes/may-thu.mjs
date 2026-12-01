// may-thu.mjs — hồ sơ ops-gan-can-s03-doc-offer-unit, E6 (AC-6): «Gắn căn», «Khớp trục», «chờ định danh» của S03 trên BẢN CHÉP dữ liệu
// thật của riêng lượt (db/db-thu.sh oneinvest_suite_on26_that --chay). Chạy lượt làm tươi thật (chayLamTuoi) với 600 của mốc trước
// (đầu nhánh ON25, ON26_BASE) rồi của nhánh, in số cạnh nhau; soát khuôn view offer_unit thật so với bảng fixture của test. Từ chối DB
// chung `oneinvest`. Chiều đỏ: ON26_SQL_DO=1 (600 của mốc trước cho cả hai lượt).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = join(import.meta.dirname, "..", "..", "..");
const url = process.env.DATABASE_URL ?? "";
const db = url ? new URL(url).pathname.slice(1) : "";
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) {
  console.error(`may-thu: DATABASE_URL phải trỏ DB của riêng lượt oneinvest_suite_*, thấy «${db || "trống"}» — không chạy trên DB chung`);
  process.exit(2);
}
const pg = (await import(pathToFileURL(join(GOC, "pipeline/node_modules/pg/lib/index.js")).href)).default;
const { chayLamTuoi } = await import(pathToFileURL(join(GOC, "pipeline/refresh-data-flow.mjs")).href);
const base = process.env.ON26_BASE || "origin/feat/ops-hien-dung-chang-s03";
const sqlNhanh = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8");
const sqlGoc = execFileSync("git", ["-C", GOC, "show", `${base}:pipeline/sql/600_data_flow.sql`], { encoding: "utf8" });
// Bảy cột bảng fixture của test (rút từ tệp test, không chép tay).
const tepTest = readFileSync(join(GOC, "pipeline/tests/so-moc-s03.itest.mjs"), "utf8");
const mFix = tepTest.match(/CREATE TABLE \$\{S\}\.offer_unit \(([\s\S]*?)\)`\);/);
const cotFix = mFix ? mFix[1].split(",").map((x) => x.trim().split(/\s+/)[0]) : [];

const c = new pg.Client({ connectionString: url });
await c.connect();
const doc = async () => {
  const { rows } = await c.query(`SELECT time_window w, (s->>'unitLinked')::int ul, (s->>'uniqueIdPending')::int up FROM data_flow_snapshot,
      jsonb_array_elements(facts->'sources') s WHERE s->>'source' = 'S03'`);
  const { rows: [m] } = await c.query(`SELECT (facts->'milestones'->-1->>'stack_linked')::int sl FROM data_flow_snapshot WHERE time_window = 'all'`);
  const w = Object.fromEntries(rows.map((r) => [r.w, r]));
  return { ul: w.all.ul, ul7: w["7d"].ul, up: w.all.up, sl: m.sl };
};
let loi = 0;
try {
  const { rows: cot } = await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'offer_unit' ORDER BY ordinal_position`);
  const cotView = cot.map((r) => r.column_name);
  console.log(`offer_unit view: ${cotView.join(",")} · fixture: ${cotFix.join(",")}`);
  if (JSON.stringify(cotView) !== JSON.stringify(cotFix)) { console.error("may-thu: cột view offer_unit lệch bảng fixture của test"); loi++; }
  const { rows: [k] } = await c.query(`SELECT count(*)::int n, count(DISTINCT offer_id)::int d,
      count(*) FILTER (WHERE NOT (status = 'gan' AND muc IN ('can', 'truc', 'toa')))::int la FROM offer_unit`);
  console.log(`offer_unit: ${k.n} dòng · ${k.d} tin · ${k.la} dòng ngoài {gan/can, gan/truc, gan/toa}`);
  if (k.n !== k.d || k.la !== 0) { console.error("may-thu: offer_unit không đúng một dòng mỗi tin hay có giá trị lạ"); loi++; }
  const { rows: [y] } = await c.query(`SELECT count(*) FILTER (WHERE u.muc = 'can')::int can, count(*) FILTER (WHERE u.muc IN ('truc', 'can'))::int truc,
      count(*) FILTER (WHERE u.muc = 'can' AND (o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 6)::int can7
    FROM offer_unit u JOIN sale_offers o USING (offer_id) WHERE o.source = 'S03' AND u.status = 'gan'`);
  await chayLamTuoi(c, sqlGoc);
  const truoc = await doc();
  await chayLamTuoi(c, process.env.ON26_SQL_DO ? sqlGoc : sqlNhanh);
  const sau = await doc();
  console.log(`unitLinked S03 all = ${sau.ul} (trước sửa ${truoc.ul}) · offer_unit gan/can S03 sống = ${y.can}`);
  console.log(`unitLinked S03 7d = ${sau.ul7} · offer_unit gan/can first_seen 7 ngày = ${y.can7}`);
  console.log(`stack_linked hôm nay = ${sau.sl} · offer_unit truc|can S03 sống = ${y.truc}`);
  console.log(`uniqueIdPending S03 all = ${sau.up} (trước sửa ${truoc.up})`);
  if (!(y.can > 0 && sau.ul === y.can && truoc.ul === 0)) { console.error(`may-thu: unitLinked ${sau.ul} ≠ ${y.can} (trước ${truoc.ul})`); loi++; }
  if (sau.ul7 !== y.can7) { console.error(`may-thu: unitLinked 7d ${sau.ul7} ≠ ${y.can7}`); loi++; }
  if (sau.sl !== y.truc) { console.error(`may-thu: stack_linked ${sau.sl} ≠ ${y.truc}`); loi++; }
  if (!(sau.up < truoc.up)) { console.error(`may-thu: uniqueIdPending ${sau.up} không nhỏ hơn ${truoc.up}`); loi++; }
} finally {
  await c.end();
}
process.exit(loi ? 1 : 0);
