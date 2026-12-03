// sao-luu-lui.itest.mjs — hồ sơ sao-luu-lui-gan-toa AC-3: chạy LỆNH THẬT trên DB của riêng lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_sll --chay node --test --test-concurrency=1 pipeline/tests/sao-luu-lui.itest.mjs
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test as testGoc } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { TAT_CA_NGUON } from "../lib/ghep-tin-danh-muc.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("sao-luu-lui.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const LENH = fileURLToPath(new URL("../scripts/bi-danh-toa/sao-luu-lui.mjs", import.meta.url));
const TM = mkdtempSync(join(tmpdir(), "sll-it-"));
const TEP = join(TM, "truoc.json");
const test = (ten, fn) => testGoc(ten, { timeout: 10 * 60_000 }, fn);
const chay = (...a) => { const r = spawnSync(process.execPath, [LENH, ...a], { encoding: "utf8", timeout: 5 * 60_000, env: { ...process.env, DATABASE_URL: DB_URL } }); return { ma: r.status, ra: `${r.stdout}${r.stderr}` }; };
const dem = async () => (await c.query(`SELECT count(*)::int AS n FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_NGUON]])).rows[0].n;
let c, dau;

before(async () => {
  c = new pg.Client({ connectionString: DB_URL, lock_timeout: 60_000, statement_timeout: 5 * 60_000 });
  await c.connect();
  dau = await dem();
});
after(async () => { await c?.end(); rmSync(TM, { recursive: true, force: true }); });

test("SLL-DB: sao lưu → so bằng 0 → cấy một dòng lạ, rút hai dòng → so báo 3 → lùi → so bằng 0", async () => {
  assert.ok(dau > 100, `bản chép phải có tập sống để đo, có ${dau}`);
  const sl = chay("--sao-luu", TEP);
  assert.equal(sl.ma, 0, sl.ra);
  assert.match(sl.ra, new RegExp(`^sao-luu: ${dau} dòng · `, "m"), "số dòng sao lưu phải bằng số dòng sống đếm trên DB");
  const bang = chay("--so", TEP);
  assert.equal(bang.ma, 0, bang.ra);
  assert.match(bang.ra, /^lech tap sau lui: 0$/m);

  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    SELECT 'S03:thu-sao-luu-lui', 'subzone_node_id', id::text, 'inferred', 'e1_rule', 'thu', 'ghep-toa-cot', '{}', now()
      FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 1`);
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu-sao-luu-lui'
    WHERE id IN (SELECT id FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) AND subject_key <> 'S03:thu-sao-luu-lui' ORDER BY id LIMIT 2)`, [[...TAT_CA_NGUON]]);
  const khac = chay("--so", TEP);
  assert.equal(khac.ma, 1, khac.ra);
  assert.match(khac.ra, /^lech tap sau lui: 3$/m);

  const lui = chay("--lui", TEP);
  assert.equal(lui.ma, 0, lui.ra);
  assert.match(lui.ra, /^lui: chèn 2 · rút 1$/m);
  assert.match(lui.ra, /^lech tap sau lui: 0$/m);
  assert.equal(await dem(), dau, "số dòng sống phải về đúng lúc đầu");
});

test("SLL-DB: lượt gắn khác đang giữ khoá thì --lui thoát 3 và không ghi", async () => {
  await c.query("BEGIN");
  await c.query(`SELECT pg_advisory_xact_lock(hashtext('ghep-toa'))`);
  const r = chay("--lui", TEP);
  await c.query("ROLLBACK");
  assert.equal(r.ma, 3, r.ra);
  assert.match(r.ra, /lượt gắn khác đang giữ khoá/);
  assert.equal(await dem(), dau);
});

test("SLL-DB: tệp của DB khác bị từ chối, thoát 4, không ghi", async () => {
  const fs = await import("node:fs");
  const f = join(TM, "khac.json");
  fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(fs.readFileSync(TEP, "utf8")), db: "oneinvest_khac" }));
  const r = chay("--lui", f);
  assert.equal(r.ma, 4, r.ra);
  assert.match(r.ra, /từ chối/);
  assert.equal(await dem(), dau);
});
