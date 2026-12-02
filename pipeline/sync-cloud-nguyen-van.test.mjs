// sync-cloud-nguyen-van.test.mjs — PL37 E4: hai cột toà, phân khu theo tin đăng lên cloud qua sync, che tên nguồn trước khi rời
// máy; diff không có lời gọi DDL hay Management API ngoài ap.md; ap.md đủ năm mục.
// Chạy: bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs
// (cụm PostGIS dùng một lần — chỉ để tính biểu thức che bằng Postgres thật, không đọc DB máy thu).
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import pg from "pg";

import { CLOUD_ALLOW, selectList } from "./sync-cloud.mjs";

const COT = ["building_name_post", "subdivision_name_post"];
const TEN_THU = "nguonthuxyz"; // tên nguồn của từ điển thử, không phải tên thật
const goc = new URL("..", import.meta.url).pathname;

test("PL37-AC-4 hai cột nằm trong CLOUD_ALLOW.sale_offers", () => {
  for (const c of COT) assert.ok(CLOUD_ALLOW.sale_offers.includes(c), `CLOUD_ALLOW thiếu ${c}`);
});

test("PL37-AC-4 câu đọc che tên nguồn ở cả hai cột: giá trị mang tên nguồn về NULL, giá trị sạch giữ nguyên", async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) { t.skip("cần DATABASE_URL của cụm dùng một lần (db-thu --chay-trong)"); return; }
  const { sql } = selectList("sale_offers", ["offer_id", ...COT], [], [TEN_THU]);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const { rows } = await c.query(
      `SELECT ${sql} FROM (VALUES ('a', 'S2.05', 'The Rainbow'), ('b', 'toà ${TEN_THU} S2', 'phân khu ${TEN_THU}.vn')) v(offer_id, ${COT.join(", ")})
        ORDER BY offer_id`);
    assert.deepEqual(rows[0], { offer_id: "a", building_name_post: "S2.05", subdivision_name_post: "The Rainbow" }, "dòng sạch phải giữ nguyên");
    assert.equal(rows[1].building_name_post, null, "building_name_post mang tên nguồn không được rời máy");
    assert.equal(rows[1].subdivision_name_post, null, "subdivision_name_post mang tên nguồn không được rời máy");
    // Đối chứng đỏ: cột không nằm trong bộ che thì giá trị mang tên nguồn lọt ra.
    const { rows: hong } = await c.query(`SELECT building_name_post FROM (VALUES ('toà ${TEN_THU} S2')) v(building_name_post)`);
    assert.notEqual(hong[0].building_name_post, null, "đối chứng: không che thì giá trị còn nguyên");
  } finally { await c.end(); }
});

test("PL37-AC-4 không từ điển tên nguồn thì hai cột đi NULL (đóng chặt)", () => {
  const { sql } = selectList("sale_offers", COT);
  for (const c of COT) assert.match(sql, new RegExp(`NULL::text AS "${c}"`), `${c} không đóng chặt khi thiếu từ điển`);
});

/** Tệp mã thật để rà: bỏ tệp test, fixture và hồ sơ (cùng luật với GCQ1 — fixture của test được dựng bảng tạm). */
export const laTepMaRa = (f) => /\.(mjs|cjs|js|ts|tsx|sh)$/.test(f) && !f.startsWith("_acceptance/")
  && !/(^|\/)(tests?|__tests__|fixtures?)\//.test(f) && !/\.(test|itest|spec)\.[a-z]+$/.test(f);
/** Dòng thêm mang lời gọi DDL hay Management API. */
export const laDongDdl = (l) => l.startsWith("+") && /api\.supabase\.com|ALTER TABLE|CREATE TABLE|DROP TABLE/i.test(l);

test("PL37-AC-4 bộ rà: bỏ tệp test, fixture; tệp mã thật cấy DDL vẫn đỏ (đối chứng)", () => {
  assert.equal(laTepMaRa("app/tests/hien-toa-phan-khu-nguyen-van.test.tsx"), false, "tệp test app phải bỏ qua");
  assert.equal(laTepMaRa("pipeline/tests/nguyen-van-theo-tin.itest.mjs"), false, "itest phải bỏ qua");
  assert.equal(laTepMaRa("pipeline/lib/nguyen-van-theo-tin.test.mjs"), false, "test cạnh mã phải bỏ qua");
  assert.equal(laTepMaRa("pipeline/lib/nguyen-van-theo-tin-ghi.mjs"), true, "tệp mã thật phải rà");
  assert.equal(laTepMaRa("app/src/lib/offers-public.ts"), true, "tệp app thật phải rà");
  assert.equal(laDongDdl("+  await c.query(`ALTER TABLE public.sale_offers ADD COLUMN x text`)"), true, "cấy DDL vào mã thật phải đỏ");
  assert.equal(laDongDdl("+  await fetch(\"https://api.supabase.com/v1/projects/x/database/query\")"), true, "cấy Management API phải đỏ");
  assert.equal(laDongDdl("+  const x = 1"), false);
});

test("PL37-AC-4 diff nhánh không gọi DDL hay Management API ngoài ap.md; ap.md đủ năm mục và chờ lời Mạnh", () => {
  const base = execFileSync("git", ["merge-base", "HEAD", "origin/main"], { cwd: goc, encoding: "utf8" }).trim();
  const tep = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: goc, encoding: "utf8" }).split("\n").filter(Boolean).filter(laTepMaRa);
  for (const f of tep) {
    const d = execFileSync("git", ["diff", base, "HEAD", "--", f], { cwd: goc, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).split("\n");
    const hit = d.find(laDongDdl);
    assert.equal(hit, undefined, `${f} thêm lời gọi DDL hay Management API: ${hit}`);
  }
  const ap = readFileSync(new URL("../_acceptance/hien-toa-phan-khu-nguyen-van/ap.md", import.meta.url), "utf8");
  for (const muc of ["## Lệnh áp", "## Số chạy thử", "## Sao lưu trước", "## Cách lùi", "## Lệnh kiểm sau"]) assert.ok(ap.includes(muc), `ap.md thiếu mục ${muc}`);
  assert.match(ap, /lời riêng của Mạnh/, "ap.md phải ghi chờ lời riêng của Mạnh");
});
