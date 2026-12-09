// do-lan-dang.test.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-8, AC-9: các luật so của lệnh đo, phần thuần. Bài giả.
import { test } from "node:test";
import assert from "node:assert/strict";
import { demBaiAnh, inBaoCao, nhomNhan, soLechDocAnh, soLechGanNhan, soLechTransform, wilson } from "../do-lan-dang.mjs";
import { lanDang } from "../lib/lan-dang.mjs";
import { ghepChoMau, LUAT_GHEP } from "../lib/ghep-mau.mjs";
import { nhomTrung } from "../label-ghep.mjs";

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

test("transform: tin đúc từ bài chỉ có ảnh (lần đăng album không bài chữ) không đòi ảnh album — chỉ lần có chu_ref thuộc tin", () => {
  // GT2 vòng 6: lan_id của lần không chữ là post_id ảnh đầu (B1); tin GT9 mang B1 trong post_ids không phải bài chữ của lần nào.
  const kq = { lan: new Map([...KQ.lan, ["B1", { chu_ref: null, anh_refs: ["B1", "B2", "B3"] }]]), theoBai: KQ.theoBai };
  const anhBai = new Map([["B1", [tep("B1")]], ["B2", [tep("B2")]], ["B3", [tep("B3")]], ["T1", [tep("T1")]], ["A1", [tep("A1")]], ["A2", [tep("A2")]]]);
  const kqGt9 = soLechTransform([{ offer_id: "o9", post_ids: ["B1"] }], [], anhBai, kq);
  assert.deepEqual([kqGt9.thua, kqGt9.thieu, kqGt9.dau], [0, 0, null]);
  // Đối chứng: tin có bài chữ T1 cùng lượt vẫn bị đòi ảnh của lần T1.
  const coChu = soLechTransform([{ offer_id: "o9", post_ids: ["B1"] }, { offer_id: "o1", post_ids: ["T1"] }], [{ offer_id: "o1", post_id: "A1" }], anhBai, kq);
  assert.deepEqual([coChu.thieu, coChu.dau], [1, "A2"]);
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

// AC-8 (REJECT vòng 2): lớp tính lại theo giờ thu ≤ luc, không theo giờ đăng — bài thu bù đăng trước luc mà thu sau luc không lọt vào.
test("gắn nhãn: bài thu bù (đăng trước giờ ghép, thu sau) không làm lệch giả; theo giờ đăng thì lệch", () => {
  const bu = [...POSTS, bai("A5", U("a5"), 7)];
  const items = [{ item_id: "1", ref_id: "A1", ghep: g("T1", ["A1", "A2"], LUAT_GHEP, t(10)) }];
  assert.equal(soLechGanNhan(items, bu).lech, 1, "đối chứng: không có giờ thu thì A5 (đăng 7 s < luc 10 s) lọt vào lớp, báo lệch");
  assert.deepEqual(soLechGanNhan(items, bu, new Map([["A5", t(20)]])), { so: 1, lech: 0, dau: null, cu_so: 0, cu_khac: 0 });
  assert.equal(soLechGanNhan(items, bu, new Map([["A5", t(9)]])).lech, 1, "A5 thu trước luc thì phải có trong lớp");
});

// AC-6 (REJECT vòng 2): thẻ bài chữ không cụm bị ẩn vì trùng nhận dấu giả mang luat của lát, và lệnh đo xếp nó vào lát theo lớp, khớp.
test("gắn nhãn: dấu trùng giả của nhomTrung mang luat lát, lệnh đo tính vào lát mới và không lệch", () => {
  const ds = [...POSTS, bai("T4", "Bán 3PN", 3000, "n4")];
  const items = [{ item_id: "1", ref_id: "T3" }, { item_id: "2", ref_id: "T4" }];
  const cum = ghepChoMau(items, ds, { luc: LUC });
  assert.equal(cum.get("2"), null, "tiền đề: T4 là bài chữ không lần đăng");
  const dau = { luat: LUAT_GHEP, luc: LUC };
  const { ghep } = nhomTrung(items, cum, { posts: ds, tinCua: new Map(), soNhan: new Map(), dau });
  const an = ghep.get("2");
  assert.equal(an.trung_voi, "T3");
  assert.equal(an.luat, LUAT_GHEP);
  const the = items.map((it) => ({ ...it, ghep: ghep.get(it.item_id) }));
  assert.deepEqual(soLechGanNhan(the, ds), { so: 1, lech: 0, dau: null, cu_so: 0, cu_khac: 0 });
  // Đối chứng: không truyền dấu lát (khuôn cũ) thì thẻ ẩn rơi vào nhóm «lát cũ không luat».
  const cu = nhomTrung(items, cum, { posts: ds, tinCua: new Map(), soNhan: new Map() }).ghep;
  assert.equal(soLechGanNhan(items.map((it) => ({ ...it, ghep: cu.get(it.item_id) })), ds).cu_so, 1);
});

// E13c (REJECT vòng 3, GN2-AC-5): --lam-lai lượt hai với giờ ghép mới không được đổi dấu giả đã ghi — giữ giờ cũ, không ghi lại.
test("gắn nhãn: dấu trùng giả giữ giờ cũ khi ghép lại cùng luat, đổi giờ khi dấu cũ khác cụm", () => {
  const ds = [...POSTS, bai("T4", "Bán 3PN", 3000, "n4")];
  const items = [{ item_id: "1", ref_id: "T3" }, { item_id: "2", ref_id: "T4" }];
  const cum = ghepChoMau(items, ds, { luc: LUC });
  const mo = { posts: ds, tinCua: new Map(), soNhan: new Map() };
  const lan1 = nhomTrung(items, cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC } }).ghep.get("2");
  const LUC2 = new Date(Date.parse(LUC) + 60_000).toISOString();
  const lan2 = nhomTrung(items.map((it) => ({ ...it, ghep_cu: it.item_id === "2" ? lan1 : null })), cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC2 } }).ghep.get("2");
  assert.deepEqual(lan2, lan1, "lượt hai đổi dấu giả");
  // Chiều đỏ: dấu cũ là cụm khác (có ảnh) hay luat khác thì lấy giờ lượt này.
  const khac = { ...lan1, anh_refs: ["A1"] };
  assert.equal(nhomTrung(items.map((it) => ({ ...it, ghep_cu: it.item_id === "2" ? khac : null })), cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC2 } }).ghep.get("2").luc, LUC2);
  const luatCu = { ...lan1, luat: "khac@0" };
  assert.equal(nhomTrung(items.map((it) => ({ ...it, ghep_cu: it.item_id === "2" ? luatCu : null })), cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC2 } }).ghep.get("2").luc, LUC2);
});

