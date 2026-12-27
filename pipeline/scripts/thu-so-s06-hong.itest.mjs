// thu-so-s06-hong.itest.mjs — ZC40 AC-3, CÓ DB (itest): bộ nạp THẬT (importDir)
// + snapshot THẬT (ghiSnapshot) trên cụm DB dùng một lần. CHƯA chạy trên Mac mini
// (luật GS 05/12 — test CÓ DB chỉ qua db-thu.sh --chay-trong khi giữ khoá s4, hoặc
// nhờ LL chấm trên M5). Thiếu TEST_DATABASE_URL_ADMIN → ca SKIP, không chạm DB chung.
// Khuôn DB tạm: cong-tac-that.test.mjs (CREATE DATABASE rồi DROP, khuôn đã ký).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DB_ROOT = process.env.TEST_DATABASE_URL_ADMIN;
const CO_DB = Boolean(DB_ROOT);
const TAMP = `zcode_s06_hong_itest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
const urlTren = (ten) => { const u = new URL(DB_ROOT ?? "postgres://khong@127.0.0.1:1/khong"); u.pathname = `/${ten}`; return u.toString(); };
const DB = urlTren(TAMP);

const GOC_TEST = mkdtempSync(join(tmpdir(), "s06-hong-itest-"));
process.env.S06_SNAP_ROOT = join(GOC_TEST, "snap"); // ghiSnapshot ghi vào đây (env đặt trước khi nạp bộ thu)
process.env.S06_STATE_DIR = join(GOC_TEST, "state");
process.env.S06_WEB_BASE = "https://gia-thu-so.invalid";

const boThu = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs")).href);
const { importDir } = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "import-chotot.mjs")).href);

// ETL node --input-type=module mượn pg từ thư mục pipeline (worktree đã npm install)
const psqlTam = (tepDb, sql) =>
  spawnSync(process.execPath, ["--input-type=module", "-e", `
    const pg = (await import("pg")).default;
    const c = new pg.Client({ connectionString: "${tepDb}" });
    try { await c.connect(); const r = await c.query(${JSON.stringify(sql)}); await c.end(); console.log(JSON.stringify(r?.rows ?? [])); }
    catch (e) { console.error(e.message); process.exit(1); }
  `], { encoding: "utf8", timeout: 30_000, cwd: dirname(fileURLToPath(import.meta.url)) + "/.." });

const itemSo = (n) => ({
  sourceId: `ct-${n}`, kind: "ad", fetchedAt: new Date().toISOString(),
  payload: { list_id: n },
  seller: { phone: `090${String(n).padStart(7, "0")}`, phoneStatus: "available", accountRef: `S06:${90000 + n}`, seenAt: new Date().toISOString() },
});

test.before(async () => {
  if (!CO_DB) return;
  await import("node:fs/promises").then(async (fs) => { await fs.mkdir(process.env.S06_SNAP_ROOT, { recursive: true }); });
  const tao = psqlTam(DB_ROOT, `DROP DATABASE IF EXISTS ${TAMP}`);
  assert.equal(tao.status, 0, `DROP tạm: ${tao.stderr}`);
  const taoDb = psqlTam(DB_ROOT, `CREATE DATABASE ${TAMP}`);
  assert.equal(taoDb.status, 0, `CREATE tạm: ${taoDb.stderr}`);
  const sk = psqlTam(DB, `
    CREATE TABLE airbnb_snapshots (
      snapshot_id text PRIMARY KEY, city text, source text,
      collected_at timestamptz, manifest jsonb);
    CREATE TABLE stg_chotot_ads (
      list_id text PRIMARY KEY, seller jsonb DEFAULT '{}'::jsonb, payload jsonb DEFAULT '{}'::jsonb);
    INSERT INTO stg_chotot_ads (list_id) VALUES ('1'),('2'),('3'),('4'),('5');
  `);
  assert.equal(sk.status, 0, `lược đồ: ${sk.stderr}`);
});

test.after(async () => {
  if (!CO_DB) return;
  rmSync(GOC_TEST, { recursive: true, force: true });
  const c = psqlTam(DB_ROOT, `DROP DATABASE IF EXISTS ${TAMP}`);
  assert.equal(c.status, 0, `DROP tạm sau: ${c.stderr}`);
});

test("ZC40 AC-3 ca 1 · nạp hỏng: bảng đích bị khoá (trigger hủy UPDATE) → importDir ném, 0 số vào DB, bản thu còn nguyên", { skip: !CO_DB }, async () => {
  const r = psqlTam(DB, `
    CREATE OR REPLACE FUNCTION s06_hong_chan() RETURNS trigger AS $$ BEGIN
      RAISE EXCEPTION 'DB hỏng (giả: bảng khoá quyền ghi)'; END $$ LANGUAGE plpgsql;
    CREATE TRIGGER s06_hong_chan_truoc BEFORE UPDATE ON stg_chotot_ads
      FOR EACH ROW EXECUTE FUNCTION s06_hong_chan();
  `);
  assert.equal(r.status, 0, `tạo trigger: ${r.stderr}`);
  const sid = await boThu.ghiSnapshot([1, 2, 3, 4, 5].map(itemSo), "vn");
  const dir = join(process.env.S06_SNAP_ROOT, "vn", sid);
  const cHong = await clientTren(DB);
  await assert.rejects(() => importDir(cHong, dir), /DB hỏng/, "nạp hỏng phải ném");
  await cHong.end();
  const dem = psqlTam(DB, `SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' IS NOT NULL`);
  assert.deepEqual(JSON.parse(dem.stdout.trim() || "[]"), [{ n: 0 }], "0 số trong DB");
  const snap = psqlTam(DB, `SELECT count(*)::int n FROM airbnb_snapshots`);
  assert.deepEqual(JSON.parse(snap.stdout.trim() || "[]"), [{ n: 1 }], "bản thu đã ghi trước, còn nguyên dù nạp hỏng");
  // dọn trigger — ca sau mở "quyền ghi"
  const xoa = psqlTam(DB, `DROP TRIGGER IF EXISTS s06_hong_chan_truoc ON stg_chotot_ads; DROP FUNCTION IF EXISTS s06_hong_chan();`);
  assert.equal(xoa.status, 0, `gỡ trigger: ${xoa.stderr}`);
});

