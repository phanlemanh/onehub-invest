// tin-anh-luoc-do.test.mjs — HT69 chan-tin-anh-len-cloud E4 · AC-4: quét lược đồ THẬT (dựng từ mọi migration) tìm bảng đồng bộ mang
// mã tin, đối chiếu với khai báo của sync-cloud (CHILD_OF_LIVE). Phép soát thuần ở sync-cloud.test.mjs chỉ thấy bảng đã khai; ca này
// bắt bảng thêm vào FILL mà QUÊN khai. Hai dấu nhận: tên cột (offer_id, resource_record_key) hoặc khoá ngoại tới sale_offer_records.
// Chạy trên DB thử của lượt: bash db/db-thu.sh oneinvest_suite_<bộ> --chay-trong … ; không ghi gì (chiều đỏ trong BEGIN … ROLLBACK).
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { lyDoTuChoi } from "../lib/db-thu-chot.mjs";
import { CHILD_OF_LIVE, FILL } from "../sync-cloud.mjs";

const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEP = "scripts/tin-anh-luoc-do.test.mjs";
const COT_MA_TIN = ["offer_id", "resource_record_key"];
/** Viết trước, không suy từ mã: bảng tin và năm bảng con mang mã tin trong FILL. */
const CAN = ["media_public", "offer_area_band", "offer_price_rank", "offer_registry_link", "property_offers", "sale_offers"];

/** Bảng thuộc `fill` có cột mang mã tin (theo tên) hoặc có khoá ngoại tới sale_offer_records — sắp theo tên. */
async function quetBangMangMaTin(client, fill) {
  const { rows } = await client.query(
    `SELECT DISTINCT c.relname::text AS t FROM pg_class c
      WHERE c.relnamespace = 'public'::regnamespace AND c.relname = ANY ($1::text[])
        AND (EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped AND a.attname = ANY ($2::text[]))
          OR EXISTS (SELECT 1 FROM pg_constraint k WHERE k.contype = 'f' AND k.conrelid = c.oid AND k.confrelid = 'public.sale_offer_records'::regclass))
      ORDER BY 1`, [fill, COT_MA_TIN]);
  return rows.map((r) => r.t);
}
/** Bảng mang mã tin mà CHILD_OF_LIVE chưa khai là con của sale_offers. */
const chuaKhai = (bang) => bang.filter((t) => t !== "sale_offers" && CHILD_OF_LIVE[t]?.[1] !== "sale_offers");

// CI trên GitHub chạy npm test không có DB: ba ca quét báo bỏ qua, phép soát thuần (sync-cloud.test.mjs) vẫn canh. Có URL mà không phải DB
// thử thì vẫn ném.
const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua npm test (DB thử của lượt)" };
let c;
before(async () => {
  if (!DB) return;
  const tuChoi = lyDoTuChoi(DB);
  if (tuChoi) throw new Error(`tin-anh-luoc-do: ${tuChoi}`);
  c = new pg.Client({ connectionString: DB });
  await c.connect();
});
after(async () => { await c?.end(); });

test("HT69-AC-4 quét lược đồ: tập bảng mang mã tin bằng đúng sáu tên, năm bảng con đều khai ở CHILD_OF_LIVE", coDb, async () => {
  const thieu = (await c.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL`, [CAN])).rows.map((r) => r.t);
  assert.deepEqual(thieu, [], `HT69-AC-4: DB thử thiếu bảng ${thieu.join(", ")} — phép quét mù`);
  const bang = await quetBangMangMaTin(c, FILL);
  assert.deepEqual(bang, CAN, `HT69-AC-4: bảng đồng bộ mang mã tin đổi — thấy ${bang.join(", ")}`);
  assert.deepEqual(chuaKhai(bang), [], "HT69-AC-4: bảng mang mã tin chưa khai ở CHILD_OF_LIVE");
  const con = Object.entries(CHILD_OF_LIVE).filter(([t, [, cha]]) => cha === "sale_offers" && FILL.includes(t)).map(([t]) => t).sort();
  assert.deepEqual(con, CAN.filter((t) => t !== "sale_offers"), "HT69-AC-4: CHILD_OF_LIVE và lược đồ lệch nhau");
});

for (const [nhan, ten, ddl] of [
  ["bảng mới có cột offer_id", "ht69_cay_ten", "CREATE TABLE ht69_cay_ten (offer_id text)"],
  ["bảng mới có cột tên khác kèm khoá ngoại", "ht69_cay_fk", "CREATE TABLE ht69_cay_fk (ma text REFERENCES sale_offer_records (offer_id))"],
]) {
  test(`HT69-AC-4 chiều đỏ: ${nhan}`, coDb, async () => {
    await c.query("BEGIN");
    try {
      await c.query(ddl);
      const bang = await quetBangMangMaTin(c, [...FILL, ten]);
      assert.deepEqual(bang.filter((t) => !CAN.includes(t)), [ten], `HT69-AC-4 chiều đỏ: phép quét phải thấy đúng ${ten}`);
      assert.deepEqual(chuaKhai(bang), [ten], `HT69-AC-4 chiều đỏ: phải nêu đúng ${ten} chưa khai`);
    } finally { await c.query("ROLLBACK"); }
  });
}

test("HT69-AC-4 nằm trong npm test: khuôn tệp của package.json và test-nua.json phủ tệp này", () => {
  const lenh = JSON.parse(readFileSync(join(PIPE, "package.json"), "utf8")).scripts.test;
  const phu = [...lenh.matchAll(/'([^']+)'/g)].flatMap((m) => globSync(m[1], { cwd: PIPE }));
  assert.ok(phu.includes(TEP), `HT69-AC-4: npm test không chạy ${TEP}`);
  const nua = JSON.parse(readFileSync(join(PIPE, "test-nua.json"), "utf8"));
  assert.equal([...nua.a, ...nua.b].filter((t) => t === TEP).length, 1, `HT69-AC-4: ${TEP} chưa xếp vào nửa nào của test-nua.json`);
});
