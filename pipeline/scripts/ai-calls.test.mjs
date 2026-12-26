// ai-calls.test.mjs — HT87 E6: câu AI_CALLS_SQL trên Postgres thật ra đúng số của bản thuần tongHopDong, kể cả bậc giá theo từng lời, lời lỗi
// không token, model chưa có giá; hai câu (có mốc, không mốc) như nhau. Lược đồ tạm trong DB của lượt, không đụng bảng public.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

import { readAiCalls, tongHopDong } from "../lib/ai-calls.mjs";
import { lyDoTuChoi } from "../lib/db-thu-chot.mjs";

const pg = createRequire(new URL("../../app/package.json", import.meta.url))("pg");
const LD = `ht87_ai_calls_${process.pid}`;
const MOC = new Date();
const luc = (gio) => new Date(MOC.getTime() - gio * 3600_000).toISOString();
const l = (gio, model, vao, ra, ok = true) => ({ at: luc(gio), viec: "doc", model, input_tokens: vao, output_tokens: ra, latency_ms: 10, ok });
const GIA = {
  h: { gia_vao: 0.1, gia_ra: 0.5, nguong_token: 100_000, gia_vao_tren: 0.5, gia_ra_tren: 2.5 },
  thuong: { gia_vao: 0.15, gia_ra: 0.5, nguong_token: null, gia_vao_tren: null, gia_ra_tren: null },
};
const LOI = [
  l(1, "h", 60_000, 1_000), l(1, "h", 60_000, 1_000), // cộng lại quá ngưỡng, từng lời thì không
  l(100, "h", 100_000, 1_000), l(200, "h", 100_001, 1_000), l(300, "h", null, null, false),
  l(1, "thuong", 250_000, 40), l(1, "la", 500, 50),
];
// Job pipeline của CI không đặt DATABASE_URL mà dựng sẵn một DB suite ở LUOC_DO_DATABASE_URL (như tin-anh-luoc-do.test.mjs).
const DB = process.env.DATABASE_URL || process.env.LUOC_DO_DATABASE_URL;
let c;
before(async () => {
  assert.equal(lyDoTuChoi(DB), null, "chạy qua db/db-thu.sh oneinvest_suite_<bộ> --chay");
  c = new pg.Client({ connectionString: DB });
  await c.connect();
  await c.query(`CREATE SCHEMA ${LD}; SET search_path = ${LD}`);
  for (const m of ["052_ai_calls", "183_tran_chung_tien_model"]) await c.query(readFileSync(new URL(`../../db/migrations/${m}.sql`, import.meta.url), "utf8"));
  for (const [m, g] of Object.entries(GIA)) {
    await c.query("INSERT INTO ai_model_prices (model, gia_vao, gia_ra, nguong_token, gia_vao_tren, gia_ra_tren) VALUES ($1, $2, $3, $4, $5, $6)", [m, ...Object.values(g)]);
  }
  for (const x of LOI) {
    await c.query("INSERT INTO ai_calls (at, viec, model, input_tokens, output_tokens, latency_ms, ok) VALUES ($1, $2, $3, $4, $5, $6, $7)", Object.values(x));
  }
});
after(async () => {
  await c?.query(`DROP SCHEMA IF EXISTS ${LD} CASCADE`);
  await c?.end();
});

test("E6 câu SQL bằng bản thuần, tiền tính theo từng lời", async () => {
  const { nhom, tong } = await readAiCalls(c, 30, MOC);
  assert.deepEqual(nhom, tongHopDong(LOI, GIA));
  const cua = (m, n) => nhom.filter((x) => x.model === m).map((x) => x.chiPhi)[n];
  assert.deepEqual([cua("h", 0), cua("h", 1), cua("h", 2), cua("h", 3)], [0.013, 0.0105, 0.0525, 0]);
  assert.deepEqual([cua("thuong", 0), cua("la", 0)], [0.0375, null]);
  assert.equal(tong.chiPhi, 0.1135);
  assert.equal(tong.nhomChuaCoGia, 1);
  assert.deepEqual((await readAiCalls(c, 30)).nhom, nhom);
});
