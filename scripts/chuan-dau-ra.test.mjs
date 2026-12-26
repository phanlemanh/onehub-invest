// node --test scripts/chuan-dau-ra.test.mjs — BT21 lệnh kiểm chuẩn đầu ra từng nguồn (hồ sơ chuan-dau-ra-cua-nguon).
// Mỗi ca dựng một thế giới riêng: lược đồ tạm (LIKE public.*) trên DB thử, kho bản thu trong thư mục tạm sinh từ chính bảng khuôn BT3.
// Chiều đỏ chạy trên BẢN SAO của scripts/chuan-dau-ra bị phá một chỗ. Tên nguồn trong fixture là tên canh, không literal nguồn thật.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test as testGoc } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

import { HOP_DONG, khuonCua } from "../collector/contract/hop-dong.mjs";
import { kiemSnapshot } from "../collector/contract/kiem.mjs";
import { napDanhBaThuMuc } from "../pipeline/import-s09-danh-ba.mjs";
import { chonBanKiem, docBoCanh, docKetQua, docNhip, kiemKhuon, lietKe } from "./chuan-dau-ra/ban-thu.mjs";
import * as xet from "./chuan-dau-ra/xet.mjs";
import { dungDbRieng, noiDung } from "./lib/thuoc-dang-den-db-rieng.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const MUC_THAT = path.join(HERE, "chuan-dau-ra/muc-chuan.json");
const pg = createRequire(new URL("../app/package.json", import.meta.url))("pg");
// Chạy thật khi DATABASE_URL trỏ DB thử, và ở job scripts của GitHub (tự dựng DB riêng từ migration). Nơi khác từng ca bỏ qua có tên và lý do.
const NOI = noiDung();
if (NOI.tuChoi) { console.error(`chuan-dau-ra.test: từ chối — ${NOI.tuChoi}`); process.exit(2); }
const test = (ten, fn) => testGoc(ten, { skip: NOI.boQua ?? false }, fn);
let DB_URL = process.env.DATABASE_URL, RIENG = null;
const NOW = Date.parse("2026-12-24T03:00:00Z"); // 10:00 giờ VN
const H = 3600e3;
const iso = (ms) => new Date(ms).toISOString();
const truoc = (gio, now = NOW) => now - gio * H;

const TAM = mkdtempSync(path.join(tmpdir(), "bt21-"));
let db, seq = 0;
before(async () => {
  if (NOI.boQua) return;
  if (!DB_URL) { RIENG = await dungDbRieng(NOI); DB_URL = RIENG.url; }
  db = new pg.Client({ connectionString: DB_URL }); await db.connect();
});
after(async () => { await db?.end(); await RIENG?.xoa(); rmSync(TAM, { recursive: true, force: true }); });

// ---------- sổ và bản thu ----------

/** Tên thư mục bản thu của từng mã: khoá sNN của bảng khuôn, còn lại là tên canh tra qua sổ. */
const TEN = { S01: "canhmot-ref", S02: "canhhai-x", S03: "canhba-y", S06: "canhsau-z", S08: "s08-danh-muc", S09: "s09-danh-ba", S10: "s10-bang-hang" };
const KHOA = { ...Object.fromEntries(["S01", "S02", "S03", "S06"].map((c) => [c, c])), S08: TEN.S08, S09: TEN.S09, S10: TEN.S10 };
const BANG_TEN = new Map(Object.entries(TEN).map(([c, t]) => [t, c]));
const SO = [
  { code: "S01", cadence: 192 }, { code: "S02", cadence: 24, slo: 192 }, { code: "S03", cadence: 72 }, { code: "S06", cadence: 36 },
  { code: "S08", cadence: 192 }, { code: "S09", cadence: 192, stg: ["stg_s09_danh_ba"] }, { code: "S10", cadence: 192 },
];

