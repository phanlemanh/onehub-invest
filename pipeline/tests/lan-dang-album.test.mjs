// lan-dang-album.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-2, AC-3 (phần album): luật album của lớp lần đăng.
// album_meta của bài giả rút qua bộ nạp thật của GT0 (`albumMetaOf` của import-airbnb.mjs), không viết tay khuôn album_meta.
// Khoá album so với `khoaGom` của GT0 (do-anh-roi-s03.mjs). Chữ bài, post_id, người, nhóm đều giả — test không đọc DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { albumMetaOf } from "../import-airbnb.mjs";
import { khoaGom } from "../do-anh-roi-s03.mjs";
import { ganBaiAnh, laChiAnh } from "../lib/gop-anh.mjs";
import { capAnhChu, demAlbumThang, khoaAlbum, lanDang } from "../lib/lan-dang.mjs";

const T0 = Date.parse("2099-04-04T08:00:00Z");
const gio = (s) => new Date(T0 + s * 1000).toISOString();
function bai(id, s, { nguoi = "u1", nhom = "g1" } = {}) {
  return { post_id: id, sender_id: nguoi, conversation_id: nhom, posted_at: gio(s), text: `Bán căn thử số ${id}, 2PN, giá 3 tỷ` };
}
/** Bài ảnh; `album` là group_layout_id — album_meta đi qua bộ nạp GT0 như một RawItem có meta.albumMeta. */
function anh(id, s, { album = null, thu = "1", tong = 2, nguoi = "u1", nhom = "g1" } = {}) {
  const p = { post_id: id, sender_id: nguoi, conversation_id: nhom, posted_at: gio(s), text: `https://anh.example/${id}.jpg` };
  if (album) p.album_meta = albumMetaOf({ meta: { albumMeta: { group_layout_id: album, id_in_group: thu, total_item_in_group: tong } } });
  return p;
}
const viTri = (kq, id) => kq.lan.get(kq.theoBai.get(id)?.lan_id);

test("khoá album trùng khoaGom của GT0, bài không album_meta không có khoá", () => {
  const a = anh("a1", 0, { album: "gl-1" });
  assert.ok(a.album_meta, "bộ nạp GT0 phải ra album_meta");
  assert.equal(khoaAlbum(a), khoaGom(a));
  assert.equal(khoaAlbum(anh("a2", 0)), null);
});

test("ô album một chữ: mọi ảnh cùng album vào lần đăng của bài chữ, ảnh mang cach album", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10, { album: "gl-1" }), anh("a2", 11, { album: "gl-1", thu: "2" })]);
  const l = kq.lan.get("c1");
  assert.deepEqual([l.chu_ref, l.anh_refs, l.cach, l.album_keys.length], ["c1", ["a1", "a2"], "album", 1]);
  assert.deepEqual([kq.theoBai.get("a1").cach, kq.theoBai.get("a2").cach, kq.theoBai.get("c1").cach], ["album", "album", "rieng"]);
});

test("ô album vắt hai bài chữ: cả album về bài chữ gần nhất với bất kỳ ảnh nào, album thắng được đếm", () => {
  // a1 cách X 30 s, a2 cách Y 20 s → Y gần nhất; luật thời gian riêng lẻ cho a1 về X.
  const posts = [bai("X", 0), anh("a1", 30, { album: "gl-9" }), anh("a2", 180, { album: "gl-9", thu: "2" }), bai("Y", 200)];
  const kq = lanDang(posts);
  assert.deepEqual(viTri(kq, "a1").chu_ref, "Y");
  assert.deepEqual(kq.lan.get("Y").anh_refs, ["a1", "a2"]);
  assert.equal(kq.lan.has("X"), false, "X không còn ảnh nào");
  const chu = posts.filter((p) => !laChiAnh(p.text));
  assert.equal(ganBaiAnh(chu, posts.filter((p) => laChiAnh(p.text))).get("a1"), "X", "đối chứng: luật thời gian cho a1 về X");
  assert.equal(demAlbumThang(posts, kq), 1);
});

test("ô album không chữ: lần đăng không chữ, lan_id là post_id nhỏ nhất của album", () => {
  const kq = lanDang([anh("a7", 0, { album: "gl-2" }), anh("a5", 1, { album: "gl-2", thu: "2" })]);
  const l = kq.lan.get("a5");
  assert.deepEqual([l.chu_ref, l.anh_refs, l.cach], [null, ["a7", "a5"], "album"]);
  assert.equal(kq.theoBai.get("a7").lan_id, "a5");
  assert.equal(capAnhChu(kq).size, 0, "lần không chữ không cho cặp ảnh → chữ");
});

test("ô cùng group_layout_id khác hội thoại: hai album", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10, { album: "gl-3" }), anh("a2", 11, { album: "gl-3", nhom: "g2" })]);
  assert.equal(viTri(kq, "a1").chu_ref, "c1");
  assert.equal(viTri(kq, "a2").chu_ref, null);
  assert.notEqual(kq.theoBai.get("a1").lan_id, kq.theoBai.get("a2").lan_id);
});

test("ô cùng group_layout_id khác người: hai album", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10, { album: "gl-4" }), anh("a2", 11, { album: "gl-4", nguoi: "u2" })]);
  assert.equal(viTri(kq, "a1").chu_ref, "c1");
  assert.equal(viTri(kq, "a2").chu_ref, null);
});

test("ô album xen ảnh lẻ: ảnh lẻ vẫn ghép theo giờ (suy-ra), album mang cach album, cùng một lần đăng", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10, { album: "gl-5" }), anh("a2", 20), anh("a3", 30, { album: "gl-5", thu: "2" })]);
  const l = kq.lan.get("c1");
  assert.deepEqual(l.anh_refs, ["a1", "a2", "a3"]);
  assert.deepEqual(["a1", "a2", "a3"].map((id) => kq.theoBai.get(id).cach), ["album", "suy-ra", "album"]);
  assert.equal(l.cach, "album");
});

test("bài chữ không bao giờ mang cach album; không album thì album thắng = 0", () => {
  const posts = [bai("c1", 0), anh("a1", 10, { album: "gl-6" }), bai("c2", 500), anh("a9", 505)];
  const kq = lanDang(posts);
  for (const [id, v] of kq.theoBai) if (v.vai === "chu") assert.equal(v.cach, "rieng", id);
  assert.equal(kq.lan.get("c2").cach, "suy-ra");
  assert.equal(demAlbumThang(posts, kq), 0);
});
