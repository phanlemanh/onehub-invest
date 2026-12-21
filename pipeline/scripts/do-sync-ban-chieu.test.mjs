// do-sync-ban-chieu.test.mjs — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo) AC-6: phép ước lượt sync, thuần (không DB).
// Chạy: node --test pipeline/scripts/do-sync-ban-chieu.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { docLuotThat, heSoMay, phaMay, uocTong } from "./do-sync-ban-chieu.mjs";

test("DN8-AC-6/uoc-tong: 1.000.000 dòng, pha máy thu 100 s × 1,25 → 483 s, đạt", () => {
  const r = uocTong({ phaMayThu: { read: 40, so: 10, che: 20, scan: 30 }, soDongTheoBang: { a: 600000, b: 400000 }, heSo: 1.25 });
  assert.equal(Math.round(r.cloudGiay), 215 + 88 + 55, "DN8-AC-6 phần cloud: stage 215 s + tráo 88 s + 55 s");
  assert.equal(Math.round(r.tongGiay), 483, `DN8-AC-6 tổng ước ${r.tongGiay}`);
  assert.equal(r.dat, true);
});

test("DN8-AC-6/he-so-san: máy đo nhanh hơn máy thu (tỉ số 0,9) → hệ số giữ sàn 1,25; chậm hơn (2) → 2", () => {
  assert.equal(heSoMay({ readThatTb: 90, readM5CungBang: 100 }), 1.25);
  assert.equal(heSoMay({ readThatTb: 200, readM5CungBang: 100 }), 2);
  assert.equal(heSoMay({ readThatTb: 90, readM5CungBang: 0 }), 1.25, "DN8-AC-6 lượt A 0 s không được ra vô cực");
});

test("DN8-AC-6/qua-tran: trần 1 s → không đạt (chiều đỏ)", () => {
  const r = uocTong({ phaMayThu: { read: 1 }, soDongTheoBang: { a: 1 }, heSo: 1.25, tran: 1 });
  assert.equal(r.dat, false, "DN8-AC-6 tổng ước > trần mà vẫn đạt");
});

test("DN8-AC-6/luot-that: tệp tám lượt thật đủ tám lượt, pha máy thu và tổng là số", () => {
  const l = docLuotThat();
  assert.equal(l.length, 8);
  for (const x of l) {
    assert.match(x.run_id, /^\d{14}-[0-9a-f]{6}$/);
    assert.ok(phaMay(x) > 0 && x.tong > phaMay(x), `DN8-AC-6 lượt ${x.run_id} số pha lạ`);
  }
});
