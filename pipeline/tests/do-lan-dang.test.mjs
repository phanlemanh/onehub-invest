// do-lan-dang.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-8, AC-9: các luật so của lệnh đo, phần thuần. Bài giả.
import { test } from "node:test";
import assert from "node:assert/strict";
import { demBaiAnh, inBaoCao, nhomNhan, soLechDocAnh, soLechGanNhan, soLechTransform, wilson } from "../do-lan-dang.mjs";
import { lanDang } from "../lib/lan-dang.mjs";

const U = (s) => `https://anh.example/${s}.jpg`;
const t = (s) => new Date(Date.UTC(2099, 3, 4, 3, 0, s)).toISOString();
const bai = (post_id, text, s, sender_id = "n1") => ({ post_id, text, posted_at: t(s), sender_id, conversation_id: "g1" });
// T1 + A1, A2 (ghép); T2, T3 cùng người n2 quanh A3 (mơ hồ); A4 lẻ.
const POSTS = [
  bai("T1", "Cho thuê 2PN", 0), bai("A1", U("a1"), 5), bai("A2", U("a2"), 6),
  bai("T2", "Bán 1PN", 1000, "n2"), bai("A3", U("a3"), 1001, "n2"), bai("T3", "Bán 3PN", 1010, "n2"),
  bai("A4", U("a4"), 2000, "n3"),
];
const KQ = lanDang(POSTS);
// Tệp ảnh của bài theo post_id (đủ cho khoaTrungMedia: local_file).
const tep = (id, f = `${id}.jpg`) => ({ post_id: id, local_file: `snap/media/${f}` });

test("transform: khớp khi bảng media có đúng ảnh ghép của lớp", () => {
  const tin = [{ offer_id: "o1", post_ids: ["T1"] }];
  const media = [{ offer_id: "o1", post_id: "T1" }, { offer_id: "o1", post_id: "A1" }, { offer_id: "o1", post_id: "A2" }];
  const anhBai = new Map([["T1", [tep("T1")]], ["A1", [tep("A1")]], ["A2", [tep("A2")]]]);
  assert.deepEqual(soLechTransform(tin, media, anhBai, KQ), { so: 1, thua: 0, thieu: 0, dau: null });
});

test("transform: thừa khi bảng media có ảnh lớp không gán cho tin; thiếu khi thiếu ảnh lớp gán", () => {
  const tin = [{ offer_id: "o1", post_ids: ["T1"] }];
  const anhBai = new Map([["T1", [tep("T1")]], ["A1", [tep("A1")]], ["A2", [tep("A2")]], ["A4", [tep("A4")]]]);
  const thua = soLechTransform(tin, [{ offer_id: "o1", post_id: "A1" }, { offer_id: "o1", post_id: "A2" }, { offer_id: "o1", post_id: "A4" }], anhBai, KQ);
  assert.deepEqual([thua.thua, thua.thieu, thua.dau], [1, 0, "A4"]);
  const thieu = soLechTransform(tin, [{ offer_id: "o1", post_id: "A1" }], anhBai, KQ);
  assert.deepEqual([thieu.thua, thieu.thieu, thieu.dau], [0, 1, "A2"]);
});

test("transform: ảnh ghép mà mọi tệp trùng ảnh riêng của tin không tính thiếu (noiSau đã bỏ)", () => {
  const tin = [{ offer_id: "o1", post_ids: ["T1"] }];
  const anhBai = new Map([["T1", [tep("T1", "chung.jpg")]], ["A1", [tep("A1", "chung.jpg")]], ["A2", [tep("A2")]]]);
  const kq = soLechTransform(tin, [{ offer_id: "o1", post_id: "A2" }], anhBai, KQ);
  assert.deepEqual([kq.thua, kq.thieu], [0, 0]);
});

test("transform: ảnh ghép không có tệp nào không tính thiếu", () => {
  const tin = [{ offer_id: "o1", post_ids: ["T1"] }];
  const kq = soLechTransform(tin, [{ offer_id: "o1", post_id: "A1" }], new Map([["A1", [tep("A1")]]]), KQ);
  assert.equal(kq.thieu, 0);
});

test("đọc ảnh: tập bài chỉ-ảnh đã gán của chonTapDoc phải bằng tập ảnh có bài chữ của lớp", () => {
  const loai = [{ post_id: "A1", ly_do: "chi-anh-da-gan" }, { post_id: "A2", ly_do: "chi-anh-da-gan" }, { post_id: "A3", ly_do: "chi-anh-da-gan" }, { post_id: "A4", ly_do: "chi-anh-khong-gan" }];
  assert.deepEqual(soLechDocAnh(loai, KQ), { so: 4, lech: 0, dau: null });
  const sai = loai.map((l) => (l.post_id === "A4" ? { ...l, ly_do: "chi-anh-da-gan" } : l));
  assert.deepEqual(soLechDocAnh(sai, KQ), { so: 4, lech: 1, dau: "A4" });
});

