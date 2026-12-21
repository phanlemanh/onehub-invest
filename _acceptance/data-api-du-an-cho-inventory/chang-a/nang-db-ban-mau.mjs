#!/usr/bin/env node
// PB41 chặng A, bước A3: nâng DB bản mẫu (sandbox.vnre.io) từ lược đồ đã dựng ngày 15/12 lên lược đồ của main, giữ nguyên bốn bảng
// khách và khoá thử đã cấp. `dung-db-ban-mau.mjs` không làm được việc này: DB đã mang dấu mẫu thì nó không ghi lại.
//
//   node nang-db-ban-mau.mjs           chạy thử: chỉ đọc, in thế của DB và việc sẽ làm
//   node nang-db-ban-mau.mjs --ghi     làm trong MỘT giao dịch; một phép kiểm lệch thì ROLLBACK
//   node nang-db-ban-mau.mjs --lui     trả DB về lược đồ trước khi nâng, cũng một giao dịch
//
// DB lấy từ biến BAN_MAU_DATABASE_URL (chuỗi trực tiếp, không phải pooler). Cố ý KHÔNG đọc DATABASE_URL: biến ấy hay trỏ DB thật.
// Rào: chỉ ghi khi data_api_dataset có đúng một dòng 'test'. Không in chuỗi kết nối.
// Thoát: 0 xong · 1 lỗi DB hay phép kiểm lệch · 2 gọi sai · 3 không phải DB mẫu.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DAY, "../../..");
const CU = "urn:onehub:upi:1:VN:";
const MOI = "urn:vnre:upi:1:VN:";
const RANG_BUOC = ["buildings_upi_khop_khoa", "buildings_upi_khuon"];

/** `pg` của data-api: worktree không có node_modules thì mượn của checkout chính. */
export function napPg() {
  const chung = path.dirname(path.resolve(GOC, execFileSync("git", ["-C", GOC, "rev-parse", "--git-common-dir"]).toString().trim()));
  for (const g of [GOC, chung]) {
    const p = path.join(g, "data-api/package.json");
    if (existsSync(path.join(g, "data-api/node_modules/pg"))) return createRequire(p)("pg");
  }
  throw new Error("thiếu data-api/node_modules/pg — chạy `npm ci` trong data-api");
}

/** Khúc mang tiêu đề `dau`, tới tiêu đề kế hay hết tệp. */
function khucCua(sql, dau, ten) {
  const i = sql.indexOf(dau);
  if (i < 0) throw new Error(`${ten} không có khúc «${dau}»`);
  const j = sql.indexOf("\n-- ═════ ", i + 1);
  return sql.slice(i, j < 0 ? undefined : j);
}

/** Khúc view danh bạ (DN4), sổ dự án (PB41: bảng và ba dòng mẫu) và hai ràng buộc UPI, đọc từ nguồn chứ không chép lại ở đây. */
export function rutLuocDo(sql, seed) {
  const dau = sql.indexOf("-- ═════ DN4 (danh-ba-len-cloud)");
  const cuoi = sql.indexOf("\n-- ═════ ", dau + 1);
  if (dau < 0 || cuoi < 0) throw new Error("schema.sql không có khúc DN4");
  const khuc = sql.slice(dau, cuoi);
  const view = [...khuc.matchAll(/^CREATE OR REPLACE VIEW (\w+) AS$/gm)].map((m) => m[1]);
  const rb = RANG_BUOC.map((ten) => {
    const m = sql.match(new RegExp(`CONSTRAINT ${ten} (CHECK \\(.*\\)),?$`, "m"));
    if (!m || !m[1].includes(MOI.slice(0, 9))) throw new Error(`schema.sql không có ràng buộc ${ten} dạng mới`);
    return { ten, dinhNghia: m[1] };
  });
  if (view.length !== 7) throw new Error(`khúc DN4 có ${view.length} view, chờ 7 — đọc lại schema.sql trước khi chạy`);
  const so = khucCua(sql, "-- ═════ PB41 sổ dự án", "schema.sql");
  const dongSo = khucCua(seed, "-- ═════ PB41 sổ dự án mẫu", "seed.sql").replace(/^[ \t]*(BEGIN|COMMIT)[ \t]*;[ \t]*$/gim, "");
  return { khuc, view, rb, so, dongSo };
}

async function dem(c) {
  const r = await c.query(
    `SELECT (SELECT count(*)::int FROM buildings WHERE upi LIKE $1 || '%') AS toa_cu,
            (SELECT count(*)::int FROM buildings WHERE upi LIKE $2 || '%') AS toa_moi,
            (SELECT count(*)::int FROM field_assertions WHERE field = 'universal_property_id' AND value LIKE $1 || '%') AS pb_cu,
            (SELECT count(*)::int FROM field_assertions WHERE field = 'universal_property_id' AND value LIKE $2 || '%') AS pb_moi,
            (SELECT count(*)::int FROM api_keys) AS khoa`,
    [CU, MOI],
  );
  return r.rows[0];
}

