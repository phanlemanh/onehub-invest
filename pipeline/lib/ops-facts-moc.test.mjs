// node --test pipeline/lib/ops-facts-moc.test.mjs — chạy trên DB lượt: bash db/db-thu.sh <db> --chay node --test pipeline/lib/ops-facts-moc.test.mjs
// HT68 `nhip-song-db-khong-ghi-cay-kho` AC-4: hai khối có cửa sổ thời gian của bản tin vận hành (records24h, aiCalls) đếm theo
// mốc OPS_FACTS_NOW của lượt, không theo now() của DB — hai lần chụp cùng mốc ra cùng số. Phép đo đi trọn đường: push-ops-facts
// THẬT trên lược đồ tạm (ops-facts-fixture.mjs) có dòng cấy ở hai bên biên cửa sổ, đọc số trong bản tin thu qua máy chủ tạm.
// Mốc đặt năm 2001 nên dòng mồi now()-tương-đối của fixture nằm ngoài cửa sổ có mốc và chỉ dòng cấy được đếm; bản bỏ qua mốc
// đếm theo now() nên ra số của fixture — hai chiều tách bạch, không phụ thuộc giờ chạy.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import pg from "pg";
import { captureOpsFacts, localDbUrl, mutantPush } from "../scripts/capture-ops-facts.mjs";
import { dropOpsSchema, makeOpsSchema, schemaUrl } from "../scripts/ops-facts-fixture.mjs";
import { chotDbThu } from "./db-thu-chot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const S = `ht68_moc_${process.pid}`;
const GIO = 3600_000;
const M1 = new Date("2001-03-01T12:00:00Z");
const M2 = new Date(M1.getTime() + 2 * GIO);
const VIEC = "ht68-moc";
// Bản thu S03 (luồng zalo-agent) cấy quanh M1: hai dòng trong (M1 − 24 giờ, M1], một sau M1, một trước M1 − 24 giờ.
// Cửa sổ của M2 = M1 + 2 giờ còn thêm dòng sau M1 → M1 đếm 2, M2 đếm 3.
const CAY_24H = [-1, -2, +1, -25];
// Cuộc gọi AI việc riêng cấy quanh M1: một trong (M1 − 30 ngày, M1], một sau M1, một trước M1 − 30 ngày → M1 đếm 1, M2 đếm 2.
const CAY_AI = [-1, +1, -31 * 24];
const MONG = { [M1.toISOString()]: { s03: 2, ai: 1 }, [M2.toISOString()]: { s03: 3, ai: 2 } };

// Tệp này dựng và xoá lược đồ: chỉ nhận DB của lượt.
const admin = new pg.Client({ connectionString: chotDbThu({ ten: "ops-facts-moc", url: localDbUrl() }) });
let setupErr = null;

before(async () => {
  try {
    await admin.connect();
    await makeOpsSchema(admin, S);
    const c = new pg.Client({ connectionString: schemaUrl(S) });
    await c.connect();
    try {
      await c.query(readFileSync(path.join(HERE, "..", "..", "db/migrations/052_ai_calls.sql"), "utf8"));
      // HT87: hàm đọc sổ cần thêm bảng ai_spend và cột bậc giá.
      await c.query(readFileSync(path.join(HERE, "..", "..", "db/migrations/183_tran_chung_tien_model.sql"), "utf8"));
      for (const [i, h] of CAY_24H.entries()) {
        await c.query(
          `INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'hanoi', 'zalo-agent', $2, '{}'::jsonb)`,
          [`ht68-moc-${i}`, new Date(M1.getTime() + h * GIO).toISOString()],
        );
      }
      for (const h of CAY_AI) {
        await c.query(`INSERT INTO ai_calls (at, viec, model, latency_ms, ok) VALUES ($1, $2, 'thu', 10, true)`, [
          new Date(M1.getTime() + h * GIO).toISOString(), VIEC,
        ]);
      }
    } finally {
      await c.end();
    }
  } catch (e) {
    setupErr = String(e?.message ?? e);
  }
});
after(async () => {
  try { await dropOpsSchema(admin, S); } finally { await admin.end().catch(() => {}); }
});
const ready = () => assert.equal(setupErr, null, `dựng lược đồ tạm không được — eval đòi chạy thật: ${setupErr}`);

