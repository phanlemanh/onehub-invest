// hang-viec-bong.test.mjs — BT7 hang-viec-chay-bong-s06: ca có DB. Mỗi ca một schema riêng, search_path CHỈ có schema ấy, nên không đụng bảng thật.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { CLOUD_ALLOW, FILL } from "../sync-cloud.mjs";

const DB_URL = chotDbThu({ ten: "hang-viec-bong.test", khiThieu: "bo-qua" });
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");
const sql178 = () => doc("db/migrations/178_so_luot_chay.sql");
const sql182 = () => doc("db/migrations/182_so_luot_chay_theo_lich.sql");
const sql185 = () => doc("db/migrations/185_hang_viec.sql");
const sqlLui = () => doc("db/migrations/lui/lui-185.sql");

let stt = 0;
const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});
async function schemaRieng(ten, sql = [sql178(), sql182(), sql185()]) {
  const schema = `hvb_${ten}_${process.pid}_${++stt}`;
  const url = `${DB_URL}${DB_URL.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}`;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  donDep.push(async () => {
    await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await client.end();
  });
  await client.query(`CREATE SCHEMA ${schema}`);
  for (const s of sql) await client.query(s);
  return { client, url, schema };
}
function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}

// ---- AC-9: migration 185 và tệp lùi ----

/** Mọi vật của lược đồ `public` và schema của ca, mỗi vật một dòng chữ; so hai ảnh là so từng cột, khoá, chỉ mục, trigger, hàm, view. */
const luocDo = async ({ client, schema }) => (await client.query(`
  WITH ns AS (SELECT oid, nspname FROM pg_namespace WHERE nspname IN ('public', $1)),
       rel AS (SELECT c.oid, c.relkind, ns.nspname || '.' || c.relname AS ten FROM pg_class c JOIN ns ON ns.oid = c.relnamespace)
  SELECT concat_ws(' | ', 'cot', ten, a.attnum, a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull, pg_get_expr(d.adbin, d.adrelid)) AS x
    FROM rel JOIN pg_attribute a ON a.attrelid = rel.oid AND a.attnum > 0 AND NOT a.attisdropped LEFT JOIN pg_attrdef d ON (d.adrelid, d.adnum) = (a.attrelid, a.attnum)
   WHERE relkind IN ('r', 'p', 'v', 'm')
  UNION ALL SELECT concat_ws(' | ', 'khoa', ten, conname, pg_get_constraintdef(k.oid)) FROM rel JOIN pg_constraint k ON k.conrelid = rel.oid
  UNION ALL SELECT concat_ws(' | ', 'chi-muc', ten, pg_get_indexdef(rel.oid)) FROM rel WHERE relkind = 'i'
  UNION ALL SELECT concat_ws(' | ', 'trigger', ten, tgname, tgenabled, pg_get_triggerdef(t.oid)) FROM rel JOIN pg_trigger t ON t.tgrelid = rel.oid AND NOT t.tgisinternal
  UNION ALL SELECT concat_ws(' | ', 'view', ten, pg_get_viewdef(rel.oid)) FROM rel WHERE relkind IN ('v', 'm')
  UNION ALL SELECT concat_ws(' | ', 'ham', ns.nspname || '.' || proname, pg_get_function_identity_arguments(p.oid), md5(prosrc)) FROM pg_proc p JOIN ns ON ns.oid = p.pronamespace
  ORDER BY 1`, [schema])).rows.map((r) => r.x);

const LUC = "2026-12-24T07:00:00Z";
const CHEN_DOT = `INSERT INTO work_batches (chain, source_code, batch_key, started_at, snapshots, regions, missing_regions, decision, reason, rule_version, eligible_at, decided_at)
  VALUES ('s06-ngay', 'S06', $1, $2, $3, $4, '{}', $5, $6, 1, $2, $2) RETURNING id`;
