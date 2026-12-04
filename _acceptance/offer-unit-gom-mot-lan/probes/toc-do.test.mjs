// toc-do.test.mjs — test thuần của ketLuan và loopsGom. Chạy: node --test _acceptance/offer-unit-gom-mot-lan/probes/toc-do.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { ketLuan, loopsGom, trungVi } from "./toc-do.mjs";

const n = (x) => Array(5).fill(x);
// Đúng biên: 14000 = 70% × 20000; chênh 2000 ms; 2000 ≤ 20% × 12000.
const BIEN = { du138: n(20000), du160: n(14000), nen160: n(12000), loops138: [3698, 3698], loops160: [1, 1] };
const doDieuKien = (kq) => kq.dieuKien.filter(([, ok]) => !ok).map(([ten]) => ten);

test("dung-bien-thi-dat", () => {
  const kq = ketLuan(BIEN);
  assert.deepEqual(doDieuKien(kq), []);
  assert.equal(kq.dat, true);
});

test("qua-bien-mot-don-vi-do-dung-dieu-kien", () => {
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, du160: n(14001), nen160: n(12001) })), ["600 đủ với 160 ≤ 70% với 138"]);
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, nen160: n(11999) })), ["600 đủ − 600 nền (160) ≤ 2000 ms"]);
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, du160: n(11000), nen160: n(9000) })), ["600 đủ − 600 nền (160) ≤ 20% của 600 nền"]);
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, loops160: [1, 2] })), ["gom chạy một lần với 160 (loops=1 ở cả hai câu)"]);
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, loops138: [1000, 3698] })), ["gom chạy trên 1000 lần với 138 (ở cả hai câu)"]);
});

test("thay-so-160-bang-so-138-ca-ba-nhom-do", () => {
  const kq = ketLuan({ ...BIEN, du160: BIEN.du138, nen160: n(12000), loops160: BIEN.loops138 });
  const sai = doDieuKien(kq);
  assert.equal(kq.dat, false);
  assert.ok(sai.includes("600 đủ với 160 ≤ 70% với 138"), "nhóm nhanh phải đỏ");
  assert.ok(sai.some((t) => t.startsWith("600 đủ − 600 nền")), "nhóm chênh phải đỏ");
  assert.ok(sai.includes("gom chạy một lần với 160 (loops=1 ở cả hai câu)"), "nhóm loops phải đỏ");
});

test("trung-vi", () => {
  assert.equal(trungVi([5, 1, 3, 2, 4]), 3);
  assert.throws(() => trungVi([]), /rỗng/);
});

const agg = (loops) => ({ "Node Type": "Aggregate", "Actual Loops": loops, Plans: [{ "Node Type": "Seq Scan", "Actual Loops": loops }] });
test("loops-gom-ban-160-cte", () => {
  const plan = [{ Plan: { "Node Type": "Hash Join", Plans: [{ "Node Type": "Aggregate", "Actual Loops": 9 }, { ...agg(1), "Subplan Name": "CTE gom" }] } }];
  assert.equal(loopsGom(plan), 1);
});

test("loops-gom-ban-138-subquery-g", () => {
  const plan = [{ Plan: { "Node Type": "Nested Loop", Plans: [{ "Node Type": "Seq Scan" }, { "Node Type": "Subquery Scan", Alias: "g", "Actual Loops": 3698, Plans: [agg(3698)] }] } }];
  assert.equal(loopsGom(plan), 3698);
});

test("loops-gom-khong-thay-thi-nem", () => {
  assert.throws(() => loopsGom([{ Plan: { "Node Type": "Seq Scan" } }]), /không thấy nút Aggregate dưới CTE gom/);
  assert.throws(() => loopsGom([{ Plan: { "Node Type": "Subquery Scan", Alias: "x", Plans: [agg(5)] } }]), /không thấy/);
});
