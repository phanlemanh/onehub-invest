// HT10 cloud-sync-tang-dan-va-tran AC-3 (E3): che người bán bằng JS cho cùng quyết định NULL với maskedSourceExpr.
// Ca thuần so với bảng kỳ vọng viết tay; ca DB (khi có DATABASE_URL) chạy chính biểu thức SQL trên Postgres với cùng bảng.
// Tên trong từ điển là tên giả.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cheNguoiBan, maskedSourceExpr } from "./che-nguoi-ban.mjs";
import { tokensFromEntries } from "./tier-a-guard.mjs";

const TU_DIEN = [
  { code: "S01", realName: "Abcd Shop", wholeOnly: false }, // từ đầu ≥ 4 → biến thể «abcd» trúng mọi chỗ
  { code: "S02", realName: "Xyz", wholeOnly: false }, // biến thể ngắn → phải đứng riêng một từ
  { code: "S03", realName: "Mường Thanh Giả", wholeOnly: true }, // cụm nhiều từ khai cờ, có dấu
];

// [giá trị, bị che?] — viết tay.
const BANG = [
  ["gọi abcd ngay", true],
  ["ABCDSHOP", true],
  ["xabcdx", true], // biến thể ≥ 4 trúng giữa chữ
  ["xyz", true],
  ["anh xyz bán", true],
  ["(xyz)", true],
  ["xyz123", false], // dính số → không đứng riêng
  ["xyzw", false],
  ["axyz", false],
  ["Xyz-Shop", true], // gạch ngang là ranh giới từ
  ["Mường Thanh Giả", true],
  ["mường-thanh-giả", true],
  ["muong_thanh_gia", true],
  ["Mường  Thanh   Giả", true],
  ["Mường%20Thanh%20Giả", true],
  ["Mường Thanh Giả".normalize("NFD"), true],
  ["MƯỜNG THANH GIẢ", true],
  ["mường abc", false], // khai cờ → không lấy từ đầu
  ["Nguyễn Văn An", false],
  ["0912345678", false],
  ["", false],
];

const soBang = (fn) =>
  BANG.filter(([v, che]) => (fn(v) === null) !== che).map(([v, che]) => `${JSON.stringify(v)}: kỳ vọng ${che ? "che" : "giữ"}`);

test("HT10-AC-3/ca-bien: bản JS khớp bảng kỳ vọng viết tay", () => {
  assert.deepEqual(soBang((v) => cheNguoiBan(v, TU_DIEN)), []);
});

test("HT10-AC-3/ca-bien chiều đỏ: bỏ luật «đứng riêng một từ» cho biến thể ngắn thì bảng đỏ nêu giá trị mẫu", () => {
  const lech = soBang((v) => cheNguoiBan(v, TU_DIEN, { dotBien: "ngan-moi-cho" }));
  assert.ok(lech.some((x) => x.startsWith('"xyz123"')), `đột biến không bị bắt: ${lech.join("; ")}`);
});

test("HT10-AC-3/null-va-rong: NULL giữ NULL; từ điển rỗng thì che hết (đóng chặt)", () => {
  assert.equal(cheNguoiBan(null, TU_DIEN), null);
  assert.equal(cheNguoiBan(undefined, TU_DIEN), null);
  assert.equal(cheNguoiBan("Nguyễn Văn An", []), null);
  assert.equal(maskedSourceExpr("x", []), "NULL::text");
});

test("HT10-AC-3/sql: maskedSourceExpr trên Postgres cho cùng quyết định với bảng (cần DATABASE_URL)", { skip: !process.env.DATABASE_URL && "thiếu DATABASE_URL — ca SQL chạy trên M5 hoặc dưới s4" }, async () => {
  const { default: pg } = await import("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    const expr = maskedSourceExpr("v", tokensFromEntries(TU_DIEN));
    const { rows } = await c.query(`SELECT i, ${expr} IS NULL AS che FROM unnest($1::text[]) WITH ORDINALITY t(v, i) ORDER BY i`, [BANG.map(([v]) => v)]);
    const sql = new Map(rows.map((r) => [Number(r.i) - 1, r.che]));
    assert.deepEqual(soBang((v) => (sql.get(BANG.findIndex(([x]) => x === v)) ? null : v)), []);
    // Đột biến SQL cùng kiểu: thay ranh giới từ bằng position thẳng → bảng đỏ.
    const dot = expr.replace(/position\('( [^']+ )' in ' ' \|\| regexp_replace\(f, '\[\^\[:alnum:\]\]', ' ', 'g'\) \|\| ' '\)/g, (_m, v) => `position('${v.trim()}' in f)`);
    assert.notEqual(dot, expr, "đột biến SQL không áp được");
    const { rows: rd } = await c.query(`SELECT i, ${dot} IS NULL AS che FROM unnest($1::text[]) WITH ORDINALITY t(v, i) ORDER BY i`, [BANG.map(([v]) => v)]);
    const sd = new Map(rd.map((r) => [Number(r.i) - 1, r.che]));
    assert.ok(soBang((v) => (sd.get(BANG.findIndex(([x]) => x === v)) ? null : v)).some((x) => x.startsWith('"xyz123"')));
  } finally {
    await c.end();
  }
});

test("HT10-AC-3/dong: cheCotNguoiBan che đúng ô trúng thành null, giữ từng byte ô khác, đếm theo cột", async () => {
  const { cheCotNguoiBan, selectList } = await import("../sync-cloud.mjs");
  const rows = [
    '{"offer_id":"a1","price":1234567890.120,"seller_name":"anh xyz bán","seller_phone":"0912345678","note":"xyz"}',
    '{"offer_id":"a2","seller_name":"Nguyễn Văn An","seller_phone":null}',
    '{"offer_id":"a3","seller_name":"Mường-Thanh-Giả","seller_phone":"abcd 0912"}',
  ];
  const dem = cheCotNguoiBan(rows, TU_DIEN);
  assert.deepEqual(dem, { name: 2, phone: 1 });
  assert.equal(rows[0], '{"offer_id":"a1","price":1234567890.120,"seller_name":null,"seller_phone":"0912345678","note":"xyz"}');
  assert.equal(rows[1], '{"offer_id":"a2","seller_name":"Nguyễn Văn An","seller_phone":null}');
  assert.equal(rows[2], '{"offer_id":"a3","seller_name":null,"seller_phone":null}');
  // Câu đọc của syncOnce thôi bọc hai cột bằng biểu thức SQL; lối gọi cũ (không cheJs) giữ nguyên.
  assert.doesNotMatch(selectList("sale_offers", ["offer_id", "seller_name"], [], ["Xyz"], { cheJs: true }).sql, /CASE WHEN/);
  assert.match(selectList("sale_offers", ["offer_id", "seller_name"], [], ["Xyz"]).sql, /CASE WHEN/);
});