// Vòng 4 REJECT (E13c, GN2-AC-5 [4,1,4,1,4]): lát có sẵn dấu ẩn tay chạy lượt thường không có dấu lát (dau null), dấu giả ghi không
// luat; --lam-lai mang luat thì không được thêm khoá vào dấu giả cũ đúng thẻ giữ, đúng khu_trung — không thì ghi lại cả bốn dòng.
test("gắn nhãn: --lam-lai giữ nguyên dấu giả cũ không luat khi cùng thẻ giữ, đổi khi thẻ giữ khác", () => {
  const ds = [...POSTS, bai("T4", "Bán 3PN", 3000, "n4")];
  const items = [{ item_id: "1", ref_id: "T3" }, { item_id: "2", ref_id: "T4" }];
  const cum = ghepChoMau(items, ds, { luc: LUC });
  const mo = { posts: ds, tinCua: new Map(), soNhan: new Map() };
  const lan1 = nhomTrung(items, cum, { ...mo, dau: null }).ghep.get("2");
  assert.equal(lan1.luat, undefined, "lượt thường không dấu lát phải ghi dấu giả không luat");
  const lan2 = nhomTrung(items.map((it) => ({ ...it, ghep_cu: it.item_id === "2" ? lan1 : null })), cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC } });
  assert.deepEqual(lan2.ghep.get("2"), lan1, "--lam-lai thêm khoá vào dấu giả cũ");
  assert.equal(lan2.an_moi, 1);
  // Chiều đỏ: dấu cũ trỏ thẻ giữ khác hay khu_trung khác thì dựng dấu mới mang luat của lát.
  for (const sai of [{ ...lan1, trung_voi: "X9" }, { ...lan1, khu_trung: "tin" }]) {
    const g = nhomTrung(items.map((it) => ({ ...it, ghep_cu: it.item_id === "2" ? sai : null })), cum, { ...mo, dau: { luat: LUAT_GHEP, luc: LUC } }).ghep.get("2");
    assert.deepEqual([g.trung_voi, g.khu_trung, g.luat], ["T3", "chu", LUAT_GHEP]);
  }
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

