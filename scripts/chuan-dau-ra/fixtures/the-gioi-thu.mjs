// the-gioi-thu.mjs — thế giới thử của lệnh chuẩn đầu ra, dùng chung cho scripts/chuan-dau-ra.test.mjs (BT21) và chuan-dau-ra-moi-dem.test.mjs (C2). Chỉ tệp
// test nhập nó: nhập là đăng ký bước mở, đóng DB thử của node:test. Mỗi thế giới là một lược đồ tạm trên DB thử và một kho bản thu trong thư mục tạm.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test as testGoc } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { HOP_DONG, khuonCua } from "../../../collector/contract/hop-dong.mjs";
import { dungDbRieng, noiDung } from "../../lib/thuoc-dang-den-db-rieng.mjs";

export const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const REPO = path.resolve(HERE, "..");
export const MUC_THAT = path.join(HERE, "chuan-dau-ra/muc-chuan.json");
export const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
// Chạy thật khi DATABASE_URL trỏ DB thử, và ở job scripts của GitHub (tự dựng DB riêng từ migration). Nơi khác từng ca bỏ qua có tên và lý do.
export const NOI = noiDung();
if (NOI.tuChoi) { console.error(`${path.basename(process.argv[1])}: từ chối — ${NOI.tuChoi}`); process.exit(2); }
export const test = (ten, fn) => testGoc(ten, { skip: NOI.boQua ?? false }, fn);
export let DB_URL = process.env.DATABASE_URL;
let RIENG = null;
export const NOW = Date.parse("2026-12-24T03:00:00Z"); // 10:00 giờ VN
export const H = 3600e3;
export const iso = (ms) => new Date(ms).toISOString();
export const truoc = (gio, now = NOW) => now - gio * H;

export const TAM = mkdtempSync(path.join(tmpdir(), "bt21-"));
export let db;
let seq = 0;
before(async () => {
  if (NOI.boQua) return;
  if (!DB_URL) { RIENG = await dungDbRieng(NOI); DB_URL = RIENG.url; }
  db = new pg.Client({ connectionString: DB_URL }); await db.connect();
});
after(async () => { await db?.end(); await RIENG?.xoa(); rmSync(TAM, { recursive: true, force: true }); });

// ---------- sổ và bản thu ----------

/** Tên thư mục bản thu của từng mã: khoá sNN của bảng khuôn, còn lại là tên canh tra qua sổ. */
export const TEN = { S01: "canhmot-ref", S02: "canhhai-x", S03: "canhba-y", S06: "canhsau-z", S08: "s08-danh-muc", S09: "s09-danh-ba", S10: "s10-bang-hang" };
export const KHOA = { ...Object.fromEntries(["S01", "S02", "S03", "S06"].map((c) => [c, c])), S08: TEN.S08, S09: TEN.S09, S10: TEN.S10 };
export const BANG_TEN = new Map(Object.entries(TEN).map(([c, t]) => [t, c]));
export const SO = [
  { code: "S01", cadence: 192 }, { code: "S02", cadence: 24, slo: 192 }, { code: "S03", cadence: 72 }, { code: "S06", cadence: 36 },
  { code: "S08", cadence: 192 }, { code: "S09", cadence: 192, stg: ["stg_s09_danh_ba"] }, { code: "S10", cadence: 192 },
];

export const giaTri = (kieu) => ({ string: "x", number: 1, boolean: true, array: [], object: {}, iso: iso(NOW - H), any: 1, null: null })[(kieu ?? "string").split("|")[0]];
/** Một bản ghi đúng khuôn của nguồn, dựng từ bảng khuôn. */
export function banGhi(khoa, ten, version, i, loai) {
  const khai = HOP_DONG.nguon[khoa];
  const kind = loai ?? (Array.isArray(khai.kinds) ? khai.kinds[0] : `a${khai.kinds.chua[0]}b`);
  const meta = {}, payload = {};
  for (const [t, ds] of Object.entries(khai.metaEnum?.[kind] ?? {})) meta[t] = ds[0];
  const k = khuonCua(khoa, { kind, version, meta });
  for (const t of k.meta) meta[t] ??= giaTri(k.kieuMeta[t]);
  for (const t of k.payload) payload[t] = giaTri(k.kieuPayload[t]);
  const it = { source: ten, sourceId: `id-${i}`, kind, fetchedAt: iso(NOW - H), payload, meta };
  if (khai.sellerBatBuocTheoVersion?.[String(version)]) it.seller = { accountRef: "a", displayName: "b", phone: null, phoneStatus: HOP_DONG.seller.phoneStatus.find((x) => x !== "available"), seenAt: iso(NOW - H) };
  return it;
}
export const KHO_DIR = { chinh: "collector/snapshots", duoi: "state/thu-duoi-s06/snapshots", so: "so/seller-v5" };
/** Ghi một bản thu. `sua(m, items)` cấy lỗi trước khi đóng gói; `moTa: false` là lượt chưa có tệp mô tả; `tam` giữ tên thư mục tạm như bộ thu
 *  đang ghi, `hongTron` là lượt ném lỗi trước khi có mục nào (storage.ts `finalize(…, { giuTam: true })`). */
