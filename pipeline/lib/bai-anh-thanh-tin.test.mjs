// Test hàm thuần của GT9 bai-anh-thanh-tin-s03: bộ luật xét nhãn, chọn nhãn cho bài, so trùng tin chữ, lõi xét cả lượt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RULE_VERSION, xetNhan, chonNhanChoBai, trungTinChu, xetBaiAnh, tuNgayVn } from "./bai-anh-thanh-tin.mjs";
import { BAI_PHU_TEP_CHUNG, LUAT_AC3, MA_TRAN_AC3, NGOAI_AC3, TU_NGAY_AC3, oNhan } from "../tests/fixtures/bai-anh-ma-tran-ac3.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

const LIB = new URL("./bai-anh-thanh-tin.mjs", import.meta.url);

const o = (ghi = {}) => {
  const goc = {
    kind: { v: "sale", trich: "" }, price_min_vnd: { v: 3_200_000_000, trich: "Giá 3,2 tỷ" }, price_max_vnd: { v: 3_200_000_000, trich: "" },
    area_m2: { v: 70, trich: "" }, bedrooms: { v: 2, trich: "" }, multi_unit: { v: "no", trich: "" }, seller_phone: { v: null, trich: "" },
    building: { v: null, trich: "" },
  };
  for (const [k, v] of Object.entries(ghi)) goc[k] = v === undefined ? undefined : { ...goc[k], ...v };
  return goc;
};
const nhan = (ghi = {}, ngoai = {}) => ({ listing_intent: "offer", json_ok: true, o: o(ghi), ...ngoai });
const lyDo = (n) => { const r = xetNhan(n); return r.ok ? "nhan" : r.reason; };

test("phiên bản luật", () => assert.equal(RULE_VERSION, "bai-anh@1"));

test("xetNhan: mỗi lý do chặn một ca", () => {
  assert.equal(lyDo(nhan({}, { json_ok: false })), "nhan-loi");
  assert.equal(lyDo({ listing_intent: "offer", json_ok: true, o: null }), "nhan-loi");
  assert.equal(lyDo(nhan({}, { listing_intent: "not_listing" })), "khong-phai-tin-rao");
  assert.equal(lyDo(nhan({}, { listing_intent: "inquiry" })), "khong-phai-tin-rao");
  assert.equal(lyDo(nhan({ kind: { v: null } })), "thieu-loai");
  assert.equal(lyDo(nhan({ kind: { v: "rent_st" } })), "thieu-loai");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: null } })), "thieu-gia");
  assert.equal(lyDo(nhan({ kind: { v: "rent_lt" }, price_min_vnd: { v: 1_000_000_000 }, price_max_vnd: { v: null } })), "gia-phi-ly");
  assert.equal(lyDo(nhan({ kind: { v: "rent_lt" }, price_min_vnd: { v: 900_000 }, price_max_vnd: { v: null } })), "gia-phi-ly");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 100_010_000_000 }, price_max_vnd: { v: null } })), "gia-phi-ly");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 190_000_000 }, price_max_vnd: { v: null } })), "gia-phi-ly");
  assert.equal(lyDo(nhan({ price_max_vnd: { v: 3_600_000_000 } })), "khoang-gia-rong");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 4_100_000_000, trich: "Giá 5,8 tỷ, cắt hẳn 1,7 tỉ" }, price_max_vnd: { v: null } })), "nghi-tien-giam");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 3_000_000_000, trich: "tiền giảm 200 triệu" }, price_max_vnd: { v: null } })), "nghi-tien-giam");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 6_515_411_528 }, price_max_vnd: { v: 6_515_411_528 } })), "nghi-bang-tinh");
  assert.equal(lyDo(nhan({ multi_unit: { v: "yes" } })), "nhieu-can");
});

