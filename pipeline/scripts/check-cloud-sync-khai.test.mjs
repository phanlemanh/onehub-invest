// HT107: hàm thuần và danh sách khai của bộ soát đồng bộ cloud. Chạy: node --test pipeline/scripts/check-cloud-sync-khai.test.mjs (không DB)
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { cayTepNap, cauCoHan, FK_BO, kemThongKe, khoaCloud, moKhoiTrao, quanHeDoc, tepLenhBang, TRIGGER_059, TRIGGER_BO } from "../lib/check-cloud-sync-khai.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const tam = mkdtempSync(path.join(tmpdir(), "ccs-khai-"));
after(() => rmSync(tam, { recursive: true, force: true }));
const viet = (goc, tep) => { for (const [f, chu] of Object.entries(tep)) { mkdirSync(path.dirname(path.join(goc, f)), { recursive: true }); writeFileSync(path.join(goc, f), chu); } return goc; };

test("khoaCloud đọc khoá khai trong cột, khoá khai cuối bảng, tệp sau thắng tệp trước", () => {
  const g = viet(path.join(tam, "k"), {
    "db/migrations/001_rong.sql": "SELECT 1;",
    "docs/ops/cloud-schema-catchup-2026-01-01-a.sql": "-- CREATE TABLE ma (x int PRIMARY KEY);\nCREATE TABLE IF NOT EXISTS public.mot (\n  id numeric(10,2) NOT NULL PRIMARY KEY,\n  b text\n);\nCREATE TABLE hai (a int, b int, PRIMARY KEY (a, b));",
    "docs/ops/cloud-schema-catchup-2026-02-01-b.sql": "CREATE TABLE mot (k text, PRIMARY KEY (k));\nCREATE TABLE ba (a int);",
  });
  assert.deepEqual(khoaCloud(g), { mot: ["k"], hai: ["a", "b"] });
  assert.deepEqual(tepLenhBang(g).mot, ["docs/ops/cloud-schema-catchup-2026-01-01-a.sql", "docs/ops/cloud-schema-catchup-2026-02-01-b.sql"]);
  assert.equal(tepLenhBang(g).ma, undefined, "câu trong chú thích không phải lệnh");
});

test("khoaCloud: bảng chưa có tệp lệnh cloud lấy khoá từ migration tạo nó, tệp lệnh cloud thắng migration", () => {
  const g = viet(path.join(tam, "k-migration"), {
    "db/migrations/001_a.sql": "CREATE TABLE cu (x int, y int, PRIMARY KEY (x, y));\nCREATE TABLE hai_noi (m int PRIMARY KEY);",
    "docs/ops/cloud-schema-catchup-001.sql": "CREATE TABLE hai_noi (k int PRIMARY KEY);",
  });
  assert.deepEqual(khoaCloud(g), { cu: ["x", "y"], hai_noi: ["k"] });
});

test("khoaCloud trên tệp lệnh thật của kho", () => {
  const k = khoaCloud(ROOT);
  assert.deepEqual(k.registry_buildings, ["building_key"]);
  assert.deepEqual(k.offer_registry_link, ["offer_id"]);
});

const KHOI = `DO $chk$ DECLARE n bigint; BEGIN
  IF EXISTS (SELECT 1 FROM x) THEN
    RAISE EXCEPTION 'cũ';
  END IF;
  DELETE FROM public."a";
  PERFORM pg_sleep(2);
  INSERT INTO public."a" ("x") SELECT r."x" FROM s;
END $chk$;`;
test("moKhoiTrao mở khối thành từng câu, PERFORM thành SELECT", () => {
  assert.deepEqual(moKhoiTrao(KHOI), ['DELETE FROM public."a";', "SELECT pg_sleep(2);", 'INSERT INTO public."a" ("x") SELECT r."x" FROM s;']);
});
test("moKhoiTrao ném khi khối đổi hình, không trả rỗng", () => {
  assert.throws(() => moKhoiTrao(KHOI.replace("INSERT INTO public.", "MERGE INTO public.")), /khối tráo đổi hình: 0 câu chèn/);
  assert.throws(() => moKhoiTrao("SELECT 1;"), /khối tráo đổi hình: 0 câu chèn/);
});

