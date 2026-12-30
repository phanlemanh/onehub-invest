// ghi-phan-doi.test.mjs — PL22 Việc 1: phần thuần của bộ ghi phần đổi (lib/ghi-phan-doi.mjs). Không chạm DB.
import assert from "node:assert/strict";
import { test } from "node:test";

import { locPhatBieu } from "../lib/ghi-phan-doi.mjs";

const d = (post, field, value, method = "parser", rule_id = null) => ({ subject_key: `S03:${post}`, field, method, rule_id, value });

test("PL22-V1 phát biểu trùng hoàn toàn thì không gửi dòng nào", () => {
  const ds = [d("a", "bedrooms", "2"), d("a", "property_type", "apartment", "e1_rule", "loai-hinh-chu"), d("b", "bedrooms", 3)];
  assert.deepEqual(locPhatBieu(ds, ds.map((x) => ({ ...x, value: String(x.value) }))), []);
});

test("PL22-V1 đổi giá trị thì gửi trọn nhóm ấy, nhóm khác đứng yên", () => {
  const giu = d("a", "bedrooms", "2");
  assert.deepEqual(locPhatBieu([giu, d("b", "bedrooms", "3")], [giu, d("b", "bedrooms", "1")]), [d("b", "bedrooms", "3")]);
});

test("PL22-V1 cùng giá trị khác luật thì vẫn gửi (chỉ mục sống tính cả luật)", () => {
  const moi = d("a", "property_type", "apartment", "e1_rule", "loai-hinh-chu");
  assert.deepEqual(locPhatBieu([moi], [{ ...moi, rule_id: "loai-hinh-nhom" }]), [moi]);
});

test("PL22-V1 nhóm có hai giá trị sống mà lượt chỉ còn một thì gửi, để câu rút chạy", () => {
  const moi = d("a", "view", "ho", "e1_rule", "x");
  assert.deepEqual(locPhatBieu([moi], [moi, { ...moi, value: "song" }]), [moi]);
});

test("PL22-V1 dòng của bước gắn toà, gắn căn không kéo nhóm vào diện gửi", () => {
  const moi = d("a", "subzone_node_id", "7", "e1_rule", "the-nhom");
  for (const rule_id of ["ghep-toa-chu", "ghep-can-truc"]) assert.deepEqual(locPhatBieu([moi], [moi, { ...moi, value: "9", rule_id }]), []);
  assert.deepEqual(locPhatBieu([moi], [moi, { ...moi, value: "9", rule_id: "ghep-khac" }]), [moi], "luật khác thì vẫn kéo");
});

test("PL22-V1 chưa có bản sống thì gửi hết", () => {
  const ds = [d("a", "bedrooms", "2"), d("b", "bedrooms", "3")];
  assert.deepEqual(locPhatBieu(ds, []), ds);
});
