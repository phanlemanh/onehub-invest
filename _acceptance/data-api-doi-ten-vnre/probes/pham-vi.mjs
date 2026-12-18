#!/usr/bin/env node
// PB36 (data-api-doi-ten-vnre) E7 — AC-6 và E10 — AC-8: phạm vi của diff so với main đã lấy vào nhánh (merge-base).
// AC-6: dưới data-api/src (cả dòng thêm lẫn dòng xoá) chỉ nhận dòng đổi là (a) chú thích, (b) hằng khuôn khoá của src/lib/khoa-khach.ts, (c) dòng mà
// mọi chuỗi bị đổi có bản cũ khớp tên cũ (chuỗi trong nháy, hay dòng nằm trọn trong một template literal). Mọi dòng đổi
// khác — kể cả một chuỗi đường route, mã lỗi, tên header — là lỗi gọi tên tệp:dòng.
// AC-8: không chạm db/**, app/src/app/**, app/src/components/**; không thêm hay bớt role onehub_data_api.
// Chiều đỏ: cùng hàm soát chạy trên một diff dựng sẵn có một dòng đổi logic, một chuỗi route bị sửa, một tệp db/ bị chạm.
import { execFileSync } from "node:child_process";

const GOC = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const TEN_CU = new RegExp(["one" + "hub", "oh" + "k_"].join("|"), "i");
const ROLE = "onehub" + "_data_api";

const laChuThich = (l) => /^\s*(\/\/|\/\*|\*|\*\/)/.test(l) || /^\s*$/.test(l);
const HANG_KHUON = /^export const (TIEN_TO_KHOA|TIEN_TO_KHOA_THU|DO_DAI_TIEN_TO_LUU|DO_DAI_TIEN_TO_LUU_THU|KHUON_KHOA_THAT|KHUON_KHOA_THU|KHUON_KHOA) = /;
const chuoi = (l) => [...l.matchAll(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g)].map((m) => m[0]);
const khung = (l) => l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');