export async function chay(c, { che, luocDo, log = console.log }) {
  const coDau = (await c.query("SELECT to_regclass('public.data_api_dataset') IS NOT NULL AS co")).rows[0].co;
  const dau = coDau ? (await c.query("SELECT environment FROM data_api_dataset")).rows.map((x) => x.environment) : [];
  if (dau.length !== 1 || dau[0] !== "test") {
    log("không phải DB mẫu (dấu data_api_dataset khác đúng một dòng «test») — không ghi gì");
    return 3;
  }
  const { khuc, view, rb, so, dongSo } = luocDo;
  const truoc = await dem(c);
  const coView = async () =>
    (await c.query("SELECT count(*)::int AS n FROM pg_views WHERE schemaname = 'public' AND viewname = ANY($1)", [view])).rows[0].n;
  log(`trước: toà mã cũ ${truoc.toa_cu}, mã mới ${truoc.toa_moi} · view danh bạ ${await coView()}/${view.length} · khoá ${truoc.khoa}`);
  if (che === "thu") {
    log("chạy thử: không ghi gì — thêm --ghi để làm");
    return 0;
  }
  const [tu, sang] = che === "lui" ? [MOI, CU] : [CU, MOI];
  await c.query("BEGIN");
  try {
    for (const x of rb) await c.query(`ALTER TABLE buildings DROP CONSTRAINT IF EXISTS ${x.ten}`);
    await c.query("UPDATE buildings SET upi = $2 || substr(upi, length($1) + 1) WHERE upi LIKE $1 || '%'", [tu, sang]);
    await c.query(
      "UPDATE field_assertions SET value = $2 || substr(value, length($1) + 1) WHERE field = 'universal_property_id' AND value LIKE $1 || '%'",
      [tu, sang],
    );
    for (const x of rb) await c.query(`ALTER TABLE buildings ADD CONSTRAINT ${x.ten} ${x.dinhNghia.replaceAll(MOI, sang)}`);
    if (che === "lui") {
      await c.query(`DROP VIEW IF EXISTS ${view.join(", ")}`);
      await c.query("DROP TABLE IF EXISTS registry_projects");
    } else for (const x of [khuc, so, dongSo]) await c.query(x);

    const sau = await dem(c);
    const lech = [];
    const can = (ten, co, mong) => co === mong || lech.push(`${ten}: ${co}, cần ${mong}`);
    can("khoá thử giữ nguyên", sau.khoa, truoc.khoa);
    can("tổng toà", sau.toa_cu + sau.toa_moi, truoc.toa_cu + truoc.toa_moi);
    can("toà còn mã phải đổi", che === "lui" ? sau.toa_moi : sau.toa_cu, 0);
    can("phát biểu còn mã phải đổi", che === "lui" ? sau.pb_moi : sau.pb_cu, 0);
    can("view danh bạ", await coView(), che === "lui" ? 0 : view.length);
    if (che !== "lui") {
      const r = (await c.query("SELECT (SELECT count(*)::int FROM registry_buildings) AS toa, (SELECT count(*)::int FROM registry_units) AS can")).rows[0];
      can("registry_buildings", r.toa, 1);
      can("registry_units", r.can, 1);
      can("registry_projects", (await c.query("SELECT count(*)::int AS n FROM registry_projects")).rows[0].n, 3);
    }
    if (lech.length) throw new Error(`phép kiểm lệch — ${lech.join(" · ")}`);
    await c.query("COMMIT");
    log(`${che === "lui" ? "đã lùi" : "đã nâng"}: toà mã cũ ${sau.toa_cu}, mã mới ${sau.toa_moi} · view danh bạ ${await coView()}/${view.length} · khoá ${sau.khoa}`);
    return 0;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    log(`đã trả lại như trước, không ghi gì — ${e.message}`);
    return 1;
  }
}

async function main() {
  const a = process.argv.slice(2);
  const la = a.filter((x) => !["--ghi", "--lui"].includes(x));
  if (la.length || a.length > 1) return console.error("nang-db-ban-mau: dùng [--ghi | --lui]"), 2;
  const url = process.env.BAN_MAU_DATABASE_URL;
  if (!url) return console.error("nang-db-ban-mau: thiếu BAN_MAU_DATABASE_URL"), 2;
  const luocDo = rutLuocDo(...["db/schema.sql", "seed.sql"].map((t) => readFileSync(path.join(GOC, "data-api", t), "utf8")));
  const pg = napPg();
  const c = new pg.Client({ connectionString: url });
  try {
    await c.connect();
    if (!a.length) await c.query("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY");
    return await chay(c, { che: a[0]?.slice(2) ?? "thu", luocDo });
  } catch (e) {
    // Lời lỗi của trình nối có thể mang tên máy chủ: chỉ in mã.
    console.error(`nang-db-ban-mau: lỗi DB ${e.code ?? e.name}`);
    return 1;
  } finally {
    await c.end().catch(() => {});
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) process.exitCode = await main();
