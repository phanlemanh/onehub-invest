// lan-dang.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-1, AC-3 (phần không album), AC-10 (docAlbum).
// Ca điểm viết trước + ma trận tích đủ chiều (vòng 2): mỗi ô một test, so lanDang với ganBaiAnh trên cùng bài. Khuôn trường theo dòng loadStgPosts;
// chữ bài, post_id, người, nhóm đều giả — test không đọc DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ganBaiAnh, laChiAnh } from "../lib/gop-anh.mjs";
import { capAnhChu, docAlbum, kemAlbum, lanDang } from "../lib/lan-dang.mjs";
import { albumMetaOf } from "../import-airbnb.mjs";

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

// Vòng 2 (REJECT vòng 1: ma trận chỉ có ca điểm): ma trận E1 là TÍCH đủ các chiều đã hứa, liệt kê trước, một ô một test, một
// assert mỗi ô. Mong đợi của ô tính bằng luật viết lại độc lập ở đây (không gọi ganBaiAnh), rồi so cả lanDang lẫn ganBaiAnh.
// Bài thật của bản chép đi ở E2 (khop-cu.sh: mọi cặp ảnh → chữ trên bản chép DB máy thu); test thuần không chép bài thật vào kho.
const CHIEU = {
  nhom: ["cùng nhóm", "khác nhóm"],
  nguoi: ["cùng người", "khác người"],
  khoang: ["trong 120 giây", "đúng 120 giây"],
  phia: ["ảnh trước chữ", "ảnh sau chữ"],
  hoa: ["không hoà", "hoà hai phía"],
  khoa: ["đủ khoá", "thiếu sender_id", "thiếu conversation_id"],
  chu: ["có bài chữ", "không bài chữ"],
};
const tich = (ds) => ds.reduce((acc, [k, vs]) => acc.flatMap((o) => vs.map((v) => ({ ...o, [k]: v }))), [{}]);
const O_MA_TRAN = tich(Object.entries(CHIEU));

/** Dựng bài của một ô: ảnh P ở 1000 s; chữ chính T1 về phía `phia`, cách `khoang`; hoà thêm T2 phía kia cùng khoảng. */
function baiCuaO(c) {
  const d = c.khoang === "trong 120 giây" ? 60 : 120;
  const P = anh("P", 1000);
  if (c.khoa === "thiếu sender_id") P.sender_id = null;
  if (c.khoa === "thiếu conversation_id") P.conversation_id = null;
  if (c.chu === "không bài chữ") return [P];
  const thuocTinh = { nhom: c.nhom === "cùng nhóm" ? "g1" : "g2", nguoi: c.nguoi === "cùng người" ? "u1" : "u2" };
  const t1 = c.phia === "ảnh trước chữ" ? 1000 + d : 1000 - d;
  const ds = [P, bai("T1", t1, thuocTinh)];
  if (c.hoa === "hoà hai phía") ds.push(bai("T2", 2000 - t1, thuocTinh));
  return ds;
}

/** Luật viết lại độc lập: cùng nhóm, cùng người, đủ khoá hai bên, cách dưới 120 giây; gần nhất; hoà → chữ đứng sau ảnh, rồi post_id nhỏ. */
function mongDoi(posts) {
  const giay = (p) => Date.parse(p.posted_at) / 1000;
  const out = {};
  for (const a of posts.filter((p) => laChiAnh(p.text))) {
    const ung = posts.filter((c) => !laChiAnh(c.text) && a.sender_id && a.conversation_id && c.sender_id === a.sender_id
      && c.conversation_id === a.conversation_id && Math.abs(giay(c) - giay(a)) < 120);
    ung.sort((x, y) => Math.abs(giay(x) - giay(a)) - Math.abs(giay(y) - giay(a)) || (giay(y) > giay(a)) - (giay(x) > giay(a)) || x.post_id.localeCompare(y.post_id));
    if (ung.length) out[a.post_id] = ung[0].post_id;
  }
  return out;
}

// Ghim lời hứa của E1 (REJECT vòng 2, AC-1: phép so số ô với chính CHIEU luôn đúng): danh sách chiều và giá trị viết tay, 192 ô.
const CHIEU_DA_HUA = [
  ["nhom", 2], ["nguoi", 2], ["khoang", 2], ["phia", 2], ["hoa", 2], ["khoa", 3], ["chu", 2],
];
const SO_O_DA_HUA = 192;

