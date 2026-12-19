// s09-can-s08-sau.test.mjs — DA43 AC-8 (vòng 2 t15): bước S08 chạy sau toà chỉ có S09 (phần thuần, keHoachDung). Không DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { keHoachDung } from "./danh-ba-vat-the.mjs";

const LIB = import.meta.dirname;

// ---- t15 (AC-8): S08 đến sau toà chỉ có S09 ----
test("AC-8 S08 đến sau toà chỉ có S09: dùng lại toà, trục, căn S09; căn S08 riêng vào cùng toà", () => {
  const s09TheoKhu = new Map([[7, { toa: new Map([["E8", "B9"]]), truc: new Map([["B9|1", "S9"]]), can: new Map([["B9|2|1", "U9"]]) }]]);
  let n = 0;
  const kh = keHoachDung({ dongS08: ["E8.02.01", "E8.04.02"].map((m) => ({ project_id: "q8", product_code: m, khu_id: 7, iso: "VN-HN" })),
    biDanh: new Map(), taoKhoa: (t) => `${t}_${++n}`, s09TheoKhu });
  assert.deepEqual(kh.toa.map((t) => [t.key, t.moi]), [["B9", false]], "thứ tự: S08 đúc toà thứ hai");
  assert.deepEqual(kh.can.map((u) => [u.key, u.moi, u.truc_key, u.tang]), [["U9", false, "S9", "2"], ["unt_2", true, "stk_1", "4"]],
    "thứ tự: S08 đúc căn thứ hai cho căn S09 có sẵn");
});
test("AC-8 hai mã S08 không cùng nhận một căn S09", () => {
  const s09TheoKhu = new Map([[7, { toa: new Map([["E8", "B9"]]), truc: new Map([["B9|1", "S9"]]), can: new Map([["B9|2|1", "U9"]]) }]]);
  const kh = keHoachDung({ dongS08: ["E8.02.01", "E80201"].map((m) => ({ project_id: "q8", product_code: m, khu_id: 7, iso: "VN-HN" })),
    biDanh: new Map(), s09TheoKhu });
  assert.equal(kh.can.filter((u) => u.key === "U9").length, 1);
});
test("AC-8 hai dự án S08 cùng tên toà: chỉ một nhận toà S09, dự án kia đúc toà riêng", () => {
  const s09TheoKhu = new Map([[7, { toa: new Map([["E8", "B9"]]), truc: new Map(), can: new Map() }]]);
  const kh = keHoachDung({ dongS08: ["q8", "q9"].map((p) => ({ project_id: p, product_code: "E8.02.01", khu_id: 7, iso: "VN-HN" })),
    biDanh: new Map(), s09TheoKhu });
  assert.deepEqual(kh.toa.map((t) => [t.project_id, t.key === "B9"]), [["q8", true], ["q9", false]]);
});
test("AC-8 chiều đỏ: bỏ tra S09 ở bước S08 thì S08 đến sau đúc toà thứ hai", async () => {
  const goc = readFileSync(join(LIB, "danh-ba-vat-the.mjs"), "utf8");
  const tim = "/* DOT-BIEN:bo-tra-s09-o-s08 */ s09TheoKhu.get(d.khu_id)";
  assert.ok(goc.includes(tim), "không thấy chỗ đột biến");
  const tep = join(LIB, `.dot-bien-${process.pid}-s08.mjs`);
  writeFileSync(tep, goc.replace(tim, "null"));
  let hong;
  try { hong = await import(pathToFileURL(tep).href); } finally { rmSync(tep, { force: true }); }
  const s09TheoKhu = new Map([[7, { toa: new Map([["E8", "B9"]]), truc: new Map(), can: new Map() }]]);
  const kh = hong.keHoachDung({ dongS08: [{ project_id: "q8", product_code: "E8.02.01", khu_id: 7, iso: "VN-HN" }], biDanh: new Map(), s09TheoKhu });
  assert.equal(kh.toa[0].moi, true, "đột biến phải đúc toà thứ hai");
});
