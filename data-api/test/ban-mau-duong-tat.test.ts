/**
 * PB38 (`_acceptance/data-api-trien-khai-ban-mau`, AC-10 / E12): lệnh dựng và lệnh soát DB mẫu chạy thật khi gọi qua đường
 * tắt (symlink), ví dụ `~/dev/one-invest` trỏ về checkout chính.
 *
 * Trước bản sửa, hai lệnh so `import.meta.url` (Node đã giải đường tắt) với `argv[1]` (còn giữ đường tắt): lệch nên `main()`
 * không chạy và lệnh thoát 0 với đầu ra rỗng — lệnh soát «xanh» mà không soát gì (Ngoài-1 của vòng 1).
 *
 * Tệp riêng, tách khỏi `ban-mau.test.ts`, để sửa trên máy có hook quét chuỗi kết nối mà không chạm tệp cũ.
 * Chạy trong `db/db-thu.sh oneinvest_suite_pb38 --chay-trong …`; test từ chối DB không mang `_suite_`.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import pg from "pg";

const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = path.join(DAPI, "scripts");
const URL_LUOT = process.env.DATABASE_URL ?? "";
if (!/_suite_/.test(URL_LUOT)) throw new Error("PB38 ban-mau-duong-tat.test.ts chỉ chạy trên DB lượt (tên mang _suite_)");
const TEN_LUOT = new URL(URL_LUOT).pathname.slice(1);
if (!/^[a-z0-9_]+$/.test(TEN_LUOT)) throw new Error("PB38 tên DB lượt lạ");
const urlCuaDb = (ten: string): string => {
  const u = new URL(URL_LUOT);
  u.pathname = `/${ten}`;
  return u.toString();
};
const DB_MAU = `${TEN_LUOT}_pb38dt_mau`;
const admin = new pg.Client({ connectionString: urlCuaDb("postgres") });
const tamDir: string[] = [];

type Kq = { status: number; out: string; err: string };
function chay(file: string, args: string[], url: string): Kq {
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: url };
  const r = spawnSync(process.execPath, [file, ...args], { cwd: DAPI, env, encoding: "utf8", timeout: 120_000 });
  return { status: r.status ?? -1, out: r.stdout ?? "", err: r.stderr ?? "" };
}
const dongDat = (r: Kq) => r.out.split("\n").filter((l) => l.startsWith("ĐẠT "));
/** Thư mục tạm có đường tắt `s` trỏ `dich`; trả đường tắt. */
function duongTat(dich: string): string {
  const d = mkdtempSync(path.join(os.tmpdir(), "pb38-dt-"));
  tamDir.push(d);
  const s = path.join(d, "s");
  symlinkSync(dich, s, "dir");
  return s;
}

/**
 * Thước AC-10: một lệnh gọi qua đường tắt phải cho cùng kết quả như qua đường thật, và không được thoát 0 với đầu ra rỗng.
 * Trả danh sách lỗi; rỗng là đạt.
 */
export function kiemDuongTat(ten: string, that: Kq, tat: Kq): string[] {
  if (tat.status === 0 && tat.out.trim() === "" && tat.err.trim() === "") return [`PB38 lệnh im lặng qua đường tắt: ${ten}`];
  const loi: string[] = [];
  if (tat.status !== that.status) loi.push(`PB38 lệnh qua đường tắt khác mã thoát: ${ten} (${tat.status} ≠ ${that.status})`);
  if (tat.out !== that.out) loi.push(`PB38 lệnh qua đường tắt khác đầu ra: ${ten}`);
  return loi;
}

