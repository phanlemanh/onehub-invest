// cum-cloud.mjs — bộ dựng cặp DB «máy thu» và «cloud» cho các ca đồng bộ chạm DB (HT10, HT85). Tách từ sync-cloud-tang-dan-pg.test.mjs, thân
// hàm giữ nguyên. Lượt sync thật (runMain) giữa DB lượt dựng từ migration và một DB chép từ nó rồi nắn theo catalog ghim của HT47; bước tráo
// chạy bằng role sync_swap thật. CHỈ dựng được trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong): role là của cả cụm.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, afterEach, before } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";
import { khoaVaBam } from "../lib/so-bam-cloud.mjs";
import * as SC from "../sync-cloud.mjs";
import { scramVerifier } from "../../scripts/sync-swap-mat-khau.mjs";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(HERE, "..");
const CATALOG = path.join(ROOT, "_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/catalog-cloud.json");
const MIG139 = path.join(ROOT, "db/migrations/139_sync_swap_role.sql");
export const MK = `ht10-thu-${randomBytes(12).toString("hex")}`;
export const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
export const FILL_CLOUD = SC.FILL.map(SC.RENAME);
export const TU_DIEN = [{ code: "S09", realName: "Nguonthu Gia", wholeOnly: false }];
export const BAT = { CLOUD_SYNC_KIEU: "tang-dan", CLOUD_SYNC_TRON_GIO: "03" };
// 10:00 giờ VN ngày 02/12 và ngày 03/12; 03:00 VN ngày 03/12 = 20:00Z ngày 02/12.
export const NGAY2 = () => new Date("2026-12-02T03:00:00Z");
export const NGAY3_0300 = () => new Date("2026-12-02T20:00:00Z");
export const NGAY3_1000 = () => new Date("2026-12-03T03:00:00Z");