// AC-9 (REJECT vòng 2: phép âm không có đối chứng dương, fixture không có tên): bài mang chữ dài, tên nhóm, tên người; báo cáo dựng từ
// đủ ba nơi có lệch (in mã bài, mã thẻ); bộ dò `lo` được chứng bằng hai đối chứng dương — cấy chữ bài, cấy tên — trước khi tin phép âm.
const LO_POSTS = POSTS.map((p, i) => ({ ...p, group_name: `Nhóm thử số ${i} Hà Nội`, sender_name: `Người bán thử ${i}`,
  text: p.text.startsWith("https://") ? p.text : `${p.text} chính chủ, sổ đỏ, gần hồ, liên hệ xem nhà số ${i}` }));
const lo = (ra) => {
  for (const p of LO_POSTS) {
    if (!p.text.startsWith("https://") && ra.includes(p.text.slice(0, 20))) return `chữ bài ${p.post_id}`;
    for (const n of [p.group_name, p.sender_name]) if (ra.includes(n)) return `tên ${p.post_id}`;
  }
  return null;
};

test("báo cáo không chứa chữ bài, tên nhóm, tên người — kèm đối chứng dương của bộ dò", () => {
  const kq = lanDang(LO_POSTS);
  const items = [{ item_id: "7", ref_id: "A1", ghep: g("T1", ["A1"]), so_nhan: 1, ghep_sai: true }];
  const ra = inBaoCao({
    dem: demBaiAnh(LO_POSTS, kq), nhan: nhomNhan(items),
    noi: {
      transform: soLechTransform([{ offer_id: "o1", post_ids: ["T1"] }], [{ offer_id: "o1", post_id: "A4" }], new Map([["A1", [tep("A1")]]]), kq),
      doc_anh: soLechDocAnh([{ post_id: "A4", ly_do: "chi-anh-da-gan" }], kq),
      gan_nhan: soLechGanNhan(items, LO_POSTS),
    },
  });
  assert.match(ra, /đầu tiên post_id A4/, "báo cáo phải in mã bài lệch — đường in mã có chạy");
  assert.match(ra, /đầu tiên item_id 7/);
  // Đối chứng dương: bộ dò bắt được chữ bài và tên khi chúng có trong đầu ra.
  assert.equal(lo(`${ra}\n${LO_POSTS[0].text}`), "chữ bài T1");
  assert.equal(lo(`${ra}\n${LO_POSTS[3].sender_name}`), "tên T2");
  assert.equal(lo(`${ra}\n${LO_POSTS[1].group_name}`), "tên A1");
  assert.equal(lo(ra), null);
});

test("đếm bài ảnh: album vắt hai bài chữ đếm vào album thắng luật thời gian", () => {
  const meta = { group_layout_id: "gl-9", id_in_group: "1" };
  const posts = [
    bai("X", "Cho thuê 1PN", 0), { ...bai("B1", U("b1"), 30), album_meta: meta },
    { ...bai("B2", U("b2"), 180), album_meta: { ...meta, id_in_group: "2" } }, bai("Y", "Bán 2PN", 200),
  ];
  assert.deepEqual(demBaiAnh(posts, lanDang(posts)), { tong: 2, album: 2, suy_ra: 0, khong_lan: 0, mo_ho: 0, album_thang: 1 });
});
