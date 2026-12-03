// muc-gan.test.mjs — hồ sơ _acceptance/chi-so-muc-gan (DA14), AC-2…AC-4: hàm cảnh báo mức gắn, không DB.
// Mỗi ca dựng ô từ dòng đếm (nguon, vung, loai, muc, n) qua chính dungO của bên ghi, rồi chạy canhBao — fixture không viết tay khuôn
// bên đọc. Chiều đỏ: cùng fixture qua đột biến của chính lib (dotBien), thông điệp ghim tên đột biến.
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { canhBao, congDon, dungO, luiNgay, MUC, NGUONG } from "../lib/muc-gan.mjs";

const D = "2026-11-20";

/** Dòng đếm của một ô: { muc: n }. */
const dong = (nguon, vung, loai, theoMuc) => Object.entries(theoMuc).map(([muc, n]) => ({ nguon, vung, loai, muc, n }));
/** Ô có tỉ lệ cộng dồn mức dự án = p% trên `tong` tin: p% ở mức dự án, phần còn lại ở phường. */
const oDuAn = (p, tong = 100, vung = "vn-hanoi", loai = "apartment", nguon = "S06") =>
  dong(nguon, vung, loai, { du_an: Math.round((tong * p) / 100), phuong: tong - Math.round((tong * p) / 100) });
const ngayLs = (rows, soNgay, { tu = 1 } = {}) =>
  Array.from({ length: soNgay }, (_, i) => ({ ngay: luiNgay(D, tu + i), ...dungO(rows) }));

test("DA14-AC-2 hôm nay 44% so với 7 ngày 50% → đúng một cảnh báo mức dự án, giam 6.0, status warn", () => {
  const ls = ngayLs(oDuAn(50), 7);
  const kq = canhBao(dungO(oDuAn(44)), ls, D);
  assert.equal(kq.canh_bao.length, 1, `một mục canh_bao: ${JSON.stringify(kq.canh_bao)}`);
  const c = kq.canh_bao[0];
  assert.deepEqual([c.nguon, c.vung, c.loai, c.muc, c.hom_nay, c.tb7, c.giam, c.so_ngay], ["S06", "vn-hanoi", "apartment", "du_an", 44, 50, 6, 7]);
});

test("DA14-AC-2 hôm nay 46% (4 điểm) → không cảnh báo", () => {
  const kq = canhBao(dungO(oDuAn(46)), ngayLs(oDuAn(50), 7), D);
  assert.deepEqual(kq.canh_bao, []);
});

test("DA14-AC-2 đúng mép 5,0 điểm (45%) → cảnh báo; đột biến ngưỡng 6 làm ca mép đỏ", () => {
  const ls = ngayLs(oDuAn(50), 7);
  assert.equal(canhBao(dungO(oDuAn(45)), ls, D).canh_bao.length, 1, "mép 5,0 điểm phải cảnh báo");
  assert.equal(canhBao(dungO(oDuAn(44)), ls, D, { dotBien: "nguong-6" }).canh_bao.length, 1, "đột biến nguong-6 vẫn bắt 6 điểm");
  assert.equal(canhBao(dungO(oDuAn(45)), ls, D, { dotBien: "nguong-6" }).canh_bao.length, 0,
    "đột biến nguong-6: ca mép 5,0 điểm không còn cảnh báo — thước bắt được ngưỡng sai");
  assert.equal(NGUONG.diem, 5);
});

test("DA14-AC-3 tin đi từ toà xuống trục và căn → không cảnh báo; đột biến theo-muc-sau-nhat bật đỏ", () => {
  const truoc = dong("S03", "vn-hanoi", "apartment", { toa: 60, du_an: 40 });
  const nay = dong("S03", "vn-hanoi", "apartment", { can: 10, truc: 10, toa: 40, du_an: 40 });
  const ls = ngayLs(truoc, 7);
  assert.deepEqual(canhBao(dungO(nay), ls, D).canh_bao, [], "tỉ lệ cộng dồn không giảm khi tin đi sâu hơn");
  const dot = canhBao(dungO(nay), ls, D, { dotBien: "theo-muc-sau-nhat" }).canh_bao;
  assert.ok(dot.some((c) => c.muc === "toa"), `đột biến theo-muc-sau-nhat phải cảnh báo mức toà: ${JSON.stringify(dot)}`);
});

