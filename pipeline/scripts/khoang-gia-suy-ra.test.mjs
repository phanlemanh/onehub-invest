// khoang-gia-suy-ra.test.mjs — phép đo CG16 khoang-gia-m2-suy-ra (_acceptance/khoang-gia-m2-suy-ra): hạ tầng, AC-1…AC-3, AC-7 FILL.
// Mỗi ca chạy trên DB thử trắng dựng từ db/migrations của nhánh (gia-tot-du-an-fixture.itest.mjs) — không chép dữ liệu máy thu.
// Kỳ vọng viết tay trong khoang-gia-suy-ra-fixture.itest.mjs; chiều đỏ: thay đúng một chuỗi trong SQL_425 rồi chấm lại.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

import { GOC, MAY_CHU, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { dbCa, donHet, dungMau } from "./gia-tot-du-an-fixture.itest.mjs";

before(dungMau);
after(donHet);

const MIG_121 = join(GOC, "db/migrations/121_offer_inferred_price_range.sql");
const COT_121 = {
  offer_inferred_price_range: ["offer_id", "kind", "project_node_id", "bedrooms", "area_p10", "area_p90", "area_n",
    "price_perm2_low", "price_perm2_high", "pn_nhom", "n", "trung_vi", "p20", "duoi_trung_vi_pct", "dat_nguong", "nhan",
    "can_xac_minh", "ly_do", "run_id", "computed_at"],
  inferred_label_backtest: ["run_id", "at", "n_mau", "n_gan", "n_dung", "do_dung_pct", "bat"],
};
const cotCua = async (c, bang) => (await c.query(
  `SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`,
  [bang])).rows;

// ---------- hạ tầng ----------
test("CG16-HT-1 migration 121 áp hai lần sạch, đủ cột, không đổi bảng cũ", async () => {
  const ten = `oneinvest_dbv_cg16_${process.pid}_ht1`;
  await taoDbThu(ten, { hetSo: 120 });
  const c = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await c.connect();
  try {
    const truoc = { rank: await cotCua(c, "offer_price_rank"), band: await cotCua(c, "project_area_band") };
    assert.ok(truoc.rank.length > 0 && truoc.band.length > 0, "CG16-HT-1 DB nền thiếu 104 hay 106");
    const sql = readFileSync(MIG_121, "utf8");
    await c.query(sql);
    await c.query(sql);
    for (const [bang, cot] of Object.entries(COT_121)) {
      assert.ok((await c.query(`SELECT to_regclass($1) AS t`, [bang])).rows[0].t, `CG16-HT-1 thiếu bảng ${bang}`);
      assert.deepEqual((await cotCua(c, bang)).map((r) => r.column_name), cot, `CG16-HT-1 cột ${bang} lệch`);
    }
    assert.deepEqual(await cotCua(c, "offer_price_rank"), truoc.rank, "CG16-HT-1 121 đổi cột offer_price_rank");
    assert.deepEqual(await cotCua(c, "project_area_band"), truoc.band, "CG16-HT-1 121 đổi cột project_area_band");
    // đối chứng: dbCa (mọi migration của nhánh) có bảng; DB hetSo 120 trước khi áp thì không (đo ở dbCa bên dưới)
    const c2 = await dbCa();
    assert.ok((await c2.query(`SELECT to_regclass('offer_inferred_price_range') AS t`)).rows[0].t, "CG16-HT-1 DB nhánh thiếu bảng 121");
  } finally {
    await c.end();
    await xoaDbThu(ten);
  }
});
