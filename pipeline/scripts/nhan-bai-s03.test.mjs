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