test("xetNhan: bốn ca đối chứng vẫn thành tin", () => {
  for (const trich of ["giá thu về 3,2 tỷ", "giá TTC 3,2 tỷ", "cắt lỗ 500 triệu, bán 3,2 tỷ"]) {
    assert.equal(lyDo(nhan({ price_min_vnd: { trich } })), "nhan", trich);
  }
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 9_920_000_000, trich: "9,92 tỷ chưa gồm VAT" }, price_max_vnd: { v: 9_920_000_000 } })), "nhan");
});

test("xetNhan: khoảng giá đúng 10% vẫn nhận, giá max rỗng hoặc nhỏ hơn không tính", () => {
  assert.equal(lyDo(nhan({ price_max_vnd: { v: 3_520_000_000 } })), "nhan");
  assert.equal(lyDo(nhan({ price_max_vnd: { v: null } })), "nhan");
  assert.equal(lyDo(nhan({ price_max_vnd: { v: 3_000_000_000 } })), "nhan");
});

test("xetNhan: giá chuỗi hoặc số lẻ là thiếu giá (Review Focus 3)", () => {
  assert.equal(lyDo(nhan({ price_min_vnd: { v: "3200000000" } })), "thieu-gia");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: 3_200_000_000.5 } })), "thieu-gia");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: -5 } })), "thieu-gia");
  assert.equal(lyDo(nhan({ price_min_vnd: { v: Infinity } })), "thieu-gia");
  assert.equal(lyDo(nhan({ price_min_vnd: undefined })), "thieu-gia");
});