test("ma trận E1 đủ tích các chiều: ghim bảy chiều và 192 ô, mỗi ô một tên", () => {
  assert.deepEqual(Object.entries(CHIEU).map(([k, vs]) => [k, vs.length]), CHIEU_DA_HUA, "danh sách chiều hay số giá trị mỗi chiều khác lời hứa E1");
  assert.ok(CHIEU.khoa.includes("thiếu sender_id") && CHIEU.khoa.includes("thiếu conversation_id") && CHIEU.chu.includes("không bài chữ"));
  assert.equal(O_MA_TRAN.length, SO_O_DA_HUA, `ma trận có ${O_MA_TRAN.length} ô, lời hứa E1 là ${SO_O_DA_HUA}`);
  assert.equal(new Set(O_MA_TRAN.map((c) => Object.values(c).join(" × "))).size, SO_O_DA_HUA);
  // Đối chứng: ma trận có cả ô ghép được, ô không ghép, và ô hoà mà chữ sau thắng.
  const ket = O_MA_TRAN.map((c) => mongDoi(baiCuaO(c)).P ?? null);
  assert.ok(ket.includes("T1") && ket.includes("T2") && ket.includes(null));
});

for (const c of O_MA_TRAN) {
  const ten = Object.values(c).join(" × ");
  test(`ô ma trận ${c.hoa === "hoà hai phía" ? "hoà " : ""}${ten}`, () => {
    const posts = baiCuaO(c);
    const chu = posts.filter((p) => !laChiAnh(p.text));
    const goc = Object.fromEntries(ganBaiAnh(chu, posts.filter((p) => laChiAnh(p.text))));
    const lop = Object.fromEntries(capAnhChu(lanDang(posts)));
    assert.deepEqual({ lop, goc }, { lop: mongDoi(posts), goc: mongDoi(posts) }, `ô ${ten}: lanDang hay ganBaiAnh lệch luật`);
  });
}

test("lần đăng: anh_refs theo giờ đăng, so_chu_gan là số lớn nhất, lan_id là bài chữ", () => {
  const kq = lanDang([bai("c1", 0), bai("c2", 100), anh("a2", 40), anh("a1", 20)]);
  // a1 (20 s) chỉ thấy c1 trong cửa sổ; a2 (40 s) thấy c1 (40 s) và c2 (60 s) → so_chu_gan của lần = 2.
  assert.deepEqual([...kq.lan.keys()], ["c1"]);
  assert.deepEqual(kq.lan.get("c1"), { chu_ref: "c1", anh_refs: ["a1", "a2"], album_keys: [], so_chu_gan: 2, cach: "suy-ra" });
});

test("cach: bài chữ là rieng, ảnh ghép là suy-ra, không bài nào là album khi không có album_meta", () => {
  const kq = lanDang([bai("c1", 0), anh("a1", 10), anh("a2", 20), anh("a9", 500)]);
  // E4 (REJECT vòng 3): phép âm ghim post_id, đứng đầu ca để đột biến dừng ở đây — bài nào mang album khi không có album_meta thì thông điệp nêu post_id đó.
  const baiAlbum = [...kq.theoBai].filter(([, v]) => v.cach === "album").map(([id]) => id);
  assert.deepEqual(baiAlbum, [], `bài mang album khi không có album_meta: ${baiAlbum.join(",")}`);
  assert.deepEqual(kq.theoBai.get("c1"), { lan_id: "c1", vai: "chu", cach: "rieng" });
  assert.deepEqual(kq.theoBai.get("a1"), { lan_id: "c1", vai: "anh", cach: "suy-ra" });
  assert.equal(kq.theoBai.has("a9"), false, "ảnh lẻ không có chữ trong cửa sổ không có lần đăng");
  const lanAlbum = [...kq.lan].filter(([, l]) => l.cach === "album").map(([id]) => id);
  assert.deepEqual(lanAlbum, [], `lần đăng mang album khi không có album_meta: ${lanAlbum.join(",")}`);
  // Đối chứng dương trong cùng lệnh đo: cùng tập, hai ảnh có album_meta (qua bộ nạp GT0) thì có ≥ 1 nối album.
  const meta = (thu) => albumMetaOf({ meta: { albumMeta: { group_layout_id: "gl-e4", id_in_group: thu, total_item_in_group: 2 } } });
  const coAlbum = lanDang([bai("c1", 0), { ...anh("a1", 10), album_meta: meta("1") }, { ...anh("a2", 20), album_meta: meta("2") }, anh("a9", 500)]);
  assert.ok([...coAlbum.theoBai.values()].filter((v) => v.cach === "album").length >= 1, "đối chứng: tập có album phải có ≥ 1 nối album");
  assert.equal(coAlbum.theoBai.get("c1").cach, "rieng", "đối chứng: bài chữ vẫn là rieng khi có album");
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
