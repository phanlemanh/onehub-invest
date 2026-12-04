// sao-luu-lui.itest.mjs — hồ sơ sao-luu-lui-gan-toa AC-3: chạy LỆNH THẬT trên DB của riêng lượt.
// Phép so là SQL độc lập với công cụ. Cột được phép khác sau khi lùi: id, giờ ghi (created_at, observed_at), changed_by, run_id.
// Chạy: bash db/db-thu.sh oneinvest_suite_sll --chay node --test --test-concurrency=1 pipeline/tests/sao-luu-lui.itest.mjs
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test as testGoc } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { chay as chayTrong } from "../scripts/bi-danh-toa/sao-luu-lui.mjs";

// Viết tay, không lấy từ mã công cụ: thước phải đỏ khi công cụ đổi tập.
const BON_RULE = ["ghep-toa-cot", "ghep-toa-cot-chuan", "ghep-toa-chu-model", "ghep-toa-model"];
const NGOAI = ["S03:thu-sll-tay", "S03:thu-sll-luat"];

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("sao-luu-lui.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const TM = mkdtempSync(join(tmpdir(), "sll-it-"));
const TEP = join(TM, "truoc.json");
const test = (ten, fn) => testGoc(ten, { timeout: 10 * 60_000 }, fn);
// Đúng dòng lệnh của hồ sơ áp: chạy ở gốc cây, đường tương đối.
const chay = (...a) => { const r = spawnSync(process.execPath, ["pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs", ...a], { cwd: ROOT, encoding: "utf8", timeout: 5 * 60_000, env: { ...process.env, DATABASE_URL: DB_URL } }); return { ma: r.status, ra: `${r.stdout}${r.stderr}` }; };
const dem = async () => (await c.query(`SELECT count(*)::int AS n FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [BON_RULE])).rows[0].n;
const NGHIEP_VU = ["subject_key", "field", "value", "evidence_tier", "method", "method_version", "rule_id", "evidence::text"];
/** Băm tập sống bằng SQL. `ca` = true: mọi cột kể cả id và giờ ghi (không dòng nào được đổi). `cot`: các cột đem băm. */
const bam = async (ca = false, cot = NGHIEP_VU) => (await c.query(
  `SELECT count(*)::int AS n, md5(COALESCE(string_agg(h, '|' ORDER BY h), '')) AS h FROM (
     SELECT md5((${ca ? "f.*" : `ROW(${cot.join(", ")})`})::text) AS h FROM field_assertions f WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])) x`, [BON_RULE])).rows[0];
const ngoai = async () => (await c.query(`SELECT id, value, rule_id, retracted_at, evidence::text FROM field_assertions WHERE subject_key = ANY ($1::text[]) ORDER BY id`, [NGOAI])).rows;
let c, dau;

before(async () => {
  c = new pg.Client({ connectionString: DB_URL, lock_timeout: 60_000, statement_timeout: 5 * 60_000 });
  await c.connect();
  dau = await dem();
});
after(async () => { await c?.end(); rmSync(TM, { recursive: true, force: true }); });

const cay = async (sk, rule, method = "e1_rule") => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   SELECT $1, 'subzone_node_id', id::text, 'inferred', $3, 'thu', $2, '{"thu": 1}', now() FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 1`, [sk, rule, method]);

