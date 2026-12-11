// offer-area-band-sync.itest.mjs — GC3 dien-tich-suy-ra-len-cong E2b: lượt sync thật (runMain) chép view offer_area_band (158) của
// máy thu lên bảng cloud dựng từ tệp DDL; tin nghỉ thì dòng rời; cloud vắng bảng thì lượt bỏ qua có cảnh báo; anon không đọc được.
// Bộ đồ thử theo khuôn HT47/HT10 (DB «cloud» nắn theo catalog ghim, tráo bằng role sync_swap thật). CHỈ chạy trong cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_gc3s --chay-trong node --test --test-concurrency=1 pipeline/tests/offer-area-band-sync.itest.mjs
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import * as SC from "../sync-cloud.mjs";
import { scramVerifier } from "../../scripts/sync-swap-mat-khau.mjs";
import { ghiDai } from "../lib/dien-tich-suy-ra.mjs";
import { ghiGan as ghiGanToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const CATALOG = path.join(ROOT, "_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/catalog-cloud.json");
const MIG139 = path.join(ROOT, "db/migrations/139_sync_swap_role.sql");
const DDL = path.join(ROOT, "docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql");
const MK = `gc3-thu-${randomBytes(12).toString("hex")}`;
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const FILL_CLOUD = SC.FILL.map(SC.RENAME);
const TU_DIEN = [{ code: "S09", realName: "Nguonthu Gia", wholeOnly: false }];

const TRONG_CUM = !!process.env.DB_THU_CONTAINER && !!process.env.DATABASE_URL;
const url0 = TRONG_CUM ? new URL(process.env.DATABASE_URL) : null;
const LOCAL_DB = url0?.pathname.slice(1);
const urlDb = (db) => {
  const u = new URL(process.env.DATABASE_URL);
  u.pathname = `/${db}`;
  return u.toString();
};
const lastRows = (r) => (Array.isArray(r) ? [...r].reverse().find((x) => x.rows?.length)?.rows ?? [] : r.rows);
/** Nắn DB chép từ máy thu thành hình cloud (như bộ đồ thử HT47), thêm: bỏ khoá ngoại từ bảng FILL ra bảng ngoài FILL (cloud không
 *  có bảng bản ghi) và trigger trên bảng FILL (cloud 0 trigger). */
async function nanCloud(c) {
  const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));
  const kinds = (await c.query(`SELECT relname, relkind::text k FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relname = ANY($1)`, [SC.FILL])).rows;
  const xem = kinds.filter((r) => r.k !== "r");
  for (const { relname: t } of xem) await c.query(`CREATE TABLE public.${q(`${t}__bang`)} AS SELECT * FROM public.${q(t)} WITH NO DATA`);
  for (const { relname: t, k } of xem) await c.query(`DROP ${k === "m" ? "MATERIALIZED VIEW" : "VIEW"} IF EXISTS public.${q(t)} CASCADE`);
  for (const { relname: t } of xem) {
    await c.query(`ALTER TABLE public.${q(`${t}__bang`)} RENAME TO ${q(t)}`);
    const k = SC.KHOA_VIEW?.[t]; // HT10 (chưa gộp) mới xuất KHOA_VIEW; vắng thì bảng không khoá, như main hôm nay
    if (k) await c.query(`ALTER TABLE public.${q(t)} ADD PRIMARY KEY (${k.map(q).join(", ")})`);
  }
  for (const t of SC.FILL) if (SC.RENAME(t) !== t) await c.query(`ALTER TABLE IF EXISTS public.${q(t)} RENAME TO ${q(SC.RENAME(t))}`);
  const giu = new Set(catalog.fk_vao.filter((f) => !FILL_CLOUD.includes(f.tu.replace(/^public\./, ""))).map((f) => `${f.tu}→${f.toi}`));
  const fk = (await c.query(`SELECT k.conname, k.conrelid::regclass::text src, k.confrelid::regclass::text dst FROM pg_constraint k WHERE k.contype = 'f'`)).rows;
  const ten = (x) => x.replace(/^public\./, "");
  for (const f of fk) {
    const trongSrc = FILL_CLOUD.includes(ten(f.src));
    const trongDst = FILL_CLOUD.includes(ten(f.dst));
    const src = f.src.includes(".") ? f.src : `public.${f.src}`;
    const dst = f.dst.includes(".") ? f.dst : `public.${f.dst}`;
    if (trongDst && !trongSrc && !giu.has(`${src}→${dst}`)) await c.query(`ALTER TABLE ${f.src} DROP CONSTRAINT ${q(f.conname)}`);
    if (trongSrc && !trongDst) await c.query(`ALTER TABLE ${f.src} DROP CONSTRAINT ${q(f.conname)}`);
  }
  for (const { t, g } of (await c.query(`SELECT tgrelid::regclass::text t, tgname g FROM pg_trigger WHERE NOT tgisinternal AND tgrelid::regclass::text = ANY($1)`, [FILL_CLOUD])).rows) {
    await c.query(`DROP TRIGGER ${q(g)} ON ${t}`);
  }
  for (const [t, allow] of Object.entries(SC.CLOUD_ALLOW)) {
    const cot = (await c.query(`SELECT column_name c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [SC.RENAME(t)])).rows.map((r) => r.c);
    for (const x of cot) if (!allow.includes(x)) await c.query(`ALTER TABLE public.${q(SC.RENAME(t))} DROP COLUMN ${q(x)} CASCADE`);
  }
  await c.query(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$`);
  for (const { t } of (await c.query(`SELECT table_name t FROM information_schema.tables WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE' AND (table_name LIKE 'stg\\_%' OR table_name LIKE 'airdna%' OR table_name LIKE 'cloud\\_sync\\_ledger%')`)).rows) await c.query(`DROP TABLE public.${q(t)} CASCADE`);
  for (const t of ["source_registry", "airbnb_snapshots", "data_flow_snapshot", "media", ...SC.TIER_A_TABLES])
    if ((await c.query("SELECT to_regclass($1) r", [`public.${t}`])).rows[0].r) await c.query(`TRUNCATE public.${q(t)} CASCADE`);
  // Cloud thật không có các bảng chỉ-ở-máy-thu này (leakGate, VT1). Bản chép mang chúng kèm phát biểu đã gieo; 045 cấm TRUNCATE nên xoá bảng.
  // Chỉ ở DB cloud_mau của cụm dùng một lần. View trước, bảng sau.
  // Trước khi xoá, đòi mọi phát biểu là của bộ gieo: 9 dòng gắn toà + 2 dòng dải. Có dòng lạ thì dừng, không xoá che đi.
  const { rows: fa } = await c.query("SELECT rule_id LIKE 'dtsr-%' AS dai, count(*)::int n FROM public.field_assertions WHERE rule_id LIKE 'dtsr-%' OR rule_id = 'ghep-toa-cot' GROUP BY 1 ORDER BY 1");
  assert.deepEqual(fa, [{ dai: false, n: 9 }, { dai: true, n: 2 }], "phát biểu trên cloud thử khác bộ gieo");
  assert.equal((await c.query("SELECT count(*)::int n FROM public.field_assertions")).rows[0].n, 11, "cloud thử có phát biểu không do bộ gieo");
  for (const ten of ["offer_unit", "offer_building", "offer_project", "field_assertions", "registry_aliases"]) {
    const { rows: [k] } = await c.query("SELECT relkind::text k FROM pg_class WHERE oid = to_regclass($1)", [`public.${ten}`]);
    if (k) await c.query(`DROP ${k.k === "m" ? "MATERIALIZED VIEW" : k.k === "v" ? "VIEW" : "TABLE"} public.${q(ten)} CASCADE`);
  }
  await c.query("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC");
  await c.query(readFileSync(MIG139, "utf8"));
  for (const b of catalog.bang) if (b.rls) await c.query(`ALTER TABLE ${q(b.schema)}.${q(b.bang)} ENABLE ROW LEVEL SECURITY`);
  // offer_area_band: bảng đích dựng đúng theo tệp DDL cloud (không phải bảng nắn từ view).
  await c.query("DROP TABLE IF EXISTS public.offer_area_band");
  await c.query(readFileSync(DDL, "utf8"));
  // Mọi tệp cấp quyền thật của bảng FILL thêm sau 139 (VT1, GC3…), như trên cloud — chỉ áp tệp của GC3 thì bảng VT1 «permission denied».
  const opsDir = path.join(ROOT, "docs/ops");
  for (const f of readdirSync(opsDir).filter((x) => /^cloud-grant-.*\.sql$/.test(x)).sort()) await c.query(readFileSync(path.join(opsDir, f), "utf8"));
  // Một bảng ngoài FILL trỏ vào areas (như saved_markets trên cloud): xoá vn-a sẽ vỡ khoá ngoại; sửa thì không.
  await c.query("CREATE TABLE public.ref_thu (area_id text NOT NULL REFERENCES public.areas(id))");
  await c.query("INSERT INTO public.ref_thu VALUES ('vn-a')");
}

/** Một cặp mới: máy thu (chép may_goc) + cloud (chép cloud_mau). */
async function moCap() {
  const n = ++demCloud;
  const may = `may_${process.pid}_${n}`;
  const ten = `cloud_${process.pid}_${n}`;
  await sys.query(`CREATE DATABASE ${q(may)} TEMPLATE may_goc`);
  await sys.query(`CREATE DATABASE ${q(ten)} TEMPLATE cloud_mau`);
  const admin = new pg.Client({ connectionString: urlDb(ten) });
  await admin.connect();
  const lc = new pg.Client({ connectionString: urlDb(may) });
  await lc.connect();
  moDb.push(admin, lc);
  const ghiMgmt = [];
  const exec = async (sql) => {
    ghiMgmt.push(sql);
    const c = new pg.Client({ connectionString: urlDb(ten) });
    await c.connect();
    try {
      return lastRows(await c.query(sql));
    } finally {
      await c.end().catch(() => {});
    }
  };
  const dir = mkdtempSync(path.join(tmpdir(), "ht10-"));
  const ghiPg = [];
  const swapConn = () => SC.swapPgConn({ host: url0.hostname, port: Number(url0.port), user: "sync_swap", password: MK, database: ten }, { ssl: false, ghi: (s) => ghiPg.push(s) });
  return { may, ten, admin, lc, exec, ghiMgmt, ghiPg, swapConn, stateFile: path.join(dir, "cloud-sync-swap.json"), dir };
}


let sys;
let demCloud = 0;
const moDb = [];
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let dem = 0;
const khoa = (tien) => `${tien}_${String(++dem).padStart(26, "0").split("").map((d) => CROCK[Number(d)]).join("")}`;
const toaRows = new Map();
let soTin = 0;
const X = {};

async function gieo(c) {
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN') ON CONFLICT (id) DO NOTHING`);
  const { rows: [p] } = await c.query(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'du-an-gc3s', 'du-an-gc3s') RETURNING id`);
  const T = khoa("bld");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [T, p.id, `urn:onehub:upi:1:VN:VN-HN:${T}`]);
  const tin = async (a) => {
    const i = ++soTin;
    const x = { offer_id: `gc3s-${i}`, post: `gc3sp${i}` };
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids, area_id, price_vnd)
                   VALUES ($1, 'sale', now(), now(), 'S03', 'apartment', 2, $2, ARRAY[$3], 'vn-a', 3000000000)`, [x.offer_id, a, x.post]);
    toaRows.set(x.post, { subject_key: `S03:${x.post}`, field: "universal_property_id", value: `urn:onehub:upi:1:VN:VN-HN:${T}`,
      evidence_tier: "inferred", method: "e1_rule", method_version: "ghep-toa@1", rule_id: "ghep-toa-cot", evidence: {} });
    return x;
  };
  for (const a of [50, 52, 55, 56, 58, 60, 70]) await tin(a);
  X.a = await tin(null);
  X.b = await tin(null);
  await ghiGanToa(c, [...toaRows.values()]);
  await ghiDai(c, { write: true, runId: "gc3s" });
}

