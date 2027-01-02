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
/** So hai thân trong cùng lượt: mỗi vòng đo cả hai, đổi thứ tự sau mỗi vòng; vòng 0 để làm nóng, không tính. */
async function soHaiThan(nhap, vong = 5, cau = "SELECT * FROM data_level_units()") {
  const kq = { cu: [], moi: [] };
  for (let v = 0; v <= vong; v++) {
    const dong = [];
    for (const ten of v % 2 ? ["cu", "moi"] : ["moi", "cu"]) {
      await c.query("SAVEPOINT h");
      if (ten === "moi") await c.query(nhap);
      let ms;
      try {
        const p = (await mot(`EXPLAIN (ANALYZE, TIMING OFF, BUFFERS OFF, FORMAT JSON) ${cau}`))[0]["QUERY PLAN"][0];
        ms = Math.round(p["Execution Time"] + p["Planning Time"]);
      } catch (e) {
        if (e.code !== "57014") throw e;
        ms = Infinity;
      }
      await c.query("ROLLBACK TO SAVEPOINT h");
      if (v) kq[ten].push(ms);
      dong.push(`${ten} ${ms}`);
    }
    console.log(`  vòng ${v}${v ? "" : " (làm nóng)"}: ${dong.join(" · ")} ms · tải ${loadavg()[0].toFixed(1)}`);
  }
  for (const [ten, a] of Object.entries(kq)) {
    const x = [...a].sort((m, n) => m - n);
    console.log(`SO ${ten}: nhanh nhất ${x[0]} · trung vị ${x[Math.floor(x.length / 2)]} · chậm nhất ${x.at(-1)} ms (${x.length} lần)`);
  }
}
const than = async (t) => (await mot(`SELECT substring(pg_get_functiondef('data_level_units()'::regprocedure) from '(?s)WITH dv.*(?=\\$function\\$)') AS b`))[0].b ?? t;
await c.query("BEGIN");
try {
  await c.query("SET LOCAL statement_timeout = '60s'");
  console.log(JSON.stringify((await mot(`SELECT (SELECT count(*)::int FROM sale_offers WHERE source IN ('S03','S05','S06')) AS tin,
    (SELECT max(last_seen)::text FROM sale_offers WHERE source = 'S03') AS tin_s03_moi_nhat, current_setting('work_mem') AS work_mem, current_setting('jit') AS jit`))[0]));
  console.log("ANALYZE gần nhất:", JSON.stringify(await mot(`SELECT relname, coalesce(last_analyze, last_autoanalyze)::text AS luc, n_live_tup::int AS dong FROM pg_stat_user_tables
    WHERE relname IN ('sale_offer_records', 'field_assertions', 'units', 'history_transactional') ORDER BY 1`)));
  const t0 = Date.now();
  await c.query("ANALYZE");
  console.log(`ANALYZE cả DB: ${Date.now() - t0} ms`);
  const nhap = readFileSync(new URL("./194-nhap.sql", import.meta.url), "utf8");
  if (process.argv[2] === "dem") {   // phép có trần 2 giây đã ký ở hồ sơ dự án của tin (AC-7) là đếm dòng, không phải đọc trọn
    await soHaiThan(nhap, 5, "SELECT count(*) FROM data_level_units()");
    await gio("CŨ count(*)", "SELECT count(*) FROM data_level_units()", 1, true);
    await c.query(nhap);
    await gio("MỚI count(*)", "SELECT count(*) FROM data_level_units()", 1, true);
    process.exitCode = 0;
  } else {
  await soHaiThan(nhap);
  await gio("offer_project", "SELECT * FROM offer_project");
  await gio("offer_building", "SELECT * FROM offer_building");
  await gio("offer_unit", "SELECT * FROM offer_unit");
  await gio("sale_offers ba nguồn", "SELECT * FROM sale_offers WHERE source IN ('S03','S05','S06')");
  await gio("CŨ thân data_level_units viết thẳng", await than(), 1, true);
  console.log("căn trước:", JSON.stringify(await mot("SELECT data_level, count(*)::int n FROM unit_data_level() GROUP BY 1")));
  await c.query(nhap);
  await gio("MỚI unit_data_level()", "SELECT * FROM unit_data_level()", 3, true);
  await gio("MỚI thân data_level_units viết thẳng", await than(), 1, true);
  console.log("căn sau:", JSON.stringify(await mot("SELECT data_level, property_type, count(*)::int n, sum(cardinality(offer_ids))::int tin FROM unit_data_level() GROUP BY 1, 2 ORDER BY 1, 2")));
  console.log("đơn vị:", JSON.stringify(await mot("SELECT unit, source, data_level, count(*)::int n FROM data_level_units() GROUP BY 1, 2, 3 ORDER BY 1, 2, 3")));
  await gio("câu báo cáo: đơn vị nối offer_unit", `WITH dv AS MATERIALIZED (SELECT * FROM data_level_units()), ou AS MATERIALIZED (SELECT offer_id, muc, status FROM offer_unit)
    SELECT dv.source, dv.property_type, dv.unit, dv.data_level, ou.muc, count(*) FROM dv LEFT JOIN ou ON dv.unit = 'tin_le' AND ou.offer_id = dv.offer_ids[1] GROUP BY 1, 2, 3, 4, 5`);
  }
} finally {
  await c.query("ROLLBACK");
  await c.end();
}
