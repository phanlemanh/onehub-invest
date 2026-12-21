// node --test scripts/ci-db-init-thu-lai.test.mjs
// Phần thử lại của scripts/ci-db-init.mjs khi hai lượt dựng DB trên cùng cụm Postgres đụng nhau ở vai (139, 141).
// Client giả, không cần DB. Chiều đỏ: lỗi khác không được nuốt, hết trần vẫn đỏ.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chayCau, laDungVai, SO_LAN } from "./lib/thu-lai-vai.mjs";

const loi = (message, them = {}) => Object.assign(new Error(message), them);
const CAP_NHAT = () => loi("tuple concurrently updated", { code: "XX000" });
const TRUNG_VAI = () => loi('duplicate key value violates unique constraint "pg_authid_rolname_index"',
  { code: "23505", table: "pg_authid", constraint: "pg_authid_rolname_index" });

/** Client giả: mỗi lần gọi lấy một phần tử của `kich`, lỗi thì ném, hết thì lấy phần tử cuối. */
const gia = (...kich) => {
  const goi = [];
  return { goi, query: async (q) => { goi.push(q); const k = kich[Math.min(goi.length, kich.length) - 1]; if (k instanceof Error) throw k; return k; } };
};
const chay = async (db, them = {}) => {
  const in_ = [], cho = [];
  const kq = await chayCau(db, "ALTER ROLE x", { ten: "139_x.sql", log: (s) => in_.push(s), ngu: async (ms) => { cho.push(ms); }, ...them })
    .then((r) => ({ r }), (e) => ({ e }));
  return { ...kq, in_, cho };
};

test("câu xanh ngay thì chạy một lần, không in gì", async () => {
  const db = gia({ rows: [] });
  const { e, in_ } = await chay(db);
  assert.equal(e, undefined);
  assert.deepEqual([db.goi.length, in_.length], [1, 0]);
});

for (const [ten, tao] of [["tuple concurrently updated", CAP_NHAT], ["trùng khoá pg_authid", TRUNG_VAI]])
  test(`${ten}: thử lại có giãn cách rồi xanh, in số lần`, async () => {
    const db = gia(tao(), tao(), { rows: [1] });
    const { r, in_, cho } = await chay(db);
    assert.deepEqual(r, { rows: [1] });
    assert.equal(db.goi.length, 3);
    assert.equal(in_.length, 2);
    assert.match(in_[1], /139_x\.sql.*thử lại lần 2\/\d+/);
    assert.ok(cho.length === 2 && cho.every((ms) => ms > 0) && cho[1] > cho[0], `giãn cách phải tăng: ${cho}`);
  });

test("đỏ: hết trần thì ném đúng lỗi gốc, gọi đúng trần", async () => {
  const goc = CAP_NHAT(), db = gia(goc);
  const { e, in_ } = await chay(db);
  assert.equal(e, goc);
  assert.equal(db.goi.length, SO_LAN);
  assert.equal(in_.length, SO_LAN - 1);
});

test("đỏ: lỗi khác không thử lại, không nuốt", async () => {
  for (const khac of [
    loi('relation "x" does not exist', { code: "42P01" }),
    loi('duplicate key value violates unique constraint "areas_pkey"', { code: "23505", table: "areas", constraint: "areas_pkey" }),
    loi("tuple concurrently deleted", { code: "XX000" }),
    loi("deadlock detected", { code: "40P01" }),
    loi("cache lookup failed for role 1", { code: "XX000" }),
    // Chữ của lỗi nằm trong lời báo khác thì không tính.
    loi("migration báo: tuple concurrently updated", { code: "P0001" }),
  ]) {
    assert.equal(laDungVai(khac), false, khac.message);
    const db = gia(khac, { rows: [] });
    const { e, in_ } = await chay(db);
    assert.equal(e, khac);
    assert.deepEqual([db.goi.length, in_.length], [1, 0], khac.message);
  }
});

test("đỏ: lần thử sau gặp lỗi khác thì ném lỗi đó, không thử tiếp", async () => {
  const sau = loi("syntax error", { code: "42601" });
  const db = gia(CAP_NHAT(), sau);
  const { e } = await chay(db);
  assert.equal(e, sau);
  assert.equal(db.goi.length, 2);
});

test("câu nằm trong BEGIN của tệp: giao dịch đã hỏng, thử lại vô ích — ném lỗi gốc, không phải 25P02", async () => {
  const goc = CAP_NHAT();
  const db = gia(goc, loi("current transaction is aborted, commands ignored until end of transaction block", { code: "25P02" }));
  const { e } = await chay(db);
  assert.equal(e, goc);
  assert.equal(db.goi.length, 2);
});

test("ci-db-init chạy từng câu migration qua chayCau", () => {
  const ma = readFileSync(new URL("./ci-db-init.mjs", import.meta.url), "utf8");
  assert.match(ma, /await chayCau\(db, q, \{ ten: f \}\)/);
  assert.doesNotMatch(ma, /db\.query\(q\)/);
});
