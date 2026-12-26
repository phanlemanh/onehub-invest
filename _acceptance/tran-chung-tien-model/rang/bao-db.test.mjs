// bao-db.test.mjs — E8 (AC-8), phần đọc sổ thật: docAiSpendPg của bộ cảnh báo trên ai_spend của DB lượt. Tổng gồm mức giữ, đúng ngày và tháng
// giờ Việt Nam, nhóm bị từ chối theo từng kỳ. Phần kênh gửi giả ở scripts/canh-bao-day.test.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { apNeuThieu183 } from "../../../pipeline/lib/ap-183-neu-thieu.mjs";
import { docAiSpendPg } from "../../../scripts/lib/canh-bao/doc-nguon.mjs";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
let c;
before(async () => {
  assert.match(new URL(URL_DB).pathname, /^\/oneinvest_suite_/);
  await apNeuThieu183(URL_DB);
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  await c.query("DELETE FROM ai_spend");
  const them = (luc, nhom, giu, chi, ky = null) => c.query(
    `INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, ky, giu_usd, chi_usd, cach_tinh) VALUES ($1, 'v', $2, 'm', $3, $4, $5, $6, $7)`,
    [luc, nhom, ky ? "tu-choi" : chi === null ? "giu" : "chot", ky, giu, chi, chi === null || ky ? null : "token"]);
  await them("2026-12-23T17:00:00Z", "doc_lan_mot", 9, 15); // 00:00 ngày 24
  await them("2026-12-24T03:00:00Z", "viec_khac", 1.5, null); // đang giữ chỗ
  await them("2026-12-23T16:59:59Z", "viec_khac", 9, 40); // ngày 23
  await them("2026-11-30T16:59:59Z", "viec_khac", 9, 70); // tháng 11
  await them("2026-12-24T03:00:00Z", "doc_lan_hai", 0, 0, "ngay");
  await them("2026-12-23T03:00:00Z", "viec_khac", 0, 0, "ngay"); // từ chối của ngày trước: không còn tính
  await them("2026-12-10T03:00:00Z", "doc_lan_hai", 0, 0, "thang");
});
after(async () => { await c?.query("DELETE FROM ai_spend"); await c?.end(); });

test("E8 đọc sổ thật: tiền gồm mức giữ, từ chối đúng kỳ; sang ngày mới thì về 0", async () => {
  assert.deepEqual(await docAiSpendPg(URL_DB, GOC, new Date("2026-12-24T05:00:00Z")),
    { ngayUsd: 16.5, ngayTran: 20, thangUsd: 56.5, thangTran: 500, dungNgay: ["doc_lan_hai"], dungThang: ["doc_lan_hai"] });
  assert.deepEqual(await docAiSpendPg(URL_DB, GOC, new Date("2026-12-24T17:00:00Z")),
    { ngayUsd: 0, ngayTran: 20, thangUsd: 56.5, thangTran: 500, dungNgay: [], dungThang: ["doc_lan_hai"] });
});
test("E8 bảng ai_spend vắng hay DB chết thì ném, bộ cảnh báo giữ nguyên trạng thái", async () => {
  await assert.rejects(docAiSpendPg("postgres://127.0.0.1:9/x", GOC, new Date()), { code: "ECONNREFUSED" });
  await c.query("ALTER TABLE ai_spend RENAME TO ai_spend_an");
  try {
    await assert.rejects(docAiSpendPg(URL_DB, GOC, new Date()), { code: "42P01" });
  } finally {
    await c.query("ALTER TABLE ai_spend_an RENAME TO ai_spend");
  }
});
