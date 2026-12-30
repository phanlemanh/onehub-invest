// sync-cloud-swap-pg.test.mjs — HT47 sync-cloud-swap-vuot-tran-cong-mgmt (E1–E8, E11, E12). Bước tráo của sync-cloud chạy trên
// MỘT kết nối Postgres bằng role sync_swap thật; các pha khác đi «mgmt giả» (mỗi lời gọi một kết nối của chủ bảng, có trần giây).
// CHỈ chạy trong cụm PostGIS dùng một lần (role là của cả cụm — không bao giờ tạo trên cụm dùng chung):
//   bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E1 ' pipeline/sync-cloud-swap-pg.test.mjs
// Bộ đồ thử: DB của lượt (dựng từ migration) đóng vai máy thu; DB «cloud» chép từ nó rồi nắn đúng hình cloud theo catalog đọc một lần
// từ cloud (_acceptance/<slug>/probes/catalog-cloud.json, ghim băm): view → bảng, tên ref_calib_*, cột ngoài CLOUD_ALLOW bỏ, FK từ
// bảng ngoài FILL vào FILL chỉ giữ cái catalog có, RLS bật đúng bảng catalog bật, 0 policy, 0 trigger; migration 139 áp lại sau khi nắn.
// Chủ bảng trên cloud là `postgres`; ở đây là siêu người dùng của cụm thử — đường mgmt giả nối bằng nó.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import pg from "pg";
import * as SC from "./sync-cloud.mjs";
import { docSwap } from "./lib/swap-state.mjs";
import { datMatKhau, scramVerifier } from "../scripts/sync-swap-mat-khau.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SLUG = "sync-cloud-swap-vuot-tran-cong-mgmt";
const CATALOG = path.join(ROOT, `_acceptance/${SLUG}/probes/catalog-cloud.json`);
const CATALOG_SHA = "6eb15d2c60def6bc76a528ca3b1a4bb391be018cac4716bc9e5f1b40f9a72228";
const MIG = path.join(ROOT, "db/migrations/139_sync_swap_role.sql");
const MK = `ht47-thu-${randomBytes(12).toString("hex")}`; // mật khẩu giả của lượt — soát lộ ở E7
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const FILL_CLOUD = SC.FILL.map(SC.RENAME);
const SWAP_DAU = "pg_advisory_xact_lock"; // câu tráo nhận ra bằng khoá tư vấn của nó

