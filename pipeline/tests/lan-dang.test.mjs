// lan-dang.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-1, AC-3 (phần không album), AC-10 (docAlbum).
// Ma trận viết trước: mỗi ô một test, mỗi ô so lanDang với ganBaiAnh trên cùng bài. Khuôn trường theo dòng loadStgPosts;
// chữ bài, post_id, người, nhóm đều giả — test không đọc DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ganBaiAnh, laChiAnh } from "../lib/gop-anh.mjs";
import { capAnhChu, docAlbum, kemAlbum, lanDang } from "../lib/lan-dang.mjs";

const T0 = Date.parse("2099-04-04T08:00:00Z");
let soBai = 0;
/** Một dòng stg giả: `giay` tính từ T0; chữ trống nghĩa là bài chỉ-ảnh (chữ chỉ là URL ảnh). */
function bai(id, giay, { chu = true, nguoi = "u1", nhom = "g1" } = {}) {
  soBai += 1;
  return {
    post_id: id, snapshot_id: "hanoi__zalo-agent__2099-04-04T000000", agent_id: "a-thu", group_name: "nhóm thử",
    author_hash: `h${soBai}`, sender_name: "người thử", sender_id: nguoi, conversation_id: nhom,
    posted_at: new Date(T0 + giay * 1000).toISOString(),
    text: chu ? `Bán căn thử số ${id}, 2PN, giá 3 tỷ` : `https://anh.example/${id}.jpg`,
  };
}
const anh = (id, giay, o = {}) => bai(id, giay, { ...o, chu: false });

/** Ô của ma trận: lanDang phải ra đúng cặp ảnh → chữ như ganBaiAnh, và đúng cặp mong đợi. */
function o(ten, posts, mong) {
  test(`ô ${ten}`, () => {
    const chu = posts.filter((p) => !laChiAnh(p.text));
    const anhs = posts.filter((p) => laChiAnh(p.text));
    const cu = Object.fromEntries(ganBaiAnh(chu, anhs));
    const moi = Object.fromEntries(capAnhChu(lanDang(posts)));
    assert.deepEqual(moi, cu, `ô ${ten}: lanDang lệch ganBaiAnh`);
    assert.deepEqual(moi, mong, `ô ${ten}: cặp ảnh → chữ không như mong đợi`);
  });
}

o("cùng nhóm cùng người trong 119 giây", [bai("c1", 0), anh("a1", 119)], { a1: "c1" });
o("khác nhóm", [bai("c1", 0), anh("a1", 10, { nhom: "g2" })], {});
o("khác người", [bai("c1", 0), anh("a1", 10, { nguoi: "u2" })], {});
o("đúng 120 giây là ngoài cửa sổ", [bai("c1", 0), anh("a1", 120)], {});
o("ảnh trước chữ", [anh("a1", 0), bai("c1", 30)], { a1: "c1" });
o("ảnh sau chữ", [bai("c1", 0), anh("a1", 30)], { a1: "c1" });
o("hoà hai phía: chữ đứng sau ảnh thắng", [bai("c1", 0), anh("a1", 30), bai("c2", 60)], { a1: "c2" });
o("hoà cùng phía: post_id nhỏ hơn thắng", [anh("a1", 0), bai("c2", 30), bai("c1", 30)], { a1: "c1" });
o("thiếu sender_id", [bai("c1", 0), { ...anh("a1", 10), sender_id: null }], {});
o("thiếu conversation_id", [{ ...bai("c1", 0), conversation_id: null }, anh("a1", 10)], {});
o("ảnh không có chữ nào", [anh("a1", 0), anh("a2", 5)], {});
o("hai ảnh một chữ", [bai("c1", 0), anh("a2", 40), anh("a1", 20)], { a1: "c1", a2: "c1" });

