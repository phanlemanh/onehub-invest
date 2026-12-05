// sync-cloud-tang-dan-pg.test.mjs — HT10 cloud-sync-tang-dan-va-tran (E1, E2, E4, E5, E6, E7 phần cụm thử). Lượt sync thật
// (runMain) giữa DB lượt (máy thu, dựng từ migration, có 153) và DB «cloud» chép từ nó rồi nắn theo catalog ghim của HT47; bước tráo
// chạy bằng role sync_swap thật qua một kết nối Postgres. CHỈ chạy trong cụm PostGIS dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-tang-dan-pg.test.mjs
// Dữ liệu thử ghi bằng câu SQL lên bảng bản ghi của máy thu (sale_offer_records, listing_records…) — view sống và bộ lọc con theo
// cha của sync làm phần còn lại. Tên nguồn trong từ điển là tên giả.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";
import * as SC from "./sync-cloud.mjs";
import { khoaVaBam } from "./lib/so-bam-cloud.mjs";
import { lamTuoiNeuCo } from "./lib/gan-tin-tinh-san.mjs";
import { scramVerifier } from "../scripts/sync-swap-mat-khau.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const CATALOG = path.join(ROOT, "_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/catalog-cloud.json");
const MIG139 = path.join(ROOT, "db/migrations/139_sync_swap_role.sql");
const MK = `ht10-thu-${randomBytes(12).toString("hex")}`;
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const FILL_CLOUD = SC.FILL.map(SC.RENAME);
const TU_DIEN = [{ code: "S09", realName: "Nguonthu Gia", wholeOnly: false }];
const BAT = { CLOUD_SYNC_KIEU: "tang-dan", CLOUD_SYNC_TRON_GIO: "03" };
// 10:00 giờ VN ngày 02/12 và ngày 03/12; 03:00 VN ngày 03/12 = 20:00Z ngày 02/12.
const NGAY2 = () => new Date("2026-12-02T03:00:00Z");
const NGAY3_0300 = () => new Date("2026-12-02T20:00:00Z");
const NGAY3_1000 = () => new Date("2026-12-03T03:00:00Z");

const TRONG_CUM = !!process.env.DB_THU_CONTAINER && !!process.env.DATABASE_URL;
const url0 = TRONG_CUM ? new URL(process.env.DATABASE_URL) : null;
const LOCAL_DB = url0?.pathname.slice(1);
const urlDb = (db) => {
  const u = new URL(process.env.DATABASE_URL);
  u.pathname = `/${db}`;
  return u.toString();
};
const lastRows = (r) => (Array.isArray(r) ? [...r].reverse().find((x) => x.rows?.length)?.rows ?? [] : r.rows);

let sys;
let L; // client máy thu (DB lượt) cho câu ghi dữ liệu thử
let demCloud = 0;
const moDb = [];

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
    const k = SC.KHOA_VIEW[t];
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
  await c.query("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC");
  await c.query(readFileSync(MIG139, "utf8"));
  // Bảng FILL thêm sau 139 (VT1 offer_registry_link, registry_buildings; GC3 offer_area_band…) được cấp quyền ở tệp
  // docs/ops/cloud-grant-* riêng trên cloud thật: SELECT, INSERT, DELETE cho sync_swap. Cấp theo chính danh sách FILL, không viết tay
  // (S4 vòng 3: VT1 vào main làm mọi ca gãy «permission denied for table offer_registry_link»).
  for (const t of FILL_CLOUD) {
    if (!(await c.query("SELECT to_regclass($1) r", [`public.${t}`])).rows[0].r) continue;
    if ((await c.query("SELECT has_table_privilege('sync_swap', $1, 'INSERT') co", [`public.${t}`])).rows[0].co) continue;
    await c.query(`GRANT SELECT, INSERT, DELETE ON public.${q(t)} TO sync_swap`);
  }
  for (const b of catalog.bang) if (b.rls) await c.query(`ALTER TABLE ${q(b.schema)}.${q(b.bang)} ENABLE ROW LEVEL SECURITY`);
  // Một bảng ngoài FILL trỏ vào areas (như saved_markets trên cloud): xoá vn-a sẽ vỡ khoá ngoại; sửa thì không.
  await c.query("CREATE TABLE public.ref_thu (area_id text NOT NULL REFERENCES public.areas(id))");
  await c.query("INSERT INTO public.ref_thu VALUES ('vn-a')");
}

/** Dữ liệu thử ban đầu trên máy thu: 2 phường (+ vn-z), 6 tin, hạng giá, 2 căn (một ở vn-z), căn ↔ tin, 1 listing + 2 đêm. */
async function gieo(c) {
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN'), ('vn-b', 'ward', 'B', 'VN'),
    ('vn-z', 'ward', 'Z', 'VN') ON CONFLICT (id) DO NOTHING`);
  for (let i = 1; i <= 6; i++) await themTin(c, `o${i}`);
  const p1 = (await c.query("INSERT INTO properties (area_id, verification) VALUES ('vn-a', 'pending') RETURNING id")).rows[0].id;
  const pz = (await c.query("INSERT INTO properties (area_id, verification) VALUES ('vn-z', 'pending') RETURNING id")).rows[0].id;
  await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, 'o1'), ($1, 'o6'), ($2, 'o2')", [p1, pz]);
  await c.query("INSERT INTO listing_records (id, area_id, last_seen) VALUES ('l1', 'vn-a', current_date)");
  await c.query("INSERT INTO nights (listing_id, night, available) VALUES ('l1', '2026-12-10', true), ('l1', '2026-12-11', false)");
  return { p1, pz };
}
async function themTin(c, id) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, source)
    VALUES ($1, 'sale', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', 'vn-a', 1000000000, 'S06')`, [id]);
  // computed_at cố định: lượt hạng giá thật tính lại trọn bảng một lần nên cả bảng mang MỘT giờ (COT_GIO_CHUNG). Để mặc định now()
  // thì mỗi INSERT một giờ → lượt tăng dần dừng «cột giờ chung mang hơn một giá trị» (M5 vòng 1: 6/14 ca đỏ cùng lỗi này).
  await c.query(`INSERT INTO offer_price_rank (offer_id, kind, run_id, computed_at)
    VALUES ($1, 'sale', 'r0', coalesce((SELECT max(computed_at) FROM offer_price_rank), '2026-12-01T00:00:00Z'))`, [id]);
}