/** Dòng (đánh số từ 1) nằm trọn trong một template literal của tệp: bắt đầu trong template và không chứa dấu ` nào. */
function dongTrongTemplate(noiDung) {
  const trong = new Set();
  let mo = false;
  noiDung.split("\n").forEach((l, i) => {
    const soNhay = (l.match(/(?<!\\)`/g) ?? []).length;
    if (mo && soNhay === 0) trong.add(i + 1);
    if (soNhay % 2 === 1) mo = !mo;
  });
  return trong;
}

/** Tách diff -U0 thành các khúc {tep, bo:[dòng], soCu:[số dòng cũ], them:[{dong, so}]} . */
function tachKhuc(diff) {
  const khuc = [];
  let tep = null;
  let k = null;
  let soMoi = 0;
  let soCu = 0;
  for (const l of diff.split("\n")) {
    if (l.startsWith("+++ ")) { tep = l.slice(4).replace(/^b\//, ""); continue; }
    if (l.startsWith("--- ") || l.startsWith("diff ") || l.startsWith("index ")) continue;
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) { k = { tep, bo: [], soCu: [], them: [] }; khuc.push(k); soCu = Number(h[1]); soMoi = Number(h[2]); continue; }
    if (!k) continue;
    if (l.startsWith("-")) { k.bo.push(l.slice(1)); k.soCu.push(soCu++); }
    else if (l.startsWith("+")) k.them.push({ dong: l.slice(1), so: soMoi++ });
  }
  return khuc;
}

/** Soát AC-6 trên diff của data-api/src; `docTep(tep)` trả nội dung mới của tệp. */
export function soatAc6(diff, docTep) {
  const loi = [];
  for (const k of tachKhuc(diff)) {
    if (!k.tep?.startsWith("data-api/src/")) continue;
    const trongTpl = dongTrongTemplate(docTep(k.tep));
    const boCoTenCu = k.bo.some((b) => TEN_CU.test(b));
    k.them.forEach((t, i) => {
      const l = t.dong;
      if (laChuThich(l)) return;
      if (k.tep === "data-api/src/lib/khoa-khach.ts" && HANG_KHUON.test(l.trim())) return;
      if (trongTpl.has(t.so)) {
        if (boCoTenCu) return;
        loi.push(`AC-6 dòng đổi ngoài phạm vi: ${k.tep}:${t.so}`);
        return;
      }
      const cu = k.bo.length === k.them.length ? k.bo[i] : k.bo.find((b) => khung(b) === khung(l));
      if (cu !== undefined && khung(cu) === khung(l)) {
        const a = chuoi(cu);
        const b = chuoi(l);
        if (a.length === b.length && a.every((x, j) => x === b[j] || TEN_CU.test(x))) return;
      }
      loi.push(`AC-6 dòng đổi ngoài phạm vi: ${k.tep}:${t.so}`);
    });
    // Dòng xoá (Trong-1, Cổng Bằng chứng vòng 1): khúc một-đổi-một thì mỗi dòng xoá đã được so cùng dòng thêm ở trên.
    // Còn lại, dòng xoá không ghép được với dòng thêm cùng khung (xoá thuần, hay khúc xoá nhiều hơn thêm) chỉ được là chú
    // thích, dòng trống, hay hằng khuôn khoá cũ của khoa-khach.ts — mọi dòng xoá khác gọi tên tệp:-dòng cũ.
    if (k.bo.length === k.them.length) continue;
    const conThem = k.them.map((t) => khung(t.dong));
    k.bo.forEach((b, i) => {
      const j = conThem.indexOf(khung(b));
      if (j >= 0) { conThem.splice(j, 1); return; }
      if (laChuThich(b)) return;
      if (k.tep === "data-api/src/lib/khoa-khach.ts" && HANG_KHUON.test(b.trim())) return;
      loi.push(`AC-6 dòng xoá ngoài phạm vi: ${k.tep}:-${k.soCu[i]}`);
    });
  }
  return loi;
}

/** Soát AC-8 trên danh sách tệp đổi và diff. */
export function soatAc8(tepDoi, diff) {
  const loi = [];
  for (const t of tepDoi) {
    if (/^db\//.test(t) || /^app\/src\/app\//.test(t) || /^app\/src\/components\//.test(t)) loi.push(`AC-8 tệp nội bộ bị chạm: ${t}`);
  }
  for (const l of diff.split("\n")) if (/^[+-][^+-]/.test(l) && l.includes(ROLE)) loi.push(`AC-8 role ${ROLE} bị đổi`);
  return [...new Set(loi)];
}

const goc = git("merge-base", "HEAD", "origin/main").trim();
const diffSrc = git("diff", "-U0", goc, "HEAD", "--", "data-api/src");
const tepDoi = git("diff", "--name-only", goc, "HEAD").split("\n").filter(Boolean);
// Role chỉ soát trong mã (tài liệu, sổ, lộ trình được phép nhắc tên role).
const diffAll = git("diff", "-U0", goc, "HEAD", "--", "data-api", "app", "db", "tools", "scripts");
const docTep = (t) => git("show", `HEAD:${t}`);
const loi6 = soatAc6(diffSrc, docTep);
const loi8 = soatAc8(tepDoi, diffAll);

// Chiều đỏ: diff dựng sẵn — một dòng đổi logic, một chuỗi route bị sửa, một dòng logic bị xoá thuần, một tệp db/ bị chạm.
const NGUON_DO = "export const a = 1;\napp.get(\"/v1/thi-truong\", h);\n";
const DIFF_DO = [
  "+++ b/data-api/src/x.ts",
  "@@ -1 +1 @@",
  "-export const a = 0;",
  "+export const a = 1;",
  "@@ -2 +2 @@",
  '-app.get("/v1/markets", h);',
  '+app.get("/v1/thi-truong", h);',
  "@@ -5 +4,0 @@",
  "-  if (!khoa) return c.json({ error: { code: \"UNAUTHORIZED\" } }, 401);",
].join("\n");
const do6 = soatAc6(DIFF_DO, () => NGUON_DO);
const do8 = soatAc8(["db/migrations/999_x.sql"], "");
const can = [
  "AC-6 dòng đổi ngoài phạm vi: data-api/src/x.ts:1",
  "AC-6 dòng đổi ngoài phạm vi: data-api/src/x.ts:2",
  "AC-6 dòng xoá ngoài phạm vi: data-api/src/x.ts:-5",
  "AC-8 tệp nội bộ bị chạm: db/migrations/999_x.sql",
];
const bat = [...do6, ...do8];
const chieuDo = can.filter((c) => !bat.includes(c));

if (loi6.length || loi8.length || chieuDo.length) {
  console.error([...loi6, ...loi8, ...chieuDo.map((c) => `chiều đỏ hỏng: không bắt «${c}»`)].join("\n"));
  process.exit(1);
}
console.log(`AC-6 so với ${goc.slice(0, 8)}: mọi dòng đổi dưới data-api/src là chú thích, hằng khuôn khoá hay chuỗi mang tên cũ`);
console.log("AC-8 tên nội bộ giữ nguyên: 0 tệp chạm");
console.log(`chiều đỏ: bắt đủ ${can.length}/${can.length} lời (dòng logic, chuỗi route, dòng xoá thuần, tệp db/)`);
