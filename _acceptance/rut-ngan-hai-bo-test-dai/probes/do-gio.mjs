// HT83 — bài đo nền, chạy trên DB của riêng lượt: bash db/db-thu.sh oneinvest_suite_ht83 --chay node <tệp này>
// Tách giờ của một lượt nạp theo phần, rồi thử hai lối rút: lượt nền dùng chung, và tập bài nhỏ. Mọi ghi trong giao dịch ROLLBACK. Chỉ in số.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const N = (f) => import(path.join(ROOT, f));
const { napPhatBieu } = await N("pipeline/lib/nap-045.mjs");
const { runTransformZalo } = await N("pipeline/transform-zalo.mjs");
const { runTransformFb } = await N("pipeline/transform-fb.mjs");
const { runTransformChotot } = await N("pipeline/transform-chotot.mjs");
const { refreshBaitGap } = await N("pipeline/refresh-bait-gap.mjs");
const { measureResidue } = await N("pipeline/scripts/test-data-residue.mjs");
const { TEST_POST_SQL_T } = await N("pipeline/scripts/test-data-residue.mjs");
const { chup, BANG_GHI } = await N("scripts/kiem-tin-rao-gan-khu-vuc.mjs");
const { coDanhBa } = await N("pipeline/lib/osm.mjs");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("do-gio: chỉ chạy trên DB của lượt"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
// Đồng hồ câu lệnh: cộng giờ theo 60 ký tự đầu của câu, để biết phần nào là DB, phần nào là mã.
let so = new Map(), tongSql = 0;
const goc = c.query.bind(c);
c.query = async (...a) => { const t = performance.now(); try { return await goc(...a); } finally { const d = performance.now() - t; tongSql += d; const k = String(a[0]?.text ?? a[0]).replace(/\s+/g, " ").trim().slice(0, 70); const x = so.get(k) ?? [0, 0]; x[0] += d; x[1]++; so.set(k, x); } };
const log = console.log; const im = async (f) => { console.log = () => {}; try { return await f(); } finally { console.log = log; } };
const s = (ms) => (ms / 1000).toFixed(1);
async function do_(ten, f, top = 0) {
  so = new Map(); tongSql = 0; const t = performance.now(); let loi = "";
  let r; try { r = await im(f); } catch (e) { loi = ` LỖI ${e.message.slice(0, 160)}`; }
  const d = performance.now() - t;
  log(`${new Date().toISOString().slice(11, 19)} ${ten}: ${s(d)} s (DB ${s(tongSql)} · mã ${s(d - tongSql)})${loi}`);
  if (top) for (const [k, [ms, n]] of [...so].sort((a, b) => b[1][0] - a[1][0]).slice(0, top)) log(`     ${s(ms)} s ×${n} ${k}`);
  return r;
}
const dem = async (q) => (await goc(q)).rows[0].n;
try {
  log("bài S03+S05", await dem("SELECT count(*)::int n FROM stg_zalo_posts"), "· bài S06", await dem("SELECT count(*)::int n FROM stg_chotot_ads"),
    "· tin sống", JSON.stringify((await goc("SELECT source, count(*)::int n FROM sale_offers GROUP BY 1 ORDER BY 1")).rows.map((r) => `${r.source}:${r.n}`)));
  const coMa = await coDanhBa(c);
  await do_("băm sáu bảng", async () => { for (const t of BANG_GHI) await c.query(`SELECT count(*)::int n, md5(coalesce(string_agg(t::text, E'\\n' ORDER BY t::text), '')) h FROM ${t} t`); }, 6);
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(33033)");
  await do_("nạp phát biểu", () => napPhatBieu(c));
  await do_("chụp", () => chup(c, coMa));
  await do_("nền S03", () => runTransformZalo(c), 8);
  await do_("nền S05", () => runTransformFb(c), 3);
  await do_("nền S06", () => runTransformChotot(c), 8);
  await c.query("SAVEPOINT sau_nen");
  await do_("lượt hai S03", () => runTransformZalo(c), 4);
  await do_("lượt hai S05", () => runTransformFb(c));
  await do_("lượt hai S06", () => runTransformChotot(c), 4);
  await do_("lùi về sau nền", () => c.query("ROLLBACK TO SAVEPOINT sau_nen"));
  await do_("lượt ba S03 (sau lùi)", () => runTransformZalo(c));
  await do_("bait gap", () => refreshBaitGap(c), 3);
  await do_("đo dư lượng", () => measureResidue(c), 3);
  await c.query("ROLLBACK");

  // Tập bài nhỏ: bảng tạm che bảng thật trong phiên này (pg_temp đứng trước trong đường tìm). Mọi bài thử + mẫu 3.000 bài thật.
  await c.query("BEGIN");
  await c.query("SELECT pg_advisory_xact_lock(33033)");
  await napPhatBieu(c);
  await do_("dựng tập nhỏ", async () => {
    await c.query("CREATE TEMP TABLE nho ON COMMIT DROP AS SELECT * FROM stg_zalo_posts WHERE false");
    await c.query(`INSERT INTO nho SELECT p.* FROM stg_zalo_posts p WHERE ${TEST_POST_SQL_T ? TEST_POST_SQL_T.replace(/\bt\./g, "p.") : "false"}`).catch((e) => { throw e; });
    await c.query("INSERT INTO nho SELECT * FROM stg_zalo_posts ORDER BY md5(post_id) LIMIT 3000");
    await c.query("CREATE TEMP TABLE stg_zalo_posts (LIKE public.stg_zalo_posts INCLUDING ALL) ON COMMIT DROP");
    await c.query("INSERT INTO pg_temp.stg_zalo_posts SELECT * FROM nho ON CONFLICT DO NOTHING");
  }, 4);
  log("tập nhỏ", await dem("SELECT count(*)::int n FROM stg_zalo_posts"), "bài");
  await do_("tập nhỏ: lượt một S03", () => runTransformZalo(c), 8);
  await do_("tập nhỏ: lượt hai S03", () => runTransformZalo(c), 4);
  await do_("tập nhỏ: bait gap", () => refreshBaitGap(c), 3);
  await do_("tập nhỏ: đo dư lượng", () => measureResidue(c), 3);
  await do_("tập nhỏ: S05", () => runTransformFb(c));
  log("tin S03 sống sau tập nhỏ", await dem("SELECT count(*)::int n FROM sale_offers WHERE source='S03'"));
  await c.query("ROLLBACK");
} finally { await c.end(); }