let GOC = null; // ảnh chụp DB lượt sau khi gieo (template) — mỗi ca dựng lại máy thu từ đây

before(async () => {
  if (!TRONG_CUM) return;
  sys = new pg.Client({ connectionString: urlDb("postgres") });
  await sys.connect();
  L = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await L.connect();
  GOC = await gieo(L);
  await L.end();
  await sys.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`, [LOCAL_DB]);
  await sys.query("DROP DATABASE IF EXISTS may_goc");
  await sys.query(`CREATE DATABASE may_goc TEMPLATE ${q(LOCAL_DB)}`);
  await sys.query("DROP DATABASE IF EXISTS cloud_mau");
  await sys.query("CREATE DATABASE cloud_mau TEMPLATE may_goc");
  const c = new pg.Client({ connectionString: urlDb("cloud_mau") });
  await c.connect();
  await nanCloud(c);
  await c.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
  // Cloud bắt đầu trống ở bảng FILL: lượt trọn đầu chép lên (như cloud mới).
  await c.query(`TRUNCATE ${FILL_CLOUD.map((t) => `public.${q(t)}`).join(", ")} CASCADE`);
  await c.query("INSERT INTO public.areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN')");
  await c.query("INSERT INTO public.ref_thu VALUES ('vn-a')");
  await c.end();
});

after(async () => {
  for (const c of moDb) await c.end().catch(() => {});
  await sys?.end().catch(() => {});
});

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

/** Một lượt runMain trên cặp. Trả { code, log, kq }. */
async function chay(cap, { mod = SC, swapConn = cap.swapConn(), env = BAT, now = NGAY2, ...thu } = {}) {
  const out = [];
  const local = new pg.Client({ connectionString: urlDb(cap.may), types: SC.localTypes });
  await local.connect();
  try {
    let kq = null;
    const code = await mod.runMain({ local, exec: cap.exec, swapConn, swapStateFile: cap.stateFile, out: (s) => out.push(s), err: (s) => out.push(s),
      onKetQua: (r) => (kq = r), sourceEntries: TU_DIEN, env, now, ...thu });
    return { code, log: out.join("\n"), kq };
  } finally {
    await local.end();
  }
}

/** Dấu vân tay «cloud»: mỗi bảng FILL (count + md5 tập dòng) + số dòng swaps. */
async function dau(cap) {
  const o = {};
  for (const t of FILL_CLOUD) {
    const [r] = (await cap.admin.query(`SELECT count(*)::bigint AS n, md5(coalesce(string_agg(md5(x::text), '' ORDER BY md5(x::text)), '')) AS h FROM public.${q(t)} x`)).rows;
    o[t] = `${r.n}:${r.h}`;
  }
  o.swaps = (await cap.admin.query("SELECT count(*)::int n FROM sync_stage.swaps")).rows[0].n;
  return o;
}
/** Dấu vân tay sổ: md5 cả bảng sổ + meta. */
async function dauSo(cap) {
  const a = (await cap.lc.query("SELECT md5(coalesce(string_agg(tbl || pk || encode(h, 'hex'), ',' ORDER BY tbl, pk), '')) h, count(*)::int n FROM cloud_sync_ledger")).rows[0];
  const m = (await cap.lc.query("SELECT coalesce(json_object_agg(k, v ORDER BY k), '{}')::text m FROM cloud_sync_ledger_meta")).rows[0].m;
  return { ...a, meta: JSON.parse(m) };
}

/** So từng bảng FILL hai phía THEO DÒNG: băm mỗi dòng cloud bằng chính khoaVaBam trên đúng các cột lượt gửi (cùng thứ tự, bỏ cột giờ
 *  chung) rồi so với băm dòng máy thu của lượt khô — thiếu, thừa, lệch băm đều nêu bảng + khoá (M5.MSA S4 vòng 1 #3: trước chỉ so tập
 *  khoá). `cot` ({ bảng: [cột, [khoá]] }) so thêm một cột đọc được để thông điệp dễ hiểu. Trả danh sách lệch. */
async function lechHaiPhia(cap, cot = {}) {
  const r = await SC.syncOnce({ local: await moLocal(cap), exec: SC.execKho, log: () => {}, kho: true, sourceEntries: TU_DIEN, kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
  const lech = [];
  for (const [t, b] of r.bangSo) {
    const cols = r.columns[t];
    assert.ok(cols?.length, `lượt khô không trả cột gửi của ${t}`);
    const cloud = new Map();
    for (const { j } of (await cap.admin.query(`SELECT row_to_json(x)::text j FROM (SELECT ${cols.map(q).join(", ")} FROM public.${q(t)}) x`)).rows) {
      const { pk, h } = khoaVaBam(j, b.pkCols, SC.COT_GIO_CHUNG[t] ?? []);
      cloud.set(pk, h);
    }
    for (const [k, h] of b.moi) {
      if (!cloud.has(k)) lech.push(`${t} thiếu ${k}`);
      else if (cloud.get(k) !== h) lech.push(`${t} lệch dòng ${k}`);
    }
    for (const k of cloud.keys()) if (!b.moi.has(k)) lech.push(`${t} thừa ${k}`);
  }
  for (const [t, [c, khoa]] of Object.entries(cot)) {
    const pk = r.bangSo.get(t).pkCols;
    for (const k of khoa) {
      const kk = JSON.stringify(Object.fromEntries(pk.map((p, i) => [p, k[i]])));
      const cl = (await cap.admin.query(`SELECT ${q(c)}::text v FROM public.${q(t)} WHERE ${pk.map((p, i) => `${q(p)}::text = $${i + 1}`).join(" AND ")}`, k.map(String))).rows[0]?.v;
      const my = (await cap.lc.query(`SELECT ${q(c)}::text v FROM public.${q(t)} WHERE ${pk.map((p, i) => `${q(p)}::text = $${i + 1}`).join(" AND ")}`, k.map(String))).rows[0]?.v;
      if (cl !== my) lech.push(`${t} ${kk} ${c}: cloud ${cl} ≠ máy ${my}`);
    }
  }
  return lech;
}
async function moLocal(cap) {
  const c = new pg.Client({ connectionString: urlDb(cap.may), types: SC.localTypes });
  await c.connect();
  moDb.push(c);
  return c;
}

/** Bản đột biến của sync-cloud.mjs (cùng thư mục để import tương đối còn đúng); xoá sau khi nạp. */
async function dotBien(thay) {
  const tep = path.join(HERE, "sync-cloud.mjs");
  let s = readFileSync(tep, "utf8");
  for (const [a, b] of thay) {
    assert.ok(s.includes(a), `đột biến: không thấy đoạn cần thay: ${a.slice(0, 70)}`);
    s = s.split(a).join(b);
  }
  const dich = path.join(HERE, `.dot-bien-${process.pid}-${randomBytes(3).toString("hex")}-sync-cloud.mjs`);
  writeFileSync(dich, s);
  try {
    return await import(pathToFileURL(dich).href);
  } finally {
    rmSync(dich, { force: true });
  }
}

const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh --chay-trong (role sync_swap là của cả cụm)" }, fn);

test("HT10-AC-0 chạy trong cụm dùng một lần — không bao giờ trên cụm dùng chung", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong …");
});

/** Đổi N dòng trên máy thu: 3 tin thêm (o7–o9), 2 tin sửa (o2, o3 last_seen), 1 tin nghỉ (o6, kéo theo hạng giá và căn ↔ tin). */
async function doiN(lc) {
  for (const id of ["o7", "o8", "o9"]) await themTin(lc, id);
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-02T00:00:00Z' WHERE offer_id IN ('o2', 'o3')");
  await lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = 'o6'");
}

t("HT10-AC-1/doi-n: trọn rồi đổi 3 thêm, 2 sửa, 1 nghỉ → tin gửi 5, xoá 1; hai phía bằng nhau; lượt lặp 0 dòng; chiều đỏ bỏ dòng sửa", async () => {
  const cap = await moCap();
  const a = await chay(cap);
  assert.equal(a.code, 0, a.log.slice(-800));
  assert.equal(a.kq.kieu, "tron", "sổ rỗng → lượt trọn");
  assert.match(a.log, /sync xong .*leak gate PASS; kieu tron$/m);
  await doiN(cap.lc);
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.equal(b.kq.soGui.sale_offers, 5, "tin gửi = 3 thêm + 2 sửa");
  assert.equal(b.kq.soXoa.sale_offers, 1, "tin xoá = 1 nghỉ");
  assert.equal(b.kq.soGui.offer_price_rank, 3);
  assert.equal(b.kq.soXoa.offer_price_rank, 1);
  assert.equal(b.kq.soXoa.property_offers, 1, "căn ↔ tin của tin nghỉ rời theo cha");
  for (const [tb, n] of Object.entries(b.kq.soGui)) if (!["sale_offers", "offer_price_rank"].includes(tb)) assert.equal(n, 0, `bảng ${tb} không đổi mà gửi ${n} dòng`);
  assert.ok(b.kq.swapVao.gui && !("counts" in b.kq.swapVao), "lượt tăng dần dùng câu tráo theo khoá");
  assert.equal(cap.ghiPg.at(-1), SC.buildDeltaSwapSql(b.kq.swapVao), "câu gửi bằng nguyên văn buildDeltaSwapSql");
  assert.deepEqual(await lechHaiPhia(cap, { sale_offers: ["last_seen", [["o2"], ["o3"], ["o7"]]] }), []);
  // Chiều đỏ của phép so (M5.MSA #3): sửa tay một ô trên cloud ở bảng KHÁC sale_offers (căn p1) và một cột không phải last_seen của
  // tin o4 → phép so theo dòng phải nêu đúng hai dòng; trả lại thì sạch.
  const v0 = (await cap.admin.query("SELECT verification FROM properties WHERE id = $1", [GOC.p1])).rows[0].verification;
  const p0 = (await cap.admin.query("SELECT price_vnd FROM sale_offers WHERE offer_id = 'o4'")).rows[0].price_vnd;
  await cap.admin.query("UPDATE properties SET verification = 'verified' WHERE id = $1", [GOC.p1]);
  await cap.admin.query("UPDATE sale_offers SET price_vnd = price_vnd + 1 WHERE offer_id = 'o4'");
  const sai = await lechHaiPhia(cap);
  assert.ok(sai.some((x) => x.startsWith("properties lệch dòng")), `phép so không thấy ô sửa ở properties: ${sai.join("; ")}`);
  assert.ok(sai.some((x) => /^sale_offers lệch dòng .*o4/.test(x)), `phép so không thấy price_vnd của o4: ${sai.join("; ")}`);
  await cap.admin.query("UPDATE properties SET verification = $2 WHERE id = $1", [GOC.p1, v0]);
  await cap.admin.query("UPDATE sale_offers SET price_vnd = $1 WHERE offer_id = 'o4'", [p0]);
  assert.deepEqual(await lechHaiPhia(cap), [], "trả lại mà vẫn lệch");
  const c = await chay(cap);
  assert.equal(c.code, 0, c.log.slice(-500));
  assert.equal(Object.values(c.kq.soGui).reduce((x, y) => x + y, 0), 0, "lượt lặp không đổi gì thì 0 dòng gửi");
  assert.equal(Object.values(c.kq.soXoa).reduce((x, y) => x + y, 0), 0);
  // Tính lại trọn hạng giá (đổi computed_at, run_id của mọi dòng, số không đổi) → 0 dòng gửi.
  await cap.lc.query("UPDATE offer_price_rank SET computed_at = now() + interval '1 hour', run_id = 'r9'");
  const d = await chay(cap);
  assert.equal(d.kq.soGui.offer_price_rank, 0, "cột giờ chung không sinh dòng đổi");
  // Chiều đỏ: bỏ dòng sửa (đã có trong sổ) khỏi tập gửi → ca so hai phía nêu bảng và khoá lệch.
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiN(cap2.lc);
  const mut = await dotBien([["    bangSo.set(ct, { pkCols, ...r });", "    bangSo.set(ct, { pkCols, ...r, gui: r.gui.filter((_, i) => !so.bang.get(ct)?.has(r.guiPk[i])), guiPk: r.guiPk.filter((p) => !so.bang.get(ct)?.has(p)) });"]]);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 0, m.log.slice(-500));
  const lech = await lechHaiPhia(cap2, { sale_offers: ["last_seen", [["o2"], ["o3"]]] });
  assert.ok(lech.some((x) => x.startsWith('sale_offers {"offer_id":"o2"} last_seen')), `đột biến không bị bắt: ${lech.join("; ")}`);
});

t("HT10-AC-1/tu-dien: đổi từ điển che → lượt kế trọn", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const b = await chay(cap, { sourceEntries: [...TU_DIEN, { code: "S10", realName: "Nguonkhac Gia", wholeOnly: false }] });
  assert.equal(b.code, 0, b.log.slice(-500));
  assert.equal(b.kq.kieu, "tron");
  assert.match(b.log, /kiểu lượt: tron \(từ điển che đổi\)/);
});

t("HT10-AC-5/khong-khoa: bảng không khoá chính trên cloud được tráo TRỌN RIÊNG trong lượt tăng dần, không ghi sổ; bảng khác vẫn tăng dần; chiều đỏ bỏ xoá trọn → nhân dòng", async () => {
  // GS phán (2) 02/12 (đổi phán vòng 3): không đẩy cả lượt thành trọn. market_metrics là bảng lá: bỏ khoá chính trên cloud giả và cho
  // máy thu hai dòng; không ghim danh sách bảng không khoá (cloud giả cũng có thể có bảng khác không khoá — VT1).
  const bang = "market_metrics";
  const cap = await moCap();
  await cap.lc.query(`INSERT INTO market_metrics (area_id, month, revenue) VALUES ('vn-a', '2026-11-01', 1), ('vn-b', '2026-11-01', 2)`);
  const { rows: [k] } = await cap.admin.query(`SELECT conname FROM pg_constraint WHERE conrelid = 'public.${bang}'::regclass AND contype = 'p'`);
  assert.ok(k, `tiền đề: ${bang} trên cloud giả phải có khoá chính để bỏ`);
  await cap.admin.query(`ALTER TABLE public.${bang} DROP CONSTRAINT ${q(k.conname)}`);
  assert.equal((await chay(cap)).code, 0);
  const demCloud = async () => (await cap.admin.query(`SELECT count(*)::int n FROM public.${bang}`)).rows[0].n;
  assert.equal(await demCloud(), 2);
  // Lượt tăng dần: đổi một tin (bảng có khoá) và một dòng market_metrics.
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-09T00:00:00Z' WHERE offer_id = 'o5'");
  await cap.lc.query("UPDATE market_metrics SET revenue = 9 WHERE area_id = 'vn-a'");
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan", "bảng không khoá không được đẩy cả lượt thành trọn");
  assert.match(b.log, new RegExp(`bảng không có khoá chính — tráo trọn riêng, không ghi sổ: .*\\b${bang}\\b`));
  assert.equal(b.kq.soGui[bang], 2, "bảng không khoá gửi mọi dòng");
  assert.equal(b.kq.soGui.sale_offers, 1, "bảng có khoá vẫn chỉ gửi dòng đổi");
  assert.equal(await demCloud(), 2, "xoá trọn rồi chèn trọn: không nhân dòng");
  assert.equal((await cap.admin.query(`SELECT revenue::int r FROM public.${bang} WHERE area_id = 'vn-a'`)).rows[0].r, 9);
  assert.equal((await cap.lc.query("SELECT count(*)::int n FROM cloud_sync_ledger WHERE tbl = $1", [bang])).rows[0].n, 0, "không ghi sổ bảng không khoá");
  // Chiều đỏ: bỏ câu xoá trọn → lượt tăng dần kế chèn thêm → cloud nhân dòng.
  const mut = await dotBien([["      than.push(`  DELETE FROM public.${q(t)};`);\n      continue;", "      continue;"]]);
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-10T00:00:00Z' WHERE offer_id = 'o5'");
  const m = await chay(cap, { mod: mut });
  assert.equal(m.code, 0, m.log.slice(-500));
  assert.equal(await demCloud(), 4, "đối chứng: bỏ xoá trọn mà cloud không nhân dòng — ca không phân biệt");
});

t("HT10-AC-2/tu-tro: sửa nút cha có con, cháu (asset_nodes.parent_id NO ACTION) → lượt tăng dần xong, hai phía khớp; chiều đỏ bỏ tự trỏ → 23503", async () => {
  const nut = async (lc) => {
    const cha = (await lc.query("INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'ht10-cha', 'ht10-cha') RETURNING id")).rows[0].id;
    const con = (await lc.query("INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('subzone', 'ht10-con', 'ht10-con', $1) RETURNING id", [cha])).rows[0].id;
    await lc.query("INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('building', 'ht10-chau', 'ht10-chau', $1)", [con]);
    // HT59 AC-10: cấy nút danh bạ rồi sync-cloud đọc offer_registry_link (bảng tính sẵn) → làm tươi trước khi đọc; DB chưa áp 166 thì bỏ qua.
    await lamTuoiNeuCo(lc);
    return cha;
  };
  const cap = await moCap();
  const cha = await nut(cap.lc);
  assert.equal((await chay(cap)).code, 0);
  await cap.lc.query("UPDATE asset_nodes SET name = 'ht10-cha-moi' WHERE id = $1", [cha]);
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.equal((await cap.admin.query("SELECT name FROM asset_nodes WHERE id = $1", [cha])).rows[0].name, "ht10-cha-moi");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM asset_nodes WHERE slug LIKE 'ht10-%'")).rows[0].n, 3, "con, cháu còn trên cloud");
  assert.deepEqual(await lechHaiPhia(cap), []);
  // Chiều đỏ: mã vòng 1 bỏ khoá ngoại tự trỏ trong keoCon → DELETE nút cha khi con trên cloud còn trỏ → 23503, lượt lùi.
  const cap2 = await moCap();
  const cha2 = await nut(cap2.lc);
  assert.equal((await chay(cap2)).code, 0);
  await cap2.lc.query("UPDATE asset_nodes SET name = 'ht10-cha-moi' WHERE id = $1", [cha2]);
  const mut = await dotBien([["      if (f.dst !== cha || !bangSo.has(f.src)) continue;", "      if (f.dst !== cha || f.src === cha || !bangSo.has(f.src)) continue;"]]);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 1, "đối chứng: bỏ tự trỏ mà lượt vẫn xong — ca không phân biệt");
  assert.match(m.log, /foreign key|23503|asset_nodes/i);
});

t("HT10-AC-2/con-cha: tin nghỉ kéo con; căn đổi gửi lại căn ↔ tin (CASCADE); giữ-chỗ ON CONFLICT không xoá dòng được tham chiếu; chiều đỏ đảo thứ tự xoá", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = 'o6'");
  await cap.lc.query("UPDATE properties SET verification = 'verified' WHERE id = $1", [GOC.p1]);
  await cap.lc.query("UPDATE areas SET name = 'A moi' WHERE id = 'vn-a'");
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.match(b.log, /gửi lại 1 dòng con của dòng cha đổi/, "căn p1 đổi → căn ↔ tin (p1, o1) gửi lại");
  const po = (await cap.admin.query("SELECT offer_id FROM property_offers WHERE property_id = $1 ORDER BY 1", [GOC.p1])).rows.map((r) => r.offer_id);
  assert.deepEqual(po, ["o1"], "căn ↔ tin của tin nghỉ rời, của tin sống còn sau CASCADE");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM offer_price_rank WHERE offer_id = 'o6'")).rows[0].n, 0);
  assert.equal((await cap.admin.query("SELECT name FROM areas WHERE id = 'vn-a'")).rows[0].name, "A moi", "giữ-chỗ đi ON CONFLICT DO UPDATE");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM ref_thu")).rows[0].n, 1, "dòng tham chiếu từ ngoài FILL còn");
  assert.deepEqual(await lechHaiPhia(cap), []);
  // Căn pz ở vn-z nghỉ cùng phường: con (căn ↔ tin) → căn → phường; đảo thứ tự xoá thì vỡ khoá ngoại properties → areas.
  const doiVnZ = async (lc) => {
    await lc.query("DELETE FROM property_offers WHERE property_id = $1", [GOC.pz]);
    await lc.query("DELETE FROM properties WHERE id = $1", [GOC.pz]);
    await lc.query("DELETE FROM areas WHERE id = 'vn-z'");
  };
  await doiVnZ(cap.lc);
  const c = await chay(cap);
  assert.equal(c.code, 0, c.log.slice(-800));
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM areas WHERE id = 'vn-z'")).rows[0].n, 0);
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiVnZ(cap2.lc);
  const mut = await dotBien([["  for (const t of plan.deleteOrder) {\n    const keep = !!plan.keep[t];", "  for (const t of plan.insertOrder) {\n    const keep = !!plan.keep[t];"]]);
  const truoc = await dau(cap2);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 1);
  assert.match(m.log, /SYNC FAIL \[swap\] .*(foreign key|khoá ngoại|violates)/i);
  assert.deepEqual(await dau(cap2), truoc, "tráo lỗi lùi sạch");
});

t("HT10-AC-4/so: tráo xong ghi sổ; tráo lỗi sổ không đổi; đứt sau khi gửi → sổ hỏng, lượt kế trọn; chiều đỏ ghi sổ trước tráo", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const so1 = await dauSo(cap);
  assert.ok(so1.n > 0 && so1.meta.tu_dien && !so1.meta.hong, "lượt trọn dựng sổ");
  await doiN(cap.lc);
  // Tráo ném lỗi trong khối (SQLSTATE) → sổ, cloud không đổi, không cờ hỏng.
  const truoc = await dau(cap);
  const loi = await chay(cap, { moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } });
  assert.equal(loi.code, 1);
  assert.match(loi.log, /SYNC FAIL \[swap\]/);
  assert.deepEqual(await dauSo(cap), so1, "sổ không đổi một dòng");
  assert.deepEqual(await dau(cap), truoc, "cloud lùi sạch");
  // Tráo xong → sổ mang băm mới.
  const ok = await chay(cap);
  assert.equal(ok.code, 0, ok.log.slice(-500));
  assert.notEqual((await dauSo(cap)).h, so1.h);
  // Đứt sau khi gửi: câu tráo chạy (COMMIT) rồi kết nối báo lỗi không mã → sổ hỏng → lượt kế trọn.
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-05T00:00:00Z' WHERE offer_id = 'o4'");
  const that = cap.swapConn();
  const dut = { async connect() { const c = await that.connect(); return { query: async (s) => { await c.query(s); throw new Error("Connection terminated unexpectedly"); }, lui: c.lui, dong: c.dong }; } };
  const d = await chay(cap, { swapConn: dut });
  assert.equal(d.code, 1);
  assert.match((await dauSo(cap)).meta.hong ?? "", /không rõ đã COMMIT/);
  const k = await chay(cap);
  assert.equal(k.code, 0, k.log.slice(-500));
  assert.equal(k.kq.kieu, "tron");
  assert.match(k.log, /kiểu lượt: tron \(sổ hong: tráo .* không rõ đã COMMIT/);
  assert.equal((await dauSo(cap)).meta.hong, undefined, "lượt trọn xoá cờ hỏng");
  // Chiều đỏ: ghi sổ TRƯỚC tráo → ca «tráo lỗi» thấy sổ đổi.
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiN(cap2.lc);
  const s2 = await dauSo(cap2);
  const mut = await dotBien([["  let conn = null;\n  if (swapConn?.vang)", "  await ghiSo(local, { runId, bang: new Map([...bangSo].map(([t, b]) => [t, { moi: b.moi, gui: b.guiPk, xoa: b.xoa }])), tuDien, tron: kieu === \"tron\" });\n  let conn = null;\n  if (swapConn?.vang)"]]);
  const m = await chay(cap2, { mod: mut, moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } });
  assert.equal(m.code, 1);
  assert.notDeepEqual(await dauSo(cap2), s2, "đối chứng: ghi sổ trước tráo thì sổ đổi dù tráo lỗi");
});

t("HT10-AC-5/doi-soat: 03:00 VN lượt đầu trong ngày trọn, kéo về dòng sửa tay trên cloud; lượt sau cùng ngày tăng dần; --tron ép trọn", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap, { now: NGAY2 })).code, 0);
  assert.equal((await dauSo(cap)).meta.tron_ngay, "2026-12-02");
  await cap.admin.query("UPDATE sale_offers SET price_vnd = 1 WHERE offer_id = 'o1'");
  const tang = await chay(cap, { now: NGAY2 });
  assert.equal(tang.kq.kieu, "tang-dan");
  assert.equal((await cap.admin.query("SELECT price_vnd::text v FROM sale_offers WHERE offer_id = 'o1'")).rows[0].v, "1", "tăng dần không thấy dòng sửa tay");
  const ds = await chay(cap, { now: NGAY3_0300 });
  assert.equal(ds.code, 0, ds.log.slice(-500));
  assert.equal(ds.kq.kieu, "tron");
  assert.match(ds.log, /kiểu lượt: tron \(đối soát ngày 2026-12-03\)/);
  assert.equal((await cap.admin.query("SELECT price_vnd::text v FROM sale_offers WHERE offer_id = 'o1'")).rows[0].v, "1000000000", "lượt trọn kéo về bằng máy thu");
  assert.equal((await dauSo(cap)).meta.tron_ngay, "2026-12-03");
  const sau = await chay(cap, { now: NGAY3_1000 });
  assert.equal(sau.kq.kieu, "tang-dan", "lượt thứ hai cùng ngày sau 03:00 là tăng dần");
  const ep = await chay(cap, { now: NGAY3_1000, co: { tron: true } });
  assert.equal(ep.kq.kieu, "tron");
  assert.match(ep.log, /kiểu lượt: tron \(--tron\)/);
  const tat = await chay(cap, { now: NGAY3_1000, env: { CLOUD_SYNC_KIEU: "tron" } });
  assert.equal(tat.kq.kieu, "tron", "đường lùi CLOUD_SYNC_KIEU=tron");
});

t("HT10-AC-6/tran: quá trần ở pha đọc; giữ tráo quá phần còn lại → lùi; K câu ngắn trong khối DO tổng vượt → lùi, dưới trần → COMMIT; chiều đỏ bỏ DO", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  await doiN(cap.lc);
  // (a) trần rất nhỏ: vượt ngay ở pha đọc.
  const a = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "0.001" }, runId: "ht10tran1" });
  assert.equal(a.code, 1);
  assert.match(a.log, /SYNC FAIL \[tran\] .*ở pha read/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10tran1'")).rows[0].n, 0);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  // (b) móc giữ giao dịch tráo lâu hơn phần trần còn lại → Postgres lùi, cloud và sổ không đổi.
  const truoc = await dau(cap);
  const so = await dauSo(cap);
  const b = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, swapPause: 40, runId: "ht10tranb" });
  assert.equal(b.code, 1, b.log.slice(-500));
  assert.match(b.log, /SYNC FAIL \[tran\] .*trong tráo/);
  assert.equal(await stageCon(cap, "ht10tranb"), 0, "(b) staging của lượt quá trần phải được dọn");
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(await dauSo(cap), so);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  // (c) K câu ngắn trong khối: 6 × 4 s > phần còn lại (~< 20 s) → lùi; 2 × 4 s → COMMIT.
  const ngu = (k) => (s) => s.replace("\nEND $tang$;", `\n${"  PERFORM pg_sleep(4);\n".repeat(k)}END $tang$;`);
  const c = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngu(6) }, runId: "ht10tranc" });
  assert.equal(c.code, 1, c.log.slice(-500));
  assert.match(c.log, /SYNC FAIL \[tran\]/);
  assert.equal(await stageCon(cap, "ht10tranc"), 0, "(c) staging của lượt quá trần phải được dọn");
  assert.deepEqual(await dau(cap), truoc);
  const ngoai = (k) => (s) => s.replace("\nINSERT INTO sync_stage.swaps", `\n${"SELECT pg_sleep(4);\n".repeat(k)}INSERT INTO sync_stage.swaps`);
  // Cùng 6 câu nhưng nằm NGOÀI khối (mỗi câu dưới trần) → câu kiểm tổng trước COMMIT vẫn lùi (soát mã vòng 5, F1).
  const n = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngoai(6) }, runId: "ht10trann" });
  assert.equal(n.code, 1, n.log.slice(-500));
  assert.match(n.log, /SYNC FAIL \[tran\] .*trong tráo.*tổng thời gian tráo vượt/);
  assert.equal(await stageCon(cap, "ht10trann"), 0, "(c) staging của lượt có câu ngoài khối phải được dọn");
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(await dauSo(cap), so);
  // Chiều đỏ: bỏ câu kiểm tổng (mã vòng 5) → giao dịch COMMIT dù tổng vượt trần.
  const r = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: (s) => boHan(ngoai(6)(s)) } });
  assert.equal(r.code, 0, `đối chứng: câu rời ngoài khối DO phải COMMIT (trần tính từng câu) — ${r.log.slice(-300)}`);
  await doiN2(cap.lc);
  const ok = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngu(2) } });
  assert.equal(ok.code, 0, ok.log.slice(-500));
  // (d) Lượt TRỌN (M5.MSA S4 vòng 1 #2): thân tráo trọn cũng trong một khối DO — K câu ngắn trong khối vượt trần trọn → lùi;
  // cùng K câu ngoài khối (dạng câu rời của mã vòng 1) → COMMIT; 2 câu → COMMIT.
  const TRON = { ...BAT, CLOUD_SYNC_KIEU: "tron", CLOUD_SYNC_TRAN_TRON_GIAY: "20" };
  const nguTron = (k) => (s) => s.replace("\nEND $chk$;", `\n${"  PERFORM pg_sleep(4);\n".repeat(k)}END $chk$;`);
  await doiN2b(cap.lc);
  const truocD = await dau(cap);
  const d = await chay(cap, { env: TRON, moc: { suaTrao: nguTron(6) }, runId: "ht10trand" });
  assert.equal(d.code, 1, d.log.slice(-500));
  assert.equal(d.kq?.kieu ?? "tron", "tron");
  assert.match(d.log, /SYNC FAIL \[tran\] .*trong tráo/);
  assert.equal(await stageCon(cap, "ht10trand"), 0, "(d) staging của lượt trọn quá trần phải được dọn");
  assert.deepEqual(await dau(cap), truocD, "(d) lượt trọn quá trần mà cloud đổi");
  // Chiều đỏ (M5.MSA vòng 2): đột biến buildSwapSql về dạng câu rời của mã vòng 1 (thân ra ngoài khối DO) và cấy 6 câu ngủ RỜI giữa
  // thân → mỗi câu dưới trần nên giao dịch COMMIT dù tổng vượt trần. Cùng 6 câu ngủ trong khối (mã thật, ngay trên) thì lùi.
  const roiCoHan = (s) => s.replace("\nINSERT INTO sync_stage.swaps", `\n${"SELECT pg_sleep(4);\n".repeat(6)}INSERT INTO sync_stage.swaps`);
  const dn = await chay(cap, { env: TRON, moc: { suaTrao: roiCoHan }, runId: "ht10trandn" });
  assert.equal(dn.code, 1, dn.log.slice(-500));
  assert.match(dn.log, /SYNC FAIL \[tran\] .*trong tráo.*tổng thời gian tráo vượt/);
  assert.deepEqual(await dau(cap), truocD, "(d) câu ngoài khối của lượt trọn vượt tổng mà cloud đổi");
  const cauRoi = await dotBien([["${than.map((x) => `  ${x}`).join(\"\\n\")}\nEND $chk$;`);", "END $chk$;`);\n  lines.push(...than.map((x) => x.replace(/^PERFORM /, \"SELECT \")));"]]);
  const nguRoi = (k) => (s) => s.replace("\nDELETE FROM public.", `\n${"SELECT pg_sleep(4);\n".repeat(k)}DELETE FROM public.`);
  await doiN2b(cap.lc);
  const rd = await chay(cap, { mod: cauRoi, env: TRON, moc: { suaTrao: (s) => boHan(nguRoi(6)(s)) } });
  assert.equal(rd.code, 0, `đối chứng (d): câu rời của lượt trọn COMMIT dù tổng vượt trần — ${rd.log.slice(-300)}`);
  await doiN2(cap.lc);
  const okd = await chay(cap, { env: TRON, moc: { suaTrao: nguTron(2) } });
  assert.equal(okd.code, 0, okd.log.slice(-500));
});
/** Đột biến về mã vòng 5: bỏ câu kiểm tổng thời gian trước COMMIT. */
function boHan(s) {
  const x = s.replace(/\nDO \$han\$[\s\S]*?END \$han\$;/, "");
  assert.notEqual(x, s, "đột biến: không thấy câu kiểm tổng");
  return x;
}
const TRAN_DOC = 6;
t("HT10-AC-6/doc: câu đọc bị trần huỷ → SYNC FAIL [tran], trạng thái qua-tran; chiều đỏ mã vòng 5 → [read]; câu đọc bị người huỷ → [read]", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const truoc = await dau(cap);
  const so = await dauSo(cap);
  const env = { ...BAT, CLOUD_SYNC_TRAN_GIAY: String(TRAN_DOC) };
  /** Giữ khoá một bảng trong lúc chạy `fn`: câu đọc bảng ấy đứng tới khi bị huỷ. */
  const khoa = async (fn) => {
    await cap.lc.query("BEGIN");
    await cap.lc.query("LOCK TABLE sale_offer_records IN ACCESS EXCLUSIVE MODE");
    try { return await fn(); } finally { await cap.lc.query("ROLLBACK"); }
  };
  const a = await khoa(() => chay(cap, { env, runId: "ht10doc" }));
  assert.equal(a.code, 1, a.log.slice(-500));
  assert.match(a.log, /SYNC FAIL \[tran\] .*ở pha read: .*statement timeout/);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  assert.equal(await stageCon(cap, "ht10doc"), 0);
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(await dauSo(cap), so);
  const cu = await dotBien([['if (e.code === "57014" && conLai() <= 1)', "if (false)"]]);
  const r = await khoa(() => chay(cap, { env, mod: cu }));
  assert.match(r.log, /SYNC FAIL \[read\] /, "đối chứng: mã vòng 5 báo [read]");
  // Người huỷ câu khi trần còn nhiều: vẫn là lỗi đọc.
  const h = await khoa(async () => {
    const luot = chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "90" } });
    for (let i = 0; i < 60; i++) {
      const { rowCount } = await cap.admin.query("SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND wait_event_type = 'Lock'", [cap.may]);
      if (rowCount) break;
      await new Promise((x) => setTimeout(x, 500));
    }
    return luot;
  });
  assert.equal(h.code, 1);
  assert.match(h.log, /SYNC FAIL \[read\] /);
});
const stageCon = async (cap, runId) => (await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = $1", [runId])).rows[0].n;
async function doiN2b(lc) {
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-08T00:00:00Z' WHERE offer_id = 'o4'");
}
async function doiN2(lc) {
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-07T00:00:00Z' WHERE offer_id = 'o5'");
}

t("HT10-AC-7/chan: tên nguồn, S16 trong dòng đổi → dừng, 0 staging; cột ngoài CLOUD_ALLOW, anon đọc được → dừng; xoá > 50 % → chặn tụt; leak gate sau tráo tăng dần", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  // Tên nguồn trong dòng đổi, tắt che (lối thử) → bộ chặn dừng trước khi gửi.
  await cap.lc.query("UPDATE sale_offer_records SET street_raw = 'ngõ Nguonthu Gia 3' WHERE offer_id = 'o1'");
  const a = await chay(cap, { che: false, runId: "ht10chan1" });
  assert.equal(a.code, 1);
  assert.match(a.log, /SYNC FAIL \[scan\] .*sale_offers\.street_raw/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan1'")).rows[0].n, 0);
  await cap.lc.query("UPDATE sale_offer_records SET street_raw = NULL WHERE offer_id = 'o1'");
  // Mã S16 trong dòng đổi.
  // snapshot_id là khoá ngoại tới airbnb_snapshots (103): gieo một snapshot GIẢ mang mã S16 — không dùng snapshot_id thật (tầng A).
  await cap.lc.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('ht10-thu-s16', 'vn', 'S16', '{}')
    ON CONFLICT DO NOTHING`);
  await cap.lc.query("INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id) VALUES ('ht10-thu-s16', 'x', 'KHUS16X9')").catch(async () => {
    const cot = (await cap.lc.query(`SELECT column_name c, udt_name u FROM information_schema.columns WHERE table_name = 'stg_s16_khu' AND is_nullable = 'NO' AND column_default IS NULL`)).rows;
    throw new Error(`không gieo được stg_s16_khu: cột bắt buộc ${cot.map((x) => `${x.c}:${x.u}`).join(", ")}`);
  });
  await cap.lc.query("UPDATE sale_offer_records SET block_raw = 'KHUS16X9' WHERE offer_id = 'o2'");
  const b = await chay(cap, { runId: "ht10chan2" });
  assert.equal(b.code, 1);
  assert.match(b.log, /SYNC FAIL \[scan\]/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan2'")).rows[0].n, 0);
  await cap.lc.query("UPDATE sale_offer_records SET block_raw = NULL WHERE offer_id = 'o2'");
  // Cột ngoài CLOUD_ALLOW trên «cloud».
  await cap.admin.query("ALTER TABLE sale_offers ADD COLUMN cot_la text");
  const c = await chay(cap);
  assert.equal(c.code, 1);
  assert.match(c.log, /cot_la/);
  await cap.admin.query("ALTER TABLE sale_offers DROP COLUMN cot_la");
  // anon đọc được.
  await cap.admin.query("GRANT SELECT ON sale_offers TO anon");
  const d = await chay(cap);
  assert.equal(d.code, 1);
  assert.match(d.log, /anon/);
  await cap.admin.query("REVOKE SELECT ON sale_offers FROM anon");
  // Lớp chặn TỔNG DÒNG (ca riêng): 4 tin nghỉ, không tin mới → sale_offers còn 2/6 dòng < 50 % của cloud → chặn «local tụt».
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id IN ('o1', 'o2', 'o3', 'o4')");
  const e = await chay(cap);
  assert.equal(e.code, 1);
  assert.match(e.log, /SYNC FAIL \[shrink\] .*local tụt/);
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id IN ('o1', 'o2', 'o3', 'o4')");
  // Xoá theo SỔ (M5.MSA #5) — ca riêng của lớp chặn mới: 4 tin nghỉ + 4 tin mới, tổng dòng mọi bảng KHÔNG tụt (chọn o3–o6: chỉ o6 có
  // căn ↔ tin, property_offers còn 2/3 ≥ 50 %) mà sale_offers xoá 4/6 khoá sổ (67 %) → chặn, thông điệp nêu sổ.
  const NGHI = ["o3", "o4", "o5", "o6"];
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = ANY($1)", [NGHI]);
  for (const id of ["x1", "x2", "x3", "x4"]) await themTin(cap.lc, id);
  const e2 = await chay(cap, { runId: "ht10chan5" });
  assert.equal(e2.code, 1, e2.log.slice(-500));
  assert.doesNotMatch(e2.log, /local tụt/, "lớp chặn tổng dòng bắn trước — fixture không tách được hai lớp");
  assert.match(e2.log, /SYNC FAIL \[shrink\] .*xoá sale_offers: 4 khoá > 50% của \d+ dòng sổ/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan5'")).rows[0].n, 0);
  // Đối chứng: xoá 1 khoá + 4 mới thì đi qua cả hai lớp chặn tụt.
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id = ANY($1)", [["o3", "o4", "o5"]]);
  const e3 = await chay(cap);
  assert.doesNotMatch(e3.log, /SYNC FAIL \[shrink\]/, "đối chứng: xoá 1 khoá mà vẫn bị chặn tụt");
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id = 'o6'");
  // Leak gate chạy sau tráo tăng dần: đếm lời gọi leak gate (câu soát bảng stg_/airdna trên cloud) sau câu tráo.
  await doiN2(cap.lc);
  const truocMgmt = cap.ghiMgmt.length;
  const f = await chay(cap);
  assert.equal(f.code, 0, f.log.slice(-500));
  assert.equal(f.kq.kieu, "tang-dan");
  assert.match(f.log, /leak gate PASS; kieu tang-dan/);
  const sau = cap.ghiMgmt.slice(truocMgmt);
  const nap = sau.findLastIndex((x) => x.includes("INSERT INTO sync_stage.rows"));
  const leak = sau.findLastIndex((x) => x.includes("table_name LIKE 'airdna%'"));
  assert.ok(nap >= 0 && leak > nap, `leak gate phải chạy sau nạp và tráo (nạp ${nap}, leak ${leak})`);
  assert.ok(cap.ghiPg.length >= 1, "tráo đi đường Postgres");
});
