// ghep-mau.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-6: màn gắn nhãn lấy cụm từ lớp lần đăng, cột ghep mang cach,
// so_anh_album, luat "lan-dang@1" và luc. Bài giả (chữ, post_id, người, nhóm), không đọc DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ghepChoMau } from "../lib/ghep-mau.mjs";
import { lanDang } from "../lib/lan-dang.mjs";

const U = (s) => `https://anh.example/${s}.jpg`;
const t = (s) => new Date(Date.UTC(2099, 3, 4, 3, 0, s)).toISOString();
const bai = (post_id, text, s, sender_id = "n1") => ({ post_id, text, posted_at: t(s), sender_id, conversation_id: "g1" });
const POSTS = [
  bai("T1", "Cho thuê 2PN", 0), bai("A1", U("a1"), 5), bai("A2", U("a2"), 6),
  bai("T2", "Bán 1PN", 1000, "n2"), bai("A3", U("a3"), 1001, "n2"), bai("T3", "Bán 3PN", 1010, "n2"),
  bai("A4", U("a4"), 2000, "n3"),
  bai("T5", "Cho thuê studio", 4000, "n5"),
];
const ITEMS = [["1", "A1"], ["2", "A3"], ["3", "A4"], ["4", "T1"], ["5", "T5"], ["6", "A2"]].map(([item_id, ref_id]) => ({ item_id, ref_id }));
const LUC = "2099-04-04T05:00:00.000Z";

test("GT2 AC-6: cụm mỗi thẻ bằng cụm của lớp lần đăng", () => {
  const g = ghepChoMau(ITEMS, POSTS, { luc: LUC });
  const { lan, theoBai } = lanDang(POSTS);
  for (const it of ITEMS) {
    const v = g.get(it.item_id);
    if (!v?.chu_ref) continue;
    const l = lan.get(theoBai.get(it.ref_id).lan_id);
    assert.equal(v.chu_ref, l.chu_ref, `thẻ ${it.item_id}: chu_ref khác lớp`);
    assert.deepEqual(v.anh_refs, l.anh_refs, `thẻ ${it.item_id}: anh_refs khác lớp`);
    assert.equal(v.so_chu_gan, l.so_chu_gan, `thẻ ${it.item_id}: so_chu_gan khác lớp`);
  }
  assert.deepEqual([g.get("1").chu_ref, g.get("1").anh_refs], ["T1", ["A1", "A2"]]);
  assert.equal(g.get("2").so_chu_gan, 2, "A3 có hai bài chữ trong cửa sổ");
});

test("GT2 AC-6: thẻ có lần đăng mang cach suy-ra, so_anh_album 0, luat lan-dang@1 và luc đúng tham số", () => {
  const g = ghepChoMau(ITEMS, POSTS, { luc: LUC });
  for (const k of ["1", "2", "4", "6"]) {
    assert.equal(g.get(k).cach, "suy-ra", `thẻ ${k}`);
    assert.equal(g.get(k).so_anh_album, 0, `thẻ ${k}`);
    assert.equal(g.get(k).luat, "lan-dang@1", `thẻ ${k}`);
    assert.equal(g.get(k).luc, LUC, `thẻ ${k}`);
  }
  assert.equal(g.get("6").trung_voi, "A1", "thẻ cùng cụm sau thẻ đại diện trỏ về thẻ đầu");
});

test("GT2 AC-6: ảnh lẻ không lần đăng có chu_ref null và cach null; bài chữ không cụm vẫn là null", () => {
  const g = ghepChoMau(ITEMS, POSTS, { luc: LUC });
  assert.deepEqual(g.get("3"), { chu_ref: null, anh_refs: ["A4"], so_chu_gan: 0, trung_voi: null, cach: null, so_anh_album: 0, luat: "lan-dang@1", luc: LUC });
  assert.equal(g.get("5"), null);
});

test("GT2 AC-6: không truyền luc thì luc là null", () => {
  assert.equal(ghepChoMau(ITEMS, POSTS).get("1").luc, null);
});