export function ghiBan(goc, code, at, { kho = "chinh", n = 1, ten = TEN[code], sua, moTa = true, city, version, start = at, khoa = KHOA[code], hongTron = false, tam = hongTron, loai, phu = {}, loi = "MAT-PHIEN" } = {}) {
  const khai = HOP_DONG.nguon[khoa];
  version ??= kho === "so" ? 5 : khai.schemaVersions.filter((v) => v < 5 || !khai.cityTheoVersion).at(-1);
  city ??= khai.cityTheoVersion?.[String(version)] ?? [khai.city].flat()[0];
  const id = `${city}__${ten}__${iso(at).replace(/[:.]/g, "").slice(0, -1)}`;
  const dir = path.join(goc, KHO_DIR[kho], city, tam ? `.${id}.partial` : id);
  mkdirSync(dir, { recursive: true });
  if (!moTa) return dir;
  if (hongTron) {
    const coverage = { discovered: 0, captured: 0, failed: 0, methods: {}, notes: ["run failed"] };
    writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ schemaVersion: version, snapshotId: id, city, source: ten, startedAt: iso(start), finishedAt: iso(at), counts: { items: 0, failed: 0 }, coverage, files: [], ...(loi ? { error: loi } : {}) }));
    return dir;
  }
  const items = Array.from({ length: n }, (_, i) => banGhi(khoa, ten, version, i, loai));
  const m = { snapshotId: id, city, source: ten, startedAt: iso(start), finishedAt: iso(at), schemaVersion: version, counts: { items: n, failed: phu.failed ?? 0 }, coverage: phu };
  sua?.(m, items);
  if (!n) { writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ files: [], ...m })); return dir; }
  const zip = gzipSync(JSON.stringify(items));
  writeFileSync(path.join(dir, "items-0001.json.gz"), zip);
  m.files ??= [];
  m.files.unshift({ name: "items-0001.json.gz", sha256: createHash("sha256").update(zip).digest("hex"), bytes: zip.length });
  writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m));
  return dir;
}
export const giongVn = (ms) => iso(ms + 7 * H).slice(0, 19) + "+07:00";
export function ghiCanh(goc, { ok = [`${giongVn(NOW - 5 * 60e3)} ok — x`], bao = [`${giongVn(truoc(1))} WARN: x`] } = {}) {
  const d = path.join(goc, "pipeline/logs");
  mkdirSync(d, { recursive: true });
  writeFileSync(path.join(d, "zalo-watchdog.log"), ok.map((l) => `${l}\n`).join(""));
  writeFileSync(path.join(d, "zalo-watchdog-alerts.log"), bao.map((l) => `${l}\n`).join(""));
}

// ---------- DB ----------

export const BANG = ["source_registry", "airbnb_snapshots", "airdna_markets", "stg_zalo_posts", "stg_chotot_ads", "stg_s08_inventory", "stg_abnb_listings",
  "stg_abnb_discovery", "sale_offers", "stg_s09_danh_ba", "stg_s10_stock"];