test("SLL-DB: sao lưu → so bằng 0 → cấy một dòng lạ, rút hai dòng → so báo 3 → lùi → tập về đúng, dòng ngoài tập còn nguyên", async () => {
  assert.ok(dau > 100, `bản chép phải có tập sống để đo, có ${dau}`);
  const bamDau = await bam();
  const sl = chay("--sao-luu", TEP);
  assert.equal(sl.ma, 0, sl.ra);
  assert.match(sl.ra, new RegExp(`^sao-luu: ${dau} dòng · `, "m"), "số dòng sao lưu phải bằng số dòng sống đếm trên DB");
  const bang = chay("--so", TEP);
  assert.equal(bang.ma, 0, bang.ra);
  assert.match(bang.ra, /^lech tap sau lui: 0$/m);

  // Dòng ngoài tập: không rule_id (người gắn) và rule_id khác bốn luật. Lùi không được chạm.
  await cay(NGOAI[0], null);
  await cay(NGOAI[1], "thu-luat-khac");
  const ngoaiTruoc = await ngoai();
  assert.equal(ngoaiTruoc.length, 2);
  // Dòng lạ trong tập (như luật mới ghi sau lúc sao lưu) và hai dòng bị rút.
  await cay("S03:thu-sao-luu-lui", "ghep-toa-cot");
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu-sao-luu-lui'
    WHERE id IN (SELECT id FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) AND subject_key <> 'S03:thu-sao-luu-lui' ORDER BY id LIMIT 2)`, [BON_RULE]);
  assert.notEqual((await bam()).h, bamDau.h, "đối chứng: băm phải thấy tập đã đổi");
  const khac = chay("--so", TEP);
  assert.equal(khac.ma, 1, khac.ra);
  assert.match(khac.ra, /^lech tap sau lui: 3$/m);

  const lui = chay("--lui", TEP);
  assert.equal(lui.ma, 0, lui.ra);
  assert.match(lui.ra, /^lui: chèn 2 · rút 1$/m);
  assert.match(lui.ra, /^lech tap sau lui: 0$/m);
  assert.deepEqual(await bam(), bamDau, "tập sống phải về đúng từng dòng, mọi cột nghiệp vụ");
  assert.deepEqual(await ngoai(), ngoaiTruoc, "dòng ngoài tập phải còn nguyên");
});

test("SLL-DB: băm của thước thấy một cột đổi, từng cột trong tám cột", async () => {
  const truoc = await bam();
  await c.query("BEGIN");
  try {
    // Phát biểu chỉ được rút và thêm (059), nên mỗi ca: rút dòng thử đang sống, thêm dòng mới khác đúng một cột.
    const { rows: vung } = await c.query(`SELECT id::text AS id FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 2`);
    assert.equal(vung.length, 2, "cần hai phân khu để đổi giá trị");
    const goc = { subject_key: "S03:thu-sll-bam", field: "subzone_node_id", value: vung[0].id, evidence_tier: "inferred", method: "e1_rule", method_version: "thu", rule_id: "ghep-toa-cot", "evidence::text": '{"thu": 1}' };
    const doi = { subject_key: "S03:thu-sll-bam-2", field: "block_raw", value: vung[1].id, evidence_tier: "observed", method: "e2_llm", method_version: "thu-doi", rule_id: "ghep-toa-cot-chuan", "evidence::text": '{"thu": 2}' };
    const them = async (d) => (await c.query(
      `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, now()) RETURNING id`, Object.keys(goc).map((k) => d[k]))).rows[0].id;
    const rut = async (id) => c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu-sll-bam' WHERE id = $1`, [id]);

    let song = await them(goc);
    const nen = await bam(), nenCa = await bam(true);
    assert.equal(nen.n, truoc.n + 1);
    // Công cụ phải thấy đúng cái băm độc lập thấy: sao lưu lúc dòng gốc sống rồi so sau mỗi lần đổi một cột.
    const tepBam = join(TM, "bam.json"), so = async () => { const ra = []; return [await chayTrong("--so", tepBam, { c, db: new URL(DB_URL).pathname.slice(1), log: (x) => ra.push(x), bao: () => {} }), ...ra]; };
    assert.equal(await chayTrong("--sao-luu", tepBam, { c, db: new URL(DB_URL).pathname.slice(1), log: () => {}, bao: () => {} }), 0);
    await rut(song);
    song = await them(goc);
    assert.deepEqual(await so(), [0, "lech tap sau lui: 0"], "đối chứng: công cụ không báo lệch khi nội dung như cũ");
    assert.deepEqual(await bam(), nen, "đối chứng: rút rồi thêm đúng dòng cũ thì băm nghiệp vụ không đổi");
    assert.notEqual((await bam(true)).h, nenCa.h, "băm mọi cột phải thấy id và giờ ghi đổi");

    for (const [cot, moi] of Object.entries(doi)) {
      const boCot = NGHIEP_VU.filter((x) => x !== cot), nenBoCot = await bam(false, boCot);
      await rut(song);
      song = await them({ ...goc, [cot]: moi });
      const sau = await bam();
      assert.equal(sau.n, nen.n, cot);
      assert.notEqual(sau.h, nen.h, `${cot}: băm phải thấy cột đổi`);
      assert.deepEqual(await so(), [1, "lech tap sau lui: 2"], `${cot}: công cụ phải thấy cột đổi`);
      // Chỉ cột này đổi: bỏ nó khỏi băm thì băm hết thấy, tức câu trên đỏ khi NGHIEP_VU thiếu cột.
      assert.deepEqual(await bam(false, boCot), nenBoCot, `${cot}: bỏ cột khỏi băm thì không còn thấy`);
      await rut(song);
      song = await them(goc);
    }
  } finally { await c.query("ROLLBACK"); }
  assert.deepEqual(await bam(), truoc);
});

