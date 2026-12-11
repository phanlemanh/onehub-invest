// che-chua-khoa-anh.test.mjs — hồ sơ che-nguon-chua-khoa-anh (AC2 bước che chừa khoá ảnh): E1 · AC-1, E2 · AC-2 (hàm sinh khoá và
// tên tệp sạch theo từ điển), E4 · AC-4, E5 · AC-5, E6 · AC-6 (bước che và bộ chặn HT26 chừa hai ô khoá ảnh). Thuần: không DB, không
// cloud; syncOnce chạy khô với DB giả. Tên nguồn: chuỗi BỊA; thông điệp ca không in token.
//   node --test pipeline/tests/che-chua-khoa-anh.test.mjs
import { strict as assert } from "node:assert";
import { test } from "node:test";

import * as lib from "../lib/anh-cong-khai.mjs";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { banSaoMoDun } from "./fixtures/ban-sao-mo-dun.mjs";

const URL_LIB = new URL("../lib/anh-cong-khai.mjs", import.meta.url);
const KHUON_KHOA = /^[A-Za-z0-9_-]{22}$/;
const KHUON_TEP = /^[A-Za-z0-9_-]{22}\.webp$/;

// ───── AC-1, AC-2: hàm sinh ─────

// Từ điển BỊA: một tên mỗi độ dài 3 · 4 · 5 · 7 ký tự, một tên có dấu (gập thành «daqv»), một tên vắt qua đuôi «.webp».
const TU_DIEN = [
  { code: "S97", realName: "Qvx", wholeOnly: false },
  { code: "S97", realName: "Kjwz", wholeOnly: false },
  { code: "S97", realName: "Hrtmy", wholeOnly: false },
  { code: "S96", realName: "Pzgfncv", wholeOnly: false },
  { code: "S95", realName: "Đàqv", wholeOnly: false },
  { code: "S94", realName: "zq.webp", wholeOnly: false },
];
const SACH = "C".repeat(22);
const dem = (s) => s.length;

/** Chuỗi 22 ký tự đặt `bien` ở đầu, giữa hay cuối; biến thể 3 ký tự chỉ trúng khi đứng riêng nên kẹp «-». */
function oKhoa(bien, viTri) {
  const b = bien.length < 4 ? (viTri === "dau" ? `${bien}-` : viTri === "cuoi" ? `-${bien}` : `-${bien}-`) : bien;
  const con = 22 - dem(b);
  if (viTri === "dau") return b + "B".repeat(con);
  if (viTri === "cuoi") return "B".repeat(con) + b;
  const t = Math.floor(con / 2);
  return "B".repeat(t) + b + "B".repeat(con - t);
}
const hoaThuong = (s, kieu) => (kieu === "thuong" ? s.toLowerCase() : [...s].map((c, i) => (i % 2 ? c.toLowerCase() : c.toUpperCase())).join(""));

/** Bộ sinh tiêm trả lần lượt các chuỗi trong `ds` (hết thì lặp chuỗi cuối), đếm số lần gọi. */
function boSinh(ds) {
  const b = () => ds[Math.min(b.n++, ds.length - 1)];
  b.n = 0;
  return b;
}

// Ma trận viết trước: (biến thể 3 · 4 · 5 · ≥6) × (đầu · giữa · cuối) × (thường · hoa lẫn), cho cả hai hàm.
const BIEN = [["3", "qvx"], ["4", "kjwz"], ["5", "hrtmy"], ["≥6", "pzgfncv"]];
const MA_TRAN = [];
for (const [doDai, bien] of BIEN) for (const viTri of ["dau", "giua", "cuoi"]) for (const kieu of ["thuong", "hoa-lan"]) {
  MA_TRAN.push({ ten: `${doDai} ký tự · ${viTri} · ${kieu}`, ban: oKhoa(hoaThuong(bien, kieu), viTri) });
}
// Review Focus 1: tên có dấu gập thành chữ không dấu trong khoá.
MA_TRAN.push({ ten: "tên có dấu gập vào khoá", ban: oKhoa("DaQv", "giua") });

