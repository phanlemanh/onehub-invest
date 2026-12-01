// GT8 (ro-quang-cao-ngoai-so-tin) — nhãn bài S03 trước khi gom: tim · ro · quang-cao · null (một căn).
// AC-1: ma trận viết trước luật; chiều đỏ bằng tham số tiêm _thuTu/_boLuat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nhanBaiS03, chuDocS03 } from "../transform-zalo.mjs";

// Ma trận hằng: mỗi nhãn + bốn ca ưu tiên. Chữ viết tay, không lấy từ dữ liệu thật.
export const MA_TRAN = Object.freeze([
  { ten: "mot-can-thuong", chu: "Bán căn 2PN 65m2 toà S2.08 giá 3,28 tỷ, full đồ, sẵn sổ. LH 0900000000", nhan: null },
  { ten: "ro-dong-liet-ke", chu: "Em sẵn hàng:\n- 1PN 45m2 giá 2,4 tỷ\n- 2PN 65m2 giá 3,3 tỷ\n- 3PN 80m2 giá 4,5 tỷ", nhan: "ro" },
  { ten: "ro-khong-gach-dau-dong", chu: "sẵn pass 2pn1wc bếp rèm 6tr5\n1pn+ gần full 6tr\nStudio trống 5tr\n2pn2wc full gỗ 7tr5", nhan: "ro" },
  { ten: "quang-cao-khoang", chu: "Quỹ căn chủ đầu tư mở bán, giá chỉ từ 2,5 tỷ đến 4,2 tỷ, chiết khấu 10%, booking ngay hôm nay", nhan: "quang-cao" },
  { ten: "tim-thue", chu: "Em cần thuê 2PN full đồ khu S, ngân sách 9tr", nhan: "tim" },
  // Bốn ca ưu tiên.
  { ten: "bai-tim-co-chu-ban", chu: "Khách cần mua căn 2PN Ocean Park, ai bán thì báo em, tài chính 3 tỷ", nhan: "tim" },
  { ten: "mot-can-hai-gia-cu-moi", chu: "Bán 2PN 65m2 hạ giá từ 3,5 tỷ còn 3,2 tỷ, view hồ", nhan: null },
  { ten: "mot-can-gia-m2-canh-tong-gia", chu: "Bán căn 2PN 70m2 giá 3,5 tỷ (50tr/m2), sổ đỏ chính chủ", nhan: null },
  { ten: "bang-gia-co-dong-liet-ke", chu: "Bảng giá chủ đầu tư, chính sách chiết khấu tháng 12:\n- 1PN giá từ 2,5 tỷ\n- 2PN giá từ 3,8 tỷ\n- 3PN giá từ 5,1 tỷ", nhan: "quang-cao" },
]);

/** Chạy ma trận với một hàm nhãn; trả tên các ca lệch. */
export function caLech(ham = nhanBaiS03) {
  return MA_TRAN.filter((c) => ham(chuDocS03(c.chu)) !== c.nhan).map((c) => c.ten);
}

test("AC-1 ma trận: số ca bằng số phần tử, mỗi nhãn có mặt", () => {
  assert.equal(MA_TRAN.length, 9);
  for (const n of ["tim", "ro", "quang-cao", null]) assert.ok(MA_TRAN.some((c) => c.nhan === n), `thiếu ca nhãn ${n}`);
});

for (const c of MA_TRAN) {
  test(`AC-1 ca ${c.ten} → ${c.nhan}`, () => {
    assert.equal(nhanBaiS03(chuDocS03(c.chu)), c.nhan, `ca ${c.ten}`);
  });
}

test("AC-1 chữ đọc NFKC: chữ kiểu Unicode cho cùng nhãn", () => {
  const kieu = "𝐁𝐚́𝐧 căn 2PN 65m2 giá 3,28 tỷ";
  assert.equal(nhanBaiS03(chuDocS03(kieu)), nhanBaiS03("Bán căn 2PN 65m2 giá 3,28 tỷ"));
});