test("xetNhan: tài liệu tin lấy đúng ô, SĐT về E.164, toà vào ma", () => {
  const r = xetNhan(nhan({ seller_phone: { v: "0912 345 678" }, building: { v: "s2.01" }, area_m2: { v: "70" }, bedrooms: { v: 2.5 } }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.doc, { kind: "sale", priceVnd: 3_200_000_000, areaM2: null, bedrooms: null, phone: "+84912345678", ma: ["s2.01"] });
  const r2 = xetNhan(nhan({ seller_phone: { v: "123" } }));
  assert.equal(r2.doc.phone, null);
  assert.deepEqual(r2.doc.ma, []);
  assert.equal(r2.doc.areaM2, 70);
});

const n1 = { label_id: 1, post_id: "a1", listing_intent: "offer", json_ok: true, o: o() };
const n2 = { label_id: 2, post_id: "a2", listing_intent: "offer", json_ok: true, o: o({ price_min_vnd: { v: 5_000_000_000 } }) };
const n1b = { label_id: 3, post_id: "a3", listing_intent: "offer", json_ok: true, o: o() };

test("chonNhanChoBai: nhãn riêng thắng nhãn qua băm", () => {
  const r = chonNhanChoBai({ post_id: "a1", bam: ["h"] }, new Map([["a1", n1]]), new Map([["h", [n2]]]));
  assert.equal(r.nhan, n1);
  assert.equal(r.xungDot, false);
});

test("chonNhanChoBai: qua băm, hai nhãn cùng nội dung không xung đột, khác nội dung là xung đột", () => {
  assert.deepEqual(chonNhanChoBai({ post_id: "b", bam: ["h"] }, new Map(), new Map([["h", [n1, n1b]]])), { nhan: n1, xungDot: false });
  assert.deepEqual(chonNhanChoBai({ post_id: "b", bam: ["h", "k"] }, new Map(), new Map([["h", [n1]], ["k", [n2]]])), { nhan: n1, xungDot: true });
  assert.equal(chonNhanChoBai({ post_id: "b", bam: [] }, new Map(), new Map([["h", [n1]]])), null);
});

test("chonNhanChoBai: nhãn cùng nội dung trên bộ ảnh quy về label_id nhỏ nhất, khác mã toà vẫn một căn (E10 30/11)", () => {
  const toaA = { ...n1, label_id: 7, o: o({ building: { v: "S1" } }) };
  const toaB = { ...n1b, label_id: 4, o: o({ building: { v: "S2" } }) };
  // bài có nhãn riêng (label 7) và bài chỉ qua băm cùng ra nhãn 4
  assert.equal(chonNhanChoBai({ post_id: "a1", bam: ["h"] }, new Map([["a1", toaA]]), new Map([["h", [toaA, toaB]]])).nhan, toaB);
  assert.equal(chonNhanChoBai({ post_id: "b", bam: ["h"] }, new Map(), new Map([["h", [toaA, toaB]]])).nhan, toaB);
  // nhãn riêng khác nội dung (giá) với nhãn qua băm: nhãn riêng vẫn thắng
  assert.equal(chonNhanChoBai({ post_id: "a1", bam: ["h"] }, new Map([["a1", n2]]), new Map([["h", [n1]]])).nhan, n2);
});

const chu = (id, ghi = {}) => ({ kind: "sale", priceVnd: 3_200_000_000, bedrooms: 2, phones: [], ...ghi, post: { post_id: id, sender_id: "s1", ...(ghi.post ?? {}) } });
const doc = { kind: "sale", priceVnd: 3_200_000_000, areaM2: null, bedrooms: 2, phone: null, ma: [] };

test("trungTinChu: cùng người, cùng loại, giá lệch trong 2%, số phòng không mâu thuẫn", () => {
  assert.equal(trungTinChu(doc, { senderId: "s1", phone: null }, [chu("c1", { priceVnd: 3_260_000_000 })]), true);
  assert.equal(trungTinChu(doc, { senderId: "s1", phone: null }, [chu("c1", { bedrooms: null })]), true);
  assert.equal(trungTinChu(doc, { senderId: "s1", phone: null }, [chu("c1", { priceVnd: 3_300_000_000 })]), false, "lệch trên 2%");
  assert.equal(trungTinChu(doc, { senderId: "s1", phone: null }, [chu("c1", { kind: "rent_lt" })]), false, "khác loại");
  assert.equal(trungTinChu(doc, { senderId: "s1", phone: null }, [chu("c1", { bedrooms: 3 })]), false, "khác số phòng");
  assert.equal(trungTinChu(doc, { senderId: "s9", phone: null }, [chu("c1")]), false, "khác người");
  assert.equal(trungTinChu(doc, { senderId: null, phone: "+84912345678" }, [chu("c1", { phones: ["+84912345678"], post: { sender_id: "s5" } })]), true, "cùng SĐT");
  assert.equal(trungTinChu(doc, { senderId: null, phone: null }, [chu("c1", { post: { sender_id: null } })]), false);
});

// ---- lõi xét cả lượt ----
const VN = (s) => new Date(s);
const baiAnh = (id, at, sender = "s1", ghi = {}) => ({ post_id: id, text: "https://x/y.jpg", posted_at: VN(at), sender_id: sender, conversation_id: "g1", ...ghi });
const nhanBai = (label_id, post_id, ghi = {}, ngoai = {}) => ({ label_id, post_id, model: "m", prompt_version: "dg3-s03-v3", listing_intent: "offer", json_ok: true, o: o(ghi), ...ngoai });

test("xetBaiAnh: bài đủ điều kiện thành một dòng parsed, sổ ghi accepted", () => {
  const posts = [baiAnh("a1", "2026-11-16T03:00:00Z")];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1")], tep: new Map([["a1", ["h1"]]]), fromDate: null });
  assert.equal(r.parsed.length, 1);
  const p = r.parsed[0];
  assert.equal(p.kind, "sale"); assert.equal(p.priceVnd, 3_200_000_000); assert.equal(p.areaM2, 70); assert.equal(p.bedrooms, 2);
  assert.equal(p.pricePerm2Vnd, Math.round(3_200_000_000 / 70));
  assert.equal(p.confidence, "medium"); assert.equal(p.phuong, null); assert.equal(p.post.post_id, "a1"); assert.equal(p.post.sender_id, "s1");
  assert.equal(p.nguonBai, "doc-tu-anh");
  assert.deepEqual(r.so, [{ post_id: "a1", label_id: 1, label_post_id: "a1", model: "m", prompt_version: "dg3-s03-v3", file_sha256: ["h1"], rule_version: "bai-anh@1", outcome: "accepted", reason: null }]);
  assert.deepEqual(r.dem, { nhan: 1 });
});

test("xetBaiAnh: bài có chữ, bài đã ghép vào tin chữ có giá, bài không nhãn đều không xét", () => {
  const posts = [
    { post_id: "c1", text: "Bán căn 2PN 3,2 tỷ", posted_at: VN("2026-11-16T03:00:00Z"), sender_id: "s1", conversation_id: "g1" },
    baiAnh("a1", "2026-11-16T03:00:30Z"),
    baiAnh("a2", "2026-11-16T05:00:00Z", "s2"),
  ];
  const parsed = [chu("c1", { confidence: "medium", priceVnd: 9_000_000_000, post: posts[0] })];
  const r = xetBaiAnh({ posts, parsed, nhan: [nhanBai(1, "a1")], tep: new Map(), fromDate: null });
  assert.equal(r.parsed.length, 0);
  assert.equal(r.so.length, 0);
});

test("xetBaiAnh: năm bài cùng tệp của hai người, một bài mang nhãn → cùng nhãn, người đăng bài sớm nhất (AC-4)", () => {
  const posts = [
    baiAnh("p3", "2026-11-16T03:00:00Z", "sB"), baiAnh("p1", "2026-11-16T01:00:00Z", "sA"), baiAnh("p2", "2026-11-16T02:00:00Z", "sB"),
    baiAnh("p4", "2026-11-16T04:00:00Z", "sA"), baiAnh("p5", "2026-11-16T05:00:00Z", "sB"),
  ];
  const tep = new Map(posts.map((p) => [p.post_id, ["h"]]));
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(7, "p3")], tep, fromDate: null });
  assert.equal(r.parsed.length, 5);
  assert.ok(r.parsed.every((p) => p.post.sender_id === "sA"));
  assert.ok(r.so.every((s) => s.label_id === 7 && s.outcome === "accepted"));
});