test("cayTepNap lần theo lệnh nạp tĩnh, xuất lại, nạp động; đứt vòng; bỏ gói ngoài", () => {
  const g = viet(path.join(tam, "c"), {
    "a.mjs": 'import x from "./lib/b.mjs";\nimport pg from "pg";\nimport {\n  y,\n} from "./c.mjs";\nconst z = await import("./d.mjs");\n// import "./khong-co.mjs"\n',
    "lib/b.mjs": 'export { q } from "../a.mjs";', "c.mjs": 'import "./e.mjs";', "d.mjs": "", "e.mjs": "", "f.mjs": "",
  });
  assert.deepEqual(cayTepNap(g, ["a.mjs"]), ["a.mjs", "c.mjs", "d.mjs", "e.mjs", "lib/b.mjs"]);
});
test("cayTepNap: tệp ngoài gốc quay lại gốc chỉ tính một lần", () => {
  const g = viet(path.join(tam, "n"), { "p/a.mjs": 'import "../s/x.mjs";', "s/x.mjs": 'import "../p/a.mjs";' });
  assert.deepEqual(cayTepNap(path.join(g, "p"), ["a.mjs"]), ["../s/x.mjs", "a.mjs"]);
});
test("cayTepNap không để dấu mở chú thích nằm trong chú thích dòng hay trong chuỗi nuốt lệnh nạp phía sau", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ccs-nap-"));
  writeFileSync(path.join(dir, "a.mjs"), `// đọc snapshots/*/manifest\nconst mau = "x/*.json";\nimport "./b.mjs";\n/* chú thích\nimport "./khong-co.mjs"; */\nimport "./c.mjs"; // het */\n`);
  for (const f of ["b.mjs", "c.mjs"]) writeFileSync(path.join(dir, f), "export {};\n");
  assert.deepEqual(cayTepNap(dir, ["a.mjs"]), ["a.mjs", "b.mjs", "c.mjs"]);
  rmSync(dir, { recursive: true, force: true });
});
test("cayTepNap gọi tên tệp thiếu", () => {
  const g = viet(path.join(tam, "t"), { "a.mjs": 'import "./mat.mjs";' });
  assert.throws(() => cayTepNap(g, ["a.mjs"]), /a\.mjs nạp tệp không có: mat\.mjs/);
});

test("quanHeDoc lấy tên sau FROM, JOIN; bỏ bảng hệ thống, bảng tạm WITH, chú thích và chữ thường", () => {
  const chu = 'const a = `WITH m AS (SELECT 1 FROM goc) SELECT * FROM m JOIN public.hai h ON true LEFT JOIN pg_class c ON true`;\n// SELECT 1 FROM chu_thich\nconst b = "SELECT 1 FROM sync_stage.rows";\nconst d = `extract(epoch FROM now()) DELETE FROM ${t} FETCH 50 FROM con_tro`;\nimport { x } from "y";';
  assert.deepEqual(quanHeDoc(chu), ["goc", "hai"]);
});

test("danh sách khai: trigger đã ký 059 nằm trong danh sách bỏ, không trùng tên", () => {
  assert.equal(TRIGGER_059.length, 3);
  for (const ds of [TRIGGER_BO, FK_BO]) assert.equal(new Set(ds).size, ds.length);
  for (const t of TRIGGER_059) assert.ok(TRIGGER_BO.includes(t), t);
});

test("kemThongKe: câu chèn của ba bảng mà view đọc đi cùng ANALYZE trong một lời gọi; câu khác giữ nguyên", () => {
  for (const t of ["properties", "property_offers", "sale_offers"])
    assert.equal(kemThongKe(`INSERT INTO public."${t}" ("x") SELECT 1;`), `INSERT INTO public."${t}" ("x") SELECT 1;\nANALYZE public."${t}";`);
  for (const cau of ['INSERT INTO public."areas" ("x") SELECT 1;', 'DELETE FROM public."sale_offers";', 'INSERT INTO public."sale_offers_cu" ("x") SELECT 1;', "SELECT pg_sleep(2);"])
    assert.equal(kemThongKe(cau), cau);
});

test("cauCoHan: câu bị DB cắt vì quá hạn thì lỗi nói đúng lý do; lỗi khác giữ nguyên", async () => {
  const gui = [];
  const c = (loi) => ({ query: async (sql) => { gui.push(sql); if (loi && !sql.startsWith("SET ")) throw loi; return { rows: [{ n: 1 }] }; } });
  assert.deepEqual((await cauCoHan(c(), "SELECT 1", 300, "câu đếm")).rows, [{ n: 1 }]);
  assert.deepEqual(gui, ["SET statement_timeout = 300000", "SELECT 1"]);
  await assert.rejects(cauCoHan(c(Object.assign(new Error("canceling"), { code: "57014" })), "SELECT 1", 300, "câu đếm"), /^Error: TREO: câu đếm chạy quá 300 giây.*thống kê.*chờ khoá/);
  const khac = Object.assign(new Error("mất nối"), { code: "57P01" });
  await assert.rejects(cauCoHan(c(khac), "SELECT 1", 300, "câu đếm"), (e) => e === khac);
});
