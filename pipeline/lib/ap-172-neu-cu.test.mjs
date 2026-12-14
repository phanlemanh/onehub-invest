// ap-172-neu-cu.test.mjs — PB37 (data-api-doi-khong-gian-ma-nha): quyết định và rào tên DB của ap172NeuCu, thuần, không DB.
//   node --test pipeline/lib/ap-172-neu-cu.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { kiemTenDbLuot, quyetDinhAp, tep172 } from "./ap-172-neu-cu.mjs";

test("PB37 ap172NeuCu rào tên DB: từ chối DB không phải DB lượt", () => {
  for (const ten of ["oneinvest", "oneinvest_may_thu", "postgres", "oneinvest_dbv_x", "x_oneinvest_suite_y", ""]) {
    assert.throws(() => kiemTenDbLuot(ten), new RegExp(`^Error: PB37 ap172NeuCu: DB ${ten} không phải DB lượt$`), `phải từ chối «${ten}»`);
  }
  assert.throws(() => kiemTenDbLuot(undefined), /không phải DB lượt/, "phải từ chối tên vắng");
});

test("PB37 ap172NeuCu rào tên DB: nhận DB lượt oneinvest_suite_*", () => {
  for (const ten of ["oneinvest_suite_x", "oneinvest_suite_pb37_123_1", "oneinvest_suite_app"]) assert.equal(kiemTenDbLuot(ten), ten);
});

test("PB37 ap172NeuCu tìm đúng một tệp migration đổi không gian tên", () => {
  assert.match(tep172(), /\/db\/migrations\/\d+_doi_khong_gian_upi\.sql$/);
});

test("PB37 ap172NeuCu quyết định: khuôn đã mới thì bỏ qua với mọi tên DB, không xét tên", () => {
  for (const ten of ["oneinvest", "oneinvest_may_thu", "postgres", "oneinvest_suite_x", "", undefined]) {
    assert.equal(quyetDinhAp(ten, false), "bo-qua", `khuôn mới trên «${ten}» phải bỏ qua`);
  }
});

test("PB37 ap172NeuCu quyết định: khuôn cũ thì áp trên DB lượt, từ chối DB khác", () => {
  for (const ten of ["oneinvest_suite_x", "oneinvest_suite_pb37_123_1"]) assert.equal(quyetDinhAp(ten, true), "ap", `«${ten}»`);
  for (const ten of ["oneinvest", "oneinvest_may_thu", "postgres", "oneinvest_dbv_x", "x_oneinvest_suite_y", "", undefined]) {
    assert.equal(quyetDinhAp(ten, true), "tu-choi", `khuôn cũ trên «${ten}» phải từ chối`);
  }
});
