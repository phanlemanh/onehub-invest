// GT6 doi-gia-cung-can AC-10: bốn trường mới khai đúng tên chuẩn RESO DD 2.1 trong mappings.yaml, không mang cờ trường VN riêng,
// và migration 176 thêm đúng bốn cột ấy. Fixture: mappings.yaml THẬT (round-trip qua bộ đọc YAML), bản đột biến đổi một tên chuẩn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { loadRegister } from "../lib/vocab-core.mjs";
import { truongDd, loiTruongDd } from "../lib/truong-dd.mjs";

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

// ---- Bộ kiểm chung của sổ (lib/truong-dd.mjs) đọc MỌI khối trường, đối chiếu tên thật của DD 2.1, không đối chiếu bảng viết tay ở trên ----
const TRICH = JSON.parse(readFileSync(join(PIPE, "..", "_acceptance/doi-gia-cung-can/discovery/dd-2.1-trich.json"), "utf8"));
const bonTruongCua = (soText) => truongDd(YAML.parse(soText)).filter((x) => BON_TRUONG.some(([khoi, ten]) => x.khoi === khoi && x.ten === ten));
test("GT6-AC-10 bộ kiểm chung thấy đủ bốn trường, tên có trong bản trích DD 2.1", () => {
  const ds = bonTruongCua(SO);
  assert.equal(ds.length, 4, "phải đọc được cả khối history_transactional");
  assert.deepEqual(loiTruongDd(ds, new Set(TRICH.truong)), []);
});
for (const [, ten, dd] of BON_TRUONG) {
  test(`GT6-AC-10 chiều đỏ bộ kiểm chung: đổi tên chuẩn của ${ten} → đỏ ghim tên`, () => {
    const hong = SO.replace(new RegExp(`dd: ${dd}(?=[\\s,}])`), `dd: ${dd}Sai`);
    assert.notEqual(hong, SO, "đột biến phải đổi được sổ");
    const loi = loiTruongDd(bonTruongCua(hong), new Set(TRICH.truong));
    assert.equal(loi.length, 1); assert.ok(loi[0].startsWith(`${ten} (`), loi[0]);
  });
}
// Tệp gốc DD 2.1 gitignored (giấy phép RESO): chỉ CI được bỏ qua khi vắng; Mac mini và M5 đo thật trên mọi trường của sổ.
const DD_GOC = process.env.DD_JSON ?? join(homedir(), "dev/onehub-invest/research-local/reso/dd-2.1.json");
test("GT6-AC-10 bản trích đúng tệp gốc; mọi trường có dd của sổ có thật trong DD 2.1", { skip: process.env.CI && !existsSync(DD_GOC) ? "CI không có dd-2.1.json gốc" : false }, () => {
  const buf = readFileSync(DD_GOC);
  assert.equal(createHash("sha256").update(buf).digest("hex"), TRICH.sha256, "băm tệp gốc khác bản trích");
  const g = JSON.parse(buf.toString("utf8"));
  const co = new Set([...g.resources, ...g.fields.map((x) => `${x.resourceName}.${x.fieldName}`)]);
  for (const t of TRICH.truong) assert.ok(co.has(t), `bản trích có ${t} mà gốc không có`);
  const ds = truongDd(YAML.parse(SO));
  assert.ok(ds.length >= 60, `đọc được ${ds.length} trường có dd`);
  assert.deepEqual(ds.filter((x) => !loiTruongDd([x], co).every((l) => l.includes("trường VN riêng"))).map((x) => x.ten), []);
});
