// che-ten.test.mjs — E11 BT4 lần 1 (claudedp-2512-8): cheTen miễn che CHỈ khi tên
// là khoá của HOP_DONG.nguon hay HOP_DONG.khongThu; tên lạ dạng sNN-<việc> thay TRỌN tên.
import test from "node:test";
import assert from "node:assert/strict";
import { cheTen } from "../kiem.mjs";
import { HOP_DONG, KHOA_SNN } from "../hop-dong.mjs";

const bang = new Map([
  ["bo-thu-gia-thu-nhat", "S01"], // tên máy-kiểm thứ nhất của S01 (khoá bảng)
  ["bo-thu-gia-thu-hai", "S01"],
  ["ten-tu-dau-cua-thu-nhat", "S01"], // kiểm từ-đầu ≥3 chữ
]);

test("khoá bảng dạng sNN-… vẫn GIỮ NGUYÊN (miễn che)", () => {
  const cacTen = new Map([...bang, ...Object.keys(HOP_DONG.nguon).map((k) => [k, null]), ["s99-khong-trong-bang", null]]);
  const chu = "wrapper đọc state s09-danh-ba rồi gọi nguồn s99-khong-trong-bang";
  const kq = cheTen(chu, cacTen);
  assert.ok(kq.includes("s09-danh-ba"), `khoá bảng không bị che:\n${kq}`);
  assert.ok(!kq.includes("s99-khong-trong-bang"), "tên lạ sNN phải bị thay trọn tên");
});

test("tên lạ sNN-… KHÔNG trong bảng → thay trọn tên bằng «nguồn ẩn»", () => {
  const cacTen = new Map([["s42-gia-het", null]]);
  const kq = cheTen("đọc bản của s42-gia-het trong kho", cacTen);
  assert.ok(!kq.includes("s42-gia-het"), `tên lạ phải bị thay:\n${kq}`);
  assert.ok(kq.includes("nguồn ẩn"), `phải thay bằng «nguồn ẩn»:\n${kq}`);
});

test("tên lạ sNN-… trong sổ có mã → thay trọn tên bằng mã S0x", () => {
  const cacTen = new Map([["s42-gia-het", "S42"]]);
  const kq = cheTen("đọc bản của s42-gia-het trong kho", cacTen);
  assert.ok(!kq.includes("s42-gia-het"), "tên lạ phải bị thay");
  assert.ok(kq.includes("S42"), `phải thay bằng mã sổ:\n${kq}`);
});

test("tên thật có mã S0x vẫn che như cũ; từ-đầu ba chữ chỉ khớp khi đứng riêng", () => {
  const cacTen = new Map([
    ["ten-chua-tu-dau-dai", "S05"],
    ["tu-dau", "S05"],
  ]);
  const kq = cheTen("bản của ten-chua-tu-dau-dai và tu-dau ở đây", cacTen);
  assert.ok(!kq.includes("ten-chua-tu-dau-dai"), "tên dài phải bị che");
  assert.ok(kq.includes("S05"), `phải thay bằng mã:\n${kq}`);
  void KHOA_SNN;
});
