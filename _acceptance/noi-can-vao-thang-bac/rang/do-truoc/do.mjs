// do.mjs — DO5, đo trước khi lập kế hoạch: data_level_units() mất bao lâu với thân đang chạy và với bản nháp 194, phần nào chậm.
// Chạy trên DB của riêng lượt chép từ bản DB máy thu; mọi thứ trong một giao dịch rồi huỷ.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
const pg = createRequire(new URL("../../../../pipeline/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_/.test(url)) { console.error("do: cần DB của riêng lượt (oneinvest_suite_*)"); process.exit(2); }
const c = new pg.Client({ connectionString: url });
await c.connect();
const mot = async (sql) => (await c.query(sql)).rows;
/** Thời gian chạy trọn câu, không tính phần chuyển dòng về máy khách. Câu quá trần thì in «quá trần». */
async function gio(ten, sql, lan = 3, keHoach = false) {
  const ms = [];
  let plan = null;
  for (let i = 0; i < lan; i++) {
    await c.query("SAVEPOINT s");
    try {
      const [r] = await mot(`EXPLAIN (ANALYZE, TIMING OFF, BUFFERS OFF, FORMAT JSON) ${sql}`);
      const p = r["QUERY PLAN"][0];
      ms.push(Math.round(p["Execution Time"] + p["Planning Time"]));
      plan = p.Plan;
      await c.query("RELEASE SAVEPOINT s");
    } catch (e) {
      await c.query("ROLLBACK TO SAVEPOINT s");
      ms.push(e.code === "57014" ? "quá trần" : `lỗi ${e.message}`);
      break;
    }
  }
  console.log(`${ten}: ${ms.join(" · ")} ms · ${plan?.["Actual Rows"] ?? "?"} dòng · tải ${loadavg()[0].toFixed(1)}`);
  if (keHoach) console.log((await mot(`EXPLAIN (ANALYZE, BUFFERS OFF) ${sql}`)).map((r) => "    " + r["QUERY PLAN"]).slice(0, 70).join("\n"));
}
const than = async (t) => (await mot(`SELECT substring(pg_get_functiondef('data_level_units()'::regprocedure) from '(?s)WITH dv.*(?=\\$function\\$)') AS b`))[0].b ?? t;
await c.query("BEGIN");
try {
  await c.query("SET LOCAL statement_timeout = '40s'");
  console.log(JSON.stringify((await mot(`SELECT (SELECT count(*)::int FROM sale_offers WHERE source IN ('S03','S05','S06')) AS tin,
    (SELECT max(last_seen)::text FROM sale_offers WHERE source = 'S03') AS tin_s03_moi_nhat, current_setting('work_mem') AS work_mem, current_setting('jit') AS jit`))[0]));
  await gio("offer_project", "SELECT * FROM offer_project");
  await gio("offer_building", "SELECT * FROM offer_building");
  await gio("offer_unit", "SELECT * FROM offer_unit");
  await gio("sale_offers ba nguồn", "SELECT * FROM sale_offers WHERE source IN ('S03','S05','S06')");
  await gio("CŨ data_level_units()", "SELECT * FROM data_level_units()");
  console.log("căn trước:", JSON.stringify(await mot("SELECT data_level, count(*)::int n FROM unit_data_level() GROUP BY 1")));
  await c.query(readFileSync(new URL("./194-nhap.sql", import.meta.url), "utf8"));
  await gio("MỚI unit_data_level()", "SELECT * FROM unit_data_level()", 3, true);
  await gio("MỚI data_level_units()", "SELECT * FROM data_level_units()");
  await gio("MỚI thân data_level_units viết thẳng", await than(), 1, true);
  console.log("căn sau:", JSON.stringify(await mot("SELECT data_level, property_type, count(*)::int n, sum(cardinality(offer_ids))::int tin FROM unit_data_level() GROUP BY 1, 2 ORDER BY 1, 2")));
  console.log("đơn vị:", JSON.stringify(await mot("SELECT unit, source, data_level, count(*)::int n FROM data_level_units() GROUP BY 1, 2, 3 ORDER BY 1, 2, 3")));
  await gio("câu báo cáo: đơn vị nối offer_unit", `WITH dv AS MATERIALIZED (SELECT * FROM data_level_units()), ou AS MATERIALIZED (SELECT offer_id, muc, status FROM offer_unit)
    SELECT dv.source, dv.property_type, dv.unit, dv.data_level, ou.muc, count(*) FROM dv LEFT JOIN ou ON dv.unit = 'tin_le' AND ou.offer_id = dv.offer_ids[1] GROUP BY 1, 2, 3, 4, 5`);
} finally {
  await c.query("ROLLBACK");
  await c.end();
}