export const chen = async (s, bang, hang) => {
  for (const h of [hang].flat()) {
    const k = Object.keys(h);
    await db.query(`INSERT INTO "${s}".${bang} (${k.join(",")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(",")})`,
      Object.values(h).map((v) => (v !== null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) ? JSON.stringify(v) : v)));
  }
};
export const banDb = (s, id, code, at, city = "vn", source = TEN[code]) => chen(s, "airbnb_snapshots", { snapshot_id: id, city, source, collected_at: iso(at), manifest: {} });
export const nap = {
  s01: (s, id, ds) => chen(s, "stg_abnb_discovery", ds.map((x) => ({ listing_id: String(x), snapshot_id: id }))),
  s03: (s, n, at, ma = "S03") => db.query(`INSERT INTO "${s}".sale_offers (offer_id, kind, first_seen, last_seen, source) SELECT 'o'||g||$3::text||$2::text, CASE WHEN g%2=0 THEN 'sale' ELSE 'rent_lt' END, $2::timestamptz, $2::timestamptz, $3::text FROM generate_series(1,$1::int) g`, [n, iso(at), ma]),
  s06: (s, id, n, { type = "s", tu = 0 } = {}) => db.query(`INSERT INTO "${s}".stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id) SELECT g, 0, 'x', 0, $3, '{}', $1 FROM generate_series($4::int+1,$4::int+$2::int) g`, [id, n, type, tu]),
  s08: (s, id, n) => db.query(`INSERT INTO "${s}".stg_s08_inventory (source_id, snapshot_id, project_id, state, product_code, payload) SELECT 'u'||g, $1, 'p', 'notSold', 'x', '{}' FROM generate_series(1,$2::int) g`, [id, n]),
  s09: (s, id, trang, kind = "quy-can") => chen(s, "stg_s09_danh_ba", trang.map(([duAnId, tongNguon, can], i) => ({ snapshot_id: id, dong: i + 1, kind, source_id: `${duAnId}-${i}`,
    // như bộ nạp ghi (AC-4 đối chiếu với chính nó): trang lỗi có payload rỗng và tongNguon 0; phản hồi thiếu tổng cũng ra tongNguon 0
    payload: can === null ? {} : { data: Array.from({ length: can }, (_, k) => ({ id: `${i}-${k}` })), meta: tongNguon === null ? {} : { total: tongNguon } }, meta: { duAnId, trang: i, tongNguon: tongNguon ?? 0 } }))),
  s10: (s, id, ds) => chen(s, "stg_s10_stock", ds.map((p, i) => ({ stock_id: `k${i}`, source_id: `${id}-${i}`, project_id: String(p), block_type: 177, snapshot_id: id, raw_row: "x" }))),
};

/** Mức nhỏ cho thế giới thử: cùng khuôn, cùng thước với tệp thật. */
export function mucNho() {
  const m = JSON.parse(readFileSync(MUC_THAT, "utf8"));
  const dat = (c, i, min) => { m[c].completeness[i].min = min; };
  dat("S01", 0, 3); dat("S02", 0, 2); dat("S03", 0, 2); dat("S06", 0, 2); dat("S06", 1, 4);
  Object.assign(m.S06.pacing[0], { max_items_per_day: 5 });
  Object.assign(m.S06.pacing[1], { max_snapshots_per_day: 3 });
  Object.assign(m.S06.pacing[2], { max_items_per_day: 4 });
  Object.assign(m.S01.pacing[0], { max_items_per_day: 5 });
  Object.assign(m.S02.pacing[0], { max_items_per_day: 5 });
  return m;
}