test("xetBaiAnh: tệp mang hai nhãn khác nhau → nhan-xung-dot; bài có nhãn riêng vẫn dùng nhãn riêng", () => {
  const posts = [baiAnh("a1", "2026-11-16T01:00:00Z"), baiAnh("a2", "2026-11-16T02:00:00Z", "s2"), baiAnh("b", "2026-11-16T03:00:00Z", "s3")];
  const tep = new Map([["a1", ["h"]], ["a2", ["h"]], ["b", ["h"]]]);
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1"), nhanBai(2, "a2", { price_min_vnd: { v: 5_000_000_000 }, price_max_vnd: { v: null } })], tep, fromDate: null });
  const theo = Object.fromEntries(r.so.map((s) => [s.post_id, s]));
  assert.equal(theo.b.reason, "nhan-xung-dot");
  assert.equal(theo.a1.outcome, "accepted");
  assert.equal(theo.a2.outcome, "accepted");
  assert.equal(r.parsed.length, 2);
  // Quan hệ, không chỉ «được nhận» (vòng 5, AC-4): mỗi bài đi với đúng nhãn của chính nó, kể cả giá trong tin.
  assert.equal(theo.a1.label_id, 1, "a1 dùng nhãn riêng 1"); assert.equal(theo.a1.label_post_id, "a1");
  assert.equal(theo.a2.label_id, 2, "a2 dùng nhãn riêng 2"); assert.equal(theo.a2.label_post_id, "a2");
  const gia = Object.fromEntries(r.parsed.map((p) => [p.post.post_id, p.priceVnd]));
  assert.deepEqual(gia, { a1: 3_200_000_000, a2: 5_000_000_000 }, "giá tin theo nhãn riêng của từng bài");
});

