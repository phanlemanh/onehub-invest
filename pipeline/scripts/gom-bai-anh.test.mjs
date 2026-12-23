// GT17 bat-doi-gia-cung-can, AC-10: bài S03 chỉ có ảnh, đăng lại cùng bộ ảnh, là một tin khi gom hai tầng. Đi đúng đường thật: nhãn đọc → xetBaiAnh → gomHaiTang.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gomHaiTang } from "../lib/gom-tin-hai-tang.mjs";
import { xetBaiAnh } from "../lib/bai-anh-thanh-tin.mjs";
import { dungTuDien } from "../lib/gom-tin-phan-khu.mjs";
import { gatSo } from "../transform-zalo.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

const LIB = new URL("../lib/gom-tin-hai-tang.mjs", import.meta.url);
const TD = dungTuDien([]);
const O = { kind: { v: "rent_lt" }, price_min_vnd: { v: 12_000_000, trich: "" }, price_max_vnd: { v: null }, bedrooms: { v: 2 }, area_m2: { v: null }, multi_unit: { v: "no" }, seller_phone: { v: null }, building: { v: null } };
const nhan = (label_id, post_id) => ({ label_id, post_id, listing_intent: "offer", json_ok: true, o: O, model: "m", prompt_version: "p" });
const bai = (post_id, ngay, sender_id = "u1", text = "") => ({ post_id, sender_id, text, posted_at: new Date(Date.UTC(2026, 10, ngay, 8)).toISOString() });

/** Bài ảnh qua bộ đọc GT9; bài nào không tới bước gom thì ném, để ô không xanh vì rỗng. */
function docAnh(posts, nhans, tep) {
  const r = xetBaiAnh({ posts, parsed: [], nhan: nhans, tep: new Map(Object.entries(tep)), fromDate: null });
  if (r.parsed.length !== posts.length) throw new Error(`chỉ ${r.parsed.length}/${posts.length} bài tới bước gom: ${JSON.stringify(r.dem)}`);
  return r.parsed;
}
const cum = (ds, gom = gomHaiTang) => gom(ds, { tuDien: TD, gatSo }).map((t) => t.items.map((i) => i.post.post_id).sort().join("+")).sort();

// Ba lần đăng cùng tệp ảnh x; bài hai có nhãn đọc riêng, cùng nội dung.
const lap = () => docAnh([bai("a1", 1), bai("a2", 3), bai("a3", 20)], [nhan(7, "a1"), nhan(9, "a2")], { a1: ["x"], a2: ["x"], a3: ["x"] });
const khac = () => docAnh([bai("b1", 1), bai("b2", 1)], [nhan(7, "b1"), nhan(8, "b2")], { b1: ["x"], b2: ["y"] });
const oLap = (gom) => { const c = cum(lap(), gom); assert.deepEqual(c, ["a1+a2+a3"], `ba bài cùng bộ ảnh: mong 1 tin, thấy ${c.length}`); };
const oKhac = (gom) => { const c = cum(khac(), gom); assert.deepEqual(c, ["b1", "b2"], `hai bộ ảnh khác nhau: mong 2 tin, thấy ${c.length}`); };

test("AC-10: ba bài cùng bộ ảnh là một tin, kể cả cách nhau quá cửa sổ 7 ngày", () => oLap());
test("AC-10: hai bộ ảnh khác nhau, mọi trường giống nhau, là hai tin", () => oKhac());
test("AC-10: người khác đăng lại cùng bộ ảnh thì vào tin của người đăng sớm nhất", () => {
  assert.deepEqual(cum(docAnh([bai("c1", 1, "u1"), bai("c2", 2, "u2")], [nhan(7, "c1")], { c1: ["x"], c2: ["x"] })), ["c1+c2"]);
});
test("AC-10: bộ ảnh trùng một phần hay lồng nhau là hai tin", () => {
  const cap = (x, y) => cum(docAnh([bai("e1", 1), bai("e2", 1)], [nhan(7, "e1")], { e1: x, e2: y }));
  assert.deepEqual(cap(["x", "y"], ["y", "z"]), ["e1", "e2"], "trùng một phần");
  assert.deepEqual(cap(["x", "y"], ["x"]), ["e1", "e2"], "lồng nhau");
  assert.deepEqual(cap(["x", "y"], ["y", "x"]), ["e1+e2"], "cùng tập, khác thứ tự");
});
test("AC-10: cùng bộ ảnh mà hai nhãn đọc khác nội dung là hai tin", () => {
  const lech = { ...nhan(8, "g2"), o: { ...O, price_min_vnd: { v: 15_000_000, trich: "" } } };
  assert.deepEqual(cum(docAnh([bai("g1", 1), bai("g2", 1)], [nhan(7, "g1"), lech], { g1: ["x"], g2: ["x"] })), ["g1", "g2"]);
});
test("AC-10: bài có nhãn mà không có băm tệp thì đứng riêng", () => {
  assert.deepEqual(cum(docAnh([bai("f1", 1), bai("f2", 1)], [nhan(7, "f1"), nhan(8, "f2")], {})), ["f1", "f2"]);
});
test("AC-10: bài ảnh không nhập vào tin có chữ cùng người, cùng trường", () => {
  const chu = { ...lap()[0], boAnh: undefined, nguonBai: undefined, post: bai("d1", 1, "u1", "cho thuê căn hai phòng ngủ giá mười hai triệu") };
  assert.deepEqual(cum([chu, ...lap()]), ["a1+a2+a3", "d1"]);
});
test("AC-10: hai bài chữ rỗng không có nhãn đọc là hai tin", () => {
  const [a, b] = khac().map((x) => ({ ...x, boAnh: undefined }));
  assert.deepEqual(cum([a, b]), ["b1", "b2"]);
});
test("AC-10 chiều đỏ: bỏ khoá theo nhãn thì ô cùng bộ ảnh đỏ", async () => {
  const m = await banSaoMoDun(LIB, "!chu.trim() && it.boAnh ?", "false ?");
  assert.throws(() => oLap(m.gomHaiTang), /mong 1 tin, thấy 3/);
});
test("AC-10 chiều đỏ: bỏ hẳn dấu bộ ảnh (lỗi GT5 vòng 3) thì mọi bài ảnh của một người dồn thành một tin", async () => {
  const m = await banSaoMoDun(LIB, "`${nguoi}|anh:${it.boAnh}` : k1", "`${nguoi}|` : k1");
  assert.throws(() => oKhac(m.gomHaiTang), /mong 2 tin, thấy 1/);
});
test("AC-10 chiều đỏ: khoá theo trường thay cho nhãn thì ô khác bộ ảnh đỏ", async () => {
  const m = await banSaoMoDun(LIB, "`${nguoi}|anh:${it.boAnh}`", "`${nguoi}|anh:${it.kind}|${it.priceVnd}|${it.bedrooms}`");
  assert.throws(() => oKhac(m.gomHaiTang), /mong 2 tin, thấy 1/);
});
