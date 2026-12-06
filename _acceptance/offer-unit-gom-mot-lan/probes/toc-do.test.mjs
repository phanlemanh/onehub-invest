// toc-do.test.mjs — test thuần của ketLuan và loopsGom. Chạy: node --test _acceptance/offer-unit-gom-mot-lan/probes/toc-do.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { ketLuan, loopsGom, trungVi } from "./toc-do.mjs";

const n = (x) => Array(5).fill(x);
// Đúng biên: 14000 = 70% × 20000; chênh 2000 ms; 2000 ≤ 20% × 12000; CTE 138 đúng gấp 5 lần CTE 160.
const BIEN = { du138: n(20000), du160: n(14000), nen160: n(12000), loops160: [1, 1], ms138: [5000, 500], ms160: [1000, 100] };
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
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, ms138: [5000, 499.9] })), ["mỗi CTE với 138 chậm hơn 160 ít nhất 5 lần"]);
  assert.deepEqual(doDieuKien(ketLuan({ ...BIEN, ms138: [5000] })), ["mỗi CTE với 138 chậm hơn 160 ít nhất 5 lần"]);
});

test("thay-so-160-bang-so-138-ca-ba-nhom-do", () => {
  const kq = ketLuan({ ...BIEN, du160: BIEN.du138, nen160: n(12000), loops160: [3698, 3698], ms160: BIEN.ms138 });
  const sai = doDieuKien(kq);
  assert.equal(kq.dat, false);
  assert.ok(sai.includes("600 đủ với 160 ≤ 70% với 138"), "nhóm nhanh phải đỏ");
  assert.ok(sai.some((t) => t.startsWith("600 đủ − 600 nền")), "nhóm chênh phải đỏ");
  assert.ok(sai.includes("gom chạy một lần với 160 (loops=1 ở cả hai câu)"), "nhóm loops phải đỏ");
  assert.ok(sai.includes("mỗi CTE với 138 chậm hơn 160 ít nhất 5 lần"), "nhóm thời gian CTE phải đỏ");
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

test("loops-gom-trong-cte-600", async () => {
  const { loopsGomTrongCte } = await import("./toc-do.mjs");
  const cte = (ten, loops) => ({ "Node Type": "Hash", "Subplan Name": `CTE ${ten}`, Plans: [{ "Node Type": "Subquery Scan", Alias: "g", Plans: [agg(loops)] }] });
  // Aggregate «gom» đứng riêng ngoài hai CTE (loops 1) không được đếm nhầm.
  const plan = [{ Plan: { "Node Type": "Insert", Plans: [{ "Node Type": "Subquery Scan", Alias: "g", Plans: [agg(1)] }, cte("gan_can_link", 3698), cte("truc_link", 7)] } }];
  assert.equal(loopsGomTrongCte(plan, "gan_can_link"), 3698);
  assert.equal(loopsGomTrongCte(plan, "truc_link"), 7);
  assert.throws(() => loopsGomTrongCte(plan, "khong_co"), /không thấy CTE khong_co/);
});

test("cau-chinh-600-cat-dung-cau", async () => {
  const { readFileSync } = await import("node:fs");
  const { cauChinh600 } = await import("./toc-do.mjs");
  const sql = readFileSync(new URL("../../../pipeline/sql/600_data_flow.sql", import.meta.url), "utf8");
  const cau = cauChinh600(sql);
  assert.match(cau, /^WITH\n/);
  assert.match(cau, /JOIN short_by_win ss USING \(time_window\);$/);
  assert.ok(cau.includes("gan_can_link AS MATERIALIZED") && cau.includes("truc_link AS MATERIALIZED"));
  assert.ok(!/\bCOMMIT;|\bBEGIN;|pg_advisory_xact_lock|DELETE FROM data_flow_snapshot/.test(cau));
  assert.throws(() => cauChinh600("SELECT 1;"), /không thấy dòng WITH/);
});
