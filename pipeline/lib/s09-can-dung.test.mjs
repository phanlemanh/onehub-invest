// s09-can-dung.test.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: phần thuần (không DB) của bước căn S09 sau S4 vòng 2.
// Mỗi ca đọc tên phát hiện (t6, t10) trong _acceptance/nap-s09-can-cao-tang-vao-danh-ba/phuong-an-sau-vong-2.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { canChiS09TheoToa, docCoSan, xepCan } from "./s09-can-dung.mjs";
import { tachMaCanS09 } from "./s09-can-cao-tang.mjs";

const LIB = import.meta.dirname;
/** Bản sao s09-can-dung.mjs có một chỗ thay, xoá ngay sau import. */
async function dotBien(tim, thay) {
  const goc = readFileSync(join(LIB, "s09-can-dung.mjs"), "utf8");
  assert.ok(goc.includes(tim), `không thấy chỗ đột biến: ${tim}`);
  const tep = join(LIB, `.dot-bien-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(tep, goc.replace(tim, thay));
  try { return await import(pathToFileURL(tep).href); } finally { rmSync(tep, { force: true }); }
}

// ---- t6 (AC-8, AC-5): căn không trục chỉ có S09 phải còn trong bảng khoá ở lượt hai ----
// Một toà danh bạ, hai mã toà S09 (T1, T2), mỗi mã một căn «A.1+2.05» (tầng ngoài khuôn). Sau lượt một: căn của T1 đã đúc, không trục.
const canT6 = (id) => ({ canId: id, code: "A.1+2.05", tach: tachMaCanS09("A.1+2.05", { tangItem: "1+2" }), trung: false });
const TOA_T6 = new Map([["T1", { tron: true, can: [canT6("c1")] }], ["T2", { tron: true, can: [canT6("c2")] }]]);
const dbT6 = { query: async (sql) => {
  if (/FROM registry_aliases a JOIN buildings/.test(sql)) return { rows: [{ toa_id: "T1", bk: "B" }, { toa_id: "T2", bk: "B" }] };
  if (/FROM units u LEFT JOIN/.test(sql)) return { rows: [{ unit_key: "U1", building_key: "B", floor: null, stack_key: null, ma_khac: null,
    ma_s09: "danh-ba-can/c1", co_khac: false }] };
  if (/FROM stacks s/.test(sql)) return { rows: [] };
  throw new Error(`câu lạ: ${sql}`);
} };
const luotHai = async (m) => {
  const co = await m.docCoSan(dbT6, TOA_T6);
  return [...TOA_T6].flatMap(([id, t]) => m.xepCan(t, co.get(id))).map((x) => `${x.canId}:${x.phan}`);
};
test("AC-8 lượt hai không đúc căn trùng: căn không trục chỉ có S09 vẫn trong bảng khoá", async () => {
  assert.deepEqual(await luotHai({ docCoSan, xepCan }), ["c1:da_co", "c2:trung_khoa"], "đúc căn trùng ở lượt hai");
});
test("AC-8 chiều đỏ: bỏ nạp căn không trục chỉ có S09 thì lượt hai đúc căn trùng", async () => {
  const m = await dotBien("/* DOT-BIEN:bo-nap-khong-truc */ s09 && maS09.has(s09)", "false");
  assert.deepEqual(await luotHai(m), ["c1:da_co", "c2:duc_moi"], "đột biến phải cho ra căn trùng");
});

// ---- t10: căn S09 đã nhận một căn S16 thì cả khoá lẫn mã của nó rời bảng tra ----
test("AC-5 một căn S09 chỉ nhận một căn S16: gỡ cả mục khoá lẫn mục mã", async () => {
  const c = { query: async (sql) => (/to_regclass/.test(sql) ? { rows: [{ t: "v" }] }
    : { rows: [{ unit_key: "U1", building_key: "B", ma: "A.02.01", tang_ten: "02" }, { unit_key: "U2", building_key: "B", ma: "A.02.02", tang_ten: "02" }] }) };
  const b = (await canChiS09TheoToa(c, ["B"])).get("B");
  assert.equal(b.theoKhoa.get("2|1"), "U1");
  assert.equal(b.theoMa.get("A.02.01"), "U1");
  b.go("U1");
  assert.deepEqual([...b.theoKhoa.values(), ...b.theoMa.values()], ["U2", "U2"], "căn đã khớp còn mục tra");
});