/** Thế giới «mọi ô đạt»; mỗi ca sửa đúng chỗ nó đo rồi gọi chay(). `so` thay sổ, `db: false` bỏ dữ liệu bảng nạp. */
export async function theGioi({ so: soNguon = SO } = {}) {
  const s = `bt21_${process.pid}_${++seq}`;
  const goc = path.join(TAM, s);
  await db.query(`CREATE SCHEMA "${s}"`);
  for (const b of BANG) await db.query(`CREATE TABLE "${s}".${b} (LIKE public.${b} INCLUDING ALL)`);
  for (const r of soNguon) await themNguon(s, r);
  for (const d of Object.values(KHO_DIR)) mkdirSync(path.join(goc, d), { recursive: true });
  ghiCanh(goc);
  for (const c of Object.keys(TEN)) ghiBan(goc, c, truoc(2));
  ghiBan(goc, "S06", truoc(1), { kho: "duoi" });
  ghiBan(goc, "S06", truoc(3), { kho: "so" });
  await banDb(s, "a1", "S01", truoc(2), "hanoi"); await nap.s01(s, "a1", [1, 2, 3]);
  await chen(s, "airdna_markets", [1, 2].map((i) => ({ airdna_id: `m${i}`, country_code: "vn", captured_at: iso(truoc(2)) })));
  await banDb(s, "c1", "S03", truoc(2), "hanoi");
  await chen(s, "stg_zalo_posts", { post_id: "p", snapshot_id: "c1", text: "x", agent_id: null });
  await nap.s03(s, 14, truoc(5));
  await banDb(s, "f1", "S06", truoc(2), "hanoi"); await banDb(s, "f2", "S06", truoc(2), "hcmc");
  await nap.s06(s, "f1", 2); await nap.s06(s, "f2", 2, { tu: 10 });
  for (const [i, ngay] of [[1, 0], [2, 7], [3, 14]]) {
    await banDb(s, `h${i}`, "S08", truoc(2 + ngay * 24)); await nap.s08(s, `h${i}`, 20);
    await banDb(s, `k${i}`, "S10", truoc(2 + ngay * 24)); await nap.s10(s, `k${i}`, [1, 2, 3, 4]);
  }
  await banDb(s, "i1", "S09", truoc(2)); await nap.s09(s, "i1", [["d1", 5, 3], ["d1", 5, 2], ["d2", 4, 4]]);
  return { s, goc, muc: mucNho() };
}
export const themNguon = (s, r) => chen(s, "source_registry", { code: r.code, real_name: r.real ?? `Tên Canh ${r.code}`, label_vi: "x", status: r.status ?? "active",
  source_ids: r.ids ?? (TEN[r.code] ? [TEN[r.code]] : []), cadence_hours: r.cadence ?? null, slo_hours: r.slo ?? null, stg_tables: r.stg ?? [], reason: r.reason ?? null, note: r.note ?? null });

/** Bản sao của lệnh bị phá một hay nhiều chỗ, mỗi chỗ [tệp, chữ cũ, chữ mới]. Chữ cũ phải có đúng một lần. */
export function banPha(...ds) {
  const t = mkdtempSync(path.join(TAM, "pha-"));
  mkdirSync(path.join(t, "scripts"));
  cpSync(path.join(HERE, "chuan-dau-ra"), path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  symlinkSync(path.join(HERE, "lib"), path.join(t, "scripts/lib"));
  for (const d of ["pipeline", "collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  for (const [tep, cu, moi] of Array.isArray(ds[0]) ? ds : [ds]) {
    const f = path.join(t, "scripts/chuan-dau-ra", tep);
    const chu = readFileSync(f, "utf8");
    assert.equal(chu.split(cu).length, 2, `chỗ phá phải có đúng một lần trong ${tep}: ${cu}`);
    writeFileSync(f, chu.replace(cu, () => moi));
  }
  return t;
}
export function chay(w, { goc = REPO, chu = false, env = {}, muc = w.muc, args = [], now = NOW } = {}) {
  const tep = path.join(w.goc, `muc-${++seq}.json`);
  writeFileSync(tep, typeof muc === "string" ? muc : JSON.stringify(muc));
  const r = spawnSync(process.execPath, [path.join(goc, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), "--now", iso(now), "--goc", w.goc, "--goc-so", path.join(w.goc, KHO_DIR.so),
    "--muc-chuan", tep, ...(chu ? [] : ["--json"]), ...args], { encoding: "utf8", timeout: 120e3, maxBuffer: 1 << 26,
    env: { ...process.env, DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}`, ...env } });
  let j = null;
  if (!chu) try { j = JSON.parse(r.stdout); } catch { /* ca tự xét stderr */ }
  return { ma: r.status, out: r.stdout, err: r.stderr, j, nguon: (c) => j?.sources.find((x) => x.code === c), o: (c, k) => j.sources.find((x) => x.code === c).cells[k] };
}
export const kl = (r, c, k, v, chu) => assert.equal(r.o(c, k).verdict, v, `${chu ?? ""} ${c}/${k}: ${JSON.stringify(r.o(c, k))}\n${r.err}`);
export const sach = (r) => { assert.equal(r.ma, 0, `thế giới gốc phải đạt mọi ô:\n${r.err}${JSON.stringify(r.j?.sources.flatMap((s) => Object.entries(s.cells ?? {}).filter(([, c]) => c.verdict !== "dat").map(([k, c]) => [s.code, k, c.reasons])))}`); };
