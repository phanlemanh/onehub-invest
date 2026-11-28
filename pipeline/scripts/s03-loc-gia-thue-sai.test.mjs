// PL44 s03-loc-gia-thue-sai — bốn luật sửa giá thuê sai S03 (AC-1…AC-4). Ma trận viết theo hợp đồng
// _acceptance/s03-loc-gia-thue-sai/contract.md; đối chứng ghim giá trị và phải cho cùng kết quả ở luật PL43 (gốc) lẫn PL44.
// Chiều đỏ: bản sao transform-zalo.mjs có đúng một chỗ đột biến, nạp từ thư mục ẩn `scripts/.slt-dot-*` rồi xoá.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as goc from "../transform-zalo.mjs";

const PIPE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function banDot(a, b) {
  let src = readFileSync(path.join(PIPE, "transform-zalo.mjs"), "utf8");
  assert.ok(src.includes(a), `chỗ đột biến không còn trong transform-zalo.mjs: ${a}`);
  src = src.replace(a, b);
  src = src.replace(/from "\.\/([^"]+)"/g, (_m, rel) => `from ${JSON.stringify(pathToFileURL(path.join(PIPE, rel)).href)}`);
  const dir = mkdtempSync(path.join(PIPE, "scripts", ".slt-dot-pl44-"));
  const f = path.join(dir, "transform-zalo.mjs");
  writeFileSync(f, src);
  try {
    return await import(pathToFileURL(f).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Đường đọc một bài như transform S03: parsePost → suyLoai → chinhLoaiThueTy → lyDoGiaPhiLy. Nhóm «cả hai». */
const doc = (m, text, luat) => {
  const pr = m.parsePost(text, { luat });
  const r = m.suyLoai({ ...pr }, text, "ca-hai", null, { pl43: luat });
  const q = { ...pr, kind: r.kind };
  if (q.kind) m.chinhLoaiThueTy(q, text, luat);
  const lyDo = q.kind ? m.lyDoGiaPhiLy(q) : null;
  return { kind: lyDo ? null : q.kind, nguon: lyDo ?? r.nguon, gia: pr.priceVnd };
};

/** So ma trận [câu, khoá, kỳ vọng]; lệch thì ném «<tên>: «câu» …» gọi tên mọi câu lệch. */
function kiem(m, ten, maTran, luat, lay) {
  const lech = [];
  for (const [cau, can] of maTran) {
    const co = lay(doc(m, cau, luat));
    if (co !== can) lech.push(`«${cau}» ra ${co}, cần ${can}`);
  }
  if (lech.length) throw new Error(`${ten}: ${lech.join(" · ")}`);
}
const gia = (r) => r.gia;
const nguon = (r) => r.nguon;

// ---------- AC-1: «XtrY» trước dấu chấm, phẩy ----------
const AC1 = [["Sẵn Stu kệ bếp Ori 5tr3. Lh", 5_300_000], ["1PN+ NTCB 6tr5, 1/12 ở được", 6_500_000], ["2PN full 7tr5 ạ", 7_500_000]];
// Đối chứng ghim: luật PL43 đọc ra đúng các số này, luật PL44 không được đổi.
const AC1_DC = [["6tr50 full", 6_500_000], ["2tr5.000", 2_000_000], ["5tr", 5_000_000]];

test("PL44-AC-1 giá «XtrY» trước dấu câu đọc đủ phần lẻ; đối chứng giữ kết quả luật PL43", () => {
  kiem(goc, "PL44-AC-1", AC1, goc.LUAT_PL44, gia);
  kiem(goc, "PL44-AC-1 đối chứng (PL44)", AC1_DC, goc.LUAT_PL44, gia);
  kiem(goc, "PL44-AC-1 đối chứng (PL43)", AC1_DC, goc.LUAT_PL43, gia);
  // Chiều đỏ bằng cờ: luật PL43 đọc «5tr3.» thành 5 triệu, «6tr5,» thành 6 triệu.
  assert.throws(() => kiem(goc, "PL44-AC-1 luật PL43", AC1, goc.LUAT_PL43, gia), /«Sẵn Stu kệ bếp Ori 5tr3\. Lh» ra 5000000.*«1PN\+ NTCB 6tr5, 1\/12 ở được» ra 6000000/);
});

test("chiều đỏ PL44-AC-1: trả đuôi cũ (?![\\d.,]) thì ca «6tr5,» đỏ gọi tên câu", async () => {
  const m = await banDot(String.raw`tr(\d{1,2})(?!\d|[.,]\d)`, String.raw`tr(\d{1,2})(?![\d.,])`);
  assert.throws(() => kiem(m, "PL44-AC-1", AC1, m.LUAT_PL44, gia), /PL44-AC-1: .*«1PN\+ NTCB 6tr5, 1\/12 ở được» ra 6000000/);
});

// ---------- AC-2: «NtỷYYY» có chữ đứng sau ----------
const AC2 = [["Giá : 1tỷ480 Nội thất full", 1_480_000_000], ["Hàng Bán S105 1pn+ Giá 1ty980 Nội thất CĐT", 1_980_000_000], ["Giá 2ty620 nét", 2_620_000_000]];
const AC2_DC = [["3 tỷ 2 ngủ", 3_000_000_000], ["8 tỷ 4 tầng", 8_000_000_000], ["2ty450", 2_450_000_000]];

test("PL44-AC-2 giá «NtỷYYY» có chữ sau đọc đủ phần lẻ; đối chứng giữ kết quả luật PL43", () => {
  kiem(goc, "PL44-AC-2", AC2, goc.LUAT_PL44, gia);
  kiem(goc, "PL44-AC-2 đối chứng (PL44)", AC2_DC, goc.LUAT_PL44, gia);
  kiem(goc, "PL44-AC-2 đối chứng (PL43)", AC2_DC, goc.LUAT_PL43, gia);
  assert.throws(() => kiem(goc, "PL44-AC-2 luật PL43", AC2, goc.LUAT_PL43, gia), /«Giá : 1tỷ480 Nội thất full» ra 1000000000/);
});

test("chiều đỏ PL44-AC-2: trả n\\b thì ca «1tỷ480 Nội» đỏ gọi tên câu", async () => {
  const m = await banDot(String.raw`|n(?![\p{L}])|ng|`, String.raw`|n\b|ng|`);
  assert.throws(() => kiem(m, "PL44-AC-2", AC2, m.LUAT_PL44, gia), /PL44-AC-2: «Giá : 1tỷ480 Nội thất full» ra 1000000000/);
});

// ---------- AC-3: thuê 100 triệu–1 tỷ không ghi tháng không thành tin ----------
// Câu thật đầy đủ của bài «cắt 700tr» (hợp đồng trích phần đầu): số đọc làm giá là «- 700tr» ở vế sau.
const AC3 = [
  ["Căn 2n era lankmark cắt 700tr Thanh toán tiến độ . Gốc 4.630 - 700tr = 3.930 Ib ngay cho e", "thue-tren-100-trieu"],
  ["Studio London cắt 600 tr gần hết thu 150 tr", "thue-tren-100-trieu"],
  ["chủ làm nội thất 400triệu 2n2vs", "thue-tren-100-trieu"],
];
// Tám đối chứng ghim nguồn loại của luật PL43: sáu câu có đơn vị tháng (bốn dạng viết) vẫn là tin thuê, «7tr» dưới ngưỡng,
// «1,2 tỷ» đi đường thuê-từ-1-tỷ cũ (đổi sang bán).
const AC3_DC = [
  ["Villa T13 8PN Giá 100tr/ tháng", "don-vi-gia"],
  ["cho thuê biệt thự 120 triệu/tháng", "chu-bai"],
  ["Biệt thự full đồ 150tr/th", "don-vi-gia"],
  ["shophouse 200tr/thang", "don-vi-gia"],
  ["nhà phố 180 triệu 1 tháng", "don-vi-gia"],
  ["biệt thự 130tr mỗi tháng", "don-vi-gia"],
  ["Studio 7tr full", "don-vi-gia"],
  ["cho thuê nhà 1,2 tỷ", "chu-bai"],
];
const AC3_LOAI = [["Villa T13 8PN Giá 100tr/ tháng", "rent_lt"], ["cho thuê biệt thự 120 triệu/tháng", "rent_lt"], ["Biệt thự full đồ 150tr/th", "rent_lt"],
  ["shophouse 200tr/thang", "rent_lt"], ["nhà phố 180 triệu 1 tháng", "rent_lt"], ["biệt thự 130tr mỗi tháng", "rent_lt"], ["Studio 7tr full", "rent_lt"],
  ["cho thuê nhà 1,2 tỷ", "sale"]];
const loai = (r) => r.kind;

test("PL44-AC-3 tin thuê 100 triệu–1 tỷ không ghi tháng không thành tin; tám đối chứng giữ kết quả luật PL43", () => {
  kiem(goc, "PL44-AC-3", AC3, goc.LUAT_PL44, nguon);
  kiem(goc, "PL44-AC-3 bỏ hẳn", AC3.map(([c]) => [c, null]), goc.LUAT_PL44, loai);
  for (const luat of [goc.LUAT_PL44, goc.LUAT_PL43]) {
    kiem(goc, "PL44-AC-3 đối chứng nguồn", AC3_DC, luat, nguon);
    kiem(goc, "PL44-AC-3 đối chứng loại", AC3_LOAI, luat, loai);
  }
  // Chiều đỏ bằng cờ: luật PL43 để cả ba bài bán thành tin thuê.
  kiem(goc, "PL44-AC-3 luật PL43", AC3.map(([c]) => [c, "rent_lt"]), goc.LUAT_PL43, loai);
});

// S4 vòng 1, Ngoài (GS phán sửa trong hàng): đơn vị tháng viết «/thg» hay giá viết bằng đồng. DB máy thu 28/11: một bài thật duy
// nhất dạng này («BH9A (80m2x 2 tầng=160m2) Giá 25tr/thg», dưới 100 triệu); 0 bài 100 triệu–1 tỷ bị P3 bỏ mà có đơn vị tháng. Ca
// giữ khuôn bài thật, nâng giá vào khoảng.
const AC3_THANG_THEM = [
  ["BH9A (80m2x 2 tầng=160m2) Giá 250tr/thg Đóng 3 cọc", "rent_lt"],
  ["Biệt thự full đồ 150tr/thg", "rent_lt"],
  ["nhà phố 180tr 1 thg", "rent_lt"],
  ["Cho thuê biệt thự 150.000.000đ/tháng", "rent_lt"],
  ["shophouse 200.000.000 vnđ/tháng", "rent_lt"],
  ["Cho thuê villa 120.000.000/th", "rent_lt"],
];

test("PL44-AC-3 đơn vị tháng «/thg» và giá viết bằng đồng: tin thuê thật giữ nguyên", () => {
  kiem(goc, "PL44-AC-3 tháng thêm", AC3_THANG_THEM, goc.LUAT_PL44, loai);
  // «24 tháng» không gắn giá không phải đơn vị tháng: bài bán vẫn bị bỏ.
  kiem(goc, "PL44-AC-3 tháng không gắn giá", [["Căn 2n tặng thêm 24 tháng phí quản lý, thu 150tr", "thue-tren-100-trieu"]], goc.LUAT_PL44, nguon);
});

test("chiều đỏ PL44-AC-3 tháng thêm: biểu thức tháng chỉ nhận «tr/triệu» thì ca giá đồng đỏ gọi tên câu", async () => {
  const m = await banDot(String.raw`(?:\d(?:[.,]\d+)?\s*(?:tr|triệu)|\d{1,3}(?:[.,]\d{3}){2,}\s*(?:đồng|đ|vnđ|vnd)?)\s*(?:\/`, String.raw`(?:\d(?:[.,]\d+)?\s*(?:tr|triệu))\s*(?:\/`);
  assert.throws(() => kiem(m, "PL44-AC-3 tháng thêm", AC3_THANG_THEM, m.LUAT_PL44, loai), /PL44-AC-3 tháng thêm: .*«Cho thuê biệt thự 150\.000\.000đ\/tháng» ra null/);
});

test("chiều đỏ PL44-AC-3: bỏ điều kiện «không N tr/tháng» thì các đối chứng có tháng đỏ gọi tên câu", async () => {
  const m = await banDot("\n    && !THUE_THANG.test(gatSo(text))) pr.giaPhiLy", ") pr.giaPhiLy");
  assert.throws(() => kiem(m, "PL44-AC-3 đối chứng loại", AC3_LOAI, m.LUAT_PL44, loai),
    /PL44-AC-3 đối chứng loại: «cho thuê biệt thự 120 triệu\/tháng» ra null.*«shophouse 200tr\/thang» ra null/);
});

// ---------- AC-4: «khách N nữ/nam» là Yêu cầu ----------
const AC4 = [["khách 1 nữ ở 1pn+ tài chính 7-7.5tr", "yeu-cau"], ["KH 1 nữ 1/12 in Stu full 7tr khu tropical", "yeu-cau"], ["Khách 1 nữ chốt onl 1PN+ full 8tr", "yeu-cau"]];
const AC4_DC = [["Sẵn stu bếp rèm Khu ORI 5tr/th, nhận khách 1 nữ đi làm", "rent_lt"], ["Studio 6tr ưu tiên khách 1 nữ", "rent_lt"]];

test("PL44-AC-4 câu tìm «khách N nữ» là Yêu cầu; «nhận/ưu tiên khách 1 nữ» vẫn là tin rao", () => {
  kiem(goc, "PL44-AC-4", AC4, goc.LUAT_PL44, nguon);
  kiem(goc, "PL44-AC-4 đối chứng", AC4_DC, goc.LUAT_PL44, loai);
  kiem(goc, "PL44-AC-4 đối chứng (PL43)", AC4_DC, goc.LUAT_PL43, loai);
  assert.throws(() => kiem(goc, "PL44-AC-4 luật PL43", AC4, goc.LUAT_PL43, nguon), /«khách 1 nữ ở 1pn\+ tài chính 7-7\.5tr» ra don-vi-gia/);
  // Nhánh data-flow và laYeuCau đi cùng luật.
  assert.equal(goc.laYeuCau("KH 1 nữ 1/12 in Stu full 7tr khu tropical", goc.LUAT_PL44), true);
  assert.equal(goc.laYeuCau("Studio 6tr ưu tiên khách 1 nữ", goc.LUAT_PL44), false);
});

test("chiều đỏ PL44-AC-4: bỏ phần loại «nhận/ưu tiên» thì đối chứng đỏ gọi tên câu", async () => {
  const m = await banDot(String.raw`(?<!(?:nhận|ưu\s*tiên|cho|đón|chỉ)\s+)`, "");
  assert.throws(() => kiem(m, "PL44-AC-4 đối chứng", AC4_DC, m.LUAT_PL44, loai),
    /PL44-AC-4 đối chứng: «Sẵn stu bếp rèm Khu ORI 5tr\/th, nhận khách 1 nữ đi làm» ra null.*«Studio 6tr ưu tiên khách 1 nữ» ra null/);
});

test("PL44 mặc định: đường S03 thật dùng LUAT_PL44; parsePost, laYeuCau trần giữ luật cũ (S05, đọc ảnh)", () => {
  assert.deepEqual(Object.keys(goc.LUAT_PL44).sort(), [...Object.keys(goc.LUAT_PL43), "giaTrLe", "giaTyLe", "khachNuNam", "thueTren100"].sort());
  assert.equal(goc.suyLoai(goc.parsePost("KH 1 nữ 1/12 in Stu full 7tr khu tropical", { luat: goc.LUAT_PL44 }), "KH 1 nữ 1/12 in Stu full 7tr khu tropical", "ca-hai").nguon, "yeu-cau");
  assert.equal(goc.parsePost("1PN+ NTCB 6tr5, 1/12 ở được").priceVnd, 6_000_000, "parsePost trần đổi luật");
  assert.equal(goc.laYeuCau("KH 1 nữ 1/12 in Stu"), false, "laYeuCau trần đổi luật");
  const pr = { kind: "rent_lt", priceVnd: 400_000_000 };
  goc.chinhLoaiThueTy(pr, "chủ làm nội thất 400triệu 2n2vs");
  assert.equal(goc.lyDoGiaPhiLy(pr), "thue-tren-100-trieu", "chinhLoaiThueTy mặc định không theo luật PL44");
});