/** Chụp một lượt push-ops-facts ở mốc `moc`, trả số S03 của records24h và số cuộc của việc cấy trong aiCalls. */
async function chup(moc, script) {
  const r = await captureOpsFacts({ ...(script ? { script } : {}), env: { DATABASE_URL: schemaUrl(S), OPS_FACTS_NOW: moc.toISOString() } });
  assert.equal(r.code, 0, `bên ghi lỗi (mã ${r.code}): ${r.stderr.slice(0, 800)}`);
  const { records24h, aiCalls } = r.payload.blocks;
  assert.equal(records24h.error, undefined, `records24h không đo được: ${records24h.error}`);
  assert.equal(aiCalls.error, undefined, `aiCalls không đo được: ${aiCalls.error}`);
  const s03 = records24h.bySource.find((x) => x.code === "S03")?.n;
  const ai = aiCalls.nhom.filter((n) => n.viec === VIEC).reduce((a, n) => a + n.cuoc, 0);
  return { s03, ai };
}

test("HT68 AC-4 readRecords24h có mốc gửi câu không còn now(), cửa sổ (mốc − 24 giờ, mốc]; không mốc giữ câu cũ", async () => {
  // Nạp động: trên mã trước khi sửa (0788c675c) hai hằng chưa có, chỉ ca này đỏ — hai ca kia vẫn chạy để chứng chiều đỏ.
  const { RECORDS_24H_SQL, RECORDS_24H_SQL_MOC, readRecords24h } = await import("../../scripts/lib/ops-local.mjs");
  const goi = [];
  const client = { query: async (sql, params) => { goi.push({ sql, params }); return { rows: [] }; } };
  await readRecords24h(client, M1);
  assert.equal(goi[1].sql, RECORDS_24H_SQL_MOC);
  assert.ok(!/now\(\)/.test(RECORDS_24H_SQL_MOC), "bản có mốc không được còn now()");
  assert.match(RECORDS_24H_SQL_MOC, /collected_at >= \$1::timestamptz - interval '24 hours' AND collected_at <= \$1::timestamptz/,
    "cửa sổ có mốc phải chặn cả đầu dưới và đầu trên ở mốc");
  assert.deepEqual(goi[1].params, [M1.toISOString()]);
  goi.length = 0;
  await readRecords24h(client);
  assert.equal(goi[1].sql, RECORDS_24H_SQL);
  assert.equal(goi[1].params, undefined);
});

test("HT68 AC-4 push-ops-facts thật: records24h và aiCalls đếm theo mốc OPS_FACTS_NOW — M1 ra 2 và 1, M2 = M1 + 2 giờ ra 3 và 2", async () => {
  ready();
  for (const moc of [M1, M2]) {
    assert.deepEqual(await chup(moc), MONG[moc.toISOString()], `mốc ${moc.toISOString()}`);
  }
  // Hai lần chụp cùng mốc ra cùng số (quan hệ AC-3 dựa vào).
  assert.deepEqual(await chup(M1), MONG[M1.toISOString()], "chụp lại cùng mốc M1");
});

test("HT68 AC-4 chiều đỏ: bản sao push-ops-facts bỏ mốc ở records24h hoặc aiCalls thì phép đo bắt đúng khối", async () => {
  ready();
  const boMoc24h = mutantPush("ht68-bo-moc-24h.mjs", (s) => s.replace("readRecords24h(client, now)", "readRecords24h(client)"));
  const boMocAi = mutantPush("ht68-bo-moc-ai.mjs", (s) => s.replace("readAiCalls(client, 30, now)", "readAiCalls(client, 30)"));
  const a = await chup(M1, boMoc24h);
  assert.notEqual(a.s03, MONG[M1.toISOString()].s03, "bỏ mốc ở records24h mà số S03 vẫn bằng số theo mốc");
  assert.equal(a.ai, MONG[M1.toISOString()].ai, "đột biến records24h không được đổi aiCalls");
  const b = await chup(M1, boMocAi);
  assert.notEqual(b.ai, MONG[M1.toISOString()].ai, "bỏ mốc ở aiCalls mà số cuộc vẫn bằng số theo mốc");
  assert.equal(b.s03, MONG[M1.toISOString()].s03, "đột biến aiCalls không được đổi records24h");
});
