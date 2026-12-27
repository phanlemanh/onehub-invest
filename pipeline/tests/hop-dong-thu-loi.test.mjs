// hop-dong-thu-loi.test.mjs — BT4 AC-5: phần lõi của test phía nạp, thuần, không DB. Chứng minh phép so biết đỏ và gọi đúng cặp.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { BO_NAP, cauDoc, cheDoDb, cheTen, docVang, soatPhu, soatVang, soBang } from "../lib/hop-dong-thu/nap.mjs";

const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
const VANG = () => ({
  khoa: "S06", phienBan: 1,
  bang: [{ ban: "tin", ten: "stg_chotot_ads", soDong: 1, theo: "list_id", dong: { 900001: { price: 900002000, size_m2: 900.5, "seller.phone": null, "payload.a.b": "mau-1" } } }],
  mangNghia: ["stg_chotot_ads.price"],
});
const DONG = () => [{ khoa_dong: "900001", o0: "900002000", o1: "900.50", o2: null, o3: "mau-1" }];

test("BT4-AC-5 câu đọc: tên cột trong nháy, đường JSON và giá trị lọc đi bằng tham số", () => {
  const b = VANG().bang[0];
  const { sql, thamSo, cot } = cauDoc(b, "vn__x__1");
  assert.deepEqual(cot, ["price", "size_m2", "seller.phone", "payload.a.b"]);
  assert.deepEqual(thamSo, [["vn__x__1"], ["phone"], ["a", "b"]]);
  assert.match(sql, /WHERE "snapshot_id"::text = ANY \(\$1::text\[\]\)$/);
  assert.match(sql, /"payload"::jsonb #>> \$3::text\[\] AS o3/);
  const loc = cauDoc({ ...b, loc: { cot: "list_id", giaTri: [900001] } }, "bo");
  assert.deepEqual(loc.thamSo[0], ["900001"]);
  assert.match(loc.sql, /WHERE "list_id"::text/);
});

test("BT4-AC-5 so bảng: đúng thì im; sai ô, sai đơn vị, thừa dòng, thiếu dòng, null thành chữ đều đỏ và gọi S06@1", () => {
  const v = VANG();
  const { cot } = cauDoc(v.bang[0], "x");
  const so = (rows) => soBang(v, v.bang[0], cot, rows);
  assert.deepEqual(so(DONG()), [], "900.50 và 900.5 là một số");
  const sua = (o) => [{ ...DONG()[0], ...o }];
  for (const [ten, rows, mau] of [
    ["đổi đơn vị", sua({ o0: "900002000000" }), /^S06@1 stg_chotot_ads\[900001\]\.price: "900002000000", cần 900002000$/],
    ["đọc sai trường thành rỗng", sua({ o1: null }), /^S06@1 .*size_m2: null, cần 900\.5$/],
    ["null thành chữ", sua({ o2: "mau-9" }), /^S06@1 .*seller\.phone: "mau-9", cần null$/],
    ["chữ khác", sua({ o3: "mau-2" }), /^S06@1 .*payload\.a\.b: "mau-2", cần "mau-1"$/],
    ["thừa dòng", [...DONG(), { ...DONG()[0], khoa_dong: "900002" }], /^S06@1 stg_chotot_ads: 2 dòng, cần 1$/],
  ]) {
    const l = so(rows);
    assert.equal(l.length, 1, ten);
    assert.match(l[0], mau, ten);
  }
  assert.equal(so([]).length, 2, "thiếu dòng: lệch số dòng và không thấy khoá");
});

test("BT4-AC-5 số rỗng không được coi là 0", () => {
  const v = VANG();
  v.bang[0].dong = { 900001: { price: 0 } };
  assert.equal(soBang(v, v.bang[0], ["price"], [{ khoa_dong: "900001", o0: null }]).length, 1);
});

test("BT4-AC-5 khuôn tệp vàng: thiếu ô mang nghĩa, ít hơn ba ô, khai mã làm ô mang nghĩa, tên cột lạ đều đỏ", () => {
  assert.deepEqual(soatVang(VANG()), []);
  const doi = (f) => { const v = VANG(); f(v); return soatVang(v).join("\n"); };
  assert.match(doi((v) => { v.mangNghia = []; }), /S06@1: không ô nào mang nghĩa và không ghi lý do/);
  assert.equal(doi((v) => { v.mangNghia = []; v.khongMangNghiaVi = "lý do giả"; }), "");
  assert.match(doi((v) => { v.bang[0].dong = { 900001: { price: 1 } }; }), /ghim 1 ô, cần ít nhất 3/);
  assert.match(doi((v) => { v.mangNghia = ["stg_chotot_ads.seller.phone"]; }), /chưa ghim giá trị nào khác null/);
  assert.match(doi((v) => { v.bang[0].dong[900001].list_id = 900001; v.mangNghia = ["stg_chotot_ads.list_id"]; }), /không phải ô mang nghĩa/);
  assert.match(doi((v) => { v.bang[0].dong[900001]['x"; DROP'] = 1; }), /sai khuôn/);
  assert.match(doi((v) => { v.khoa = "S99"; }), /chưa có bộ nạp/);
});

test("BT4-AC-5 phủ hai chiều: mẫu không có vàng, vàng không có mẫu, bản thu không ai đọc lại đều đỏ", () => {
  const mau = [{ khoa: "S06", phienBan: 1, ten: "tin" }];
  assert.deepEqual(soatPhu(mau, [VANG()]), []);
  assert.match(soatPhu([...mau, { khoa: "S10", phienBan: 99, ten: "a" }], [VANG()])[0], /^S10@99: có mẫu mà chưa có giá trị vàng/);
  assert.match(soatPhu([], [VANG()])[0], /^S06@1: có giá trị vàng mà không có mẫu/);
  const hai = [...mau, { khoa: "S06", phienBan: 1, ten: "anh" }];
  assert.match(soatPhu(hai, [VANG()])[0], /bản thu «anh» không bảng nào đọc lại/);
  assert.deepEqual(soatPhu(hai, [{ ...VANG(), khongNap: { anh: "lý do giả" } }]), []);
});

test("BT4-AC-5 trên CI thiếu DB thì đỏ, ở máy thì bỏ qua có tên", () => {
  assert.match(cheDoDb({ CI: "true" }).loi, /không được bỏ qua trên CI/);
  assert.match(cheDoDb({}).boQua, /thiếu DATABASE_URL/);
  assert.equal(cheDoDb({ CI: "true", HOP_DONG_DATABASE_URL: "u" }).url, "u");
});

test("BT4-AC-5 che tên nguồn: tên dài thay trước, không sót đuôi", () => {
  assert.equal(cheTen("a: ten-gia-x, ten-gia", { S91: ["ten-gia"], S92: ["ten-gia-x"] }), "a: S92, S91");
});

test("BT4-AC-5 bộ nạp khai trong BO_NAP có thật, mọi tệp vàng trong kho đúng khuôn", () => {
  for (const [k, f] of Object.entries(BO_NAP)) assert.ok(existsSync(join(PIPE, f)), `${k}: vắng ${f}`);
  const ds = docVang();
  assert.ok(ds.length > 0, "chưa có tệp vàng nào");
  assert.deepEqual(ds.flatMap(soatVang), []);
});
