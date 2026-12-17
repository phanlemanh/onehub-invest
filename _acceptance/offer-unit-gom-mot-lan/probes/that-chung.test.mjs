// that-chung.test.mjs — test thuần của hàm dùng chung (không DB). Chạy: node --test _acceptance/offer-unit-gom-mot-lan/probes/that-chung.test.mjs
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import { GOC, KHUON_BO_SO_MOC, SQL_600, VIEW, boGiaoDich, boSoMoc, duongLech } from "./that-chung.mjs";

test("bo-so-moc-tren-600-that", () => {
  const ra = boSoMoc(SQL_600);
  assert.notEqual(ra, SQL_600);
  assert.doesNotMatch(ra, /moc_chuoi/, "còn moc_chuoi");
  assert.doesNotMatch(ra, /pg_advisory_xact_lock/, "còn khoá advisory");
  assert.match(ra, /INSERT INTO data_flow_snapshot/, "mất câu ghi data_flow_snapshot");
});

test("bo-so-moc-khuon-lech-thi-nem", () => {
  assert.throws(() => boSoMoc(SQL_600.replace("'milestones', (SELECT items FROM moc_chuoi)", "'moc', 1")), /khuôn bỏ số mốc không khớp/);
});

test("bo-so-moc-trung-ba-khuon-do-may-thu", () => {
  const goc = readFileSync(path.join(GOC, "_acceptance/so-so-tren-man-theo-ngay/probes/do-may-thu.mjs"), "utf8");
  for (const [tu] of KHUON_BO_SO_MOC) assert.ok(goc.includes(String(tu)), `do-may-thu.mjs không có khuôn ${tu}`);
});

test("bo-giao-dich-tren-600-that", () => {
  const ra = boGiaoDich(SQL_600);
  assert.notEqual(ra, SQL_600);
  assert.doesNotMatch(ra, /^\s*BEGIN\s*;\s*$/m);
  assert.doesNotMatch(ra, /^\s*COMMIT\s*;\s*$/m);
  assert.throws(() => boGiaoDich(SQL_600.replace(/^COMMIT;$/m, "")), /BEGIN; và một dòng COMMIT;/);
});

test("hai-ban-view-chi-khac-materialized", () => {
  assert.match(VIEW[138], /^gom AS \($/m);
  assert.match(VIEW[160], /^gom AS MATERIALIZED \($/m);
});

test("duong-lech", () => {
  assert.deepEqual(duongLech({ a: 1, b: [1, { c: 2 }] }, { a: 1, b: [1, { c: 3 }] }), ["b[1].c"]);
  assert.deepEqual(duongLech({ a: 1 }, { a: 1 }), []);
  assert.deepEqual(duongLech({ a: 1 }, { a: 1, d: null }), ["d"]);
});