test("xetBaiAnh: thiếu cả người đăng lẫn SĐT → thieu-nguoi-dang; có SĐT trong nhãn thì nhận (Review Focus 2)", () => {
  const posts = [baiAnh("a1", "2026-11-16T01:00:00Z", null), baiAnh("a2", "2026-11-16T02:00:00Z", null)];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1"), nhanBai(2, "a2", { seller_phone: { v: "0912345678" } })], tep: new Map(), fromDate: null });
  const theo = Object.fromEntries(r.so.map((s) => [s.post_id, s]));
  assert.equal(theo.a1.reason, "thieu-nguoi-dang");
  assert.equal(theo.a2.outcome, "accepted");
  assert.equal(r.parsed[0].phone, "+84912345678");
  assert.deepEqual(r.parsed[0].phones, ["+84912345678"]);
});

test("xetBaiAnh: trùng tin chữ cùng người → trung-tin-chu, không vào danh sách", () => {
  const posts = [baiAnh("a1", "2026-11-16T05:00:00Z")];
  const parsed = [chu("c1", { confidence: "medium", post: { post_id: "c1", sender_id: "s1", posted_at: VN("2026-11-10T00:00:00Z") } })];
  const r = xetBaiAnh({ posts, parsed, nhan: [nhanBai(1, "a1")], tep: new Map(), fromDate: null });
  assert.equal(r.parsed.length, 0);
  assert.equal(r.so[0].reason, "trung-tin-chu");
});

test("xetBaiAnh: cùng khoá gom với một bài chữ cũng là trung-tin-chu", () => {
  const posts = [baiAnh("a1", "2026-11-16T05:00:00Z")];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1")], tep: new Map(), fromDate: null, khoaChu: new Set() });
  const khoa = r.khoaBai.get("a1");
  const r2 = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1")], tep: new Map(), fromDate: null, khoaChu: new Set([khoa]) });
  assert.equal(r2.so[0].reason, "trung-tin-chu");
});

// AC-5 ô «neo-khac-nguoi» (S4 vòng 2): A đăng bộ ảnh trước nên là người neo; B đăng lại đúng bộ ảnh đó và có tin chữ riêng cho căn ấy.
// Bài của B phải đụng tin chữ của B dù tin gộp mang người A. Cùng ô với itest (MA_TRAN_AC5), ở đây chạy lõi thuần.
const dauVaoNeoKhacNguoi = () => ({
  posts: [baiAnh("neo", "2026-11-16T01:00:00Z", "sA"), baiAnh("b", "2026-11-16T03:00:00Z", "sB")],
  parsed: [chu("cB", { confidence: "medium", post: { post_id: "cB", sender_id: "sB", posted_at: VN("2026-11-10T00:00:00Z") } })],
  nhan: [nhanBai(1, "neo")], tep: new Map([["neo", ["h"]], ["b", ["h"]]]), fromDate: null,
});
const ketQuaNeoKhacNguoi = (xet) => Object.fromEntries(xet(dauVaoNeoKhacNguoi()).so.map((s) => [s.post_id, s.reason ?? s.outcome]));

test("GT9-AC-5 ô neo-khac-nguoi: người neo A, bài ảnh của B, B có tin chữ cùng căn → bài B trung-tin-chu, bài A vẫn thành tin", () => {
  assert.deepEqual(ketQuaNeoKhacNguoi(xetBaiAnh), { neo: "accepted", b: "trung-tin-chu" }, "GT9-AC-5 ô neo-khac-nguoi (sender_id thật)");
  // Đối chứng AC-4: B không có tin chữ thì bài B vẫn gộp vào tin của người neo A.
  const vao = dauVaoNeoKhacNguoi();
  const r = xetBaiAnh({ ...vao, parsed: [] });
  assert.deepEqual(r.so.map((s) => s.outcome), ["accepted", "accepted"], "GT9-AC-4 đối chứng: không có tin chữ của B thì cả hai bài nhận");
  assert.ok(r.parsed.every((p) => p.post.sender_id === "sA"), "GT9-AC-4 đối chứng: tin gộp mang người neo A");
});