test("AC-1 chiều đỏ: đảo thứ tự rổ trước quảng cáo → ca bảng giá đỏ gọi tên", () => {
  const lech = caLech((chu) => nhanBaiS03(chu, { _thuTu: ["ro", "quang-cao", "tim"] }));
  assert.ok(lech.includes("bang-gia-co-dong-liet-ke"), `lệch: ${lech.join(", ")}`);
});

test("AC-1 chiều đỏ: bỏ luật quảng cáo → ca quảng cáo đỏ gọi tên", () => {
  const lech = caLech((chu) => nhanBaiS03(chu, { _boLuat: ["quang-cao"] }));
  assert.ok(lech.includes("quang-cao-khoang") && lech.includes("bang-gia-co-dong-liet-ke"), `lệch: ${lech.join(", ")}`);
});

test("AC-1 chiều đỏ: bỏ luật tìm → ca bài tìm có chữ bán đỏ gọi tên", () => {
  const lech = caLech((chu) => nhanBaiS03(chu, { _boLuat: ["tim"] }));
  assert.ok(lech.includes("bai-tim-co-chu-ban"), `lệch: ${lech.join(", ")}`);
});

test("AC-1 cụm giá: phần lẻ «3 tỷ 250» không nuốt diện tích hay số phòng (S4 r1, phát hiện t3)", () => {
  assert.equal(nhanBaiS03(chuDocS03("Bán nhà giá 5 tỷ 120m2, 5 tỷ 100m2, 5 tỷ")), null, "một giá nhắc lại kèm diện tích không phải rổ");
  assert.equal(nhanBaiS03(chuDocS03("Bán căn 3 tỷ 12pn, giá 3 tỷ, sổ đỏ")), null);
});

test("AC-1 đối chứng: hàm gốc không lệch ca nào", () => {
  assert.deepEqual(caLech(), []);
});

// AC-2 chiều đỏ của thước (E2): cần tập audit ở research-local của máy thu; máy không có tập thì bỏ qua có tên.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { doNhan, kiemBam, gocMacDinh, TEP_VAO } from "./do-nhan-bai-audit.mjs";
const GOC = (() => { try { return gocMacDinh(); } catch { return null; } })();
const coTap = GOC && TEP_VAO.every((t) => fs.existsSync(path.join(GOC, t)));

test("AC-2 chiều đỏ: hàm nhãn trả null cho mọi bài → thước DUOI NGUONG", { skip: coTap ? false : "không có tập audit ở research-local" }, () => {
  const kq = doNhan(GOC, () => null, chuDocS03);
  assert.equal(kq.dat, false);
  assert.ok(kq.dong_thuan.ti_le < 0.95);
});

test("AC-2 đối chứng: nhanBaiS03 qua ngưỡng trên 198 bản đồng thuận", { skip: coTap ? false : "không có tập audit ở research-local" }, () => {
  const kq = doNhan(GOC, nhanBaiS03, chuDocS03);
  assert.equal(kq.dong_thuan.tong, 198);
  assert.equal(kq.dat, true, JSON.stringify(kq.dong_thuan));
});

test("AC-2 chiều đỏ: băm lệch → thoát 2 gọi tên tệp", { skip: coTap ? false : "không có tập audit ở research-local" }, () => {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), "gt8-bam-"));
  const tep = Object.fromEntries(TEP_VAO.map((t) => [t, { sha256: "0".repeat(64), dong: 0 }]));
  fs.writeFileSync(path.join(tam, "bam.json"), JSON.stringify({ tep }));
  assert.throws(() => kiemBam(GOC, path.join(tam, "bam.json")), (e) => e.maThoat === 2 && e.message.includes(TEP_VAO[0]));
  assert.throws(() => kiemBam(GOC, path.join(tam, "vang.json")), (e) => e.maThoat === 2 && /VANG TEP/.test(e.message));
});