test("lần đăng: anh_refs theo giờ đăng, so_chu_gan là số lớn nhất, lan_id là bài chữ", () => {
  const kq = lanDang([bai("c1", 0), bai("c2", 100), anh("a2", 40), anh("a1", 20)]);
  // a1 (20 s) chỉ thấy c1 trong cửa sổ; a2 (40 s) thấy c1 (40 s) và c2 (60 s) → so_chu_gan của lần = 2.
  assert.deepEqual([...kq.lan.keys()], ["c1"]);
  assert.deepEqual(kq.lan.get("c1"), { chu_ref: "c1", anh_refs: ["a1", "a2"], album_keys: [], so_chu_gan: 2, cach: "suy-ra" });
});

test("cach: bài chữ là rieng, ảnh ghép là suy-ra, không bài nào là album khi không có album_meta", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10), anh("a2", 20), anh("a9", 500)]);
  assert.deepEqual(kq.theoBai.get("c1"), { lan_id: "c1", vai: "chu", cach: "rieng" });
  assert.deepEqual(kq.theoBai.get("a1"), { lan_id: "c1", vai: "anh", cach: "suy-ra" });
  assert.equal(kq.theoBai.has("a9"), false, "ảnh lẻ không có chữ trong cửa sổ không có lần đăng");
  const cach = [...kq.theoBai.values()].map((v) => v.cach).concat([...kq.lan.values()].map((l) => l.cach));
  assert.equal(cach.filter((c) => c === "album").length, 0);
});

test("bài chữ không có ảnh nào không sinh lần đăng", () => {
  const kq = lanDang([bai("c1", 0), bai("c2", 10)]);
  assert.equal(kq.lan.size, 0);
  assert.equal(kq.theoBai.size, 0);
});

test("cuaSoGiay truyền xuống luật ghép", () => {
  const posts = [bai("c1", 0), anh("a1", 90)];
  assert.deepEqual(Object.fromEntries(capAnhChu(lanDang(posts, { cuaSoGiay: 60 }))), {});
  assert.deepEqual(Object.fromEntries(capAnhChu(lanDang(posts))), { a1: "c1" });
});

/** Client giả: ghi lại câu đã gọi, trả dòng theo câu. */
function clientGia({ coCot, dong = [] }) {
  const cau = [];
  return {
    cau,
    async query(sql) {
      cau.push(sql);
      if (/information_schema\.columns/.test(sql)) return { rows: coCot ? [{ "?column?": 1 }] : [], rowCount: coCot ? 1 : 0 };
      return { rows: dong, rowCount: dong.length };
    },
  };
}

test("docAlbum: DB chưa có cột album_meta → Map rỗng, không gọi câu đọc cột", async () => {
  const c = clientGia({ coCot: false });
  const m = await docAlbum(c);
  assert.equal(m.size, 0);
  assert.equal(c.cau.length, 1, "chỉ được hỏi information_schema");
});

test("docAlbum: có cột mà không dòng nào có giá trị → Map rỗng", async () => {
  const m = await docAlbum(clientGia({ coCot: true, dong: [] }));
  assert.equal(m.size, 0);
});

test("docAlbum: có cột có giá trị → Map theo post_id (đối chứng dương)", async () => {
  const meta = { group_layout_id: "gl-1", id_in_group: "1" };
  const c = clientGia({ coCot: true, dong: [{ post_id: "a1", album_meta: meta }] });
  const m = await docAlbum(c);
  assert.deepEqual([...m.entries()], [["a1", meta]]);
  assert.match(c.cau[1], /album_meta IS NOT NULL/);
});

test("kemAlbum: gắn album_meta theo post_id, bài không có giữ nguyên", () => {
  const meta = { group_layout_id: "gl-1", id_in_group: "1" };
  const posts = [bai("c1", 0), anh("a1", 10)];
  const ra = kemAlbum(posts, new Map([["a1", meta]]));
  assert.deepEqual(ra[1].album_meta, meta);
  assert.equal("album_meta" in ra[0], false);
  assert.equal(ra[0], posts[0], "bài không có album giữ nguyên đối tượng");
});
