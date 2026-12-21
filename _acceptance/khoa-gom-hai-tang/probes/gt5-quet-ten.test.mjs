// Ca thuần cho gt5-quet-ten.mjs — tên giả, không dùng tên nguồn thật (tầng A).
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { quetPayload } from "./gt5-quet-ten.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const { entriesFromRows } = await import(join(ROOT, "pipeline/lib/source-name-entries.mjs"));
const payload = (chu) => [{ ban_chu: [{ id: "T1-a", chu }] }];
const dong = (match_whole) => [{ code: "S99", real_name: "Quyzan Velmor", ids: ["qvx-acc-778"], match_whole }];

test("GT5-E9 quét tên: dòng khai cờ, cấy TÊN ĐỦ thì bị bắt", () =>
  assert.deepEqual(quetPayload(payload("Bán căn 2pn giá tốt Quyzan Velmor liên hệ"), entriesFromRows(dong(true))), ["T1-a"]));
test("GT5-E9 quét tên: dòng khai cờ, cấy riêng từ đầu thì KHÔNG bị bắt", () =>
  assert.deepEqual(quetPayload(payload("Bán căn Quyzan Park 2pn giá tốt"), entriesFromRows(dong(true))), []));
test("GT5-E9 quét tên: đối chứng — dòng không khai cờ thì từ đầu đứng riêng bị bắt", () =>
  assert.deepEqual(quetPayload(payload("Bán căn Quyzan Park 2pn giá tốt"), entriesFromRows(dong(false))), ["T1-a"]));
test("GT5-E9 quét tên: định danh source_ids cũng bị bắt", () =>
  assert.deepEqual(quetPayload(payload("nguồn qvx-acc-778 đăng lại"), entriesFromRows(dong(true))), ["T1-a"]));

// A.3 (vòng 2 chấm-1): bộ dựng mẫu gửi model phải che bằng danh sách của bộ nạp chung, không tự SELECT source_registry.
const { maskSourceNames } = await import(join(ROOT, "pipeline/lib/mask-source-names.mjs"));
test("GT5-A3 che: định danh source_ids bị che khi danh sách từ bộ nạp chung", () =>
  assert.equal(maskSourceNames("nguồn qvx-acc-778 đăng lại", entriesFromRows(dong(true))).includes("qvx-acc-778"), false));
test("GT5-A3 mau-giu-rieng.mjs nạp danh sách che qua napTen, không tự đọc source_registry", () => {
  const src = readFileSync(join(ROOT, "_acceptance/khoa-gom-hai-tang/probes/mau-giu-rieng.mjs"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.equal(/source_registry/.test(src), false);
  assert.match(src, /await napTen\(c\)/);
});
