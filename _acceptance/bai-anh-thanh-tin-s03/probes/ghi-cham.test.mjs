// Test thuần cho ghi-cham.mjs (lối A của AC-11). Chạy: node --test _acceptance/bai-anh-thanh-tin-s03/probes/ghi-cham.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { phanTich, apDung } from "./ghi-cham.mjs";

const d = (stt, ghi_chu, bedrooms = "2") => ({ stt, ghi_chu, kind: "sale", price_vnd: "1", bedrooms, area_m2: "50",
  kind_ok: "dung", price_ok: "dung", bedrooms_ok: "dung", area_ok: "dung" });

test("ghi-cham: sai, không có, còn lại đúng cả; pn trống thành khong-co", () => {
  const { dong } = apDung([d("1", "manh-cham"), d("2", "nhap-may"), d("3", "nhap-may", ""), d("4", "nhap-may")],
    phanTich("2: sai giá, không có pn · còn lại đúng cả"));
  assert.equal(dong[0].ghi_chu, "manh-cham");
  assert.deepEqual([dong[1].price_ok, dong[1].bedrooms_ok, dong[1].kind_ok], ["sai", "khong-co", "dung"]);
  assert.equal(dong[2].bedrooms_ok, "khong-co");
  assert.ok(dong.every((r) => r.ghi_chu === "manh-cham"));
});

test("ghi-cham: không «còn lại đúng cả» thì dòng không nêu vẫn nhap-may", () => {
  const { dong } = apDung([d("1", "nhap-may"), d("2", "nhap-may")], phanTich("1: đúng cả"));
  assert.deepEqual(dong.map((r) => r.ghi_chu), ["manh-cham", "nhap-may"]);
});

test("ghi-cham: vế lạ, trường lạ, stt lạ đều ném — không đoán", () => {
  assert.throws(() => phanTich("14 sai giá"), /vế không hiểu/);
  assert.throws(() => phanTich("14: sai tầng"), /trường/);
  assert.throws(() => apDung([d("1", "nhap-may")], phanTich("9: đúng cả")), /stt 9/);
});
