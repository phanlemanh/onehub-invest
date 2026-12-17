// quet-tien-to-upi.test.mjs — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha): phần thuần của thư viện
// quét tiền tố. Không DB; phần chạm DB do itest migration 172 giữ.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BO_QUA, cauDem } from "./quet-tien-to-upi.mjs";

test("PB37 cauDem trích tên an toàn, một lượt quét mỗi bảng", () => {
  assert.equal(
    cauDem("public", "buildings", "upi"),
    `SELECT count(*) FILTER (WHERE "upi"::text LIKE $1)::bigint AS so0 FROM "public"."buildings"`,
  );
  // Tên có chữ hoa giữ nguyên trong ngoặc kép; ngoặc kép bên trong bị nhân đôi.
  assert.equal(
    cauDem("Lược Đồ", 'Bảng"Lạ', 'Cột "A"'),
    `SELECT count(*) FILTER (WHERE "Cột ""A"""::text LIKE $1)::bigint AS so0 FROM "Lược Đồ"."Bảng""Lạ"`,
  );
  // Nhiều cột → một câu, bí danh so0, so1… theo thứ tự.
  assert.equal(
    cauDem("s", "t", ["a", "B"]),
    `SELECT count(*) FILTER (WHERE "a"::text LIKE $1)::bigint AS so0, `
      + `count(*) FILTER (WHERE "B"::text LIKE $1)::bigint AS so1 FROM "s"."t"`,
  );
  // Tên mang lệnh chèn vẫn nằm trọn trong một định danh.
  const doc = cauDem("public", 'x"; DROP TABLE y; --', "c");
  assert.ok(doc.endsWith(`FROM "public"."x""; DROP TABLE y; --"`), doc);
  // Mẫu chỉ đi qua tham số $1, không nội suy.
  assert.ok(!/\$2/.test(cauDem("s", "t", ["a", "b", "c"])));
});

test("PB37 cauDem từ chối tên rỗng hay không phải chuỗi", () => {
  assert.throws(() => cauDem("", "t", "c"), /tên SQL không hợp lệ/);
  assert.throws(() => cauDem("s", null, "c"), /tên SQL không hợp lệ/);
  assert.throws(() => cauDem("s", "t", "a\0b"), /tên SQL không hợp lệ/);
  assert.throws(() => cauDem("s", "t", []), /ít nhất một cột/);
});

test("PB37 BO_QUA mỗi mục có ly_do, gồm stg_calendar", () => {
  assert.ok(BO_QUA.length > 0);
  for (const m of BO_QUA) {
    assert.equal(typeof m.bang, "string");
    assert.ok(m.bang.length > 0);
    assert.equal(typeof m.ly_do, "string");
    assert.ok(m.ly_do.trim().length > 0, `thiếu ly_do: ${m.bang}`);
  }
  assert.ok(BO_QUA.some((m) => m.bang === "stg_calendar"));
  assert.ok(Object.isFrozen(BO_QUA));
});