// Quyền sync_swap của bảng FILL mới (thêm sau migration 139) cấp ở tệp GRANT cloud riêng docs/ops/cloud-grant-*.sql (VT1, GC3 — ý
// AC-2 giữ nguyên, GS giao 02/12). Tệp → các bảng nó cấp cho sync_swap, đọc từ chính câu GRANT.
const OPS = path.join(ROOT, "docs/ops");
export function docGrantRieng(dir = OPS) {
  const ra = new Map();
  for (const f of readdirSync(dir).filter((x) => /^cloud-grant-.*\.sql$/.test(x)).sort()) {
    const sql = readFileSync(path.join(dir, f), "utf8").replace(/--[^\n]*/g, "");
    for (const m of sql.matchAll(/GRANT\s+[A-Z, ]+?\s+ON\s+(?:TABLE\s+)?([\w.,\s"]+?)\s+TO\s+sync_swap\b/gi))
      for (const b of m[1].split(",")) ra.set(b.trim().replace(/^public\./, "").replace(/"/g, ""), `docs/ops/${f}`);
  }
  return ra;
}
/** Danh sách mảng `fill` của migration 139 (đọc tới dấu đóng mảng, không cắt theo độ dài FILL). */
export function dsFillMig(mig) {
  const dau = mig.indexOf("fill text[]");
  return [...mig.slice(dau, mig.indexOf("];", dau)).matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}
/** Lệch giữa FILL của sync-cloud và nguồn GRANT: bảng FILL phải có ở migration 139, hoặc là bảng tuỳ chọn (BANG_TUY_CHON) có tệp
 *  cloud-grant riêng cấp cho sync_swap; bảng ở 139 mà FILL không có cũng là lệch. Rỗng = khớp. */
export function lechFillGrant(fill, dsMig, tuyChon, grantRieng) {
  const mig = new Set(dsMig);
  return [
    ...fill.filter((b) => !mig.has(b)).filter((b) => !(tuyChon.has(b) && grantRieng.has(b)))
      .map((b) => `${b}: không có GRANT cho sync_swap ở migration 139${tuyChon.has(b) ? " hay tệp docs/ops/cloud-grant-*" : " (không phải bảng tuỳ chọn)"}`),
    ...dsMig.filter((b) => !fill.includes(b)).map((b) => `${b}: có ở migration 139 mà FILL của sync-cloud không có`),
  ];
}

const TRONG_CUM = !!process.env.DB_THU_CONTAINER && !!process.env.DATABASE_URL;
const url0 = TRONG_CUM ? new URL(process.env.DATABASE_URL) : null;
const LOCAL_DB = url0?.pathname.slice(1);
const urlDb = (db) => {
  const u = new URL(process.env.DATABASE_URL);
  u.pathname = `/${db}`;
  return u.toString();
};
const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));
const lastRows = (r) => (Array.isArray(r) ? [...r].reverse().find((x) => x.rows?.length)?.rows ?? [] : r.rows);

let sys; // client tới DB postgres của cụm (tạo DB, ngắt phiên)
let demCloud = 0;
const moDb = [];

/** Nắn một DB chép từ DB máy thu thành hình cloud theo catalog. */
async function nanCloud(c) {
  const kinds = (await c.query(`SELECT relname, relkind::text k FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relname = ANY($1)`, [SC.FILL])).rows;
  const xem = kinds.filter((r) => r.k !== "r");
  for (const { relname: t } of xem) await c.query(`CREATE TABLE public.${q(`${t}__bang`)} AS SELECT * FROM public.${q(t)} WITH NO DATA`);
  for (const { relname: t, k } of xem) await c.query(`DROP ${k === "m" ? "MATERIALIZED VIEW" : "VIEW"} IF EXISTS public.${q(t)} CASCADE`);
  for (const { relname: t } of xem) {
    await c.query(`ALTER TABLE public.${q(`${t}__bang`)} RENAME TO ${q(t)}`);
    const coId = (await c.query(`SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = 'id'`, [t])).rowCount;
    if (coId) await c.query(`ALTER TABLE public.${q(t)} ADD PRIMARY KEY (id)`);
  }
  for (const t of SC.FILL) if (SC.RENAME(t) !== t) await c.query(`ALTER TABLE IF EXISTS public.${q(t)} RENAME TO ${q(SC.RENAME(t))}`);
  // FK từ bảng ngoài FILL vào FILL: chỉ giữ cái catalog cloud có (vd saved_markets → areas).
  const giu = new Set(catalog.fk_vao.filter((f) => !FILL_CLOUD.includes(f.tu.replace(/^public\./, ""))).map((f) => `${f.tu}→${f.toi}`));
  const fk = (await c.query(`SELECT k.conname, k.conrelid::regclass::text src, k.confrelid::regclass::text dst FROM pg_constraint k
    WHERE k.contype = 'f' AND k.confrelid::regclass::text = ANY($1)`, [FILL_CLOUD])).rows;
  for (const f of fk) {
    const src = f.src.includes(".") ? f.src : `public.${f.src}`;
    const dst = f.dst.includes(".") ? f.dst : `public.${f.dst}`;
    if (FILL_CLOUD.includes(src.replace(/^public\./, ""))) continue;
    if (!giu.has(`${src}→${dst}`)) await c.query(`ALTER TABLE ${f.src} DROP CONSTRAINT ${q(f.conname)}`);
  }
  for (const [t, allow] of Object.entries(SC.CLOUD_ALLOW)) {
    const cot = (await c.query(`SELECT column_name c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [SC.RENAME(t)])).rows.map((r) => r.c);
    for (const x of cot) if (!allow.includes(x)) await c.query(`ALTER TABLE public.${q(SC.RENAME(t))} DROP COLUMN ${q(x)} CASCADE`);
  }
  await c.query(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$`);
  // Cloud không có bảng stg_*, bảng tên airdna* hay dòng ở bảng chỉ-máy-thu (leak gate sau tráo soát đúng các thứ này).
  for (const { t } of (await c.query(`SELECT table_name t FROM information_schema.tables WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE' AND (table_name LIKE 'stg\\_%' OR table_name LIKE 'airdna%')`)).rows) await c.query(`DROP TABLE public.${q(t)} CASCADE`);
  for (const t of ["source_registry", "airbnb_snapshots", "data_flow_snapshot", "media", ...SC.TIER_A_TABLES])
    if ((await c.query("SELECT to_regclass($1) r", [`public.${t}`])).rows[0].r) await c.query(`TRUNCATE public.${q(t)} CASCADE`);
  // Trigger của máy thu trên bảng gửi cloud: cloud chỉ có trigger trong catalog, nên bỏ phần còn lại.
  const trgCo = new Set(catalog.trigger.map((x) => `${x.bang}.${x.ten}`));
  const trgLa = (await c.query(`SELECT c.relname b, t.tgname n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY($1) ORDER BY 1, 2`, [FILL_CLOUD])).rows
    .filter((x) => !trgCo.has(`${x.b}.${x.n}`));
  for (const { b, n } of trgLa) await c.query(`DROP TRIGGER ${q(n)} ON public.${q(b)}`);
  console.log(`trigger máy thu bỏ khỏi cloud thử (${trgLa.length}): ${trgLa.map((x) => `${x.b}.${x.n}`).join(", ")}`);
  await c.query("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC");
  const mig = readFileSync(MIG, "utf8");
  await c.query(mig);
  await c.query(mig); // chạy lại không lỗi (E2)
  // Bảng FILL thêm sau 139: quyền cấp ở tệp cloud-grant riêng, áp như trên cloud (sau DDL của bảng).
  for (const f of new Set(docGrantRieng().values())) await c.query(readFileSync(path.join(ROOT, f), "utf8"));
  for (const b of catalog.bang) if (b.rls) await c.query(`ALTER TABLE ${q(b.schema)}.${q(b.bang)} ENABLE ROW LEVEL SECURITY`);
  // Bản cloud trước lượt: areas có một dòng cũ phải bị xoá bù và một dòng đổi tên phải được upsert.
  await c.query("DELETE FROM areas WHERE id = 'vn-b'");
  await c.query("UPDATE areas SET name = 'A cu' WHERE id = 'vn-a'");
  await c.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-cu', 'city', 'Cu', 'VN')");
}

before(async () => {
  if (!TRONG_CUM) return;
  const local = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await local.connect();
  await local.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'city', 'A', 'VN'), ('vn-b', 'city', 'B', 'VN') ON CONFLICT DO NOTHING`);
  await local.end();
  sys = new pg.Client({ connectionString: urlDb("postgres") });
  await sys.connect();
  await sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`, [LOCAL_DB]);
  await sys.query(`DROP DATABASE IF EXISTS cloud_mau`);
  await sys.query(`CREATE DATABASE cloud_mau TEMPLATE ${q(LOCAL_DB)}`);
  const c = new pg.Client({ connectionString: urlDb("cloud_mau") });
  await c.connect();
  await nanCloud(c);
  // Mật khẩu của lượt đặt bằng bộ kiểm SCRAM (cùng hàm lệnh đặt mật khẩu dùng) — đăng nhập được là bộ kiểm đúng khuôn.
  await c.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
  await c.end();
});

after(async () => {
  for (const c of moDb) await c.end().catch(() => {});
  await sys?.end().catch(() => {});
});

/** Một DB «cloud» mới chép từ cloud_mau. exec = mgmt giả: mỗi lời gọi một kết nối chủ bảng; `tranS` → quá giờ thì 524 và ngắt phiên
 *  (như cổng cắt). `ghiMgmt` ghi mọi câu mgmt; `ghiPg` ghi mọi câu đường Postgres đã gửi phía kết nối. */
async function moCloud({ tranS = null } = {}) {
  const ten = `cloud_${process.pid}_${++demCloud}`;
  await sys.query(`CREATE DATABASE ${q(ten)} TEMPLATE cloud_mau`);
  const admin = new pg.Client({ connectionString: urlDb(ten) });
  await admin.connect();
  moDb.push(admin);
  const ghiMgmt = [];
  const ghiPg = [];
  const exec = async (sql) => {
    ghiMgmt.push(sql);
    const c = new pg.Client({ connectionString: urlDb(ten) });
    await c.connect();
    c.on("error", () => {});
    try {
      if (!tranS) return lastRows(await c.query(sql));
      let hen;
      const cat = new Promise((_, rej) => {
        hen = setTimeout(async () => {
          await sys.query("SELECT pg_terminate_backend($1)", [c.processID]).catch(() => {});
          rej(new Error("mgmt 524: <!DOCTYPE html>"));
        }, tranS * 1000);
      });
      try {
        return lastRows(await Promise.race([c.query(sql), cat]));
      } finally {
        clearTimeout(hen);
      }
    } finally {
      await c.end().catch(() => {});
    }
  };
  const dir = mkdtempSync(path.join(tmpdir(), "ht47-"));
  return { ten, admin, exec, ghiMgmt, ghiPg, stateFile: path.join(dir, "cloud-sync-swap.json"), dir };
}

const pgConn = (cloud, khoa = {}, opts = {}) =>
  SC.swapPgConn({ host: url0.hostname, port: Number(url0.port), user: "sync_swap", password: MK, database: cloud.ten, ...khoa }, { ssl: false, ghi: (s) => cloud.ghiPg.push(s), ...opts });

/** Một lượt runMain: máy thu = DB của lượt, cloud = `cloud`. Trả { code, out, err, log }. */
async function chay(cloud, { swapConn = null, mod = SC, ...thu } = {}) {
  const out = [];
  const err = [];
  const local = new pg.Client({ connectionString: process.env.DATABASE_URL, types: SC.localTypes });
  await local.connect();
  try {
    let kq = null;
    const code = await mod.runMain({ local, exec: cloud.exec, swapConn, swapStateFile: cloud.stateFile, out: (s) => out.push(s), err: (s) => err.push(s), onKetQua: (r) => (kq = r), ...thu });
    return { code, out, err, log: [...out, ...err].join("\n"), kq };
  } finally {
    await local.end();
  }
}

/** Dấu vân tay từng bảng FILL (count + md5 như sao-luu.mjs) + số dòng swaps + max(swapped_at). */
async function dau(cloud) {
  const o = {};
  for (const t of FILL_CLOUD) {
    const [r] = (await cloud.admin.query(`SELECT count(*)::bigint AS n, md5(coalesce(string_agg(md5(x::text), '' ORDER BY md5(x::text)), '')) AS h FROM public.${q(t)} x`)).rows;
    o[t] = `${r.n}:${r.h}`;
  }
  const [s] = (await cloud.admin.query("SELECT count(*)::int n, max(swapped_at)::text m FROM sync_stage.swaps")).rows;
  o["sync_stage.swaps"] = `${s.n}:${s.m}`;
  return o;
}
const soPhien = async (cloud, dk = "state LIKE 'idle in transaction%'") =>
  (await sys.query(`SELECT count(*)::int n FROM pg_stat_activity WHERE usename = 'sync_swap' AND datname = $1 AND ${dk}`, [cloud.ten])).rows[0].n;
const dongWarn = (log, re) => log.split("\n").filter((l) => re.test(l));
const coTrao = (ghi) => ghi.some((s) => s.includes(SWAP_DAU));

/** Bản đột biến của một tệp nguồn (cùng thư mục để import tương đối còn đúng); xoá sau khi dùng. */
async function dotBien(tep, thay) {
  let s = readFileSync(tep, "utf8");
  for (const [a, b] of thay) {
    assert.ok(s.includes(a), `đột biến: không thấy đoạn cần thay trong ${path.basename(tep)}: ${a.slice(0, 60)}`);
    s = s.split(a).join(b);
  }
  const dich = path.join(path.dirname(tep), `.dot-bien-${process.pid}-${randomBytes(3).toString("hex")}-${path.basename(tep)}`);
  writeFileSync(dich, s);
  try {
    return await import(pathToFileURL(dich).href);
  } finally {
    rmSync(dich, { force: true });
  }
}
const SC_TEP = path.join(HERE, "sync-cloud.mjs");

test("E2 AC-2 (không DB) nguồn GRANT của FILL: 139 hoặc tệp cloud-grant riêng; thiếu cả hai thì đỏ nêu tên bảng", () => {
  const mig = readFileSync(MIG, "utf8");
  const ds = dsFillMig(mig);
  assert.ok(ds.includes("areas") && ds.includes("airdna_submarket_metrics"), `đọc mảng fill của 139: ${ds.join(",")}`);
  assert.deepEqual(lechFillGrant(SC.FILL, ds, SC.BANG_TUY_CHON, docGrantRieng()), [], "nhánh hiện tại phải khớp");
  // Bảng mới có DDL tuỳ chọn và tệp GRANT riêng → khớp.
  const dir = mkdtempSync(path.join(tmpdir(), "ht47-grant-"));
  writeFileSync(path.join(dir, "cloud-grant-2099-01-01-bang-moi-sync-swap.sql"), "-- GRANT SELECT ON bang_ghi_chu TO sync_swap;\nDO $$ BEGIN\n  GRANT SELECT, INSERT, DELETE ON bang_moi, public.bang_moi_2 TO sync_swap;\nEND $$;\n");
  const gr = docGrantRieng(dir);
  assert.deepEqual([...gr.keys()].sort(), ["bang_moi", "bang_moi_2"], "dòng chú thích không tính là GRANT");
  const gr2 = new Map([...docGrantRieng(), ...gr]); // tệp thật của nhánh + tệp thử
  const tuy = new Map([...SC.BANG_TUY_CHON, ["bang_moi", "x.sql"], ["bang_moi_2", "x.sql"], ["bang_khong_grant", "x.sql"]]);
  assert.deepEqual(lechFillGrant([...SC.FILL, "bang_moi", "bang_moi_2"], ds, tuy, gr2), []);
  // Chiều đỏ: bảng FILL không có GRANT ở đâu cả (kể cả là bảng tuỳ chọn), hay có GRANT riêng mà không khai tuỳ chọn → đỏ, nêu tên.
  assert.deepEqual(lechFillGrant([...SC.FILL, "bang_khong_grant"], ds, tuy, gr2), ["bang_khong_grant: không có GRANT cho sync_swap ở migration 139 hay tệp docs/ops/cloud-grant-*"]);
  assert.deepEqual(lechFillGrant([...SC.FILL, "bang_moi"], ds, SC.BANG_TUY_CHON, gr2), ["bang_moi: không có GRANT cho sync_swap ở migration 139 (không phải bảng tuỳ chọn)"]);
  // Chiều đỏ: 139 cấp bảng mà FILL đã bỏ.
  assert.deepEqual(lechFillGrant(SC.FILL.filter((b) => b !== "nights"), ds, SC.BANG_TUY_CHON, gr2), ["nights: có ở migration 139 mà FILL của sync-cloud không có"]);
  rmSync(dir, { recursive: true, force: true });
});

const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh --chay-trong (role sync_swap là của cả cụm)" }, fn);

test("E0 chạy trong cụm dùng một lần — không bao giờ trên cụm dùng chung", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong …");
});

t("E1 AC-1 tráo qua pooler bằng role sync_swap, một BEGIN…COMMIT, hạn 300 s; pause 110 s vẫn xong; chiều đỏ mgmt trần 100 s → 524", async () => {
  const cloud = await moCloud({ tranS: 100 });
  const r = await chay(cloud, { swapConn: pgConn(cloud), swapPause: 110 });
  assert.equal(r.code, 0, r.log.slice(-800));
  assert.match(r.log, /sync xong .*leak gate PASS/);
  assert.match(r.log, /tráo qua pooler: 1\d\d\.\d s/);
  assert.equal(cloud.ghiPg.length, 1, "đường Postgres gửi đúng một câu");
  const s = cloud.ghiPg[0];
  assert.equal((s.match(/^BEGIN;$/gm) ?? []).length, 1);
  assert.equal((s.match(/^COMMIT;$/gm) ?? []).length, 1);
  assert.ok(s.includes("SET LOCAL statement_timeout = '300s';"), "câu gửi phía kết nối mang hạn 300 s");
  assert.ok(s.includes(SWAP_DAU) && s.includes("pg_sleep(110)"));
  // Quan hệ, không phải mẩu chuỗi: câu đã gửi phía kết nối BẰNG NGUYÊN VĂN buildSwapSql trên chính đầu vào của lượt.
  assert.ok(r.kq?.swapVao, "lượt không trả đầu vào của buildSwapSql");
  assert.equal(s, SC.buildSwapSql(r.kq.swapVao), "câu đường Postgres khác nguyên văn buildSwapSql(swapVao)");
  // Đối chứng của phép so: đổi một câu trong thân (bỏ bước kiểm stage) thì phép bằng nhau phải đỏ.
  assert.notEqual(s.replace(/DO \$chk\$[\s\S]*?END \$chk\$;\n/, ""), SC.buildSwapSql(r.kq.swapVao), "đối chứng: phép so không phân biệt thân giao dịch khác");
  assert.ok(!coTrao(cloud.ghiMgmt), "không câu tráo nào đi mgmt");
  assert.ok(cloud.ghiMgmt.some((x) => x.includes("INSERT INTO sync_stage.rows")), "pha nạp vẫn đi mgmt");
  assert.ok(cloud.ghiMgmt.some((x) => x.includes("information_schema")), "pha catalog vẫn đi mgmt");
  const area = (await cloud.admin.query("SELECT id, name FROM areas ORDER BY id")).rows.map((x) => `${x.id}:${x.name}`);
  const lc = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await lc.connect();
  const areaMay = (await lc.query("SELECT id, name FROM areas ORDER BY id")).rows.map((x) => `${x.id}:${x.name}`);
  await lc.end();
  assert.deepEqual(area, areaMay, "bảng giữ chỗ bằng máy thu sau tráo");
  assert.ok(area.includes("vn-a:A") && !area.some((x) => x.startsWith("vn-cu:")), "upsert đổi tên vn-a, xoá bù vn-cu");
  // Chiều đỏ: cùng pause, ép đường mgmt có trần 100 s → SYNC FAIL [swap] mgmt 524, cloud giữ bản cũ.
  const doi = await moCloud({ tranS: 100 });
  const truoc = await dau(doi);
  const d = await chay(doi, { swapConn: null, swapPause: 110 });
  assert.equal(d.code, 1);
  assert.match(d.log, /SYNC FAIL \[swap\] .*mgmt 524/);
  assert.deepEqual(await dau(doi), truoc, "lượt 524 lùi sạch");
});

/** Quyền phải có, RÚT TỪ CHÍNH CÂU buildSwapSql sinh ra (không viết tay): «schema.bảng:QUYỀN».
 *  DELETE trọn → DELETE · DELETE … WHERE (xoá bù, dọn) → DELETE + SELECT · INSERT → INSERT · ON CONFLICT … DO UPDATE → UPDATE + SELECT ·
 *  mọi «FROM sync_stage.<bảng>» (nguồn INSERT, kiểm lượt, dọn) → SELECT. */
export function quyenTuSql(sql) {
  const o = new Set();
  const ten = (x) => x.replace(/^public\."(.+)"$/, "public.$1");
  const them = (re, ...p) => { for (const m of sql.matchAll(re)) for (const x of p) o.add(`${ten(m[1])}:${x}`); };
  them(/DELETE FROM (public\."[^"]+"|sync_stage\.\w+);/g, "DELETE");
  them(/DELETE FROM (public\."[^"]+"|sync_stage\.\w+)(?: \w+)? WHERE/g, "DELETE", "SELECT");
  them(/INSERT INTO (public\."[^"]+"|sync_stage\.\w+)/g, "INSERT");
  them(/INSERT INTO (public\."[^"]+")[^;]*ON CONFLICT[^;]*DO UPDATE/g, "UPDATE", "SELECT");
  them(/FROM (sync_stage\.\w+)/g, "SELECT");
  return o;
}
/** Câu tráo cho FILL hiện tại với bảng giữ chỗ theo catalog cloud (cột giả chỉ để có câu cho mọi bảng). */
function cauTraoChoFill(fillCloud) {
  const plan = SC.planTables({
    fill: fillCloud,
    fks: catalog.fk_vao.map((f) => ({ src: f.tu.replace(/^public\./, ""), dst: f.toi.replace(/^public\./, "") })),
    pks: { areas: ["id"] },
  });
  const columns = Object.fromEntries(fillCloud.map((t) => [t, ["id", "x"]]));
  return { plan, sql: SC.buildSwapSql({ runId: "ht47e2", readAt: "2026-11-29T00:00:00Z", plan, counts: {}, columns }) };
}
/** AC-2 của hợp đồng khai SELECT trên MỌI bảng FILL (ngoài phần câu tráo đòi) — đọc từ chính câu hợp đồng, không viết tay. */
function selectTheoHopDong(fillCloud) {
  const hd = readFileSync(path.join(ROOT, `_acceptance/${SLUG}/contract.md`), "utf8");
  assert.ok(hd.includes("SELECT, INSERT, DELETE trên bảng FILL"), "câu quyền của AC-2 trong hợp đồng đã đổi — sửa phép đo theo");
  return new Set(fillCloud.map((t) => `public.${t}:SELECT`));
}
const lech = (can, co) => [...[...can].filter((x) => !co.has(x)).map((x) => `thiếu ${x}`), ...[...co].filter((x) => !can.has(x)).map((x) => `thừa ${x}`)];

t("E2 AC-2 quyền của sync_swap đúng bằng quyền buildSwapSql cần cho FILL, không hơn; BYPASSRLS; migration không chứa mật khẩu", async () => {
  const cloud = await moCloud();
  const co = new Set((await cloud.admin.query(`SELECT table_schema || '.' || table_name || ':' || privilege_type AS p
    FROM information_schema.role_table_grants WHERE grantee = 'sync_swap'`)).rows.map((r) => r.p));
  const { plan, sql } = cauTraoChoFill(FILL_CLOUD);
  assert.deepEqual(Object.keys(plan.keep), ["areas"], "bảng giữ chỗ theo catalog cloud");
  const tuSql = quyenTuSql(sql);
  const can = new Set([...tuSql, ...selectTheoHopDong(FILL_CLOUD)]);
  console.log(`quyền rút từ câu tráo: ${tuSql.size}; thêm SELECT theo AC-2: ${can.size - tuSql.size}; quyền có: ${co.size}`);
  assert.deepEqual(lech(can, co), [], "quyền lệch");
  const [r] = (await cloud.admin.query(`SELECT rolbypassrls b, rolcanlogin l, rolsuper s, rolcreaterole cr, rolcreatedb cd,
    has_schema_privilege('sync_swap', 'public', 'USAGE') up, has_schema_privilege('sync_swap', 'sync_stage', 'USAGE') us,
    has_schema_privilege('sync_swap', 'public', 'CREATE') cp FROM pg_roles WHERE rolname = 'sync_swap'`)).rows;
  assert.deepEqual(r, { b: true, l: true, s: false, cr: false, cd: false, up: true, us: true, cp: false });
  const mig = readFileSync(MIG, "utf8");
  assert.doesNotMatch(mig, /PASSWORD/i, "migration không chứa mật khẩu");
  // Mọi bảng FILL có nguồn GRANT cho sync_swap: migration 139, hoặc (bảng tuỳ chọn) tệp docs/ops/cloud-grant-* riêng; 139 không thừa bảng.
  assert.deepEqual(lechFillGrant(SC.FILL, dsFillMig(mig), SC.BANG_TUY_CHON, docGrantRieng()), [], "nguồn GRANT của FILL lệch sync-cloud");
  // Chiều đỏ: FILL có thêm một bảng mà migration không cấp → ca đỏ nêu đúng bảng.
  const doiFill = [...FILL_CLOUD, "bang_gia"];
  const doi = lech(new Set([...quyenTuSql(cauTraoChoFill(doiFill).sql), ...selectTheoHopDong(doiFill)]), co);
  assert.ok(doi.length && doi.every((x) => x.includes("bang_gia")), `đối chứng phải gọi tên bang_gia: ${doi.join(", ")}`);
  // Chiều đỏ 2: câu tráo thôi upsert (DO NOTHING) → quyền rút ra không còn UPDATE trên areas → phép so gọi đúng quyền thừa.
  const doi2 = lech(new Set([...quyenTuSql(sql.replace(/DO UPDATE SET [^;]*/g, "DO NOTHING")), ...selectTheoHopDong(FILL_CLOUD)]), co);
  assert.deepEqual(doi2, ["thừa public.areas:UPDATE"], `đối chứng 2: ${doi2.join(", ")}`);
});

t("E3 AC-3 thiếu quyền một bảng → lùi trọn, nêu bảng, dọn stage, không phiên idle in transaction; trả quyền thì lượt kế xong", async () => {
  const cloud = await moCloud();
  await cloud.admin.query("REVOKE INSERT ON public.market_metrics FROM sync_swap");
  const truoc = await dau(cloud);
  const r = await chay(cloud, { swapConn: pgConn(cloud), runId: "ht47e3a" });
  assert.equal(r.code, 1);
  assert.match(r.log, /SYNC FAIL \[swap\] .*market_metrics/);
  assert.deepEqual(await dau(cloud), truoc, "không bảng nào đổi, không dòng swaps mới");
  assert.equal((await cloud.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht47e3a'")).rows[0].n, 0, "stage của run_id đã dọn");
  assert.equal(await soPhien(cloud), 0, "không phiên sync_swap idle in transaction");
  await cloud.admin.query("GRANT INSERT ON public.market_metrics TO sync_swap");
  const k = await chay(cloud, { swapConn: pgConn(cloud) });
  assert.equal(k.code, 0, k.log.slice(-500));
  // Chiều đỏ: nhánh lỗi không ROLLBACK/đóng → còn phiên idle in transaction (thước bắt được).
  await cloud.admin.query("REVOKE INSERT ON public.market_metrics FROM sync_swap");
  const that = pgConn(cloud);
  const khongLui = { async connect() { const c = await that.connect(); return { query: c.query, lui: async () => {}, dong: async () => {} }; } };
  const d = await chay(cloud, { swapConn: khongLui });
  assert.equal(d.code, 1);
  assert.ok((await soPhien(cloud)) > 0, "đối chứng: bỏ ROLLBACK/đóng thì thước phải thấy phiên idle in transaction");
  await sys.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'sync_swap' AND datname = $1", [cloud.ten]);
  await cloud.admin.query("GRANT INSERT ON public.market_metrics TO sync_swap");
});

async function congChet() {
  const s = createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const p = s.address().port;
  await new Promise((r) => s.close(r));
  return p;
}

t("E4 AC-4 khoá vắng / sai mật khẩu / cổng chết → đúng một dòng WARN swap qua mgmt, tráo qua mgmt xong; lý do không mang mật khẩu", async () => {
  const sai = `sai-${randomBytes(6).toString("hex")}`;
  const ca = [
    ["khoá vắng", (c) => SC.swapKhoa("SUPABASE_MGMT_TOKEN=x\n")],
    ["sai mật khẩu", (c) => pgConn(c, { password: sai })],
    ["cổng chết", async (c) => pgConn(c, { port: await congChet() })],
  ];
  for (const [ten, dung] of ca) {
    const cloud = await moCloud();
    const r = await chay(cloud, { swapConn: await dung(cloud) });
    assert.equal(r.code, 0, `${ten}: ${r.log.slice(-500)}`);
    const w = dongWarn(r.log, /WARN swap qua mgmt: /);
    assert.equal(w.length, 1, `${ten}: đúng một dòng WARN (${w.join(" | ")})`);
    assert.ok(!w[0].includes(MK) && !w[0].includes(sai) && !/postgres(ql)?:\/\//.test(w[0]), `${ten}: lý do không mang mật khẩu hay chuỗi kết nối`);
    assert.ok(coTrao(cloud.ghiMgmt) && cloud.ghiPg.length === 0, `${ten}: tráo qua mgmt`);
    assert.match(r.log, /tráo qua mgmt: /);
  }
  // Chiều đỏ: bỏ dòng WARN → thước đếm 0.
  const mod = await dotBien(SC_TEP, [
    ["if (swapConn?.vang) warn(`swap qua mgmt: ${swapConn.vang}`);", "if (swapConn?.vang) {}"],
  ]);
  const cloud = await moCloud();
  const d = await chay(cloud, { swapConn: SC.swapKhoa(""), mod });
  assert.equal(dongWarn(d.log, /WARN swap qua mgmt: /).length, 0, "đối chứng: bản bỏ WARN phải ra 0 dòng (thước đỏ)");
});

t("E5 AC-5 đứt kết nối sau BEGIN → lùi trọn, không tráo lại bằng mgmt, lượt kế xong; stage run_id khác giữ nguyên", async () => {
  const cloud = await moCloud();
  await cloud.admin.query(`INSERT INTO sync_stage.rows (run_id, tbl, payload) SELECT 'ht47-khac', 'areas', '{}'::jsonb FROM generate_series(1, 3)`);
  const truoc = await dau(cloud);
  const ngat = setTimeout(() => sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'sync_swap' AND datname = $1 AND state = 'active'`, [cloud.ten]), 4000);
  const r = await chay(cloud, { swapConn: pgConn(cloud), swapPause: 20 });
  clearTimeout(ngat);
  assert.equal(r.code, 1);
  assert.match(r.log, /SYNC FAIL \[swap\]/);
  assert.ok(!coTrao(cloud.ghiMgmt), "không lời tráo mgmt nào trong cùng lượt");
  assert.deepEqual(await dau(cloud), truoc, "max(swapped_at) và dấu bảng không đổi");
  const khac = async () => (await cloud.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht47-khac'")).rows[0].n;
  assert.equal(await khac(), 3, "lượt hỏng không đụng stage run_id khác");
  const k = await chay(cloud, { swapConn: pgConn(cloud) });
  assert.equal(k.code, 0, k.log.slice(-500));
  assert.doesNotMatch(k.log, /staging lệch/);
  assert.equal(await khac(), 3, "lượt xong không đụng stage run_id khác");
  // Chiều đỏ 1: thử lại bằng mgmt sau khi đứt → có câu tráo đi mgmt (thước đỏ).
  const m1 = await dotBien(SC_TEP, [["await conn.lui();\n        throw e;", "await conn.lui();\n        await exec(swapSql, { retry: false });"]]);
  const c1 = await moCloud();
  const n1 = setTimeout(() => sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'sync_swap' AND datname = $1 AND state = 'active'`, [c1.ten]), 4000);
  await chay(c1, { swapConn: pgConn(c1), swapPause: 20, mod: m1 });
  clearTimeout(n1);
  assert.ok(coTrao(c1.ghiMgmt), "đối chứng: bản thử lại bằng mgmt phải để lại câu tráo mgmt");
  // Chiều đỏ 2: dọn stage theo cả bảng → run_id khác mất dòng.
  const m2 = await dotBien(SC_TEP, [["exec(`DELETE FROM sync_stage.rows WHERE run_id = ${lit(runId)}`)", "exec(`DELETE FROM sync_stage.rows`)"]]);
  const c2 = await moCloud();
  await c2.admin.query(`INSERT INTO sync_stage.rows (run_id, tbl, payload) SELECT 'ht47-khac', 'areas', '{}'::jsonb FROM generate_series(1, 3)`);
  await c2.admin.query("REVOKE INSERT ON public.market_metrics FROM sync_swap");
  await chay(c2, { swapConn: pgConn(c2), mod: m2 });
  await c2.admin.query("GRANT INSERT ON public.market_metrics TO sync_swap");
  assert.equal((await c2.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht47-khac'")).rows[0].n, 0, "đối chứng: dọn cả bảng phải làm mất dòng run_id khác");
});

t("E6 AC-6 tráo > 75 s → WARN swap chậm, lên trạng thái heartbeat; < 75 s không WARN; câu gửi mang 300 s; quá hạn → lùi", async () => {
  const cham = await moCloud();
  const r = await chay(cham, { swapConn: pgConn(cham), swapPause: 80 });
  assert.equal(r.code, 0, r.log.slice(-500));
  const w = dongWarn(r.log, /WARN swap chậm: /);
  assert.equal(w.length, 1);
  assert.match(w[0], /WARN swap chậm: 8\d\.\d s \(ngưỡng 75 s\)/);
  const hb = await docSwap(cham.stateFile);
  assert.equal(hb.cham, true);
  assert.equal(hb.duong, "pooler");
  assert.ok(hb.warn.some((x) => /^swap chậm: 8\d\.\d s \(ngưỡng 75 s\)$/.test(x)), `heartbeat mang dòng WARN: ${JSON.stringify(hb)}`);
  const nhanh = await moCloud();
  const n = await chay(nhanh, { swapConn: pgConn(nhanh), swapPause: 10 });
  assert.equal(n.code, 0);
  assert.equal(dongWarn(n.log, /swap chậm/).length, 0, "dưới 75 s không WARN");
  assert.equal((await docSwap(nhanh.stateFile)).cham, false);
  assert.ok(nhanh.ghiPg.length === 1 && nhanh.ghiPg[0].includes("SET LOCAL statement_timeout = '300s';"), "câu đường Postgres đã gửi mang 300 s");
  // Quá hạn (hạn thử 2 s, pause 5 s) → lùi, SYNC FAIL [swap].
  const qua = await moCloud();
  const truoc = await dau(qua);
  const h = await chay(qua, { swapConn: pgConn(qua), swapPause: 5, swapTimeoutS: 2 });
  assert.equal(h.code, 1);
  assert.match(h.log, /SYNC FAIL \[swap\] .*statement timeout/);
  assert.deepEqual(await dau(qua), truoc);
  assert.equal((await docSwap(qua.stateFile)).ket_cuc, "hong");
});

t("E7 AC-7 mật khẩu và chuỗi kết nối không lộ ở stdout, stderr, trạng thái heartbeat, kho git; chiều đỏ bỏ bộ ẩn → lộ", async () => {
  const gom = [];
  const them = async (cloud, r) => gom.push(r.log, readFileSync(cloud.stateFile, "utf8"), JSON.stringify(await docSwap(cloud.stateFile)));
  const a = await moCloud();
  await them(a, await chay(a, { swapConn: pgConn(a) }));
  const b = await moCloud();
  await them(b, await chay(b, { swapConn: pgConn(b, { password: `${MK}-sai` }) }));
  const c = await moCloud();
  await c.admin.query("REVOKE INSERT ON public.market_metrics FROM sync_swap");
  await them(c, await chay(c, { swapConn: pgConn(c) }));
  await c.admin.query("GRANT INSERT ON public.market_metrics TO sync_swap");
  // Đủ các kịch bản của E1–E6 (gom vào cùng phép soát): khoá vắng, cổng chết (E4); đứt giữa giao dịch (E5); tráo chậm > 75 s và quá
  // hạn (E6); đường mgmt có trần bị 524 (chiều đỏ E1). Mật khẩu của lượt có mặt trong khoá của mọi ca có kết nối.
  const ve = await moCloud();
  await them(ve, await chay(ve, { swapConn: SC.swapKhoa("SUPABASE_MGMT_TOKEN=x\n") }));
  const cc = await moCloud();
  await them(cc, await chay(cc, { swapConn: pgConn(cc, { port: await congChet() }) }));
  const dg = await moCloud();
  const ngat = setTimeout(() => sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'sync_swap' AND datname = $1 AND state = 'active'`, [dg.ten]), 4000);
  await them(dg, await chay(dg, { swapConn: pgConn(dg), swapPause: 12 }));
  clearTimeout(ngat);
  const ch = await moCloud();
  const rch = await chay(ch, { swapConn: pgConn(ch), swapPause: 80 });
  await them(ch, rch);
  assert.match(rch.log, /WARN swap chậm: /, "ca chậm phải có dòng WARN (để phép soát gom cả nó)");
  const qh = await moCloud();
  await them(qh, await chay(qh, { swapConn: pgConn(qh), swapPause: 5, swapTimeoutS: 2 }));
  const tr = await moCloud({ tranS: 3 });
  await them(tr, await chay(tr, { swapConn: null, swapPause: 5 }));
  assert.equal(gom.length / 3, 9, "đủ chín kịch bản đã gom");
  // Lỗi nối có nhắc lại mật khẩu (giả lập thư viện in chuỗi đã nhận) → bộ ẩn thay bằng ***.
  class ClientNhac { constructor(o) { this.o = o; } on() {} async connect() { throw new Error(`không nối được với mật khẩu ${this.o.password} tại ${"postgresql" + "://"}sync_swap:${this.o.password}@h`); } async end() {} }
  const d = await moCloud();
  const rd = await chay(d, { swapConn: pgConn(d, {}, { Client: ClientNhac }) });
  await them(d, rd);
  assert.match(rd.log, /WARN swap qua mgmt: .*\*\*\*/);
  const all = gom.join("\n");
  assert.ok(!all.includes(MK), "mật khẩu lộ ra đầu ra hay trạng thái");
  assert.ok(!/postgres(ql)?:\/\/[^\s]*:[^*\s]+@/.test(all), "chuỗi kết nối kèm mật khẩu lộ ra đầu ra");
  const g = spawnSync("git", ["-C", ROOT, "grep", "-F", "-c", MK], { encoding: "utf8" });
  assert.equal(g.stdout.trim(), "", "mật khẩu giả có trong kho git");
  // Chiều đỏ: bộ ẩn không làm gì → mật khẩu lộ ở dòng WARN.
  const mod = await dotBien(SC_TEP, [["return matKhau ? t.split(matKhau).join(\"***\") : t;", "return t;"]]);
  const e = await moCloud();
  const re = await chay(e, { swapConn: mod.swapPgConn({ host: "h", port: 1, user: "sync_swap", password: MK }, { ssl: false, Client: ClientNhac }), mod });
  assert.ok(re.log.includes(MK), "đối chứng: bỏ bộ ẩn thì thước phải thấy mật khẩu");
});

t("E8 AC-8 cùng payload: tráo qua Postgres và qua mgmt cho dấu vân tay từng bảng bằng nhau; leak gate PASS cả hai", async () => {
  const a = await moCloud();
  const b = await moCloud();
  const ra = await chay(a, { swapConn: pgConn(a) });
  const rb = await chay(b, { swapConn: null });
  assert.equal(ra.code, 0, ra.log.slice(-500));
  assert.equal(rb.code, 0, rb.log.slice(-500));
  assert.match(ra.log, /leak gate PASS/);
  assert.match(rb.log, /leak gate PASS/);
  assert.match(ra.log, /tráo qua pooler/);
  assert.match(rb.log, /tráo qua mgmt/);
  // Cùng một hàm cho cả hai đường: câu mỗi đường gửi bằng nguyên văn buildSwapSql trên đầu vào của chính lượt đó,
  // và hai câu bằng nhau sau khi thay mã lượt và giờ đọc (hai giá trị duy nhất khác nhau giữa hai lượt).
  const traoMgmt = b.ghiMgmt.filter((x) => x.includes(SWAP_DAU));
  assert.equal(a.ghiPg.length, 1);
  assert.equal(traoMgmt.length, 1);
  assert.equal(a.ghiPg[0], SC.buildSwapSql(ra.kq.swapVao));
  assert.equal(traoMgmt[0], SC.buildSwapSql(rb.kq.swapVao));
  const chuan = (sql, v) => sql.split(v.runId).join("<run>").split(v.readAt).join("<doc>");
  assert.equal(chuan(a.ghiPg[0], ra.kq.swapVao), chuan(traoMgmt[0], rb.kq.swapVao), "thân giao dịch hai đường khác nhau");
  const da = await dau(a);
  const db = await dau(b);
  delete da["sync_stage.swaps"];
  delete db["sync_stage.swaps"];
  assert.deepEqual(da, db);
  assert.notEqual(da.areas, (await dau(await moCloud())).areas, "dấu areas đổi so với bản trước tráo (thước không hằng đúng)");
});

t("E11 AC-10 lệnh đặt mật khẩu gửi bộ kiểm SCRAM, 0 chữ rõ; cloud.env 600; bộ kiểm đăng nhập được; chiều đỏ gửi chữ rõ", async () => {
  const cloud = await moCloud();
  const dir = mkdtempSync(path.join(tmpdir(), "ht47-env-"));
  const envFile = path.join(dir, "cloud.env");
  writeFileSync(envFile, "SUPABASE_MGMT_TOKEN=thu\nSYNC_SWAP_PASSWORD=cu\n", { mode: 0o600 });
  const gui = [];
  let mk;
  const sinh = () => (mk = `dat-${randomBytes(12).toString("hex")}`);
  const exec = async (sql) => { gui.push(sql); return lastRows(await cloud.admin.query(sql)); };
  const r = await datMatKhau({ exec, envFile, host: url0.hostname, user: "sync_swap", port: Number(url0.port), sinh });
  assert.equal(gui.length, 1);
  assert.match(gui[0], /^ALTER ROLE sync_swap PASSWORD 'SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+'$/);
  assert.ok(!gui[0].includes(mk), "thân request mang mật khẩu chữ rõ");
  assert.ok(!JSON.stringify(r).includes(mk));
  assert.equal(statSync(envFile).mode & 0o777, 0o600);
  const env = readFileSync(envFile, "utf8");
  assert.ok(env.includes(`SYNC_SWAP_PASSWORD=${mk}\n`) && env.includes("SUPABASE_MGMT_TOKEN=thu\n") && !env.includes("SYNC_SWAP_PASSWORD=cu"));
  const k = SC.swapKhoa(env);
  const c = await SC.swapPgConn({ ...k, database: cloud.ten }, { ssl: false }).connect();
  const who = await c.query("SELECT current_user u");
  await c.dong();
  assert.equal(who.rows[0].u, "sync_swap", "bộ kiểm SCRAM đặt lên đăng nhập được bằng mật khẩu trong cloud.env");
  await cloud.admin.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`); // trả mật khẩu của lượt cho ca khác
  // Gửi hỏng: cloud.env giữ nguyên, thông điệp không mang mật khẩu.
  const truoc = readFileSync(envFile, "utf8");
  await assert.rejects(datMatKhau({ exec: async (s) => { throw new Error(`lỗi khi gửi: ${s}`); }, envFile, host: "h", user: "u", sinh }), (e) => !e.message.includes(mk));
  assert.equal(readFileSync(envFile, "utf8"), truoc);
  // Chiều đỏ: bản gửi chữ rõ → thước thấy mật khẩu trong thân request.
  const mod = await dotBien(path.join(ROOT, "scripts/sync-swap-mat-khau.mjs"), [["PASSWORD '${boKiem}'", "PASSWORD '${matKhau}'"]]);
  const gui2 = [];
  await mod.datMatKhau({ exec: async (s) => gui2.push(s), envFile: path.join(dir, "doi.env"), host: "h", user: "u", sinh });
  assert.ok(gui2[0].includes(mk), "đối chứng: bản chữ rõ phải để mật khẩu trong thân request");
  rmSync(dir, { recursive: true, force: true });
});

/** Bảng vào FILL sau ngày ghim catalog: dựng lại đúng cách cloud có nó (quyền mặc định của Supabase mở cho hai vai công khai, rồi chạy các
 *  tệp lệnh đã khai theo thứ tự tên tệp), rồi hỏi quyền đọc của hai vai trên từng bảng. Trả { loi, soSanh, mo }; mọi thứ lùi lại khi xong. */
async function soatBangThemSau(c, bang, khai, docTep = (f) => readFileSync(path.join(ROOT, f), "utf8")) {
  const loi = bang.filter((b) => !khai.has(b)).map((b) => `${b}: vào FILL sau ngày ghim mà không khai tệp lệnh tạo bảng`);
  const co = bang.filter((b) => khai.has(b));
  const mo = [];
  let soSanh = 0;
  await c.query("BEGIN");
  try {
    for (const b of co) await c.query(`DROP TABLE IF EXISTS public.${q(b)} CASCADE`);
    await c.query("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated");
    for (const f of [...new Set(co.map((b) => khai.get(b)))].sort()) await c.query(docTep(f));
    for (const b of co) {
      if (!(await c.query("SELECT to_regclass($1) r", [`public.${b}`])).rows[0].r) { loi.push(`${b}: tệp khai ${khai.get(b)} không tạo bảng`); continue; }
      for (const vai of ["anon", "authenticated"]) {
        soSanh++;
        if ((await c.query("SELECT has_table_privilege($1, $2, 'SELECT') r", [vai, `public.${b}`])).rows[0].r) mo.push(`${b}: ${vai} đọc được`);
      }
    }
  } finally {
    await c.query("ROLLBACK");
  }
  return { loi: [...loi, ...mo], soSanh, mo };
}

t("E12 AC-11 bộ đồ thử rút từ catalog cloud ghim băm; RLS đúng bảng; đường Postgres là role sync_swap thật; NOBYPASSRLS → đỏ", async () => {
  assert.equal(createHash("sha256").update(readFileSync(CATALOG)).digest("hex"), CATALOG_SHA, "tệp catalog đổi so với băm đã ghim");
  const cloud = await moCloud();
  const rls = (await cloud.admin.query(`SELECT n.nspname || '.' || c.relname t, c.relrowsecurity r FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE (n.nspname = 'public' AND c.relname = ANY($1)) OR (n.nspname = 'sync_stage' AND c.relname IN ('rows', 'swaps')) ORDER BY 1`, [FILL_CLOUD])).rows;
  const ghim = new Set(catalog.bang.map((b) => `${b.schema}.${b.bang}`));
  const trong = rls.filter((x) => ghim.has(x.t));
  assert.deepEqual(trong.map((x) => `${x.t}:${x.r}`), catalog.bang.map((b) => `${b.schema}.${b.bang}:${b.rls}`).sort());
  assert.equal(catalog.bang.filter((b) => b.rls).length, trong.filter((x) => x.r).length);
  // Bảng thêm sau: không so với catalog cũ được, nên chạy đúng tệp lệnh cloud của nó rồi hỏi quyền.
  const sau = rls.filter((x) => !ghim.has(x.t)).map((x) => x.t.replace(/^public\./, ""));
  const soat = (khai, docTep, bang = sau) => soatBangThemSau(cloud.admin, bang, khai, docTep);
  const doc = (f) => readFileSync(path.join(ROOT, f), "utf8");
  const that = await soat(SC.BANG_TUY_CHON);
  assert.deepEqual(that.loi, []);
  assert.equal(that.soSanh, sau.length * 2);
  // Đối chứng dương: chưa thu quyền thì hai vai công khai đọc được mọi bảng, nên phép hỏi quyền không mù.
  const chuaThu = await soat(SC.BANG_TUY_CHON, (f) => doc(f).replace(/^REVOKE [^;]*;/gm, ""));
  assert.equal(chuaThu.mo.length, sau.length * 2, chuaThu.loi.join("; "));
  // Chiều đỏ: mỗi cách khai sai một câu riêng, gọi tên bảng.
  const [m] = sau;
  const tep = SC.BANG_TUY_CHON.get("offer_area_band");
  const suaTep = (sua) => (f) => (f === tep ? sua(doc(f)) : doc(f));
  assert.deepEqual((await soat(new Map([...SC.BANG_TUY_CHON].filter(([b]) => b !== m)))).loi.filter((x) => /không khai/.test(x)), [`${m}: vào FILL sau ngày ghim mà không khai tệp lệnh tạo bảng`]);
  assert.deepEqual((await soat(new Map([["offer_area_band", SC.BANG_TUY_CHON.get("media_public")]]), doc, ["offer_area_band"])).loi, [`offer_area_band: tệp khai ${SC.BANG_TUY_CHON.get("media_public")} không tạo bảng`]);
  const haiVai = ["offer_area_band: anon đọc được", "offer_area_band: authenticated đọc được"];
  assert.deepEqual((await soat(SC.BANG_TUY_CHON, suaTep((x) => x.replace("REVOKE ALL ON offer_area_band", "REVOKE ALL ON areas")))).loi, haiVai);
  assert.deepEqual((await soat(SC.BANG_TUY_CHON, suaTep((x) => `${x}\nGRANT SELECT ON offer_area_band TO anon;`))).loi, haiVai.slice(0, 1));
  console.log(`bảng ghim ${trong.length}, bảng thêm sau ${sau.length}, phép hỏi quyền ${that.soSanh}: ${sau.join(", ")}`);
  const pol = (await cloud.admin.query(`SELECT count(*)::int n FROM pg_policies WHERE tablename = ANY($1)`, [FILL_CLOUD])).rows[0].n;
  const trg = (await cloud.admin.query(`SELECT count(*)::int n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid WHERE NOT t.tgisinternal AND c.relname = ANY($1)`, [FILL_CLOUD])).rows[0].n;
  assert.deepEqual([pol, trg], [catalog.policy.length, catalog.trigger.length]);
  const r = await chay(cloud, { swapConn: pgConn(cloud) });
  assert.equal(r.code, 0, r.log.slice(-500));
  // Chiều đỏ: bỏ BYPASSRLS → bảng bật RLS chặn INSERT, lượt ĐỎ (không «xong» với 0 dòng).
  const doi = await moCloud();
  await sys.query("ALTER ROLE sync_swap NOBYPASSRLS");
  try {
    const d = await chay(doi, { swapConn: pgConn(doi) });
    assert.equal(d.code, 1, "NOBYPASSRLS mà lượt vẫn xong");
    assert.doesNotMatch(d.log, /sync xong/);
    assert.match(d.log, /SYNC FAIL \[swap\] .*row-level security/);
  } finally {
    await sys.query("ALTER ROLE sync_swap BYPASSRLS");
  }
});