/** Một ô: trả null khi đạt, chuỗi lỗi khi không. */
function kiemO(mod, ham, khuon, ban, duoi) {
  const sinh = boSinh([ban, SACH]);
  const ra = mod[ham](TU_DIEN, { ngauNhien: sinh });
  if (findSourceNames(`${ban}${duoi}`, TU_DIEN).length === 0) return "ô hỏng: chuỗi cấy không trùng tên nguồn nào";
  if (findSourceNames(ra, TU_DIEN).length) return `${ham} trả chuỗi trùng tên nguồn — thiếu bước sinh lại`;
  if (!khuon.test(ra)) return `${ham} trả chuỗi sai khuôn`;
  if (sinh.n !== 2) return `${ham} gọi bộ sinh ${sinh.n} lần, cần đúng 2 (sinh lại một lần)`;
  return null;
}

test("AC2-AC-1 sinh lại: ma trận biến thể × vị trí × hoa thường, mỗi ô sạch đúng khuôn sau đúng 2 lần sinh", () => {
  for (const { ten, ban } of MA_TRAN) {
    assert.ok(KHUON_KHOA.test(ban), `ô ${ten}: chuỗi cấy phải đúng khuôn 22 ký tự`);
    assert.equal(kiemO(lib, "khoaCongKhai", KHUON_KHOA, ban, ""), null, `AC2-AC-1 khoaCongKhai · ${ten}`);
    assert.equal(kiemO(lib, "tenTep", KHUON_TEP, ban, ".webp"), null, `AC2-AC-1 tenTep · ${ten}`);
  }
});

test("AC2-AC-1 sinh lại: tên tệp mà tên nguồn vắt qua đuôi «.webp» cũng sinh lại", () => {
  const ban = "B".repeat(20) + "zq";
  assert.equal(findSourceNames(ban, TU_DIEN).length, 0, "phần khoá một mình không trúng");
  assert.equal(kiemO(lib, "tenTep", KHUON_TEP, ban, ".webp"), null, "AC2-AC-1 tenTep · vắt qua đuôi .webp");
});

test("AC2-AC-1 chiều đỏ: bản sao bỏ vòng sinh lại thì ô ma trận hỏng, thông điệp nêu «sinh lại»", async () => {
  const hong = await banSaoMoDun(URL_LIB, "    if (findSourceNames(s, entries).length === 0) return s;", "    return s;");
  for (const { ten, ban } of MA_TRAN) {
    for (const [ham, khuon, duoi] of [["khoaCongKhai", KHUON_KHOA, ""], ["tenTep", KHUON_TEP, ".webp"]]) {
      const loi = kiemO(hong, ham, khuon, ban, duoi);
      assert.ok(loi && loi.includes("sinh lại"), `AC2-AC-1 chiều đỏ · ${ham} · ${ten}: bản sao bỏ vòng sinh lại phải hỏng, có «${loi}»`);
    }
  }
});

test("AC2-AC-2 từ điển rỗng ném, bộ sinh không được gọi", () => {
  for (const ham of ["khoaCongKhai", "tenTep"]) {
    const sinh = boSinh([SACH]);
    assert.throws(() => lib[ham]([], { ngauNhien: sinh }), /từ điển tên nguồn rỗng/, `AC2-AC-2 ${ham}`);
    assert.equal(sinh.n, 0, `AC2-AC-2 ${ham}: không sinh khi từ điển rỗng`);
  }
});

test("AC2-AC-2 luôn trúng ném sau trần, thông điệp nêu số lần; đối chứng dương: sạch ngay → 1 lần sinh", () => {
  assert.equal(lib.TRAN_SINH, 64);
  for (const ham of ["khoaCongKhai", "tenTep"]) {
    const sinh = boSinh([oKhoa("hrtmy", "giua")]);
    assert.throws(() => lib[ham](TU_DIEN, { ngauNhien: sinh }), (e) => e.message.includes("64") && e.message.includes("sinh lại"), `AC2-AC-2 ${ham}`);
    assert.equal(sinh.n, 64, `AC2-AC-2 ${ham}: bộ sinh gọi đúng trần lần`);
    const sach = boSinh([SACH]);
    lib[ham](TU_DIEN, { ngauNhien: sach });
    assert.equal(sach.n, 1, `AC2-AC-2 ${ham}: chuỗi sạch ngay chỉ sinh một lần`);
  }
});