// AC-3 (E3): runTransformZalo trên client giả — chỉ bài một căn thành tin. Không chạm DB.
import { runTransformZalo } from "../transform-zalo.mjs";

const LO_NAM_BAI = [
  { id: "gt8-mot-can", nhan: null },
  { id: "gt8-ro", nhan: "ro" },
  { id: "gt8-quang-cao", nhan: "quang-cao" },
  { id: "gt8-tim-co-ban", nhan: "tim" },
  { id: "gt8-tim-khong-loai", nhan: "tim" },
];
const CHU_LO = {
  "gt8-mot-can": MA_TRAN.find((c) => c.ten === "mot-can-thuong").chu,
  "gt8-ro": MA_TRAN.find((c) => c.ten === "ro-dong-liet-ke").chu,
  "gt8-quang-cao": MA_TRAN.find((c) => c.ten === "quang-cao-khoang").chu,
  "gt8-tim-co-ban": MA_TRAN.find((c) => c.ten === "bai-tim-co-chu-ban").chu,
  "gt8-tim-khong-loai": MA_TRAN.find((c) => c.ten === "tim-thue").chu,
};

/** Client giả: trả bài cho câu nạp staging; câu kiểm lược đồ trả «chưa áp» để transform bỏ các bước phụ; mọi câu khác rỗng. */
function clientGia() {
  const posts = LO_NAM_BAI.map(({ id }) => ({ post_id: id, snapshot_id: "gt8", agent_id: "openclaw-hook", text: CHU_LO[id],
    posted_at: new Date("2026-11-20T08:00:00Z"), group_name: "Nhóm thử GT8", author_hash: "h", sender_name: "A", sender_id: `u-${id}`, conversation_id: "gt8-g1" }));
  const SAI = new Proxy({}, { get: (_, k) => (k === "then" ? undefined : false) });
  return { query: async (sql) => {
    const s = typeof sql === "string" ? sql : sql.text;
    if (/FROM stg_zalo_posts/.test(s) && /DISTINCT ON/.test(s)) return { rows: posts, rowCount: posts.length };
    if (/^\s*(INSERT|UPDATE|DELETE)/i.test(s) && !/RETURNING/i.test(s)) return { rows: [], rowCount: 0 };
    if (/EXISTS|AS ok|to_regclass|bool_or|coalesce\(|count\(/i.test(s) && !/GROUP BY/i.test(s)) return { rows: [SAI], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  } };
}

async function chayLo(opts = {}) {
  let ghi = [];
  const log = [];
  const goc = console.log;
  console.log = (...a) => log.push(a.join(" "));
  try {
    const kq = await runTransformZalo(clientGia(), { ...opts, ghiTin: async (_c, _s, rows) => { ghi = rows; return { reconcile: {} }; }, ganSo: async () => {} });
    return { kq, tinTu: ghi.flatMap((r) => r.post_ids), log };
  } finally { console.log = goc; }
}

test("AC-3 lô năm bài: chỉ bài một căn thành tin; rổ, quảng cáo đếm riêng; bài tìm về Yêu cầu", async () => {
  for (const b of LO_NAM_BAI) assert.equal(nhanBaiS03(chuDocS03(CHU_LO[b.id])), b.nhan, `nhãn ${b.id}`);
  const { kq, tinTu, log } = await chayLo();
  assert.deepEqual(tinTu, ["gt8-mot-can"]);
  assert.equal(kq.bai_ro, 1);
  assert.equal(kq.bai_quang_cao, 1);
  assert.ok(kq.bai_yeu_cau.includes("gt8-tim-co-ban"), "bài tìm có chữ «bán» phải vào bai_yeu_cau");
  assert.ok(kq.bai_yeu_cau.includes("gt8-tim-khong-loai"));
  assert.ok(log.some((l) => l.includes("rổ 1 · quảng cáo 1")), "thiếu dòng log «rổ 1 · quảng cáo 1»");
});

test("AC-3 chiều đỏ: tắt bước nhãn (nhanBai trả null) → rổ thành tin", async () => {
  const { tinTu } = await chayLo({ nhanBai: () => null });
  assert.ok(tinTu.includes("gt8-ro"), "rổ thành tin — đối chứng: không có bước nhãn thì rổ phải thành tin");
  assert.notDeepEqual(tinTu, ["gt8-mot-can"]);
});

// AC-4, AC-5 (E4, E5): phần so thuần của thước DB — lượt thật chạy qua db-thu --chay (lượt s4 hay soát M5).
import { soHaiLuot, nhanTin, canDbThu } from "./do-ro-quang-cao-db.mjs";
const NHAN = new Map([["a", null], ["r", "ro"], ["q", "quang-cao"], ["t", "tim"], ["a2", null]]);
const luot = (song, { visible = song.map((o) => o.offer_id), hang = [] } = {}) => ({ song, visible: new Set(visible), hang: new Set(hang), yeuCau: 0 });

test("AC-4 thước DB: nhánh sạch, rời đều mang nhãn → không rào", () => {
  const nen = luot([{ offer_id: "1", post_ids: ["a"] }, { offer_id: "2", post_ids: ["r"] }, { offer_id: "3", post_ids: ["t"] }, { offer_id: "4", post_ids: ["q", "a2"] }]);
  const nhanh = luot([{ offer_id: "1", post_ids: ["a"] }, { offer_id: "5", post_ids: ["a2"] }]);
  const { s, rao } = soHaiLuot(nen, nhanh, NHAN);
  assert.deepEqual(rao, []);
  assert.deepEqual(s.roi_theo_nhan, { ro: 1, "quang-cao": 1, tim: 1, khong_nhan: 0 });
});

test("AC-4 chiều đỏ: nhánh còn tin toàn rổ (sống, VISIBLE, hạng giá) → CON TIN RO", () => {
  const nen = luot([{ offer_id: "2", post_ids: ["r"] }, { offer_id: "3", post_ids: ["t"] }]);
  const nhanh = luot([{ offer_id: "2", post_ids: ["r"] }, { offer_id: "3", post_ids: ["t"] }], { hang: ["2"] });
  const { s, rao } = soHaiLuot(nen, nhanh, NHAN);
  assert.ok(rao.some((r) => r.startsWith("CON TIN RO")), rao.join(" · "));
  assert.equal(s.nhanh.toan_ro_hang, 1);
});

test("AC-5 chiều đỏ: tin rời không bài nào mang nhãn → ROI KHONG NHAN", () => {
  const nen = luot([{ offer_id: "1", post_ids: ["a"] }, { offer_id: "2", post_ids: ["r"] }, { offer_id: "3", post_ids: ["t"] }]);
  const { rao } = soHaiLuot(nen, luot([]), NHAN);
  assert.ok(rao.includes("ROI KHONG NHAN 1"), rao.join(" · "));
});

test("AC-4 đối chứng rỗng: nền không có tin tìm → DOI CHUNG RONG", () => {
  const { rao } = soHaiLuot(luot([{ offer_id: "2", post_ids: ["r"] }]), luot([]), NHAN);
  assert.ok(rao.some((r) => r.startsWith("DOI CHUNG RONG")));
});

test("AC-4 tin gom một căn + rổ: không toàn rổ; nhãn tin theo ưu tiên", () => {
  assert.deepEqual(nhanTin(["a", "r"], NHAN), { nhan: "ro", toanRo: false });
  assert.deepEqual(nhanTin(["r", "q"], NHAN), { nhan: "quang-cao", toanRo: true });
});

test("AC-4 rào DB: chỉ nhận DB oneinvest_<…>", () => {
  assert.throws(() => canDbThu("postgres://u@h:1/oneinvest"), (e) => e.maThoat === 2);
  assert.doesNotThrow(() => canDbThu("postgres://u@h:1/oneinvest_suite_gt8"));
});