const CHEN_BUOC = "INSERT INTO work_items (batch_id, step_no, step, snapshot_id) VALUES ($1, $2, $3, $4)";
/** Một đợt đúng khuôn, ghi trong một giao dịch: chạy (hai bước), bỏ qua, hoặc mốc. */
async function themDot(client, khoa, loai = "run") {
  await client.query("BEGIN");
  const lyDo = { run: null, skip: "manifest-hong", marker: "bật lần đầu" }[loai];
  const { id } = (await client.query(CHEN_DOT, [khoa, LUC, loai === "run" ? ["a"] : [], loai === "run" ? ["v1"] : [], loai, lyDo])).rows[0];
  if (loai === "run") {
    await client.query(CHEN_BUOC, [id, 1, "nap", "a"]);
    await client.query(CHEN_BUOC, [id, 2, "b2", null]);
  }
  await client.query("COMMIT");
  return id;
}
const CAM = /185: quyết định đã ghi, không sửa không xoá/;
const KHOP = "UPDATE work_batches SET result = 'match', trace = '{}', compared_at = now() WHERE id = $1";

/** Mọi phép sửa, xoá sau khi quyết định đã ghi đều bị DB từ chối; đối chiếu chỉ điền được một lần. */
async function kiemKhoaQuyetDinh(client) {
  const [chay, boQua, moc] = [await themDot(client, "k1"), await themDot(client, "k2", "skip"), await themDot(client, "k3", "marker")];
  const chup = async () => JSON.stringify([(await client.query("SELECT * FROM work_batches ORDER BY id")).rows, (await client.query("SELECT * FROM work_items ORDER BY id")).rows]);
  const cam = async (cau, thamSo = []) => {
    const truoc = await chup();
    let loi = null;
    await client.query(cau, thamSo).catch((e) => (loi = e));
    assert.ok(loi, `sửa được quyết định: ${cau}`);
    assert.match(loi.message, CAM, cau);
    assert.equal(await chup(), truoc, cau);
  };
  const phep = [
    ["UPDATE work_batches SET decision = 'skip', reason = 'manifest-hong' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET snapshots = '{b}' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET decided_at = decided_at - interval '1 hour' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET regions = '{v2}', result = 'match', trace = '{}', compared_at = now() WHERE id = $1", [chay]],
    ["UPDATE work_batches SET reason = 'khac' WHERE id = $1", [moc]],
    [KHOP, [boQua]],
    [KHOP, [moc]],
    ["DELETE FROM work_batches WHERE id = $1", [boQua]],
    ["DELETE FROM work_batches WHERE id = $1", [moc]],
    ["TRUNCATE work_batches, work_items"],
    ["UPDATE work_items SET step_no = 9 WHERE batch_id = $1 AND step_no = 2", [chay]],
    ["DELETE FROM work_items WHERE batch_id = $1", [chay]],
    ["TRUNCATE work_items"],
    [CHEN_BUOC, [chay, 3, "them-sau", null]],
  ];
  for (const [cau, thamSo] of phep) await cam(cau, thamSo);
  await client.query(KHOP, [chay]);
  await cam("UPDATE work_batches SET result = 'mismatch', mismatch_reason = 'khong-ro' WHERE id = $1", [chay]);
  await cam("UPDATE work_batches SET result = NULL, trace = NULL, compared_at = NULL WHERE id = $1", [chay]);
  return phep.length + 2;
}

test("HVB-AC-9 áp 185 hai lần chỉ thêm vật của nó, không vật cũ nào đổi; lùi thì lược đồ bằng ảnh chụp trước, lùi lần hai không lỗi", async () => {
  const s = await schemaRieng("ap", [sql178(), sql182()]);
  const truoc = await luocDo(s);
  assert.ok(truoc.length > 50);
  await s.client.query(sql185());
  const sau = await luocDo(s);
  assert.deepEqual(truoc.filter((x) => !sau.includes(x)), [], "185 đổi vật cũ");
  const moi = sau.filter((x) => !truoc.includes(x));
  assert.deepEqual(moi.filter((x) => !new RegExp(`\\| ${s.schema}\\.(work_batches|work_items|work_decision_)`).test(x)), [], "185 thêm vật lạ");
  assert.deepEqual([...new Set(moi.filter((x) => x.startsWith("cot")).map((x) => x.split(" | ")[1]))].sort(), [`${s.schema}.work_batches`, `${s.schema}.work_items`]);
  const id = await themDot(s.client, "giu");
  await s.client.query(sql185());
  assert.deepEqual(await luocDo(s), sau, "áp lần hai đổi lược đồ");
  assert.equal((await s.client.query("SELECT count(*)::int AS n FROM work_items WHERE batch_id = $1", [id])).rows[0].n, 2, "áp lần hai mất dòng");
  for (const lan of [1, 2]) {
    await s.client.query(sqlLui());
    assert.deepEqual(await luocDo(s), truoc, `lùi lần ${lan}`);
  }
  await s.client.query(sql185());
  assert.deepEqual(await luocDo(s), sau, "áp lại sau khi lùi");
});

