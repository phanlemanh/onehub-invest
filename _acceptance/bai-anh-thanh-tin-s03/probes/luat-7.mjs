// luat-7.mjs — GT9 AC-9: mọi câu của luật 7 (LLM-off-data-path) trên origin/main còn nguyên từng chữ ở AGENTS.md và ROADMAP §1,
// phần thêm nằm trọn trong một khối <!-- <<<LUAT7-GT9 --> … <!-- LUAT7-GT9>>> --> ngay trong mục luật đó; ROADMAP §3 có mục 57.
// Chạy từ gốc kho: node _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs [--base <ref>]. Thoát 1 kèm lý do khi hỏng.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const i = process.argv.indexOf("--base");
const BASE = i > 0 ? process.argv[i + 1] : "origin/main";
const MO = "<!-- <<<LUAT7-GT9 -->", DONG = "<!-- LUAT7-GT9>>> -->";
const loi = [];

/** Đoạn mục luật: từ dòng mở tới trước dòng mở mục kế. */
function doan(text, dau, sau) {
  const a = text.indexOf(dau);
  const b = a < 0 ? -1 : text.indexOf(sau, a + dau.length);
  return a < 0 || b < 0 ? null : text.slice(a, b);
}
/** Bỏ khối thêm (kể cả dòng chứa dấu) để so phần còn lại với bản gốc. */
function boKhoi(s) {
  const dong = s.split("\n");
  const a = dong.findIndex((l) => l.includes(MO)), b = dong.findIndex((l) => l.includes(DONG));
  return a < 0 || b < a ? s : [...dong.slice(0, a), ...dong.slice(b + 1)].join("\n");
}

for (const [tep, dau, sau] of [
  ["AGENTS.md", "7. **LLM-off-data-path**", "\n8. **"],
  ["docs/ROADMAP.md", "2. **LLM-off-data-path**", "\n3. **SPL**"],
]) {
  const goc = doan(execFileSync("git", ["show", `${BASE}:${tep}`], { encoding: "utf8" }), dau, sau);
  const nay = doan(readFileSync(tep, "utf8"), dau, sau);
  if (!goc) { loi.push(`${tep}: không thấy mục luật 7 trên ${BASE}`); continue; }
  if (!nay) { loi.push(`${tep}: mục luật 7 không còn`); continue; }
  const soMo = nay.split(MO).length - 1, soDong = nay.split(DONG).length - 1;
  if (soMo !== 1 || soDong !== 1) loi.push(`${tep}: cần đúng một khối LUAT7-GT9 trong mục luật 7 (mở ${soMo}, đóng ${soDong})`);
  else if (nay.indexOf(MO) > nay.indexOf(DONG)) loi.push(`${tep}: dấu đóng đứng trước dấu mở`);
  if (boKhoi(nay) !== goc) loi.push(`${tep}: câu gốc của luật 7 bị đổi ngoài khối LUAT7-GT9`);
  const khoi = nay.slice(nay.indexOf(MO), nay.indexOf(DONG));
  for (const can of ["S03", "Tự vào kho", "ADR-0018"]) if (soMo === 1 && !khoi.includes(can)) loi.push(`${tep}: khối thiếu «${can}»`);
}
const rm = readFileSync("docs/ROADMAP.md", "utf8");
if (!rm.split("\n").some((l) => l.startsWith("57. **") && l.includes("S03") && l.includes("ảnh"))) loi.push("docs/ROADMAP.md: §3 thiếu mục 57 về bài chỉ có ảnh S03");
try { readFileSync("docs/adr/0018-nhan-doc-gop-bai-anh-thanh-tin.md", "utf8"); } catch { loi.push("thiếu docs/adr/0018-nhan-doc-gop-bai-anh-thanh-tin.md"); }

if (loi.length) { for (const l of loi) console.error(`ĐỎ ${l}`); process.exit(1); }
console.log(`XANH luật 7: câu gốc trên ${BASE} còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018`);