test("DA14-AC-3 thêm tin vào vùng khác làm dòng gộp cả nước tụt ≥ 5 điểm → không cảnh báo; đột biến canh-bao-gop bật đỏ", () => {
  const hn = oDuAn(80, 100, "vn-hanoi");
  const ls = ngayLs([...hn, ...oDuAn(20, 20, "vn-hcmc")], 7);
  const nay = dungO([...hn, ...oDuAn(20, 200, "vn-hcmc")]);
  const ca = nay.gop.find((c) => c.nguon === "S06" && c.vung === "*" && c.loai === "*");
  assert.ok(congDon(ca)[4] < 50, "dòng gộp cả nước tụt mạnh (đối chứng: fixture có lệch cơ cấu thật)");
  assert.deepEqual(canhBao(nay, ls, D).canh_bao, [], "không ô nhỏ nhất nào tụt");
  const dot = canhBao(nay, ls, D, { dotBien: "canh-bao-gop" }).canh_bao;
  assert.ok(dot.some((c) => c.vung === "*"), `đột biến canh-bao-gop phải cảnh báo dòng gộp: ${JSON.stringify(dot)}`);
});

test("DA14-AC-3 đối chứng dương: ô thật sự mất tin gắn → có cảnh báo trên cùng fixture", () => {
  const ls = ngayLs(dong("S03", "vn-hanoi", "apartment", { toa: 60, du_an: 40 }), 7);
  const kq = canhBao(dungO(dong("S03", "vn-hanoi", "apartment", { toa: 40, du_an: 40, chi_tinh: 20 })), ls, D);
  assert.ok(kq.canh_bao.some((c) => c.muc === "toa"), "tụt thật phải cảnh báo");
});

test("DA14-AC-4 ô 29 tin tụt 20 điểm → o-nho; ô 200 tin với 2 ngày lịch sử → chua-du-ngay; ô 30 tin, 3 ngày → cảnh báo", () => {
  const nho = canhBao(dungO(oDuAn(30, 29)), ngayLs(oDuAn(50, 29), 7), D);
  assert.deepEqual([nho.canh_bao.length, nho.bo_qua["o-nho"], nho.bo_qua["chua-du-ngay"]], [0, 1, 0]);
  const thieu = canhBao(dungO(oDuAn(30, 200)), ngayLs(oDuAn(50, 200), 2), D);
  assert.deepEqual([thieu.canh_bao.length, thieu.bo_qua["o-nho"], thieu.bo_qua["chua-du-ngay"]], [0, 0, 1]);
  const du = canhBao(dungO(oDuAn(30, 30)), ngayLs(oDuAn(50, 30), 3), D);
  assert.equal(du.canh_bao.length, 1, "30 tin, 3 ngày phải cảnh báo");
});

test("DA14-AC-4 ngày D−8 ngoài cửa sổ không vào trung bình; đột biến bo-cua-so đổi trung bình", () => {
  const ls = [...ngayLs(oDuAn(50), 7), { ngay: luiNgay(D, 8), o: dungO(oDuAn(100)).o }];
  const kq = canhBao(dungO(oDuAn(44)), ls, D);
  assert.equal(kq.canh_bao[0]?.tb7, 50, "D−8 không vào trung bình");
  assert.equal(kq.canh_bao[0]?.so_ngay, 7);
  const dot = canhBao(dungO(oDuAn(44)), ls, D, { dotBien: "bo-cua-so" });
  assert.equal(dot.canh_bao[0]?.tb7, 56.3, "đột biến bo-cua-so: trung bình kéo cả D−8 (56,3) — thước bắt được cửa sổ sai");
  assert.ok(ls.some((d) => d.ngay < luiNgay(D, NGUONG.cua_so)));
});

test("DA14-AC-1 dungO: tổng tám ô bằng số tin của ô, dòng gộp bằng tổng ô nhỏ nhất", () => {
  const rows = [...dong("S03", "vn-hanoi", "apartment", { can: 1, toa: 2 }), ...dong("S03", "vn-hcmc", "house", { phuong: 3, khong_kv: 4 })];
  const b = dungO(rows);
  for (const c of [...b.o, ...b.gop]) assert.equal(c.n.reduce((s, x) => s + x, 0), c.tong, `ô ${c.vung}|${c.loai}`);
  const ca = b.gop.find((c) => c.vung === "*" && c.loai === "*");
  assert.deepEqual(ca.n, MUC.map((_, i) => b.o.reduce((s, c) => s + c.n[i], 0)));
  assert.throws(() => dungO([{ nguon: "S03", vung: "x", loai: "y", muc: "la", n: 1 }]), /mức lạ la/);
});
