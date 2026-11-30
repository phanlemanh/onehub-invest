// Test hàm thuần của GT9 bai-anh-thanh-tin-s03: bộ luật xét nhãn, chọn nhãn cho bài, so trùng tin chữ, lõi xét cả lượt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RULE_VERSION, xetNhan, chonNhanChoBai, trungTinChu, xetBaiAnh, tuNgayVn } from "./bai-anh-thanh-tin.mjs";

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