const LUC = t(3000);
const g = (chu_ref, anh_refs, luat = "lan-dang@1", luc = LUC) => ({ chu_ref, anh_refs, so_chu_gan: 1, trung_voi: null, cach: "suy-ra", luat, luc });

test("gắn nhãn: chỉ lát luat lan-dang@1 tính lệch; lát không luat in riêng", () => {
  const items = [
    { item_id: "1", ref_id: "A1", ghep: g("T1", ["A1", "A2"]) },
    { item_id: "2", ref_id: "A4", ghep: g(null, ["A4"]) },
    { item_id: "3", ref_id: "A3", ghep: { chu_ref: "T2", anh_refs: ["A9"], so_chu_gan: 0, trung_voi: null } },
  ];
  assert.deepEqual(soLechGanNhan(items, POSTS), { so: 2, lech: 0, dau: null, cu_so: 1, cu_khac: 1 });
  const sai = [{ item_id: "4", ref_id: "A1", ghep: g("T1", ["A1"]) }];
  assert.deepEqual(soLechGanNhan(sai, POSTS), { so: 1, lech: 1, dau: "4", cu_so: 0, cu_khac: 0 });
});

test("gắn nhãn: bài đăng sau giờ ghép không làm lệch giả", () => {
  const sau = [...POSTS, bai("A5", U("a5"), 7)];
  const items = [{ item_id: "1", ref_id: "A1", ghep: g("T1", ["A1", "A2"], "lan-dang@1", t(6)) }];
  assert.equal(soLechGanNhan(items, sau).lech, 0);
});

test("đếm bài ảnh: suy ra, không lần đăng, mơ hồ, album, album thắng", () => {
  assert.deepEqual(demBaiAnh(POSTS, KQ), { tong: 4, album: 0, suy_ra: 3, khong_lan: 1, mo_ho: 1, album_thang: 0 });
});

test("Wilson 95%: cận đúng, n = 0 không chia cho 0", () => {
  const [lo, hi] = wilson(0, 30);
  assert.equal(lo, 0);
  assert.ok(hi > 0.11 && hi < 0.12, `cận trên ${hi}`);
  assert.deepEqual(wilson(0, 0), [0, 0]);
});

test("nhóm nhãn: trước / sau theo luat, dưới 30 thẻ in chưa đủ mẫu", () => {
  const items = Array.from({ length: 31 }, (_, i) => ({ item_id: String(i), ghep: g("T1", ["A1"]), so_nhan: 1, ghep_sai: i === 0 }))
    .concat([{ item_id: "x", ghep: { chu_ref: "T1", anh_refs: ["A1"] }, so_nhan: 1, ghep_sai: true }, { item_id: "y", ghep: g("T1", ["A1"]), so_nhan: 0, ghep_sai: false }]);
  const n = nhomNhan(items);
  assert.deepEqual([n.sau.n, n.sau.ghep_sai, n.truoc.n, n.truoc.ghep_sai], [31, 1, 1, 1]);
  assert.ok(n.sau.ti_le !== null && n.sau.wilson);
  assert.equal(n.truoc.ti_le, null);
  assert.match(inBaoCao({ dem: demBaiAnh(POSTS, KQ), nhan: n, noi: {} }), /trước: 1 thẻ .* chưa đủ mẫu/);
});

test("báo cáo không chứa chữ bài, tên nhóm, tên người", () => {
  const ra = inBaoCao({ dem: demBaiAnh(POSTS, KQ), nhan: nhomNhan([]), noi: { transform: { so: 1, thua: 0, thieu: 0, dau: null } } });
  for (const p of POSTS) if (!p.text.startsWith("https://")) assert.ok(!ra.includes(p.text));
});

test("đếm bài ảnh: album vắt hai bài chữ đếm vào album thắng luật thời gian", () => {
  const meta = { group_layout_id: "gl-9", id_in_group: "1" };
  const posts = [
    bai("X", "Cho thuê 1PN", 0), { ...bai("B1", U("b1"), 30), album_meta: meta },
    { ...bai("B2", U("b2"), 180), album_meta: { ...meta, id_in_group: "2" } }, bai("Y", "Bán 2PN", 200),
  ];
  assert.deepEqual(demBaiAnh(posts, lanDang(posts)), { tong: 2, album: 2, suy_ra: 0, khong_lan: 0, mo_ho: 0, album_thang: 1 });
});