const giaTri = (kieu) => ({ string: "x", number: 1, boolean: true, array: [], object: {}, iso: iso(NOW - H), any: 1, null: null })[(kieu ?? "string").split("|")[0]];
/** Một bản ghi đúng khuôn của nguồn, dựng từ bảng khuôn. */
function banGhi(khoa, ten, version, i, loai) {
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
const KHO_DIR = { chinh: "collector/snapshots", duoi: "state/thu-duoi-s06/snapshots", so: "so/seller-v5" };
/** Ghi một bản thu. `sua(m, items)` cấy lỗi trước khi đóng gói; `moTa: false` là lượt chưa có tệp mô tả; `tam` giữ tên thư mục tạm như bộ thu
 *  đang ghi, `hongTron` là lượt ném lỗi trước khi có mục nào (storage.ts `finalize(…, { giuTam: true })`). */
function ghiBan(goc, code, at, { kho = "chinh", n = 1, ten = TEN[code], sua, moTa = true, city, version, start = at, khoa = KHOA[code], hongTron = false, tam = hongTron, loai, phu = {}, loi = "MAT-PHIEN" } = {}) {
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
const giongVn = (ms) => iso(ms + 7 * H).slice(0, 19) + "+07:00";
function ghiCanh(goc, { ok = [`${giongVn(NOW - 5 * 60e3)} ok — x`], bao = [`${giongVn(truoc(1))} WARN: x`] } = {}) {
  const d = path.join(goc, "pipeline/logs");
  mkdirSync(d, { recursive: true });
  writeFileSync(path.join(d, "zalo-watchdog.log"), ok.map((l) => `${l}\n`).join(""));
  writeFileSync(path.join(d, "zalo-watchdog-alerts.log"), bao.map((l) => `${l}\n`).join(""));
}

// ---------- DB ----------

const BANG = ["source_registry", "airbnb_snapshots", "airdna_markets", "stg_zalo_posts", "stg_chotot_ads", "stg_s08_inventory", "stg_abnb_listings",
  "stg_abnb_discovery", "sale_offers", "stg_s09_danh_ba", "stg_s10_stock"];
const chen = async (s, bang, hang) => {
  for (const h of [hang].flat()) {
    const k = Object.keys(h);
    await db.query(`INSERT INTO "${s}".${bang} (${k.join(",")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(",")})`,
      Object.values(h).map((v) => (v !== null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) ? JSON.stringify(v) : v)));
  }
};
const banDb = (s, id, code, at, city = "vn", source = TEN[code]) => chen(s, "airbnb_snapshots", { snapshot_id: id, city, source, collected_at: iso(at), manifest: {} });
const nap = {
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
function mucNho() {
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
async function theGioi({ so: soNguon = SO } = {}) {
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
const themNguon = (s, r) => chen(s, "source_registry", { code: r.code, real_name: r.real ?? `Tên Canh ${r.code}`, label_vi: "x", status: r.status ?? "active",
  source_ids: r.ids ?? (TEN[r.code] ? [TEN[r.code]] : []), cadence_hours: r.cadence ?? null, slo_hours: r.slo ?? null, stg_tables: r.stg ?? [], reason: r.reason ?? null, note: r.note ?? null });

/** Bản sao của lệnh bị phá một hay nhiều chỗ, mỗi chỗ [tệp, chữ cũ, chữ mới]. Chữ cũ phải có đúng một lần. */
function banPha(...ds) {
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
function chay(w, { goc = REPO, chu = false, env = {}, muc = w.muc, args = [], now = NOW } = {}) {
  const tep = path.join(w.goc, `muc-${++seq}.json`);
  writeFileSync(tep, typeof muc === "string" ? muc : JSON.stringify(muc));
  const r = spawnSync(process.execPath, [path.join(goc, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), "--now", iso(now), "--goc", w.goc, "--goc-so", path.join(w.goc, KHO_DIR.so),
    "--muc-chuan", tep, ...(chu ? [] : ["--json"]), ...args], { encoding: "utf8", timeout: 120e3, maxBuffer: 1 << 26,
    env: { ...process.env, DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}`, ...env } });
  let j = null;
  if (!chu) try { j = JSON.parse(r.stdout); } catch { /* ca tự xét stderr */ }
  return { ma: r.status, out: r.stdout, err: r.stderr, j, nguon: (c) => j?.sources.find((x) => x.code === c), o: (c, k) => j.sources.find((x) => x.code === c).cells[k] };
}
const kl = (r, c, k, v, chu) => assert.equal(r.o(c, k).verdict, v, `${chu ?? ""} ${c}/${k}: ${JSON.stringify(r.o(c, k))}\n${r.err}`);
const sach = (r) => { assert.equal(r.ma, 0, `thế giới gốc phải đạt mọi ô:\n${r.err}${JSON.stringify(r.j?.sources.flatMap((s) => Object.entries(s.cells ?? {}).filter(([, c]) => c.verdict !== "dat").map(([k, c]) => [s.code, k, c.reasons])))}`); };

// ---------------------------------------------------------------- AC-1 --

const BON = ["shape", "freshness", "completeness", "pacing"];
/** Lý do có mang số đo không: bỏ mã nguồn, tên thước, cửa sổ «trong N giờ» và mọi chữ từ «mức» trở đi, phần còn lại phải có số hay «không có». */
const coSoDo = (c) => /\d|không có|chưa có/.test(c.split(/mức|SLO/)[0].replace(/S\d\d|\([a-z0-9_]+\)|trong \d+ (?:ngày|giờ)/g, ""));
/** Lỗi của đầu ra so với sổ: rỗng là đúng. */
function loiDauRa(j, active) {
  const loi = [];
  for (const c of active) if (!j.sources.some((s) => s.code === c && s.cells)) loi.push(`thiếu ${c}`);
  for (const s of j.sources.filter((x) => x.cells)) {
    if (!active.includes(s.code)) loi.push(`thừa ${s.code}`);
    if (Object.keys(s.cells).sort().join() !== [...BON].sort().join()) loi.push(`${s.code}: không đủ bốn ô`);
    for (const [k, c] of Object.entries(s.cells)) {
      if (!["dat", "lech", "chua-khai", "khong-do-duoc"].includes(c.verdict)) loi.push(`${s.code}/${k}: kết luận lạ`);
      if (c.verdict !== "dat" && !(c.reasons.length && coSoDo(c.reasons[0]) && /mức|SLO|\d\/\d/.test(c.reasons[0]))) loi.push(`${s.code}/${k}: lý do thiếu số đo hay ngưỡng: ${c.reasons[0]}`);
    }
  }
  return loi;
}
test("BT21-AC-1 mỗi nguồn đang thu một dòng bốn ô", async () => {
  const w = await theGioi();
  await themNguon(w.s, { code: "S16", ids: ["canh-muoisau"], cadence: 192 });
  await themNguon(w.s, { code: "S04", status: "completed" });
  ghiBan(w.goc, "S08", truoc(30));
  ghiBan(w.goc, "S10", truoc(1), { sua: (m, i) => { delete i[0].sourceId; } });
  await db.query(`DELETE FROM "${w.s}".airdna_markets WHERE airdna_id='m2'`);
  w.muc.S01.completeness = [];
  const r = chay(w);
  const { rows } = await db.query(`SELECT code FROM "${w.s}".source_registry WHERE status='active' ORDER BY 1`);
  const active = rows.map((x) => x.code);
  assert.equal(active.length, 8);
  assert.deepEqual(loiDauRa(r.j, active), []);
  const kq = new Set(r.j.sources.filter((s) => s.cells).flatMap((s) => Object.values(s.cells).map((c) => c.verdict)));
  assert.deepEqual([...kq].sort(), ["chua-khai", "dat", "khong-do-duoc", "lech"], "ca phải chạm đủ bốn kết luận");
  const dong = chay(w, { chu: true }).out.split("\n");
  for (const c of active) assert.equal(dong.filter((l) => l.startsWith(`${c}  đúng khuôn: `)).length, 1, `${c} phải có đúng một dòng bốn ô`);
});
test("BT21-AC-1 chiều đỏ: bớt một nguồn", async () => {
  const w = await theGioi();
  const goc = banPha("chuan-dau-ra.mjs", "const sources = db.nguon.map(", "const sources = db.nguon.filter((n) => n.code !== \"S08\").map(");
  assert.deepEqual(loiDauRa(chay(w, { goc }).j, SO.map((x) => x.code)), ["thiếu S08"]);
  assert.deepEqual(loiDauRa(chay(w).j, SO.map((x) => x.code)), []);
  w.muc.S01.completeness = [];
  assert.match(chay(w).o("S01", "completeness").reasons[0], /^số đo: 3 căn thấy trong 35 ngày .*; mức: chưa duyệt$/);
  const matSo = banPha("xet.mjs", 'text: `số đo: ${laSo(v) ? so(v) : "không có"} ', 'text: `số đo: ${laSo(v) ? "" : "không có"} ');
  assert.match(loiDauRa(chay(w, { goc: matSo }).j, SO.map((x) => x.code)).join("|"), /^S01\/completeness: lý do thiếu số đo hay ngưỡng: [^|]*$/, "câu mất số đo phải bị bắt");
});

// ---------------------------------------------------------------- AC-2 --

const boTruong = (m, i) => { delete i[0].sourceId; };
const xoaBan = (g, code) => { for (const b of lietKe(path.join(g, KHO_DIR.chinh), { now: NOW })) if (b.source === TEN[code]) rmSync(b.dir, { recursive: true }); };
const xoaMoi = (g, code) => rmSync(lietKe(path.join(g, KHO_DIR.chinh), { now: NOW }).findLast((b) => b.source === TEN[code]).dir, { recursive: true });
// ghi chú số trang đúng khuôn bộ thu S01 viết: ca «ghi chú số trang» giữ nó khớp mã bộ thu
const trangS01 = (n) => ({ discovered: n * 18, failed: 0, methods: { searchPaging: n * 18 }, notes: [`${n} trang cursor-paging, dedupe theo id (kết quả xáo trộn giữa trang)`] });
const TUAN = trangS01(15);
const luotThu = (g, gio) => ghiBan(g, "S01", truoc(gio), { phu: trangS01(1) });
/** Tuần trước hỏng trọn, chạy bù sau `bu` giờ; tuần này hỏng trọn, lượt thử tốt ngay sau. */
const buMuon = (bu) => (g) => { xoaBan(g, "S01"); ghiBan(g, "S01", truoc(170.1 + 168), { phu: TUAN }); ghiBan(g, "S01", truoc(170.1), { hongTron: true }); ghiBan(g, "S01", truoc(170.1 - bu), { phu: TUAN }); for (let i = 1; i < 7; i++) luotThu(g, 2 + i * 24); ghiBan(g, "S01", truoc(2.1), { hongTron: true }); luotThu(g, 2); };
/** Hai lô cuối của một lượt chia lô: lô áp chót [được, lỗi] cách lô 0 mục `phut` phút. */
const haiLo = ([muc, loi], loiCuoi, phut = 5) => (g) => { ghiBan(g, "S01", truoc(6) - phut * 60e3, { ten: "canhmot-chitiet", n: muc, phu: { discovered: 246, failed: loi } }); ghiBan(g, "S01", truoc(6), { ten: "canhmot-chitiet", n: 0, phu: { discovered: 246, failed: loiCuoi } }); };
const CA_KHUON = [
  ["bản mới nhất đạt", () => {}, "S10", "dat"],
  ["bản hỏng chỉ ở kho đuôi S06", (g) => ghiBan(g, "S06", truoc(0.5), { kho: "duoi", sua: boTruong }), "S06", "lech", /'sourceId'.*— 1 bản/],
  ["bản hỏng chỉ ở kho số S06", (g) => ghiBan(g, "S06", truoc(0.5), { kho: "so", sua: boTruong }), "S06", "lech", /'sourceId'.*— 1 bản/],
  ["bản mới nhất thiếu một trường bắt buộc", (g) => ghiBan(g, "S10", truoc(1), { sua: boTruong }), "S10", "lech", /^thiếu trường bắt buộc 'sourceId' — 1 bản$/],
  ["bản mới nhất đạt, một bản trong 24 giờ hỏng", (g) => ghiBan(g, "S10", truoc(20), { sua: boTruong }), "S10", "lech", /'sourceId'/],
  ["hai bản cùng một lỗi", (g) => { ghiBan(g, "S10", truoc(1), { sua: boTruong }); ghiBan(g, "S10", truoc(5), { sua: boTruong }); }, "S10", "lech", [/^2 trên 3 bản lệch khuôn/, /'sourceId' — 2 bản$/]],
  ["bản hỏng ngay trong mép 24 giờ", (g) => ghiBan(g, "S10", truoc(23.98), { sua: boTruong }), "S10", "lech", /'sourceId'/],
  ["bản hỏng ngay ngoài mép 24 giờ", (g) => ghiBan(g, "S10", truoc(24.02), { sua: boTruong }), "S10", "dat"],
  ["kho số S06 chỉ có một bản hỏng đã quá 24 giờ", (g) => { rmSync(path.join(g, KHO_DIR.so), { recursive: true }); ghiBan(g, "S06", truoc(30), { kho: "so", sua: boTruong }); }, "S06", "lech", /'sourceId'.*— 1 bản$/],
  ["bản hỏng 30 giờ trước, bản mới nhất đạt", (g) => ghiBan(g, "S10", truoc(30), { sua: boTruong }), "S10", "dat"],
  ["hai loại bản thu, loại thứ hai hỏng", (g) => ghiBan(g, "S01", truoc(200), { ten: "canhmot-chitiet", sua: boTruong }), "S01", "lech", /'sourceId'/],
  ["chỉ còn loại đã khai không thu", (g) => {
    rmSync(path.join(g, KHO_DIR.chinh, "vn"), { recursive: true });
    ghiBan(g, "S09", Date.parse("2026-11-13T12:00:00Z"), { ten: "s09-du-an" });
  }, "S09", "khong-do-duoc"],
  ["lượt mới nhất bị đứt giữa chừng", (g) => ghiBan(g, "S10", truoc(1), { sua: (m) => { m.error = "x"; } }), "S10", "lech", /^lượt thu mới nhất bị đứt giữa chừng.*— 1 bản$/],
  ["lượt đứt đã có lượt sau tốt", (g) => ghiBan(g, "S10", truoc(5), { sua: (m) => { m.error = "x"; } }), "S10", "dat"],
  ["lượt mới nhất hỏng trọn", (g) => ghiBan(g, "S10", truoc(1), { hongTron: true }), "S10", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["lượt mới nhất hỏng trọn từ 50 giờ trước", (g) => { xoaBan(g, "S10"); ghiBan(g, "S10", truoc(100)); ghiBan(g, "S10", truoc(50), { hongTron: true }); }, "S10", "lech", /^lượt thu mới nhất hỏng, không ra mục nào/],
  ["loại bản thu chỉ có lượt hỏng trọn", (g) => ghiBan(g, "S01", truoc(200), { ten: "canhmot-chitiet", hongTron: true }), "S01", "lech", /^lượt thu mới nhất hỏng, không ra mục nào/],
  ["một thành phố hỏng trọn, thành phố kia tốt sau đó", (g) => { ghiBan(g, "S06", truoc(30), { city: "hcmc", hongTron: true }); }, "S06", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["một thành phố đứt giữa chừng, thành phố kia tốt sau đó", (g) => { ghiBan(g, "S06", truoc(30), { city: "hcmc", sua: (m) => { m.error = "x"; } }); }, "S06", "lech", /^lượt thu mới nhất bị đứt giữa chừng.*— 1 bản$/],
  ["thành phố hỏng đã có lượt sau tốt ở chính nơi ấy", (g) => { ghiBan(g, "S06", truoc(30), { city: "hcmc", hongTron: true }); ghiBan(g, "S06", truoc(6), { city: "hcmc" }); }, "S06", "dat"],
  // hạn tươi của S06 trong sổ thử là 36 giờ, của S01 là 192 giờ; dấu lỗi sống thêm đúng một ngày
  ["S06: thành phố hỏng còn trong hạn", (g) => { ghiBan(g, "S06", truoc(59), { city: "hcmc", hongTron: true }); }, "S06", "lech", /^lượt thu mới nhất hỏng/],
  ["S06: thành phố hỏng rồi thôi thu quá hạn", (g) => { ghiBan(g, "S06", truoc(61), { city: "hcmc", hongTron: true }); }, "S06", "dat"],
  ["S01: thành phố hỏng còn trong hạn", (g) => { ghiBan(g, "S01", truoc(215), { city: "hcmc", hongTron: true }); }, "S01", "lech", /^lượt thu mới nhất hỏng/],
  ["S01: thành phố hỏng rồi thôi thu quá hạn", (g) => { ghiBan(g, "S01", truoc(217), { city: "hcmc", hongTron: true }); }, "S01", "dat"],
  ["một thành phố hỏng khuôn, thành phố kia tốt sau đó", (g) => { ghiBan(g, "S06", truoc(30), { city: "hcmc", sua: boTruong }); }, "S06", "lech", /'sourceId'.*— 1 bản$/],
  ["S09: quỹ căn hỏng khuôn, danh bạ tốt sau đó", (g) => ghiBan(g, "S09", truoc(30), { loai: "quy-can", sua: boTruong }), "S09", "lech", /'sourceId'.*— 1 bản$/],
  ["S09: danh bạ đứt giữa chừng, quỹ căn tốt sau đó", (g) => { ghiBan(g, "S09", truoc(30), { sua: (m) => { m.error = "x"; } }); xoaMoi(g, "S09"); ghiBan(g, "S09", truoc(2), { loai: "quy-can" }); }, "S09", "lech", /^lượt thu mới nhất bị đứt giữa chừng.*— 1 bản$/],
  ["S09: quỹ căn hỏng khuôn đã có lượt quỹ căn tốt sau đó", (g) => { ghiBan(g, "S09", truoc(30), { loai: "quy-can", sua: boTruong }); ghiBan(g, "S09", truoc(3), { loai: "quy-can" }); }, "S09", "dat"],
  ["S09: lượt không ra mục nào đã có lượt sau tốt", (g) => ghiBan(g, "S09", truoc(30), { hongTron: true }), "S09", "dat"],
  ["S09: lượt hỏng trọn lúc quỹ căn tới hạn, danh bạ tốt sau đó", (g) => { ghiBan(g, "S09", truoc(30 + 185), { loai: "quy-can" }); ghiBan(g, "S09", truoc(30), { hongTron: true }); }, "S09", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["S01: lượt tuần hỏng trọn, lượt thử một trang tốt sau đó", (g) => { ghiBan(g, "S01", truoc(170), { phu: TUAN }); ghiBan(g, "S01", truoc(2.1), { hongTron: true }); luotThu(g, 2); }, "S01", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["S01: lượt tuần hỏng trọn từ sáu ngày trước, lượt thử tốt mỗi ngày", (g) => { ghiBan(g, "S01", truoc(170 + 144), { phu: TUAN }); ghiBan(g, "S01", truoc(146.1), { hongTron: true }); for (let i = 0; i < 7; i++) luotThu(g, 2 + i * 24); }, "S01", "lech", /^lượt thu mới nhất hỏng/],
  ["S01: lượt tuần bị giết, lượt thử tốt sau đó", (g) => { ghiBan(g, "S01", truoc(170 + 24), { phu: TUAN }); ghiBan(g, "S01", truoc(26.1), { moTa: false, tam: true }); luotThu(g, 26); luotThu(g, 2); }, "S01", "lech", /^lượt thu mới nhất bị ngắt/],
  ["S01: lượt tuần hỏng trọn, chạy lại đủ trang", (g) => { ghiBan(g, "S01", truoc(170), { phu: TUAN }); ghiBan(g, "S01", truoc(3), { hongTron: true }); ghiBan(g, "S01", truoc(2.5), { phu: TUAN }); luotThu(g, 2); }, "S01", "dat"],
  ["S01: lượt thử hỏng ngay trước hạn lượt tuần, lượt thử sau tốt", (g) => { ghiBan(g, "S01", truoc(26 + 155), { phu: TUAN }); ghiBan(g, "S01", truoc(26), { hongTron: true }); luotThu(g, 2); }, "S01", "dat"],
  ["S01: tuần trước hỏng chạy bù sau 15 giờ, tuần này hỏng trọn", buMuon(15), "S01", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["S01: tuần trước hỏng chạy bù sau 40 giờ, tuần này hỏng trọn", buMuon(40), "S01", "lech", /^lượt thu mới nhất hỏng, không ra mục nào.*— 1 bản$/],
  ["S01: lượt tuần tốt, lượt thử ngay sau hỏng, lượt thử hôm sau tốt", (g) => { ghiBan(g, "S01", truoc(26.1 + 168), { phu: TUAN }); ghiBan(g, "S01", truoc(26.1), { phu: TUAN }); ghiBan(g, "S01", truoc(26), { hongTron: true }); luotThu(g, 2); }, "S01", "dat"],
  ["S01: tuần trước hỏng chạy bù sau 15 giờ, tuần này tốt, lượt thử hôm sau hỏng", (g) => { ghiBan(g, "S01", truoc(26.3 + 24 + 168), { hongTron: true }); ghiBan(g, "S01", truoc(26.3 + 24 + 168 - 15), { phu: TUAN }); ghiBan(g, "S01", truoc(26.3 + 24), { phu: TUAN }); ghiBan(g, "S01", truoc(26), { hongTron: true }); luotThu(g, 2); }, "S01", "dat"],
  ["S01: lượt tuần hỏng ngay trang đầu, lượt thử tốt sau đó", (g) => { ghiBan(g, "S01", truoc(170), { phu: TUAN }); ghiBan(g, "S01", truoc(2.1), { n: 0, phu: { ...trangS01(1), discovered: 0, failed: 1 } }); luotThu(g, 2); }, "S01", "lech", /\(1 lần lỗi, thấy 0 mục\) — 1 bản$/],
  ["lô cuối chỉ còn căn lỗi dai", haiLo([5, 1], 1), "S01", "dat"],
  ["nguồn chặn giữa hai lô", haiLo([5, 1], 2), "S01", "lech", /\(2 lần lỗi, thấy 246 mục\) — 1 bản$/],
  ["nguồn chặn từ giữa lô áp chót", haiLo([2, 3], 3), "S01", "lech", /\(3 lần lỗi, thấy 246 mục\) — 1 bản$/],
  ["lô 0 mục không cùng lượt với lô trước", haiLo([5, 1], 1, 61), "S01", "lech", /\(1 lần lỗi, thấy 246 mục\) — 1 bản$/],
  ["loại đã khai không thu, lượt cuối lỗi hết", (g) => ghiBan(g, "S09", Date.parse("2026-11-13T12:00:00Z"), { ten: "s09-du-an", n: 0, phu: { discovered: 0, failed: 3 } }), "S09", "dat"],
  ["loại bản thu chỉ có lượt hỏng trọn đã quá hạn", (g) => ghiBan(g, "S01", truoc(400), { ten: "canhmot-chitiet", hongTron: true }), "S01", "lech", /^lượt thu mới nhất hỏng, không ra mục nào/],
  ["lượt mới nhất vừa đứt vừa hỏng khuôn", (g) => ghiBan(g, "S10", truoc(1), { sua: (m, i) => { m.error = "x"; boTruong(m, i); } }), "S10", "lech", [/^lượt thu mới nhất bị đứt giữa chừng/, /'sourceId' — 1 bản$/]],
  ["bộ thu nuốt lỗi, đóng gói 0 mục", (g) => ghiBan(g, "S10", truoc(1), { n: 0, phu: { discovered: 0, failed: 116 } }), "S10", "lech", /^lượt thu mới nhất hỏng, không ra mục nào \(116 lần lỗi, thấy 0 mục\) — 1 bản$/],
  ["có thấy mục nhưng lấy lỗi hết", (g) => ghiBan(g, "S10", truoc(1), { n: 0, phu: { discovered: 12, failed: 3 } }), "S10", "lech", /\(3 lần lỗi, thấy 12 mục\) — 1 bản$/],
  ["trang nguồn trống, 0 mục và không lỗi", (g) => ghiBan(g, "S01", truoc(1), { n: 0, phu: { discovered: 0, failed: 0 } }), "S01", "lech", /\(0 lần lỗi, thấy 0 mục\) — 1 bản$/],
  ["0 mục vì đã hết việc", (g) => ghiBan(g, "S01", truoc(1), { n: 0, phu: { discovered: 18, failed: 0 } }), "S01", "dat"],
  ["lượt bị giết giữa chừng", (g) => { xoaBan(g, "S10"); ghiBan(g, "S10", truoc(100)); ghiBan(g, "S10", truoc(13), { moTa: false, tam: true }); }, "S10", "lech", /^lượt thu mới nhất bị ngắt, không có tệp mô tả — 1 bản$/],
  ["lượt bị giết từ 30 giờ trước", (g) => { xoaBan(g, "S10"); ghiBan(g, "S10", truoc(100)); ghiBan(g, "S10", truoc(30), { moTa: false, tam: true }); }, "S10", "lech", /^lượt thu mới nhất bị ngắt/],
  ["lượt dài còn đang ghi", (g) => { xoaBan(g, "S10"); ghiBan(g, "S10", truoc(100)); ghiBan(g, "S10", truoc(11), { moTa: false, tam: true }); }, "S10", "dat", null, /1 thư mục chưa có tệp mô tả, không phán/],
  ["lượt bị giết đã có lượt sau tốt", (g) => ghiBan(g, "S10", truoc(13), { moTa: false, tam: true }), "S10", "dat", null, /^1\/1 bản \((?!.*chưa có tệp mô tả)/],
  ["lượt hỏng trọn mà lỗi không có chữ", (g) => { xoaBan(g, "S10"); ghiBan(g, "S10", truoc(100)); ghiBan(g, "S10", truoc(13), { hongTron: true, loi: null }); }, "S10", "lech", /^lượt thu mới nhất hỏng, không ra mục nào — 1 bản$/],
  ["lượt hỏng trọn đã có lượt sau tốt", (g) => ghiBan(g, "S10", truoc(5), { hongTron: true }), "S10", "dat", null, /^1\/1 bản \((?!.*chưa có tệp mô tả)/],
  ["thư mục tạm đang ghi", (g) => ghiBan(g, "S10", truoc(0.2), { moTa: false, tam: true }), "S10", "dat", null, /1 thư mục chưa có tệp mô tả, không phán/],
  ["thư mục chưa có tệp mô tả", (g) => { ghiBan(g, "S10", truoc(0.2), { moTa: false }); }, "S10", "dat", null, /1 thư mục chưa có tệp mô tả, không phán/],
];
test("BT21-AC-2 đúng khuôn: bản hỏng khuôn, lượt đứt, hỏng trọn, nuốt lỗi, bị giết; theo loại, thành phố, lịch thu và hạn; kết luận trùng bộ kiểm BT3", async () => {
  const bang = new Map([...BANG_TEN, ["canhmot-chitiet", "S01"]]);
  for (const [ten, sua, code, mong, lyDo, note] of CA_KHUON) {
    const w = await theGioi({ so: SO.map((r) => (r.code === "S01" ? { ...r, ids: [TEN.S01, "canhmot-chitiet"] } : r)) });
    sua(w.goc);
    const r = chay(w);
    kl(r, code, "shape", mong, ten);
    const o = r.o(code, "shape");
    assert.match(o.note || o.reasons[0], /trong 24 giờ/, `${ten}: ô phải nói rõ cửa sổ`);
    for (const re of lyDo ? [lyDo].flat() : []) assert.ok(o.reasons.some((x) => re.test(x)), `${ten}: ${JSON.stringify(o.reasons)}`);
    if (note) assert.match(o.note, note, ten);
    for (const c of Object.keys(TEN)) if (c !== code && r.nguon(c) && !(ten.startsWith("chỉ còn") && ["S08", "S10"].includes(c))) kl(r, c, "shape", "dat", `${ten}, nguồn khác`);
    const dirs = Object.values(KHO_DIR).flatMap((d) => lietKe(path.join(w.goc, d), { now: NOW }).filter((b) => !b.dangGhi).map((b) => b.dir)).filter((d) => !ten.startsWith("thư mục") || !d.includes("T0248"));
    const kq = await kiemKhuon(dirs, { env: { ...process.env, ZK_SNAPSHOT_ROOT: path.join(REPO, "collector/snapshots"), DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}` } });
    dirs.forEach((d, i) => assert.equal({ dat: "dat", hong: "hong", mien: "bo-qua", "khong-ro": "bo-qua" }[kq[i].verdict], kiemSnapshot(d, bang).trangThai, `${ten}: bản ${i} khác bộ kiểm BT3`));
  }
});
/** Lượt hỏng trọn do chính lớp ghi của bộ thu tạo ra, chạy ở tiến trình riêng: ranh giới không cho scripts nhập mã collector. */
function banThat(goc, coverage, them = "") {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `const [, lop, goc, ten] = process.argv;
    const { SnapshotWriter } = await import(lop);
    const w = new SnapshotWriter(goc, "vn", ten);
    await w.finalize(${JSON.stringify(coverage)}${them});`,
  pathToFileURL(path.join(REPO, "collector/src/core/storage.ts")).href, goc, TEN.S10], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}
test("BT21-AC-2 bỏ qua không tính là đạt", async () => {
  // khuôn của lượt hỏng trọn dựng tay phải bằng khuôn lớp ghi thật
  const [that_, tay] = ["that", "tay"].map((x) => mkdtempSync(path.join(TAM, x)));
  assert.match(readFileSync(path.join(REPO, "collector/src/core/scheduler.ts"), "utf8"), /notes: \["run failed"\] \},\s+message,\s+\{ giuTam: true \},/, "bộ thu đã thôi giữ tên tạm cho lượt hỏng trọn: loiLuot() phải đọc lại");
  banThat(that_, { discovered: 0, captured: 0, failed: 0, methods: {}, notes: ["run failed"] }, ', "MAT-PHIEN", { giuTam: true }'); ghiBan(tay, "S10", NOW, { hongTron: true });
  const dang = (d) => lietKe(d, { now: Date.now() + H }).map((b) => [path.basename(b.dir).replace(/\d{4}-\d\d-\d\dT\d+/, "GIO"), b.source, b.city, Object.entries(JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8"))).filter(([k]) => !["snapshotId", "startedAt", "finishedAt", "schemaVersion"].includes(k)).sort()]);
  assert.equal(dang(that_).length, 1); assert.deepEqual(dang(path.join(tay, KHO_DIR.chinh)), dang(that_));
  assert.ok(readFileSync(path.join(REPO, "collector/src/collectors/airbnb-discovery.ts"), "utf8").includes(TUAN.notes[0].replace(/^15/, "")), "ghi chú số trang của bộ thu S01 đã đổi khuôn: lichThu() không đọc được nữa");
  const cauLoi = (d) => [...chonBanKiem(lietKe(d, { now: Date.now() + H }), { now: Date.now() + H }).dut.values()];
  assert.deepEqual(cauLoi(that_), ["lượt thu mới nhất hỏng, không ra mục nào (tệp mô tả ghi lỗi)"]);
  for (const [discovered, failed, mong] of [[0, 116, ["lượt thu mới nhất hỏng, không ra mục nào (116 lần lỗi, thấy 0 mục)"]], [18, 0, []]]) {
    const d = mkdtempSync(path.join(TAM, "nuot"));
    banThat(d, { discovered, captured: 0, failed, methods: {}, notes: [] });
    assert.deepEqual(cauLoi(d), mong, "lượt 0 mục do chính lớp ghi đóng gói");
  }

  const kq = (l) => docKetQua(0, `BỎ QUA kiểm có tên: ${l}\nKẾT QUẢ: BỎ QUA (${l}) · cảnh báo 1\n`).verdict;
  assert.equal(kq("nguồn ngoài sổ nguồn"), "khong-ro");
  assert.equal(kq("ngoài khuôn khai rõ (version 1): bản thử (cũ)"), "mien", "lý do có ngoặc");
  // ba câu lấy từ chính bộ kiểm BT3 chạy trên bản thật khuôn, không gõ tay: bên ấy đổi chữ thì đỏ ở đây
  const w = await theGioi();
  const env = { ...process.env, ZK_SNAPSHOT_ROOT: path.join(REPO, "collector/snapshots"), DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}` };
  const khongThu = ghiBan(w.goc, "S09", Date.parse("2026-11-13T12:00:00Z"), { ten: "s09-du-an" });
  const ngoaiKhuon = ghiBan(w.goc, "S03", Date.parse("2026-10-18T12:00:00Z"), { version: 1 });
  const that = [...await kiemKhuon([khongThu, ngoaiKhuon], { env }), ...await kiemKhuon([ghiBan(w.goc, "S03", truoc(1))], { env: { ...env, DATABASE_URL: "postgres://x:y@localhost:1/z" } })];
  assert.deepEqual(that.map((r) => r.verdict), ["mien", "mien", "khong-ro"], JSON.stringify(that));
  assert.match(that[0].reasons[0], /không thu/); assert.match(that[1].reasons[0], /ngoài khuôn khai rõ/); assert.match(that[2].reasons[0], /không nối được sổ nguồn/);
  assert.equal(docKetQua(0, "").verdict, "khong-ro");
  assert.equal(docKetQua(null, "KẾT QUẢ: ĐẠT").verdict, "khong-ro", "tiến trình bị ngắt không phải là đạt");
  const o = xet.xetKhuon({ results: [{ verdict: "dat", reasons: [] }, docKetQua(0, "KẾT QUẢ: BỎ QUA (không nối được sổ nguồn)")] });
  assert.equal(o.verdict, "khong-do-duoc", "một bản không kiểm được thì ô không đạt");
  assert.equal(xet.xetKhuon({ results: [{ verdict: "mien", reasons: [] }] }).verdict, "khong-do-duoc");
});
test("BT21-AC-2 không thêm cạnh nhập nào từ scripts sang collector", () => {
  const r = spawnSync(process.execPath, [path.join(HERE, "ranh-gioi/sau-so.mjs"), "--chi-tiet", "4"], { encoding: "utf8", cwd: REPO, maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /→/, "đối chứng: thước phải in được cạnh nhập");
  assert.doesNotMatch(r.stdout, /scripts\/chuan-dau-ra/);
});

// ---------------------------------------------------------------- AC-3 --

/** Kết luận gộp của check-freshness theo mã: một hàng xấu là mã xấu. */
function gopTuoi(w) {
  const rong = path.join(w.goc, "rong"); mkdirSync(rong, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(HERE, "check-freshness.mjs"), "--json", "--now", iso(NOW), "--schema", w.s], { encoding: "utf8",
    env: { ...process.env, DATABASE_URL: DB_URL, SAO_LUU_THU_MUC: rong, NHIP_SONG_THU_MUC: rong, CLOUD_SYNC_LOG: path.join(rong, "khong-co"), WEBHOOK_URL: "" } });
  const m = {};
  for (const h of JSON.parse(r.stdout)) m[h.code] = (m[h.code] ?? true) && h.status === "fresh";
  return m;
}
const lechTuoi = (w, goc) => { const g = gopTuoi(w), r = chay(w, { goc }); return Object.keys(g).filter((c) => (r.o(c, "freshness").verdict === "dat") !== g[c]); };
test("BT21-AC-3 tươi trùng check-freshness", async () => {
  const han = { S01: 192, S02: 36, S03: 72, S06: 36, S08: 192, S09: 192, S10: 192 };
  for (const [ten, d, mongDat] of [["trước hạn một giờ", -1, true], ["đúng hạn", 0, true], ["quá hạn một giờ", 1, false], ["chưa có dữ liệu", null, false]]) {
    const w = await theGioi();
    if (d === null) for (const b of ["airbnb_snapshots", "airdna_markets", "stg_zalo_posts"]) await db.query(`TRUNCATE "${w.s}".${b}`);
    else {
      for (const [c, h] of Object.entries(han)) await db.query(`UPDATE "${w.s}".airbnb_snapshots SET collected_at=$1 WHERE source=$2 AND collected_at > $3`, [iso(truoc(h + d)), TEN[c], iso(truoc(3))]);
      // sổ S08, S10 lấy lần mới nhất: đẩy các lượt cũ ra sau
      await db.query(`UPDATE "${w.s}".airbnb_snapshots SET collected_at=$1 WHERE snapshot_id = ANY($2)`, [iso(truoc(900)), ["h2", "h3", "k2", "k3"]]);
      await db.query(`UPDATE "${w.s}".airdna_markets SET captured_at=$1`, [iso(truoc(han.S02 + d))]);
    }
    const g = gopTuoi(w);
    assert.deepEqual(Object.keys(g).sort(), Object.keys(han), ten);
    for (const c of Object.keys(han)) assert.equal(g[c], mongDat, `${ten}: đối chứng check-freshness ${c}`);
    assert.deepEqual(lechTuoi(w, REPO), [], ten);
  }
});
test("BT21-AC-3 chiều đỏ: lấy thành phố tươi nhất", async () => {
  const w = await theGioi();
  await db.query(`UPDATE "${w.s}".airbnb_snapshots SET collected_at=$1 WHERE snapshot_id='f2'`, [iso(truoc(40))]);
  assert.deepEqual(lechTuoi(w, REPO), []);
  const goc = banPha("xet.mjs", "const xau = hang.filter(isBad);", "const xau = [...hang].sort((a, b) => a.ageHours - b.ageHours).slice(0, 1).filter(isBad);");
  assert.deepEqual(lechTuoi(w, goc), ["S06"]);
});

// ---------------------------------------------------------------- AC-4 --

const dong = (measure, ds, total = null) => ds.map((value, i) => ({ measure, value, total, run_at: iso(truoc(i * 24)) }));
const du = (kind, min, ds, total, m = xet) => m.xetDu({ completeness: [{ measure: "units_per_run", kind, min, approved: "x" }] }, dong("units_per_run", ds, total));
test("BT21-AC-4 đủ: ba loại thước × dưới, đúng, trên ngưỡng", () => {
  const MT = [
    ["floor", 200, [199], null, "lech", /^199 .*units_per_run.*mức từ 200$/], ["floor", 200, [200], null, "dat"], ["floor", 200, [201], null, "dat"],
    ["published_total", 100, [1293], 1294, "lech", /^1\.293 trên 1\.294 .*units_per_run.*mức từ 100%$/], ["published_total", 100, [1294], 1294, "dat"], ["published_total", 100, [1295], 1294, "dat"],
    ["recent_best", 95, [94, 100, 50], null, "lech", /^94 trên 100 \(cao nhất 2 lượt trước\) = 94% .*units_per_run.*mức từ 95%$/], ["recent_best", 95, [95, 100, 50], null, "dat"], ["recent_best", 95, [96, 100, 50], null, "dat"],
  ];
  for (const [kind, min, ds, total, mong, chu] of MT) {
    const o = du(kind, min, ds, total);
    assert.equal(o.verdict, mong, `${kind} ${ds[0]}: ${JSON.stringify(o)}`);
    if (chu) assert.match(o.reasons[0], chu);
  }
  assert.equal(du("published_total", 95, [9496], 10000).verdict, "lech", "94,96% không được làm tròn thành 95%");
});
test("BT21-AC-4 đủ: lượt cao nhất trong bốn lượt trước", async () => {
  assert.equal(du("recent_best", 95, [20, 20, 37]).verdict, "lech", "rơi rồi đứng yên vẫn lệch");
  assert.equal(du("recent_best", 95, [20, 20, 20, 20, 20, 37]).verdict, "dat", "lượt thứ năm trở về trước không so nữa");
  for (const ds of [[37], [37, 0, 0, 0, 0]]) assert.equal(du("recent_best", 95, ds).verdict, "khong-do-duoc", JSON.stringify(ds));
  assert.equal(du("recent_best", 95, [0, 37]).verdict, "lech", "lượt mới nhất ra 0");
  assert.equal(du("published_total", 100, [5], null).verdict, "khong-do-duoc", "không đọc trọn tổng nguồn công bố");
  assert.equal(du("floor", 1, []).verdict, "khong-do-duoc");
  const cu = (gio) => xet.xetDu({ completeness: [{ measure: "units_vs_published", kind: "published_total", min: 100, approved: "x" }] },
    [{ measure: "units_vs_published", value: 5, total: 5, run_at: iso(truoc(gio)) }], { now: NOW, hanGio: 192 });
  assert.equal(cu(192).verdict, "dat"); assert.equal(cu(193).verdict, "khong-do-duoc", "số đo cũ hơn hạn tươi của nguồn");
  assert.match(cu(193).reasons[0], /193 giờ, mức tươi 192 giờ/);
  const pha = await import(pathToFileURL(path.join(banPha("xet.mjs", "export const SO_LUOT_SO = 4;", "export const SO_LUOT_SO = 1;"), "scripts/chuan-dau-ra/xet.mjs")).href);
  assert.equal(du("recent_best", 95, [20, 20, 37], null, pha).verdict, "dat", "chiều đỏ: so với một lượt thì ca 37, 20, 20 xanh giả");
});
test("BT21-AC-4 mỗi thước khai có câu đếm", async () => {
  const w = await theGioi();
  const q = async () => {
    await db.query("BEGIN"); // search_path chỉ trong giao dịch này
    try { await db.query(`SET LOCAL search_path TO "${w.s}"`); return (await db.query(readFileSync(path.join(REPO, "pipeline/sql/470_chuan_dau_ra.sql"), "utf8"), [iso(NOW)])).rows; } finally { await db.query("ROLLBACK"); }
  };
  const that = JSON.parse(readFileSync(MUC_THAT, "utf8"));
  const khai = Object.entries(that).flatMap(([c, k]) => k.completeness.map((e) => `${c}.${e.measure}`)).sort();
  // cấy riêng từng nguồn: trong cửa sổ, sát mép, ngoài cửa sổ
  await banDb(w.s, "a2", "S01", truoc(34 * 24), "hanoi"); await nap.s01(w.s, "a2", [3, 4]);
  await banDb(w.s, "a3", "S01", truoc(35 * 24 + 1), "hanoi"); await nap.s01(w.s, "a3", [5]);
  await banDb(w.s, "a4", "S01", truoc(1), "hanoi"); await chen(w.s, "stg_abnb_listings", [{ listing_id: "4", snapshot_id: "a4", payload: {} }, { listing_id: "6", snapshot_id: "a4", payload: {} }]);
  await chen(w.s, "airdna_markets", [{ airdna_id: "m3", captured_at: iso(truoc(191)) }, { airdna_id: "m4", captured_at: iso(truoc(193)) }]);
  await nap.s03(w.s, 7, truoc(167)); await nap.s03(w.s, 100, truoc(169));
  await nap.s03(w.s, 70, truoc(5), "S06"); // bảng tin rao chung nhiều nguồn
  await banDb(w.s, "f3", "S06", truoc(35), "vn-hanoi"); await nap.s06(w.s, "f3", 1, { tu: 20 });
  await banDb(w.s, "f4", "S06", truoc(37), "da-nang"); await nap.s06(w.s, "f4", 9, { tu: 30 });
  await nap.s06(w.s, "f1", 5, { type: "u", tu: 50 });
  await banDb(w.s, "h0", "S08", truoc(24 * 21)); // lượt nạp 0 dòng phải ra 0
  await banDb(w.s, "k0", "S10", truoc(2.5)); await nap.s10(w.s, "k0", [4, 5]); // hai bản một ngày là một lượt
  await banDb(w.s, "i0", "S09", truoc(50)); await nap.s09(w.s, "i0", [["d1", 5, 1]]); // lượt quỹ căn cũ hơn
  await banDb(w.s, "i2", "S09", truoc(1)); await nap.s09(w.s, "i2", [["d1", 7, 2]], "toa"); // lượt danh bạ mới hơn, không có quỹ căn
  const rows = await q();
  assert.deepEqual([...new Set(rows.map((r) => `${r.code}.${r.measure}`))].sort(), khai);
  const v = (m) => rows.filter((r) => r.measure === m).map((r) => r.value);
  assert.deepEqual(v("listings_seen_35d"), [5]); // 1 2 3 4 6
  assert.deepEqual(v("markets_updated_8d"), [3]);
  assert.deepEqual(v("new_offers_per_day_7d"), [3]); // (14+7)/7
  assert.deepEqual(v("regions_36h"), [2]); // vn-hanoi và hanoi là một
  assert.deepEqual(v("sale_ads_36h"), [5]);
  assert.deepEqual(v("units_per_run"), [20, 20, 20, 0]);
  assert.deepEqual(v("projects_per_run"), [5, 4, 4]);
  assert.deepEqual(rows.filter((r) => r.measure === "units_vs_published").map((r) => [r.value, r.total]), [[9, 9]]);
  const s09 = async (trang) => { await db.query(`DELETE FROM "${w.s}".stg_s09_danh_ba`); await nap.s09(w.s, "i1", trang); return (await q()).filter((r) => r.code === "S09").map((r) => [r.value, r.total])[0]; };
  assert.equal((await s09([["d1", 5, 5], ["d2", 0, null]]))[1], null, "trang lỗi: tổng là không biết, không phải 100%");
  assert.equal((await s09([["d1", 5, 5], ["d2", null, 3]]))[1], null, "phản hồi thiếu tổng");
  assert.deepEqual(await s09([["d1", 5, 7], ["d2", 5, 3]]), [8, 10], "dự án thừa căn không bù cho dự án thiếu");
  assert.deepEqual(await s09([["d1", 5, 5], ["d2", 0, 0]]), [5, 5], "dự án nguồn công bố 0 căn");
  // vòng ghi thật: bản thu theo khuôn bộ thu (trang lỗi: payload null) → chính bộ nạp S09 → câu 470; và nap.s09 phải ghi như bộ nạp
  const trangThu = (ds) => ds.map(([duAnId, tong, can], i) => ({ source: TEN.S09, sourceId: `${duAnId}-${i}`, kind: "quy-can", fetchedAt: iso(NOW - H),
    meta: { duAnId, trang: i, size: 50, soCanNhan: can ?? 0, tongNguon: tong ?? 0, loi: can === null ? "HTTP 500" : null },
    payload: can === null ? null : { code: 0, data: Array.from({ length: can }, (_, k) => ({ id: `${i}-${k}` })), meta: tong === null ? {} : { total: tong } } }));
  for (const [ten, ds, mong] of [["đủ", [["d1", 5, 3], ["d1", 5, 2], ["d2", 4, 4]], [9, 9]], ["một dự án chỉ có trang lỗi", [["d1", 5, 5], ["d2", 0, null]], [5, null]],
    ["trang sau lỗi", [["d1", 5, 3], ["d1", 0, null]], [3, 5]], ["phản hồi thiếu tổng", [["d1", 5, 5], ["d2", null, 3]], [8, null]]]) {
    const tay = await s09(ds);
    const payload = async () => (await db.query(`SELECT meta ->> 'duAnId' d, payload -> 'data' data, payload -> 'meta' meta, jsonb_typeof(payload) k FROM "${w.s}".stg_s09_danh_ba ORDER BY dong`)).rows;
    const tayGhi = await payload();
    await db.query(`DELETE FROM "${w.s}".stg_s09_danh_ba`);
    const dir = ghiBan(w.goc, "S09", truoc(1) + ++seq * 1000, { version: 16, sua: (m, i) => { i.splice(0, i.length, ...trangThu(ds)); } });
    const url = new URL(DB_URL); url.searchParams.set("options", `-c search_path=${w.s}`);
    await napDanhBaThuMuc(dir, url.toString());
    assert.deepEqual(await payload(), tayGhi, `${ten}: nap.s09 phải ghi như bộ nạp thật`);
    const r = (await q()).filter((x) => x.code === "S09").map((x) => [x.value, x.total])[0];
    assert.deepEqual(r, mong, ten); assert.deepEqual(tay, mong, `${ten}, dữ liệu dựng tay`);
  }
});
test("BT21-AC-4 chiều đỏ: thước lạ", async () => {
  const w = await theGioi();
  w.muc.S01.completeness.push({ measure: "thuoc_la", kind: "floor", min: 1, approved: "x" });
  const r = chay(w);
  kl(r, "S01", "completeness", "khong-do-duoc"); assert.equal(r.ma, 1);
});

// ---------------------------------------------------------------- AC-5 --

let khoSeq = 0;
/** Kho tạm chỉ có tệp mô tả tối thiểu: [giờ (ms), số mục]. */
function khoNhip(ds, now = NOW) {
  const goc = path.join(TAM, `nhip-${++khoSeq}`);
  mkdirSync(path.join(goc, "vn"), { recursive: true });
  ds.forEach(([at, items = 1, start = at], i) => {
    const d = path.join(goc, "vn", `vn__n${i}__${iso(at).replace(/[:.]/g, "").slice(0, -1)}`);
    mkdirSync(d); writeFileSync(path.join(d, "manifest.json"), JSON.stringify({ startedAt: typeof start === "string" ? start : iso(start), counts: { items } }));
  });
  return docNhip(lietKe(goc, { now }), { now });
}
const vn = (ngay, gio) => Date.parse(`2026-12-${String(ngay).padStart(2, "0")}T${gio}:00+07:00`);
const nhip = (tran, kho) => xet.xetNhip("S01", { pacing: [{ channel: "scan", approved: "x", ...tran }] }, { scan: kho });
test("BT21-AC-5 nhịp và trần: ngày, lượt, mục × bằng mức, quá một", () => {
  const ba = khoNhip([[vn(20, "08:00"), 3], [vn(20, "12:00"), 4], [vn(22, "08:00"), 2]]); // 2 ngày, 2 lượt, 7 mục
  for (const [k, bang, chu] of [["max_days_per_week", 2, /2\/1 ngày thu trong bảy ngày \(20\/12, 22\/12\)/], ["max_runs_per_day", 2, /2\/1 lượt ngày 20\/12/], ["max_items_per_day", 7, /7\/6 mục ngày 20\/12/]]) {
    assert.equal(nhip({ [k]: bang }, ba).verdict, "dat", k);
    const o = nhip({ [k]: bang - 1 }, ba);
    assert.equal(o.verdict, "lech", k); assert.match(o.reasons[0], chu);
  }
  const luot = (ds) => khoNhip(ds).days.find((d) => d.day === "2026-12-20").runs;
  assert.equal(luot([[vn(20, "08:00")], [vn(20, "08:59")]]), 1, "59 phút là một lượt");
  assert.equal(luot([[vn(20, "08:00")], [vn(20, "09:01")]]), 2, "61 phút là hai lượt");
  const cat = khoNhip([[vn(20, "23:30")], [vn(21, "06:30")]]);
  assert.deepEqual(cat.days.filter((d) => d.snapshots).map((d) => d.day), ["2026-12-20", "2026-12-21"], "ngày cắt theo giờ VN (hai bản cùng ngày UTC)");
  assert.equal(khoNhip([[vn(20, "08:00"), 0]]).days.find((d) => d.day === "2026-12-20").snapshots, 1, "bản 0 mục vẫn là một lần thu");
  assert.equal(khoNhip([[vn(17, "23:59")]]).days.reduce((a, d) => a + d.snapshots, 0), 0, "ngoài bảy ngày lịch");
  assert.equal(khoNhip([[vn(18, "00:01")]]).days[0].snapshots, 1, "ngày đầu của cửa sổ");
  assert.equal(khoNhip([[vn(20, "00:20"), 1, vn(19, "23:40")]]).days.find((d) => d.day === "2026-12-19").snapshots, 1, "giờ bắt đầu trong tệp mô tả thắng giờ ở tên thư mục");
  for (const [start, chu] of [["hỏng", "không đọc được"], [NOW + H, "ở tương lai"]])
    assert.equal(khoNhip([[vn(20, "08:00"), 1, start]]).days.find((d) => d.day === "2026-12-20").snapshots, 1, `giờ bắt đầu ${chu}: dùng giờ ở tên thư mục`);
  assert.deepEqual(khoNhip([[vn(20, "23:50")], [vn(21, "00:10")]]).days.filter((d) => d.snapshots).map((d) => d.runs), [1, 0], "lượt vắt qua nửa đêm tính cho ngày bắt đầu");
  assert.match(nhip({ max_items_per_day: 2 }, khoNhip([[vn(20, "08:00"), 3], [vn(21, "08:00"), 4]])).reasons[0], /3\/2 mục ngày 20\/12, 4\/2 mục ngày 21\/12/, "nêu mọi ngày vượt");
  const mot = khoNhip([[vn(20, "08:00")]]);
  const duoi = (n) => xet.xetNhip("S06", { pacing: ["scan", "tail", "seller"].map((channel) => ({ channel, approved: "x", max_snapshots_per_day: 288 })) },
    { scan: mot, seller: mot, tail: khoNhip(Array.from({ length: n }, (_, i) => [vn(20, "00:00") + i * (n > 288 ? 298e3 : 300e3)])) });
  assert.equal(duoi(288).verdict, "dat");
  assert.equal(duoi(0).verdict, "khong-do-duoc", "kho đuôi không có bản nào trong bảy ngày thì không nói được là trong trần");
  assert.equal(duoi(289).verdict, "lech"); assert.match(duoi(289).reasons[0], /^đuôi: 289\/288 bản ngày 20\/12$/);
});
test("BT21-AC-5 quá mức chỉ ở kho đuôi, chỉ ở kho số của S06", async () => {
  const w = await theGioi();
  for (const p of [1.1, 1.2, 1.3]) ghiBan(w.goc, "S06", truoc(p), { kho: "duoi" }); // 4 bản, mức 3
  const r = chay(w);
  kl(r, "S06", "pacing", "lech"); assert.match(r.o("S06", "pacing").reasons.join("|"), /^đuôi: 4\/3 bản ngày 24\/12$/);
  const goc = banPha("ban-thu.mjs", "export function docNhip(ds, { now }) {", "export function docNhip(ds, { now }) { ds = ds.filter((b) => b.dir.includes(\"collector/snapshots\"));");
  kl(chay(w, { goc }), "S06", "pacing", "khong-do-duoc", "chiều đỏ: chỉ đọc kho quét đủ thì không thấy lệch của kho đuôi");
  const w2 = await theGioi();
  ghiBan(w2.goc, "S06", truoc(5), { kho: "so", n: 4 }); // 1 + 4 mục, mức 4
  assert.match(chay(w2).o("S06", "pacing").reasons.join("|"), /^số người bán: 5\/4 mục ngày 24\/12$/);
});

/** Hai lệnh echo của chính bộ canh, chạy vào tệp tạm với đồng hồ giả. KHÔNG chạy cả script: nó có thể tắt gateway. */
function lenhEcho() {
  const chu = readFileSync(path.join(HERE, "zalo-watchdog.sh"), "utf8");
  const kill = chu.match(/^ *echo "\$\(date -Iseconds\) KILL: \$reason" >> "\$ALERT_LOG"$/gm) ?? [];
  const ok = chu.match(/^echo "\$\(date -Iseconds\) ok — [^\n]*\\\n *>> "\$ROOT\/pipeline\/logs\/zalo-watchdog\.log"$/gm) ?? [];
  const cho = chu.match(/^ALERT_LOG=.*$/gm) ?? [];
  assert.deepEqual([kill.length, ok.length, cho.length], [1, 1, 1], "phải rút được đúng hai lệnh echo và chỗ ghi cảnh báo của bộ canh");
  return { kill: `${cho[0]}\n${kill[0].trim()}`, ok: ok[0] };
}
function nhatKy(ds) {
  const root = mkdtempSync(path.join(TAM, "canh-")); const logs = path.join(root, "pipeline/logs"); mkdirSync(logs, { recursive: true });
  const L = lenhEcho(); const p = { log: path.join(logs, "zalo-watchdog.log"), alerts: path.join(logs, "zalo-watchdog-alerts.log") };
  writeFileSync(p.log, ""); writeFileSync(p.alerts, "");
  for (const [loai, at] of ds) {
    const r = spawnSync("bash", ["-euc", `date() { echo "$GIO"; }; reason="config hỏng"; KEV_NOTE=k; DB_NOTE=d\n${L[loai]}`], { encoding: "utf8", env: { PATH: process.env.PATH, ROOT: root, GIO: giongVn(at) } });
    assert.equal(r.status, 0, r.stderr);
  }
  return p;
}
test("BT21-AC-5 bộ canh S03", () => {
  const o = (p, muc = 0) => xet.xetNhip("S03", { pacing: [{ channel: "watchdog", max_emergency_stops_7d: muc, approved: "x" }] }, { watchdog: docBoCanh(p, { now: NOW }) });
  const ok = ["ok", truoc(0.1)];
  assert.equal(o(nhatKy([ok])).verdict, "dat");
  const k = o(nhatKy([["kill", truoc(167)], ok]));
  assert.equal(k.verdict, "lech"); assert.match(k.reasons[0], /1\/0 lần dừng khẩn trong bảy ngày, lần cuối 17\/12/);
  assert.equal(o(nhatKy([["kill", truoc(169)], ok])).verdict, "dat", "dừng khẩn cũ hơn bảy ngày");
  assert.equal(o(nhatKy([["ok", truoc(0.51)]])).verdict, "khong-do-duoc", "im quá 30 phút");
  assert.equal(o(nhatKy([["ok", truoc(0.5)]])).verdict, "dat", "đúng 30 phút");
  assert.equal(o(nhatKy([])).verdict, "khong-do-duoc", "nhật ký rỗng");
  for (const thieu of ["log", "alerts"]) assert.equal(o({ ...nhatKy([ok]), [thieu]: "/khong/co" }).verdict, "khong-do-duoc", `chỉ thiếu ${thieu}`);
  const la = nhatKy([ok]); writeFileSync(la.alerts, `${giongVn(truoc(1))} CHU LA\n`);
  assert.equal(o(la).verdict, "khong-do-duoc", "dòng không nhận dạng được");
  writeFileSync(la.alerts, `${giongVn(truoc(1))} CHU LA\n${giongVn(truoc(1))} KILL TAY: x\n`);
  assert.equal(o(la).verdict, "lech", "có dừng khẩn thì lệch thắng");
  writeFileSync(la.alerts, `${giongVn(truoc(300))} CHU LA\nchữ xuống dòng\n${giongVn(truoc(2))} WARN S03-X: y\n`);
  assert.equal(o(la).verdict, "dat", "dòng lạ đã cũ hơn bảy ngày");
});

// ---------------------------------------------------------------- AC-6 --

test("BT21-AC-6 không xanh giả", async () => {
  const w = await theGioi();
  const goc = chay(w);
  sach(goc); assert.deepEqual(goc.j.summary, { judged: 7, passed: 7, total: 7 });
  const CA = [
    ["thiếu ngưỡng đủ", (m) => { m.S08.completeness = []; }, "S08", ["completeness"]],
    ["thiếu nhịp trần", (m) => { m.S08.pacing = []; }, "S08", ["pacing"]],
    ["ngưỡng không ghi ai duyệt", (m) => { delete m.S08.completeness[0].approved; }, "S08", ["completeness"]],
    ["lời duyệt rỗng", (m) => { m.S08.pacing[0].approved = " "; }, "S08", ["pacing"]],
    ["thiếu cả khối", (m) => { delete m.S08; }, "S08", ["completeness", "pacing"]],
    ["xoá ngưỡng dừng khẩn", (m) => { delete m.S03.pacing[0].max_emergency_stops_7d; }, "S03", ["pacing"]],
    ["thiếu mức của một trong hai thước S06", (m) => { m.S06.completeness.pop(); }, "S06", ["completeness"]],
    ["thiếu trần của kho đuôi", (m) => { m.S06.pacing.splice(1, 1); }, "S06", ["pacing"]],
  ];
  for (const [ten, sua, c, o] of CA) {
    const muc = structuredClone(w.muc); sua(muc);
    const r = chay(w, { muc });
    for (const k of o) kl(r, c, k, "chua-khai", ten);
    assert.equal(r.ma, 1, ten); assert.deepEqual(r.j.summary, { judged: 6, passed: 6, total: 7 }, ten);
  }
  const khongDo = structuredClone(w.muc); khongDo.S08.completeness.push({ ...khongDo.S08.completeness[0], measure: "thuoc_la" }); // thêm, không đổi tên: thước thật mất mức thì là «chưa khai»
  const kd = chay(w, { muc: khongDo });
  kl(kd, "S08", "completeness", "khong-do-duoc"); assert.deepEqual(kd.j.summary, { judged: 6, passed: 6, total: 7 }, "ô không đo được thì nguồn chưa được phán");
  const { rows: [cu] } = await db.query(`SELECT cadence_hours c, slo_hours s FROM "${w.s}".source_registry WHERE code='S08'`);
  await db.query(`UPDATE "${w.s}".source_registry SET cadence_hours=NULL, slo_hours=NULL WHERE code='S08'`);
  const khongHan = chay(w);
  kl(khongHan, "S08", "freshness", "chua-khai", "sổ chưa khai hạn tươi"); assert.equal(khongHan.ma, 1);
  assert.deepEqual(khongHan.j.summary, { judged: 6, passed: 6, total: 7 }); assert.deepEqual(loiDauRa(khongHan.j, SO.map((r) => r.code)), []);
  await db.query(`UPDATE "${w.s}".source_registry SET cadence_hours=$1, slo_hours=$2 WHERE code='S08'`, [cu.c, cu.s]);
  const muc = structuredClone(w.muc); muc.S08.pacing[0].max_days_per_week = 0; // đủ mức mà lệch một ô
  const lech = chay(w, { muc, chu: true });
  assert.equal(lech.ma, 1); assert.equal(lech.out.trimEnd().split("\n").at(-1), "được phán 7/7 · đạt cả bốn chuẩn 6/7");
  const tat = chay(w, { env: { DATABASE_URL: "postgres://x:y@localhost:1/z" } });
  assert.equal(tat.ma, 2, "DB không nối được"); assert.match(tat.err, /không nối được DB/); assert.equal(tat.out, "");
  const ngoai = chay(w, { env: { DATABASE_URL: "postgres://10.0.0.1/z" } });
  assert.equal(ngoai.ma, 2, "DB ngoài máy"); assert.equal(ngoai.err, "chuan-dau-ra: DATABASE_URL phải trỏ máy này: lệnh chỉ đọc DB máy thu\n", "bị rào từ chối, không phải nối ra ngoài rồi hỏng");
  for (const [d, chu] of [[KHO_DIR.so, /số người bán S06/], [KHO_DIR.duoi, /đuôi S06/], [KHO_DIR.chinh, /quét đủ/]]) {
    rmSync(path.join(w.goc, d), { recursive: true });
    const r = chay(w);
    assert.equal(r.ma, 2, `kho ${d} không có`); assert.match(r.err, chu);
  }
  const rong = await theGioi({ so: [{ code: "S04", status: "completed" }] });
  assert.equal(chay(rong, { muc: {} }).ma, 2, "không nguồn nào đang thu thì không được thoát 0");
});

// ---------------------------------------------------------------- AC-7 --

test("BT21-AC-7 nguồn không đang thu", async () => {
  const NHAN = { paused: "tạm dừng", draft: "nháp", completed: "đã xong", retired: "ngừng hẳn" };
  for (const [status, nhan] of Object.entries(NHAN)) {
    const w = await theGioi({ so: SO.map((r) => (r.code === "S08" ? { ...r, status, reason: "lý do thử" } : r)) });
    rmSync(path.join(w.goc, KHO_DIR.chinh, "vn"), { recursive: true });
    for (const c of ["S09", "S10"]) ghiBan(w.goc, c, truoc(2));
    ghiBan(w.goc, "S08", truoc(20 * 24), { sua: boTruong }); // bản hỏng, quá hạn: cả trên đĩa lẫn trong sổ nạp
    await db.query(`UPDATE "${w.s}".airbnb_snapshots SET collected_at = collected_at - interval '20 days' WHERE snapshot_id LIKE 'h%'`);
    let r = chay(w);
    sach(r);
    assert.equal(r.nguon("S08").cells, undefined, status); assert.equal(r.nguon("S08").statusLabel, nhan); assert.equal(r.nguon("S08").recentSnapshotDay, null);
    assert.equal(r.j.summary.total, 6);
    assert.ok(chay(w, { chu: true }).out.includes(`S08  ${nhan} — lý do thử`));
    ghiBan(w.goc, "S08", truoc(1), { sua: boTruong });
    r = chay(w, { chu: true });
    assert.equal(r.ma, 0, status); assert.ok(r.out.includes(`S08  ${nhan} — lý do thử · vẫn có bản thu ngày 24/12`), r.out);
    await db.query(`UPDATE "${w.s}".source_registry SET status='active' WHERE code='S08'`);
    const mo = chay(w);
    assert.equal(mo.ma, 1, `chiều đỏ: ${status} đổi sang đang thu trên cùng dữ liệu`); kl(mo, "S08", "shape", "lech"); kl(mo, "S08", "freshness", "lech");
  }
});

// ---------------------------------------------------------------- AC-8 --

const CANH = { thuMuc: "tenthatmot", nguonMoTa: "tenthathai", tenTep: "tenthatba", ghiChu: "tenthatbon", loiDoc: "tenthatnam" };
async function theGioiLo() {
  const real = { S01: CANH.nguonMoTa, S02: CANH.tenTep, S08: CANH.ghiChu, S10: CANH.loiDoc };
  const w = await theGioi({ so: SO.map((r) => ({ ...r, ...(real[r.code] ? { real: real[r.code] } : {}), ...(r.code === "S06" ? { ids: [CANH.thuMuc] } : {}) })) });
  await themNguon(w.s, { code: "S07", status: "paused", reason: `dừng vì ${CANH.ghiChu} đổi`, note: `ghi ${CANH.ghiChu}` });
  const vet = {};
  vet.thuMuc = ghiBan(w.goc, "S06", truoc(0.4), { ten: CANH.thuMuc, sua: boTruong });
  const a = ghiBan(w.goc, "S01", truoc(0.4), { sua: (m) => { m.source = CANH.nguonMoTa; } });
  vet.nguonMoTa = readFileSync(path.join(a, "manifest.json"), "utf8");
  const b = ghiBan(w.goc, "S02", truoc(0.4), { sua: (m) => { m.files = [{ name: `../${CANH.tenTep}.json`, sha256: "0".repeat(64), bytes: 1 }]; } });
  vet.tenTep = readFileSync(path.join(b, "manifest.json"), "utf8");
  vet.ghiChu = (await db.query(`SELECT reason||note c FROM "${w.s}".source_registry WHERE code='S07'`)).rows[0].c;
  const c = ghiBan(w.goc, "S10", truoc(0.4), { sua: (m) => { m.files = [{ name: `${CANH.loiDoc}.json`, sha256: "0".repeat(64), bytes: 1 }]; } });
  writeFileSync(path.join(c, `${CANH.loiDoc}.json`), "x"); chmodSync(path.join(c, `${CANH.loiDoc}.json`), 0);
  vet.loiDoc = path.join(c, `${CANH.loiDoc}.json`);
  return { w, vet };
}
/** Gốc kho không có thật, đường dẫn mang cả năm tên canh. */
const gocCanh = (w) => path.join(w.goc, Object.values(CANH).join("-"));
const lo = (r) => Object.entries(CANH).flatMap(([cho, t]) => [["stdout", r.out], ["stderr", r.err]].filter(([, x]) => x.toLowerCase().includes(t)).map(([k]) => `${cho}/${k}`));
test("BT21-AC-8 không lộ tên nguồn", async () => {
  const { w, vet } = await theGioiLo();
  for (const [cho, t] of Object.entries(CANH)) assert.ok(vet[cho].includes(t), `đối chứng: tên canh phải có trong dữ liệu vào ở ${cho}`);
  for (const chu of [true, false]) {
    const r = chay(w, { chu });
    assert.equal(r.ma, 1, r.err); assert.equal(r.err, "", "lượt chạy được không in gì ra stderr");
    assert.deepEqual(lo(r), []);
    for (const c of ["S01", "S02", "S06", "S10"]) assert.ok(chu ? r.out.includes(`${c}  đúng khuôn: lệch`) : r.o(c, "shape").verdict === "lech", `${c} phải lệch thì câu lệch mới được in`);
  }
  // nhánh lỗi: đường dẫn mang tên canh không được vào stderr
  for (const chu of [true, false]) {
    const hong = chay(w, { chu, args: ["--goc", gocCanh(w)] });
    assert.equal(hong.ma, 2); assert.equal(hong.err, "chuan-dau-ra: không đọc được kho bản thu quét đủ (ENOENT)\n"); assert.equal(hong.out, "");
  }
});
test("BT21-AC-8 chiều đỏ: bỏ bước che", async () => {
  const { w } = await theGioiLo();
  const goc = banPha("chuan-dau-ra.mjs", "return maskSourceNames(x, ten);", "return x;");
  for (const chu of [true, false]) assert.deepEqual(lo(chay(w, { goc, chu })).sort(), ["ghiChu/stdout", "loiDoc/stdout", "tenTep/stdout"], "ba chỗ bộ kiểm khuôn không tự che được");
  // Hai chỗ còn lại hôm nay không có đường ra. Cấy một câu lệch in cả đường dẫn lẫn tệp mô tả: còn bộ che thì năm chỗ vẫn kín, bỏ bộ che thì lộ đủ năm.
  const cay = ["ban-thu.mjs", 'p.on("close", (code) => xong(docKetQua(code, out)));',
    'p.on("close", (code) => { const k = docKetQua(code, out); xong({ ...k, reasons: [`${k.reasons.join(" ")} ${dir} ${readFileSync(path.join(dir, "manifest.json"), "utf8")}`] }); });'];
  const conChe = banPha(cay), boChe = banPha(cay, ["chuan-dau-ra.mjs", "return maskSourceNames(x, ten);", "return x;"]);
  // stderr chỉ có chữ ở nhánh lỗi: cấy câu lỗi in nguyên chữ của lỗi gốc (mang đường dẫn) thì lộ đủ năm.
  const inLoi = banPha("chuan-dau-ra.mjs", "không đọc được kho bản thu ${nhan}${ma(e)}", "không đọc được kho bản thu ${nhan} ${e.message}");
  const moi = (k) => Object.keys(CANH).map((c) => `${c}/${k}`).sort();
  for (const chu of [true, false]) {
    assert.deepEqual(lo(chay(w, { goc: conChe, chu })), [], "bộ che phủ cả câu in đường dẫn và tệp mô tả");
    assert.deepEqual(lo(chay(w, { goc: boChe, chu })).sort(), moi("stdout"));
    assert.deepEqual(lo(chay(w, { goc: inLoi, chu, args: ["--goc", gocCanh(w)] })).sort(), moi("stderr"));
  }
});

// ---------------------------------------------------------------- AC-9 --

test("BT21-AC-9 đổi mức đổi kết luận", async () => {
  const w = await theGioi();
  ghiCanh(w.goc, { bao: [`${giongVn(truoc(10))} KILL: x`] });
  // ba thước phần trăm phải dưới 100% thì mới có mức để lật: S08 19 trên 20, S10 3 trên 4, S09 8 trên 9
  await db.query(`DELETE FROM "${w.s}".stg_s08_inventory WHERE snapshot_id='h1' AND source_id='u1'`);
  await db.query(`DELETE FROM "${w.s}".stg_s10_stock WHERE snapshot_id='k1' AND project_id='4'`);
  await db.query(`DELETE FROM "${w.s}".stg_s09_danh_ba`); await nap.s09(w.s, "i1", [["d1", 5, 3], ["d1", 5, 2], ["d2", 4, 3]]);
  const du = (c, i, dat, lech) => [`đủ ${c}.${i}`, c, "completeness", (m, v) => { m[c].completeness[i].min = v; }, dat, lech];
  const CA = [ // [mức, ô, đạt ở, lệch ở] trên cùng dữ liệu
    du("S01", 0, 3, 4), du("S02", 0, 2, 3), du("S03", 0, 2, 3), du("S06", 0, 2, 3), du("S06", 1, 4, 5), du("S08", 0, 95, 96), du("S09", 0, 88, 89), du("S10", 0, 75, 76),
    ["ngày", "S08", "pacing", (m, v) => { m.S08.pacing[0].max_days_per_week = v; }, 1, 0],
    ["lượt", "S01", "pacing", (m, v) => { m.S01.pacing[0].max_runs_per_day = v; }, 1, 0],
    ["mục", "S01", "pacing", (m, v) => { m.S01.pacing[0].max_items_per_day = v; }, 1, 0],
    ["bản", "S06", "pacing", (m, v) => { m.S06.pacing[1].max_snapshots_per_day = v; }, 1, 0],
    ["dừng khẩn", "S03", "pacing", (m, v) => { m.S03.pacing[0].max_emergency_stops_7d = v; }, 1, 0],
  ];
  assert.deepEqual(CA.filter(([t]) => t.startsWith("đủ")).map(([, c]) => c).sort(), Object.entries(w.muc).flatMap(([c, k]) => k.completeness.map(() => c)).sort(), "mọi mức «đủ» của bảng chuẩn đều có ca lật");
  const lat = (goc, loc = () => true) => {
    const khong = [];
    for (const [ten, c, o, sua, dat, lech] of CA.filter(([t]) => loc(t))) for (const [v, mong] of [[dat, "dat"], [lech, "lech"]]) {
      const muc = structuredClone(w.muc); sua(muc, v);
      if (chay(w, { muc, goc }).o(c, o).verdict !== mong) khong.push(`${ten} ${v}`);
    }
    return khong;
  };
  assert.deepEqual(lat(REPO), []);
  assert.deepEqual(lat(banPha("xet.mjs", "ra(d.value < e.min ?", "ra(d.value < 4 ?"), (t) => t === "đủ S01.0"), ["đủ S01.0 3"], "chiều đỏ: mức viết cứng");
  assert.deepEqual(lat(banPha("xet.mjs", "d.value * 100 < e.min * goc", 'd.value * 100 < (e.kind === "recent_best" ? 95 : 100) * goc'), (t) => /^đủ S(08|09|10)/.test(t)),
    ["đủ S08.0 96", "đủ S09.0 88", "đủ S10.0 75"], "chiều đỏ: phần trăm viết cứng");
});
test("BT21-AC-9 tệp thật bằng bảng duyệt", () => {
  // Bảng Mạnh duyệt 24/12 ở Cổng Phạm vi (design §3.3), chép tay.
  const DUYET = {
    S01: { completeness: { listings_seen_35d: ["floor", 1000] }, pacing: { scan: { max_runs_per_day: 2, max_items_per_day: 600 } } },
    S02: { completeness: { markets_updated_8d: ["floor", 36] }, pacing: { scan: { max_runs_per_day: 2, max_items_per_day: 600 } } },
    S03: { completeness: { new_offers_per_day_7d: ["floor", 200] }, pacing: { watchdog: { max_emergency_stops_7d: 0 } } },
    S06: { completeness: { regions_36h: ["floor", 5], sale_ads_36h: ["floor", 25000] },
      pacing: { scan: { max_runs_per_day: 2, max_items_per_day: 150000 }, tail: { max_snapshots_per_day: 288 }, seller: { max_items_per_day: 840 } } },
    S08: { completeness: { units_per_run: ["recent_best", 95] }, pacing: { scan: { max_days_per_week: 1 } } },
    S09: { completeness: { units_vs_published: ["published_total", 100] }, pacing: { scan: { max_days_per_week: 2 } } },
    S10: { completeness: { projects_per_run: ["recent_best", 95] }, pacing: { scan: { max_days_per_week: 1 } } },
  };
  const that = JSON.parse(readFileSync(MUC_THAT, "utf8"));
  assert.deepEqual(xet.kiemMucChuan(that, Object.keys(DUYET)).loi, []);
  const rut = Object.fromEntries(Object.entries(that).map(([c, k]) => [c, {
    completeness: Object.fromEntries(k.completeness.map((e) => [e.measure, [e.kind, e.min]])),
    pacing: Object.fromEntries(k.pacing.map(({ channel, approved, ...t }) => [channel, t])),
  }]));
  assert.deepEqual(rut, DUYET);
  for (const [c, k] of Object.entries(that)) for (const e of [...k.completeness, ...k.pacing]) assert.match(e.approved ?? "", /^.*Mạnh \d\d\/\d\d\/2026/, `${c}: mức thiếu lời duyệt`);
});
test("BT21-AC-9 tệp sai", async () => {
  const w = await theGioi();
  for (const [ten, sua, code, field] of [
    ["mã lạ", (m) => { m.S99 = {}; }, "S99", "(mã)"],
    ["thiếu min", (m) => { delete m.S08.completeness[0].min; }, "S08", "completeness[0].min"],
    ["min là chữ", (m) => { m.S08.completeness[0].min = "95"; }, "S08", "completeness[0].min"],
    ["kind lạ", (m) => { m.S08.completeness[0].kind = "x"; }, "S08", "completeness[0].kind"],
    ["phần trăm gõ nhầm thành số tối thiểu", (m) => { m.S08.completeness[0].kind = "floor"; }, "S08", "completeness[0].kind"],
    ["gõ sai tên trần", (m) => { m.S08.pacing[0].max_day_per_week = 1; }, "S08", "pacing[0].max_day_per_week"],
    ["kênh lạ", (m) => { m.S08.pacing[0].channel = "tail"; }, "S08", "pacing[0].channel"],
    ["khai hai lần", (m) => { m.S08.pacing.push({ ...m.S08.pacing[0], max_days_per_week: 9 }); }, "S08", "pacing.channel"],
  ]) {
    const muc = structuredClone(w.muc); sua(muc);
    const r = chay(w, { muc });
    assert.equal(r.ma, 1, ten); assert.deepEqual(r.j.configErrors.map((l) => [l.code, l.field]), [[code, field]], ten);
    assert.ok(chay(w, { muc, chu: true }).out.includes(`! tệp mức chuẩn: ${code} ${field}: `), ten);
  }
  assert.equal(chay(w, { muc: "{" }).ma, 2, "vỡ JSON");
  assert.equal(chay(w, { muc: "[]" }).ma, 2, "không phải đối tượng");
  assert.equal(chay(w, { args: ["--muc-chuan", path.join(w.goc, "khong-co.json")] }).ma, 2, "thiếu tệp");
});
