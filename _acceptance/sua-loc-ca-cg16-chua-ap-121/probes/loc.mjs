#!/usr/bin/env node
// sua-loc-ca-cg16-chua-ap-121 E2 — chứng phép lọc nhật ký của ca «CG16-AC-1 chưa áp 121» trên chính tệp test, không chạm DB.
// Đọc biểu thức lọc ĐANG có trong pipeline/scripts/khoang-gia-suy-ra.test.mjs (không import tệp test), áp lên hai dòng nhật ký
// đúng khuôn xepHangGia in khi chưa áp 121, với runId chứa «121» (ca CI đỏ oan 12/12). In một dòng mỗi phép, không in gì khác.
// Thoát 0 đạt · 1 không đạt · 2 không đọc được tệp/biểu thức.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = "pipeline/scripts/khoang-gia-suy-ra.test.mjs";
const hong = (m) => { console.error(`loc: ${m}`); process.exit(2); };

let src;
try { src = readFileSync(path.join(ROOT, TEP), "utf8"); } catch { hong(`không đọc được ${TEP}`); }
const dau = src.indexOf('test("CG16-AC-1 chưa áp 121');
if (dau < 0) hong("không thấy ca «CG16-AC-1 chưa áp 121»");
const khoi = src.slice(dau, src.indexOf("\n});", dau));
const m = /nhat\.filter\(\(s\) => \/([^/]+)\/\.test\(s\)\)/.exec(khoi);
if (!m) hong("không thấy phép lọc nhat.filter trong ca");
const loc = new RegExp(m[1]);
const KY_VONG = ["xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra"];

// Hai dòng đúng khuôn pipeline/xep-hang-gia.mjs (dòng «chưa áp 121» và dòng tổng kết), runId chứa «121».
const runIds = ["xhg-9f12177d-d7e1-4e06-8692-6119a4aad8e3", "xhg-12100000-0000-4000-8000-000000000121"];
const loi = [];
const ket = (dong) => dong.filter((s) => loc.test(s));
const giong = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (const runId of runIds) {
  const tongKet = `xep-hang-gia: 131 tin (run ${runId}) · dải m² 5 nhóm · mặt bằng hai nguồn 5 nhóm · cấp toà/phân khu 0 tin`;
  const r = ket([KY_VONG[0], tongKet]);
  console.log(`runId ${runId.slice(0, 12)}…: lọc ra ${r.length} dòng`);
  if (!giong(r, KY_VONG)) loi.push(`lọc lọt dòng tổng kết với runId ${runId}`);
  // Chiều đỏ: bỏ dòng «chưa áp 121» thì kết quả lọc không còn bằng kỳ vọng — ca vẫn đỏ khi mã quên in dòng ấy.
  const thieu = ket([tongKet]);
  if (giong(thieu, KY_VONG)) loi.push("bỏ dòng «chưa áp 121» mà lọc vẫn bằng kỳ vọng");
}
// Đối chứng: bản lọc cũ /121/ lọt dòng tổng kết với cả hai runId — chính lỗi CI 12/12.
const cu = runIds.every((runId) => [KY_VONG[0], `xep-hang-gia: 131 tin (run ${runId})`].filter((s) => /121/.test(s)).length === 2);
console.log(`đối chứng bản cũ /121/: ${cu ? "lọt dòng tổng kết (đỏ như CI)" : "KHÔNG lọt — đối chứng hỏng"}`);
if (!cu) loi.push("đối chứng bản cũ không tái hiện lỗi");
console.log(`biểu thức trong tệp: /${m[1]}/`);
if (loi.length) { for (const l of loi) console.log(`KHÔNG ĐẠT: ${l}`); process.exit(1); }
console.log("ĐẠT lọc chưa áp 121");