test("GT9-AC-5 đột biến bỏ vế so người đăng thật trên bản sao lib: ô neo-khac-nguoi đổi", async () => {
  const m = await banSaoMoDun(LIB, "p.sender_id ?? senderId]", "senderId]");
  const pha = ketQuaNeoKhacNguoi(m.xetBaiAnh);
  assert.notEqual(pha.b, "trung-tin-chu", "GT9-AC-5 đột biến bo-so-nguoi-that: ô neo-khac-nguoi vẫn trung-tin-chu — đột biến không bắt được");
  assert.deepEqual(pha, { neo: "accepted", b: "accepted" }, "GT9-AC-5 đột biến bo-so-nguoi-that: ô neo-khac-nguoi phải thành accepted, ô khác giữ nguyên");
});

test("xetBaiAnh: media_files hỏng hay thiếu sha → bài chỉ dùng nhãn riêng (Review Focus 4)", () => {
  const posts = [baiAnh("a1", "2026-11-16T01:00:00Z"), baiAnh("b", "2026-11-16T02:00:00Z", "s2")];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1")], tep: new Map([["a1", []], ["b", []]]), fromDate: null });
  assert.equal(r.so.length, 1);
  assert.equal(r.so[0].post_id, "a1");
});

test("xetBaiAnh: from_date tính theo ngày Việt Nam, biên 16:59Z và 17:00Z", () => {
  const posts = [baiAnh("truoc", "2026-11-14T16:59:59Z"), baiAnh("sau", "2026-11-14T17:00:00Z", "s2")];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "truoc"), nhanBai(2, "sau")], tep: new Map(), fromDate: "2026-11-15" });
  assert.deepEqual(r.so.map((s) => s.post_id), ["sau"]);
  assert.equal(tuNgayVn("2026-11-15").toISOString(), "2026-11-14T17:00:00.000Z");
  assert.equal(tuNgayVn(null), null);
});

test("xetBaiAnh: mỗi lý do chặn được đếm, bài chặn có dòng sổ rejected", () => {
  const posts = [baiAnh("a1", "2026-11-16T01:00:00Z"), baiAnh("a2", "2026-11-16T02:00:00Z", "s2")];
  const r = xetBaiAnh({ posts, parsed: [], nhan: [nhanBai(1, "a1", { multi_unit: { v: "yes" } }), nhanBai(2, "a2", {}, { listing_intent: "not_listing" })], tep: new Map(), fromDate: null });
  assert.deepEqual(r.dem, { "nhieu-can": 1, "khong-phai-tin-rao": 1 });
  assert.ok(r.so.every((s) => s.outcome === "rejected"));
});

// ---- AC-3: ma trận viết trước (tests/fixtures/bai-anh-ma-tran-ac3.mjs) chạy qua lõi xét cả lượt; itest cùng ma trận chạy transform ----

/** Đầu vào xetBaiAnh của ma trận: mỗi ô một bài, một người đăng, một tệp; ô tệp chung nhận nhãn qua hai bài phụ trước ngày bật. */
function dauVaoAc3() {
  const posts = [], nhan = [], tep = new Map();
  let label = 0;
  const them = (post_id, gio, sender, bam, n) => {
    posts.push({ post_id, text: "https://x/y.jpg", posted_at: new Date(gio), sender_id: sender, conversation_id: "g1" });
    tep.set(post_id, [bam]);
    if (n) nhan.push({ label_id: ++label, post_id, model: "m", prompt_version: "dg3-s03-v3", listing_intent: n.intent, json_ok: n.json_ok, o: oNhan(n.ghi) });
  };
  MA_TRAN_AC3.forEach((o, i) => them(`ac3-${o.id}`, o.gio, `s-ac3-${i}`, o.tepChung ? "h-ac3-chung" : `h-ac3-${i}`, o.tepChung ? null : o));
  for (const p of BAI_PHU_TEP_CHUNG) them(`ac3-${p.id}`, p.gio, `s-ac3-${p.id}`, "h-ac3-chung", { intent: "offer", json_ok: true, ghi: p.ghi });
  return { posts, parsed: [], nhan, tep, fromDate: TU_NGAY_AC3 };
}