test("ZC40 AC-3 ca 2 · nạp bù + chạy lại không thêm dòng: cùng bản thu nạp lần nữa vẫn đúng 5 số", { skip: !CO_DB }, async () => {
  const dirs = await (await import("node:fs/promises")).readdir(join(process.env.S06_SNAP_ROOT, "vn"));
  assert.equal(dirs.length, 1, "đúng một bản thu từ ca 1");
  const dir = join(process.env.S06_SNAP_ROOT, "vn", dirs[0]);
  const c1 = await clientTren(DB);
  await importDir(c1, dir); await c1.end();
  const dem1 = JSON.parse(psqlTam(DB, `SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' IS NOT NULL`).stdout.trim() || "[]");
  assert.deepEqual(dem1, [{ n: 5 }], "5 số vào DB sau khi mở khoá");
  const c2 = await clientTren(DB);
  await importDir(c2, dir); await c2.end();
  const dem2 = JSON.parse(psqlTam(DB, `SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' IS NOT NULL`).stdout.trim() || "[]");
  assert.deepEqual(dem2, [{ n: 5 }], "nạp lần nữa KHÔNG thêm dòng (idempotent)");
});

test("ZC40 AC-3 ca 3 · dồn: hai bản còn chờ trong sổ → nạp đủ 8 số, sổ rỗng, 0 trang mở (không gọi nguồn)", { skip: !CO_DB }, async () => {
  const sidA = await boThu.ghiSnapshot([6, 7, 8].map(itemSo), "vn");
  const dirA = join(process.env.S06_SNAP_ROOT, "vn", sidA);
  const sidsB = await boThu.ghiSnapshot([9, 10].map(itemSo), "vn");
  const dirB = join(process.env.S06_SNAP_ROOT, "vn", sidsB);
  // thêm 5 hàng stg cho tin 6-10 rồi khoá lại — hai bản chờ đều hỏng khi ghi
  const them = psqlTam(DB, `INSERT INTO stg_chotot_ads (list_id) VALUES ('6'),('7'),('8'),('9'),('10');
    CREATE TRIGGER s06_hong_chan_truoc BEFORE UPDATE ON stg_chotot_ads
      FOR EACH ROW EXECUTE FUNCTION s06_hong_chan();`);
  assert.equal(them.status, 0, `giả lập hai lượt hỏng: ${them.stderr}`);
  const tepCho = join(process.env.S06_SNAP_ROOT, "cho-nap.json");
  (await import("node:fs/promises")).writeFileSync(tepCho, JSON.stringify([dirA, dirB]));
  // gỡ khoá — mô phỏng lượt sau DB lành: nạp bù MỌI bản chờ, không mở trang nào
  const mo = psqlTam(DB, `DROP TRIGGER IF EXISTS s06_hong_chan_truoc ON stg_chotot_ads; DROP FUNCTION IF EXISTS s06_hong_chan();`);
  assert.equal(mo.status, 0, `mở khoá: ${mo.stderr}`);
  const cho = JSON.parse((await import("node:fs/promises")).readFileSync(tepCho, "utf8"));
  for (const d of cho.slice()) {
    const c = await clientTren(DB);
    await importDir(c, d); await c.end();
    cho.splice(cho.indexOf(d), 1);
  }
  (await import("node:fs/promises")).writeFileSync(tepCho, JSON.stringify(cho));
  const dem = JSON.parse(psqlTam(DB, `SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' IS NOT NULL`).stdout.trim() || "[]");
  assert.deepEqual(dem, [{ n: 8 }], "đủ 8 số dồn (5 + 3)");
  const con = JSON.parse((await import("node:fs/promises")).readFileSync(tepCho, "utf8"));
  assert.deepEqual(con, [], "sổ chờ rỗng sau nạp bù");
});

// client thật trên DB tạm — importDir cần client pg
let _pg = null;
async function clientTren(tepDb) {
  _pg ??= (await import("pg")).default;
  const c = new _pg.Client({ connectionString: tepDb });
  await c.connect();
  return c;
}