test("SLL-DB: --sao-luu và --so chạy trong phiên chỉ đọc, --lui thì không", async () => {
  for (const [lenh, chiDoc] of [["--sao-luu", "on"], ["--so", "on"], ["--lui", "off"]]) {
    const k = new pg.Client({ connectionString: DB_URL, statement_timeout: 5 * 60_000 });
    await k.connect();
    try {
      const ma = await chayTrong(lenh, lenh === "--sao-luu" ? join(TM, "chi-doc.json") : TEP, { c: k, db: new URL(DB_URL).pathname.slice(1), log: () => {}, bao: () => {} });
      assert.equal(ma, 0, lenh);
      assert.equal((await k.query("SHOW transaction_read_only")).rows[0].transaction_read_only, chiDoc, lenh);
      if (chiDoc === "on") await assert.rejects(k.query("UPDATE field_assertions SET changed_by = changed_by WHERE false"), { code: "25006" }, lenh);
    } finally { await k.end(); }
  }
});

test("SLL-DB: lượt gắn khác đang giữ khoá thì --lui thoát 3 và không dòng nào đổi", async () => {
  await cay("S03:thu-sao-luu-lui", "ghep-toa-cot");   // có việc để làm, nên «không đổi» nói được điều gì
  const truoc = await bam(true);
  await c.query("BEGIN");
  await c.query(`SELECT pg_advisory_xact_lock(hashtext('ghep-toa'))`);
  const r = chay("--lui", TEP);
  await c.query("ROLLBACK");
  assert.equal(r.ma, 3, r.ra);
  assert.match(r.ra, /lượt gắn khác đang giữ khoá/);
  assert.deepEqual(await bam(true), truoc);
});

test("SLL-DB: tệp của DB khác bị từ chối, thoát 4, không dòng nào đổi", async () => {
  const truoc = await bam(true), f = join(TM, "khac.json");
  writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(TEP, "utf8")), db: "oneinvest_khac" }));
  const r = chay("--lui", f);
  assert.equal(r.ma, 4, r.ra);
  assert.match(r.ra, /từ chối/);
  assert.deepEqual(await bam(true), truoc);
});

test("SLL-DB: câu chèn vỡ giữa chừng thì cả lượt lùi lại, thoát 5, không dòng nào đổi", async () => {
  const truoc = await bam(true), f = join(TM, "vo.json"), sl = JSON.parse(readFileSync(TEP, "utf8"));
  // Dòng cấy ở ca trước còn sống nên lượt này có một dòng phải rút trước khi chèn vỡ.
  assert.equal(truoc.n, sl.dong.length + 1, "phải có đúng một dòng thừa để rút");
  sl.dong.push({ ...sl.dong[0], subject_key: "S03:thu-sll-vo", field: "universal_property_id", value: "upi-khong-co" });
  writeFileSync(f, JSON.stringify(sl));
  const r = chay("--lui", f);
  assert.equal(r.ma, 5, r.ra);
  assert.match(r.ra, /UPI của toà đang hoạt động/);
  assert.deepEqual(await bam(true), truoc);
});