test("HVB-AC-9 quyết định và mốc đã ghi thì DB từ chối sửa, xoá, thêm bước; đối chiếu chỉ điền một lần", async () => {
  const { client } = await schemaRieng("khoa");
  assert.equal(await kiemKhoaQuyetDinh(client), 16);
});

test("HVB-AC-9 chiều đỏ: bỏ từng trigger thì ca sửa quyết định đỏ", async () => {
  const ten = [...sql185().matchAll(/^CREATE OR REPLACE TRIGGER (\w+)/gm)].map((m) => m[1]);
  assert.equal(ten.length, 5);
  for (const t of ten) {
    const { client } = await schemaRieng("phatrg");
    const bang = (await client.query("SELECT tgrelid::regclass::text AS b FROM pg_trigger WHERE tgname = $1 AND tgrelid IN ('work_batches'::regclass, 'work_items'::regclass)", [t])).rows[0].b;
    await client.query(`DROP TRIGGER ${t} ON ${bang}`);
    await assert.rejects(kiemKhoaQuyetDinh(client), /sửa được quyết định/, t);
  }
});

test("HVB-AC-9 dòng sai khuôn bị từ chối; một đợt một quyết định; mode chỉ nhận shadow", async () => {
  const { client } = await schemaRieng("khuon");
  const chen = (doi) => {
    const o = { chain: "s06-ngay", source_code: "S06", batch_key: `k${++stt}`, started_at: LUC, decision: "run", reason: null, rule_version: 1, eligible_at: LUC, decided_at: LUC, ...doi };
    return client.query(`INSERT INTO work_batches (${Object.keys(o)}) VALUES (${Object.keys(o).map((_, i) => `$${i + 1}`)}) RETURNING id`, Object.values(o));
  };
  await chen({ batch_key: "mot" });
  const sai = [
    [{ batch_key: "mot" }, /work_batches_batch_key/],
    [{ decision: "wait" }, /work_batches_decision_check/],
    [{ source_code: "ten-nguon" }, /work_batches_source_check/],
    [{ decision: "skip" }, /work_batches_reason_check/],
    [{ decision: "skip", reason: "ly-do-la" }, /work_batches_reason_check/],
    [{ reason: "manifest-hong" }, /work_batches_reason_check/],
    [{ started_at: null }, /work_batches_run_times_check/],
    [{ eligible_at: null }, /work_batches_run_times_check/],
    [{ result: "mismatch", compared_at: LUC }, /work_batches_result_check/],
    [{ result: "match", mismatch_reason: "khong-ro", compared_at: LUC }, /work_batches_result_check/],
    [{ result: "match" }, /work_batches_result_check/],
    [{ mismatch_reason: "ly-do-la", result: "mismatch", compared_at: LUC }, /work_batches_mismatch_reason_check/],
  ];
  for (const [doi, loi] of sai) await assert.rejects(chen(doi), loi, JSON.stringify(doi));
  await client.query("BEGIN");
  const { id } = (await chen({})).rows[0];
  await assert.rejects(client.query("INSERT INTO work_items (batch_id, step_no, step, mode) VALUES ($1, 1, 'b', 'run')", [id]), /work_items_mode_check/);
  await client.query("ROLLBACK");
});

test("HVB-AC-9 đường cloud không đọc hai bảng này", () => {
  for (const b of ["work_batches", "work_items"]) assert.ok(!FILL.includes(b) && !(b in CLOUD_ALLOW), b);
  assert.ok(FILL.includes("sale_offers"), "đối chứng: danh sách đọc được");
});
