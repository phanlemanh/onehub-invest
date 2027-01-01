// gia-that.test.mjs — E6 (AC-6) trên bản chép DB máy thu đã áp 183: giá trong bảng bằng giá chép tay từ trang giá, mọi model đang dùng có giá, và
// tiền đọc gộp 01/12–23/12 tính từ ai_calls lệch không quá 1% so với tiền đã ghi ở silver_labels của cùng các lượt chạy.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

import { readAiCalls } from "../../../pipeline/lib/ai-calls.mjs";
import { apNeuThieu183 } from "../../../pipeline/lib/ap-183-neu-thieu.mjs";

const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
// USD một triệu token, chép tay ngày 23/12 từ trang giá Anthropic và danh mục Vercel AI Gateway: [vào, ra, ngưỡng, vào trên, ra trên].
const GIA_TRANG = {
  "anthropic:claude-haiku-5-5": [0.1, 0.5, 100_000, 0.5, 2.5],
  "gateway:anthropic/claude-haiku-5.5": [0.1, 0.5, 100_000, 0.5, 2.5],
  "gateway:zai/glm-5.3-flash": [0.15, 0.5, null, null, null],
  "gateway:deepseek/deepseek-v4.1-flash-1017": [0.3, 1.2, null, null, null],
};
const TU = "2026-12-01T00:00:00+07:00", DEN = "2026-12-24T00:00:00+07:00";
let c;
before(async () => {
  assert.match(new URL(process.env.DATABASE_URL ?? "").pathname, /^\/oneinvest_suite_/);
  await apNeuThieu183(process.env.DATABASE_URL);
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
});
after(() => c?.end());

test("E6 giá trong bảng bằng trang giá", async () => {
  const { rows } = await c.query("SELECT model, gia_vao::float8 v, gia_ra::float8 r, nguong_token n, gia_vao_tren::float8 vt, gia_ra_tren::float8 rt FROM ai_model_prices");
  const bang = Object.fromEntries(rows.map((x) => [x.model, [x.v, x.r, x.n, x.vt, x.rt]]));
  for (const [m, g] of Object.entries(GIA_TRANG)) assert.deepEqual(bang[m], g, m);
});
test("E6 mọi model gọi trong 30 ngày có giá", async () => {
  const { rows: [r] } = await c.query("SELECT max(at) AS m FROM ai_calls");
  const { tong, nhom } = await readAiCalls(c, 30, r.m);
  console.log(`# 30 ngày tới ${r.m.toISOString()}: ${tong.cuoc} cuộc, ${tong.chiPhi} USD, ${tong.nhomChuaCoGia} nhóm chưa có giá`);
  assert.deepEqual([...new Set(nhom.filter((n) => n.chiPhi === null).map((n) => n.model))], []);
});
async function so() {
  const { nhom } = await readAiCalls(c, 23, DEN);
  const goi = nhom.filter((n) => n.viec === "doc-gop-s03").reduce((a, n) => a + n.chiPhi, 0);
  const { rows: [s] } = await c.query(
    `SELECT sum(cost_usd)::float8 AS usd, count(*)::int AS n FROM silver_labels WHERE source_code = 'S03' AND run_id IN
       (SELECT DISTINCT trace FROM ai_calls WHERE viec = 'doc-gop-s03' AND trace IS NOT NULL AND at >= $1 AND at < $2)`, [TU, DEN]);
  const lech = Math.abs(goi / s.usd - 1);
  console.log(`# đọc gộp 01/12–23/12: từ ai_calls ${goi.toFixed(4)} USD, từ ${s.n} nhãn ${s.usd.toFixed(4)} USD, lệch ${(lech * 100).toFixed(3)}%`);
  return lech;
}
test("E6 tiền đọc gộp 01/12–23/12 từ sổ gọi khớp tiền ở nhãn, lệch tối đa 1%", async () => {
  const l = await so();
  assert.ok(l <= 0.01, `lệch ${(l * 100).toFixed(2)}%`);
});
test("E6 chiều đỏ: giá ra của Haiku thành 5 thì lệch quá 1%", async () => {
  await c.query("BEGIN");
  try {
    await c.query("UPDATE ai_model_prices SET gia_ra = 5 WHERE model LIKE '%haiku%'");
    assert.ok((await so()) > 0.01);
  } finally {
    await c.query("ROLLBACK");
  }
});