before(async () => {
  if (!TRONG_CUM) return;
  sys = new pg.Client({ connectionString: urlDb("postgres") });
  await sys.connect();
  const L = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await L.connect();
  await gieo(L);
  await L.end();
  await sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`, [LOCAL_DB]);
  await sys.query("DROP DATABASE IF EXISTS may_goc");
  await sys.query(`CREATE DATABASE may_goc TEMPLATE ${q(LOCAL_DB)}`);
  await sys.query("DROP DATABASE IF EXISTS cloud_mau");
  await sys.query("CREATE DATABASE cloud_mau TEMPLATE may_goc");
  const c = new pg.Client({ connectionString: urlDb("cloud_mau") });
  await c.connect();
  moDb.push(c); // before ném giữa chừng thì after vẫn đóng — kết nối mở giữ tiến trình không thoát
  await nanCloud(c);
  await c.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
  await c.query(`TRUNCATE ${FILL_CLOUD.map((t) => `public.${q(t)}`).join(", ")} CASCADE`);
  await c.query("INSERT INTO public.areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN')");
  await c.query("INSERT INTO public.ref_thu VALUES ('vn-a')");
  await c.end();
});
after(async () => {
  for (const c of moDb) await c.end().catch(() => {});
  await sys?.end().catch(() => {});
});

async function chay(cap) {
  const out = [];
  const local = new pg.Client({ connectionString: urlDb(cap.may), types: SC.localTypes });
  await local.connect();
  try {
    const code = await SC.runMain({ local, exec: cap.exec, swapConn: cap.swapConn(), swapStateFile: cap.stateFile, out: (s) => out.push(s), err: (s) => out.push(s), sourceEntries: TU_DIEN });
    return { code, log: out.join("\n") };
  } finally {
    await local.end();
  }
}
const hang = async (c, from) => (await c.query(`SELECT offer_id, area_low::text, area_high::text, muc, n, rule_id FROM ${from} ORDER BY offer_id`)).rows;
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh --chay-trong (role sync_swap là của cả cụm)" }, fn);

test("GC3-AC-0 chạy trong cụm dùng một lần", () => {
  assert.ok(TRONG_CUM, "chạy bằng bash db/db-thu.sh oneinvest_suite_gc3s --chay-trong …");
});

t("GC3-AC-2/sync: cloud bằng view; tin nghỉ rời; bảng vắng bỏ qua có cảnh báo; anon không đọc được", async () => {
  const cap = await moCap();
  const a = await chay(cap);
  assert.equal(a.code, 0, a.log.slice(-800));
  const may = await hang(cap.lc, "offer_area_band");
  assert.equal(may.length, 2, "view máy thu phải có hai tin dải");
  assert.deepEqual(await hang(cap.admin, "public.offer_area_band"), may, "cloud khác view máy thu");
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = $1", [X.a.offer_id]);
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.deepEqual((await hang(cap.admin, "public.offer_area_band")).map((r) => r.offer_id), [X.b.offer_id], "dòng của tin nghỉ còn trên cloud");
  await assert.rejects(cap.admin.query("SET ROLE anon; SELECT * FROM public.offer_area_band"), /permission denied/);
  await cap.admin.query("RESET ROLE").catch(() => {});
  await cap.admin.query("DROP TABLE public.offer_area_band");
  const v = await chay(cap);
  assert.equal(v.code, 0, v.log.slice(-800));
  assert.match(v.log, /bỏ qua offer_area_band — cloud chưa có bảng/);
  // Lượt sync không tự dựng bảng phát biểu; chốt rò rỉ vẫn cắn khi cloud có một dòng.
  assert.equal((await cap.admin.query("SELECT to_regclass('public.field_assertions')::text r")).rows[0].r, null);
  await cap.admin.query("CREATE TABLE public.field_assertions (x int); INSERT INTO public.field_assertions VALUES (1)");
  const ro = await chay(cap);
  assert.notEqual(ro.code, 0, "cloud có phát biểu mà lượt sync vẫn đạt");
  assert.match(ro.log, /LEAK GATE FAIL \(sau tráo\): field_assertions=1/);
});
