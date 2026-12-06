// Test thuần của moc-gio.mjs (E6 CG22) — không DB: c là kết nối giả.
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { test } from "node:test";
import { datMoc, kiemMa, kiemMoc, kiemView, quetGio, soIso, TEP_DOC } from "./moc-gio.mjs";

const GOC = join(import.meta.dirname, "../../..");

test("mã thật trên đường đọc: không chỗ lấy giờ nào search_path không che được", () => kiemMa(GOC));
test("chiều đỏ: mỗi cách lấy giờ không che được đều bị bắt; now() và chú thích thì không", () => {
  for (const s of ["WHERE d >= CURRENT_DATE", "CURRENT_TIMESTAMP", "localtimestamp", "clock_timestamp()", "const t = Date.now()", "new Date()", "pg_catalog.now()"]) assert.equal(quetGio(s).length, 1, s);
  for (const s of ["o.last_seen >= now() - interval '45 days'", "// CURRENT_DATE trong chú thích", "new Date(x)", "remoteImage(e)"]) assert.deepEqual(quetGio(s), [], s);
  assert.throws(() => kiemMa(GOC, (f) => (f === TEP_DOC[1] ? "x = CURRENT_DATE" : "")), /deals-chi-tiet\.ts dòng 1: CURRENT_DATE/);
});
test("mốc phải có múi giờ; chữ lạ bị từ chối", () => {
  for (const s of ["2026-12-03 10:00:00.123+00", "2026-12-03T10:00:00Z", "2026-12-03T10:00:00+07:00"]) assert.equal(soIso(s), s);
  for (const s of ["2026-12-03T10:00:00", "'; DROP TABLE x; --", "hôm nay"]) assert.throws(() => soIso(s), /múi giờ/);
});
test("đặt mốc: tạo lược đồ, hàm và search_path, lược đồ riêng đứng trước pg_catalog", async () => {
  const sql = [];
  await datMoc({ query: async (s) => { sql.push(s); } }, "2026-12-03T10:00:00Z");
  assert.match(sql[1], /FUNCTION cg22_moc\.now\(\).*'2026-12-03T10:00:00Z'/);
  assert.match(sql[2], /cg22_moc, pg_catalog, public/);
  await assert.rejects(datMoc({ query: async () => {} }, "x"), /múi giờ/);
});
test("kiểm mốc: kết nối không thấy mốc, hay mốc bằng giờ thật → đỏ", async () => {
  const q = (dung, khac) => async () => ({ rows: [{ dung, khac }] });
  await kiemMoc(q(true, true), "2026-12-03T10:00:00Z");
  await assert.rejects(kiemMoc(q(false, true), "x"), /không thấy mốc/);
  await assert.rejects(kiemMoc(q(true, false), "x"), /không phân biệt/);
});
test("view lấy giờ hay thiếu view → đỏ", async () => {
  const c = (d) => ({ query: async () => ({ rows: [{ d }] }) });
  await kiemView(c("SELECT * FROM x"));
  await assert.rejects(kiemView(c("SELECT now() - y")), /view sale_offers/);
  await assert.rejects(kiemView(c("SELECT CURRENT_DATE")), /view sale_offers/);
  await assert.rejects(kiemView(c(null)), /không có view/);
});