before(async () => {
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${DB_MAU} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${DB_MAU}`);
  const c = new pg.Client({ connectionString: urlCuaDb(DB_MAU) });
  await c.connect();
  await c.query("CREATE EXTENSION IF NOT EXISTS postgis");
  await c.end();
  const r = chay(path.join(SCRIPTS, "dung-db-ban-mau.mjs"), ["--ghi"], urlCuaDb(DB_MAU));
  if (r.status !== 0) throw new Error(`PB38 dựng DB mẫu của lượt lỗi: ${r.err}`);
});
after(async () => {
  for (const d of tamDir) rmSync(d, { recursive: true, force: true });
  await admin.query(`DROP DATABASE IF EXISTS ${DB_MAU} WITH (FORCE)`).catch(() => {});
  await admin.end();
});

test("PB38-AC-10 chạy qua đường tắt", () => {
  const url = urlCuaDb(DB_MAU);
  const tat = duongTat(SCRIPTS);

  // Lệnh soát: cùng mã thoát, cùng đầu ra, và thật sự soát (có dòng ĐẠT).
  const soatThat = chay(path.join(SCRIPTS, "kiem-db-ban-mau.mjs"), [], url);
  assert.equal(soatThat.status, 0, soatThat.err);
  assert.ok(dongDat(soatThat).length > 0, "PB38 lệnh soát qua đường thật không in dòng ĐẠT nào");
  const soatTat = chay(path.join(tat, "kiem-db-ban-mau.mjs"), [], url);
  assert.deepEqual(kiemDuongTat("kiem-db-ban-mau.mjs", soatThat, soatTat), []);
  assert.equal(dongDat(soatTat).length, dongDat(soatThat).length);

  // Lệnh dựng không cờ (chỉ đọc, DB đã là DB mẫu): cùng kết quả qua hai đường.
  const dungThat = chay(path.join(SCRIPTS, "dung-db-ban-mau.mjs"), [], url);
  assert.equal(dungThat.status, 0, dungThat.err);
  assert.notEqual(dungThat.out.trim(), "");
  const dungTat = chay(path.join(tat, "dung-db-ban-mau.mjs"), [], url);
  assert.deepEqual(kiemDuongTat("dung-db-ban-mau.mjs", dungThat, dungTat), []);

  // Chiều đỏ, cùng fixture: bản chép lệnh soát mang rào cũ (so import.meta.url với đường chưa giải đường tắt). Bản chép nằm
  // trong data-api/ để nhập được `pg`; hai tệp nó cần đọc là đường tắt về tệp thật.
  const cu = mkdtempSync(path.join(DAPI, ".pb38-dt-"));
  tamDir.push(cu);
  const goc = readFileSync(path.join(SCRIPTS, "kiem-db-ban-mau.mjs"), "utf8");
  const raoMoi = /^if \(process\.argv\[1\] && realpathSync\(process\.argv\[1\]\) === realpathSync\(fileURLToPath\(import\.meta\.url\)\)\) await main\(\);$/m;
  assert.match(goc, raoMoi, "PB38 không tìm thấy rào gọi trực tiếp của lệnh soát để dựng bản rào cũ");
  // Dòng shebang phải đứng đầu tệp: chèn câu nhập ngay sau nó.
  const [dauTep, ...than] = goc.replace(
    raoMoi,
    "if (process.argv[1] && import.meta.url === __p(path.resolve(process.argv[1])).href) await main();",
  ).split("\n");
  const banCu = dauTep.startsWith("#!")
    ? [dauTep, 'import { pathToFileURL as __p } from "node:url";', ...than].join("\n")
    : ['import { pathToFileURL as __p } from "node:url";', dauTep, ...than].join("\n");
  writeFileSync(path.join(cu, "kiem-db-ban-mau.mjs"), banCu);
  symlinkSync(path.join(SCRIPTS, "dung-db-ban-mau.mjs"), path.join(cu, "dung-db-ban-mau.mjs"));
  copyFileSync(path.join(SCRIPTS, "ban-mau-ky-vong.json"), path.join(cu, "ban-mau-ky-vong.json"));
  // Đối chứng dương: bản rào cũ qua đường thật vẫn soát được — đỏ dưới đây là do đường tắt, không do bản chép hỏng.
  const cuThat = chay(path.join(cu, "kiem-db-ban-mau.mjs"), [], url);
  assert.equal(cuThat.status, 0, cuThat.err);
  assert.ok(dongDat(cuThat).length > 0, "PB38 bản rào cũ qua đường thật không soát được");
  const cuTat = chay(path.join(duongTat(cu), "kiem-db-ban-mau.mjs"), [], url);
  assert.deepEqual(kiemDuongTat("kiem-db-ban-mau.mjs", cuThat, cuTat), ["PB38 lệnh im lặng qua đường tắt: kiem-db-ban-mau.mjs"]);
});