/** Kết quả từng ô: mã lý do của sổ, null nếu thành tin (sổ accepted và có dòng vào bước gom), «khong-xet» nếu sổ không có dòng. */
function chayAc3(xet) {
  let r;
  try { r = xet(dauVaoAc3()); } catch (e) { return new Map(MA_TRAN_AC3.map((o) => [o.id, `nem: ${e.message}`])); }
  const so = new Map(r.so.map((s) => [s.post_id, s]));
  const vao = new Set(r.parsed.map((p) => p.post.post_id));
  return new Map(MA_TRAN_AC3.map((o) => {
    const s = so.get(`ac3-${o.id}`);
    if (!s) return [o.id, "khong-xet"];
    if (s.outcome === "accepted") return [o.id, vao.has(`ac3-${o.id}`) ? null : "accepted-khong-vao-gom"];
    return [o.id, s.reason];
  }));
}

test("GT9-AC-3 ma trận viết trước: mỗi ô chặn ghi đúng lý do, bốn ô đối chứng thành tin, số assert bằng số ô", () => {
  assert.equal(MA_TRAN_AC3.length, 18, "ma trận khai 14 ô chặn (giá phi lý bốn phía) + 4 ô đối chứng");
  assert.equal(MA_TRAN_AC3.filter((o) => o.ly_do === null).length, 4, "bốn ô đối chứng");
  const kq = chayAc3(xetBaiAnh);
  let daKiem = 0;
  for (const o of MA_TRAN_AC3) {
    assert.equal(kq.get(o.id), o.ly_do, `GT9-AC-3 ô ${o.id}: sổ phải ghi ${o.ly_do ?? "accepted và thành tin"}`);
    daKiem++;
  }
  assert.equal(daKiem, MA_TRAN_AC3.length, "số assert bằng số ô");
  // Mọi mã lý do lib có thể ghi đều nằm trong ma trận hoặc khai chỗ đo khác: thêm luật mới mà không thêm ô thì đỏ.
  const src = readFileSync(LIB, "utf8");
  const maLib = new Set([...src.matchAll(/reason: "([a-z-]+)"/g), ...src.matchAll(/ghi\(p, chon, bam, "([a-z-]+)"\)/g)].map((m) => m[1]));
  const maPhu = new Set([...MA_TRAN_AC3.map((o) => o.ly_do).filter(Boolean), ...Object.keys(NGOAI_AC3)]);
  assert.deepEqual([...maLib].sort(), [...maPhu].sort(), "GT9-AC-3 mã lý do của lib lệch tập ô của ma trận và NGOAI_AC3");
  assert.deepEqual(LUAT_AC3.map(([r]) => r).sort(), [...new Set(MA_TRAN_AC3.map((o) => o.ly_do).filter(Boolean))].sort(),
    "GT9-AC-3 mỗi mã chặn của ma trận có một đột biến gỡ luật");
});

test("GT9-AC-3 gỡ từng luật chặn trên bản sao lib: đúng các ô mang mã đó đổi kết quả, ô khác giữ nguyên", async (t) => {
  const lanh = chayAc3(xetBaiAnh);
  for (const [r, cu, moi] of LUAT_AC3) {
    await t.test(`GT9-AC-3 bỏ luật ${r}`, async () => {
      const m = await banSaoMoDun(LIB, cu, moi);
      const pha = chayAc3(m.xetBaiAnh);
      const doi = MA_TRAN_AC3.filter((o) => pha.get(o.id) !== lanh.get(o.id)).map((o) => o.id);
      const muon = MA_TRAN_AC3.filter((o) => o.ly_do === r).map((o) => o.id);
      assert.ok(muon.length > 0, `GT9-AC-3 mã ${r} không có ô nào`);
      assert.deepEqual(doi, muon, `GT9-AC-3 bỏ luật ${r}: ô đổi [${doi}] phải đúng các ô mang mã ${r} [${muon}]`);
    });
  }
});
