// GT6 doi-gia-cung-can AC-10: bốn trường mới khai đúng tên chuẩn RESO DD 2.1 trong mappings.yaml, không mang cờ trường VN riêng,
// và migration 176 thêm đúng bốn cột ấy. Fixture: mappings.yaml THẬT (round-trip qua bộ đọc YAML), bản đột biến đổi một tên chuẩn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { loadRegister } from "../lib/vocab-core.mjs";

const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
const SO = readFileSync(join(PIPE, "mappings.yaml"), "utf8");
const MIG = readFileSync(join(PIPE, "..", "db/migrations/176_doi_gia_cung_can.sql"), "utf8");

/** [khối, trường, tên DD 2.1, bảng của cột trong 176] */
export const BON_TRUONG = [
  ["canonical", "original_list_price", "OriginalListPrice", "sale_offer_records"],
  ["canonical", "previous_list_price", "PreviousListPrice", "sale_offer_records"],
  ["canonical", "price_change_timestamp", "PriceChangeTimestamp", "sale_offer_records"],
  ["history_transactional", "originating_system_history_key", "OriginatingSystemHistoryKey", "history_transactional"],
];

/** Lỗi khai của bốn trường trên một văn bản sổ (rỗng = đúng). */
export function loiKhai(soText) {
  const doc = YAML.parse(soText);
  const loi = [];
  for (const [khoi, ten, dd] of BON_TRUONG) {
    const f = doc[khoi]?.fields?.[ten];
    if (!f) { loi.push(`${ten}: không có trong ${khoi}.fields`); continue; }
    if (f.dd !== dd) loi.push(`${ten}: dd «${f.dd}» khác tên chuẩn DD 2.1 «${dd}»`);
    if (f.local === true || f.vn_extension || f.rationale) loi.push(`${ten}: khai như trường VN riêng (có local/rationale) — phải là trường chuẩn`);
    if (!f.checked_on) loi.push(`${ten}: thiếu checked_on`);
  }
  if (doc.history_transactional?.dd_resource !== "HistoryTransactional") loi.push("history_transactional: dd_resource phải là HistoryTransactional");
  return loi;
}

test("GT6-AC-10 sổ thật: bốn trường khai đúng tên chuẩn DD 2.1", () => assert.deepEqual(loiKhai(SO), []));
test("GT6-AC-10 bộ đọc sổ vẫn nạp được, ba trường vào CANONICAL_FIELDS", () => {
  const reg = loadRegister(SO);
  for (const [khoi, ten] of BON_TRUONG) if (khoi === "canonical") assert.ok(reg.canonicalFields.includes(ten), `${ten} phải có trong canonicalFields`);
});
for (const [, ten, , bang] of BON_TRUONG) {
  test(`GT6-AC-10 migration 176 thêm cột ${ten} vào ${bang}`, () =>
    assert.match(MIG, new RegExp(`ALTER TABLE ${bang} ADD COLUMN IF NOT EXISTS ${ten}\\b`), `176 thiếu cột ${ten}`));
}
// Chiều đỏ: đổi tên chuẩn của một trường trong bản sao sổ → thước đỏ, thông điệp ghim tên trường.
test("GT6-AC-10 chiều đỏ: đổi tên chuẩn PreviousListPrice → đỏ ghim tên trường", () => {
  const hong = SO.replace("dd: PreviousListPrice", "dd: PriorListPrice");
  assert.notEqual(hong, SO, "đột biến phải đổi được sổ");
  const loi = loiKhai(hong);
  assert.equal(loi.length, 1);
  assert.match(loi[0], /^previous_list_price: dd «PriorListPrice»/);
});
test("GT6-AC-10 chiều đỏ: khai thêm local: true → đỏ ghim tên trường", () => {
  const hong = SO.replace("dd: OriginatingSystemHistoryKey\n", "dd: OriginatingSystemHistoryKey\n      local: true\n");
  assert.match(loiKhai(hong).join("\n"), /originating_system_history_key: khai như trường VN riêng/);
});