export const TRONG_CUM = !!process.env.DB_THU_CONTAINER && !!process.env.DATABASE_URL;
const url0 = TRONG_CUM ? new URL(process.env.DATABASE_URL) : null;
const LOCAL_DB = url0?.pathname.slice(1);
export const urlDb = (db) => {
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
export async function nanCloud(c) {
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
  // Khoá ngoại dính tới bảng vốn là view ở máy thu (listings, sale_offers) không chép được từ máy thu: dựng theo catalog cloud thật, vì chính chúng
  // quyết định dòng con nào mất theo dòng cha (nights, listing_stats → listings là CASCADE).
  const laXem = new Set(xem.map((r) => SC.RENAME(r.relname)));
  for (const f of catalog.fk_vao) {
    const [tu, toi] = [ten(f.tu), ten(f.toi)];
    if (!FILL_CLOUD.includes(tu) || !FILL_CLOUD.includes(toi) || !(laXem.has(tu) || laXem.has(toi))) continue;
    const con = f.ten.slice(tu.length + 1, -"_fkey".length);
    await c.query(`ALTER TABLE public.${q(tu)} ADD CONSTRAINT ${q(f.ten)} FOREIGN KEY (${q(con)}) REFERENCES public.${q(toi)}${f.khi_xoa === "c" ? " ON DELETE CASCADE" : ""} NOT VALID`);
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
    AND table_type = 'BASE TABLE' AND (table_name LIKE 'stg\\_%' OR table_name LIKE '${SC.MAU_BANG_HIEU_CHUAN}' OR table_name LIKE 'cloud\\_sync\\_ledger%')`)).rows) await c.query(`DROP TABLE public.${q(t)} CASCADE`);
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
export async function themTin(c, id) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, source)
    VALUES ($1, 'sale', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', 'vn-a', 1000000000, 'S06')`, [id]);
  // computed_at cố định: lượt hạng giá thật tính lại trọn bảng một lần nên cả bảng mang MỘT giờ (COT_GIO_CHUNG). Để mặc định now()
  // thì mỗi INSERT một giờ → lượt tăng dần dừng «cột giờ chung mang hơn một giá trị» (M5 vòng 1: 6/14 ca đỏ cùng lỗi này).
  await c.query(`INSERT INTO offer_price_rank (offer_id, kind, run_id, computed_at)
    VALUES ($1, 'sale', 'r0', coalesce((SELECT max(computed_at) FROM offer_price_rank), '2026-12-01T00:00:00Z'))`, [id]);
}

export let GOC = null; // ảnh chụp DB lượt sau khi gieo (template) — mỗi ca dựng lại máy thu từ đây

/** Gọi một lần ở đầu tệp test: dựng máy thu gốc và cloud mẫu trước mọi ca, đóng kết nối sau cùng. */
export function dungCum() {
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

  // Mỗi ca đóng kết nối của mình: cụm chỉ nhận 100 kết nối.
  afterEach(async () => {
    for (const c of moDb.splice(0)) await c.end().catch(() => {});
  });
  after(async () => {
    await sys?.end().catch(() => {});
  });
}

/** Một cặp mới: máy thu (chép may_goc) + cloud (chép cloud_mau). */
export async function moCap() {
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
export async function chay(cap, { mod = SC, swapConn = cap.swapConn(), env = BAT, now = NGAY2, ...thu } = {}) {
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
export async function dau(cap) {
  const o = {};
  for (const t of FILL_CLOUD) {
    const [r] = (await cap.admin.query(`SELECT count(*)::bigint AS n, md5(coalesce(string_agg(md5(x::text), '' ORDER BY md5(x::text)), '')) AS h FROM public.${q(t)} x`)).rows;
    o[t] = `${r.n}:${r.h}`;
  }
  o.swaps = (await cap.admin.query("SELECT count(*)::int n FROM sync_stage.swaps")).rows[0].n;
  return o;
}
/** Dấu vân tay sổ: md5 cả bảng sổ + meta. */
export async function dauSo(cap) {
  const a = (await cap.lc.query("SELECT md5(coalesce(string_agg(tbl || pk || encode(h, 'hex'), ',' ORDER BY tbl, pk), '')) h, count(*)::int n FROM cloud_sync_ledger")).rows[0];
  const m = (await cap.lc.query("SELECT coalesce(json_object_agg(k, v ORDER BY k), '{}')::text m FROM cloud_sync_ledger_meta")).rows[0].m;
  return { ...a, meta: JSON.parse(m) };
}

/** So từng bảng FILL hai phía THEO DÒNG: băm mỗi dòng cloud bằng chính khoaVaBam trên đúng các cột lượt gửi (cùng thứ tự, bỏ cột giờ
 *  chung) rồi so với băm dòng máy thu của lượt khô — thiếu, thừa, lệch băm đều nêu bảng + khoá (M5.MSA S4 vòng 1 #3: trước chỉ so tập
 *  khoá). `cot` ({ bảng: [cột, [khoá]] }) so thêm một cột đọc được để thông điệp dễ hiểu. Trả danh sách lệch. */
export async function lechHaiPhia(cap, cot = {}) {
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
export async function moLocal(cap) {
  const c = new pg.Client({ connectionString: urlDb(cap.may), types: SC.localTypes });
  await c.connect();
  moDb.push(c);
  return c;
}

/** Bản đột biến của sync-cloud.mjs (cùng thư mục để import tương đối còn đúng); xoá sau khi nạp. */
export async function dotBien(thay) {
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

/** Ca chỉ chạy trong cụm dùng một lần. */
export const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh --chay-trong (role sync_swap là của cả cụm)" }, fn);

// ---------------------------------------------------------------- HT115: máy chủ giả để lời gọi cloud hỏng như ngoài đời
/** Chứng chỉ tự ký đã hết hạn, sinh lúc chạy trong thư mục tạm (không để khoá trong kho). */
function chungChiHetHan() {
  const d = mkdtempSync(path.join(tmpdir(), "ht115-cc-"));
  try {
    writeFileSync(path.join(d, "ca.cnf"), `[ca]
default_ca=x
[x]
dir=.
database=./idx
new_certs_dir=.
serial=./ser
default_md=sha256
policy=p
x509_extensions=e
[p]
commonName=supplied
[e]
subjectAltName=IP:127.0.0.1
basicConstraints=CA:TRUE
`);
    writeFileSync(path.join(d, "idx"), "");
    writeFileSync(path.join(d, "ser"), "01\n");
    const ssl = (...a) => execFileSync("/usr/bin/openssl", a, { cwd: d, stdio: "pipe" });
    ssl("req", "-new", "-newkey", "rsa:2048", "-nodes", "-keyout", "k.pem", "-out", "r.pem", "-subj", "/CN=ht115");
    ssl("ca", "-batch", "-config", "ca.cnf", "-selfsign", "-keyfile", "k.pem", "-in", "r.pem", "-out", "c.pem", "-startdate", "200101000000Z", "-enddate", "200102000000Z");
    return { key: readFileSync(path.join(d, "k.pem")), cert: readFileSync(path.join(d, "c.pem")) };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
/** Mã lý do mà Node gắn vào lỗi của từng kiểu. */
export const MA_KHONG_TOI = { "tu-choi": "ECONNREFUSED", "het-gio": "UND_ERR_HEADERS_TIMEOUT", "chung-chi": "CERT_HAS_EXPIRED", "cat-giua": "UND_ERR_SOCKET" };
/** Máy chủ ở 127.0.0.1 hỏng theo `kieu`. Trả { url, fetchImpl, dong }: đưa url và fetchImpl cho mgmtExec thật. */
export async function mayChuGia(kieu) {
  const nghe = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => r(s.address().port)));
  const goi = (tuyChon) => async (url, init) => {
    await fetch("data:,"); // undici nạp lười: lời gọi đầu mới đặt bộ điều phối chung
    const Agent = globalThis[Symbol.for("undici.globalDispatcher.1")].constructor;
    return fetch(url, { ...init, dispatcher: new Agent(tuyChon) });
  };
  let may;
  let fetchImpl = fetch;
  let giaoThuc = "http";
  if (kieu === "tu-choi") {
    may = net.createServer();
    const cong = await nghe(may);
    await new Promise((r) => may.close(r));
    return { url: `http://127.0.0.1:${cong}/`, fetchImpl, dong: async () => {} };
  }
  if (kieu === "het-gio") {
    may = http.createServer(() => {});
    fetchImpl = goi({ headersTimeout: 400 });
  } else if (kieu === "chung-chi") {
    const cc = chungChiHetHan();
    may = https.createServer(cc, (_q, r) => r.end("[]"));
    fetchImpl = goi({ connect: { ca: cc.cert } });
    giaoThuc = "https";
  } else if (kieu === "cat-giua") {
    may = http.createServer((_q, r) => {
      r.writeHead(200, { "content-type": "application/json", "content-length": "100" });
      r.write('[{"a":1');
      setTimeout(() => r.socket.destroy(), 50);
    });
  } else throw new Error(`máy chủ giả: kiểu lạ ${kieu}`);
  const cong = await nghe(may);
  return {
    url: `${giaoThuc}://127.0.0.1:${cong}/`,
    fetchImpl,
    dong: async () => {
      may.closeAllConnections?.();
      await new Promise((r) => may.close(r));
    },
  };
}
