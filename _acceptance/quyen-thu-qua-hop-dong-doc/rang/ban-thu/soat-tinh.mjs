// soat-tinh.mjs — E10 (AC-9): khối thu không còn đọc trạng thái nguồn từ DB của đường ống, và số 4 của bảng sáu số không tăng so main.
// Chỉ đọc cây; worktree tạm của origin/main dựng rồi gỡ trong lượt.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { LOI_VAO } from "./loi-vao.mjs";
import { GOC } from "./nha-gia.mjs";

const loi = [];
const kiem = (dung, cau) => { console.log(`${dung ? "đúng" : "SAI"}: ${cau}`); if (!dung) loi.push(cau); };

/** Bỏ dòng chú thích (// và #): chữ nói về sổ cũ không phải lời gọi. */
const boChuThich = (s) => s.split("\n").map((d) => (/^\s*(\/\/|#|\*|\/\*)/.test(d) ? "" : d)).join("\n");
/** Miễn có tên: lượt S06 quét đủ chọn vùng cho bước NẠP từ DB, vì nạp là việc của đường ống. */
const MIEN = { ten: "chọn vùng cho bước nạp S06 quét đủ", khoi: /CITIES="\$\(cd "\$ROOT\/pipeline"[\s\S]*?\n'\)"/ };

export function soat(ten, noiDung, quetDu) {
  let s = boChuThich(noiDung);
  if (quetDu) s = s.replace(MIEN.khoi, "");
  // Dòng báo lỗi của tệp bọc giữ chữ cũ vì ca đã ký của công tắc nguồn đòi đúng chữ ấy; đó là lời in, không phải lời gọi.
  s = s.replace(/❌ vong-doi S\d\d lỗi — dừng \(fail-closed\)/g, "");
  const thay = [];
  if (/vong-doi/.test(s)) thay.push("gọi vong-doi");
  // Câu đọc sổ có cột status: cả câu SQL, không chỉ một dòng.
  for (const m of s.matchAll(/SELECT[\s\S]{0,300}?FROM\s+(source_registry|source_groups|collection_units)[\s\S]{0,200}/gi)) {
    if (/\bstatus\b|\benabled\b/i.test(m[0])) thay.push(`đọc status từ ${m[1]}`);
  }
  return thay.map((t) => `${ten}: ${t}`);
}

const luat = JSON.parse(readFileSync(path.join(GOC, "scripts/ranh-gioi/luat.json"), "utf8"));
const ls = (...a) => execFileSync("git", ["ls-files", "--", ...a], { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean);
const boc = [];
for (const l of LOI_VAO) {
  let tep = null;
  try { tep = l.tep(GOC); } catch { /* báo ở dưới */ }
  const co = tep && existsSync(path.join(GOC, tep));
  if (!co) kiem(false, `có tệp bọc của ${l.ten}`);
  else boc.push({ tep, quetDu: l.ten === "S06 quét đủ" });
}
const thu = ls("pipeline").filter((t) => luat.tep_thu.includes(path.basename(t)));
kiem(thu.length === luat.tep_thu.length, `tệp thu ở khoá tep_thu của luat.json: ${thu.length}/${luat.tep_thu.length}`);
const ds = [
  ...boc, { tep: "pipeline/scripts/weekly-collect.sh" },
  ...thu.map((tep) => ({ tep })),
  ...ls("collector/src", "collector/contract").filter((t) => !/\/test\/|\.test\./.test(t)).map((tep) => ({ tep })),
];
const thay = ds.flatMap((d) => soat(d.tep, readFileSync(path.join(GOC, d.tep), "utf8"), d.quetDu));
for (const t of thay) console.log(`    ${t}`);
kiem(thay.length === 0, `${ds.length} tệp của khối thu, ${thay.length} chỗ còn đọc trạng thái qua DB`);

// Chiều đỏ: cấy lại lời gọi cũ vào một tệp bọc thì soát gọi đúng tệp ấy.
const mau = boc[0];
if (mau) {
  const cay = soat(mau.tep, `${readFileSync(path.join(GOC, mau.tep), "utf8")}\nnode "$ROOT"/pipeline/lib/vong-doi.mjs S01\n`);
  kiem(cay.includes(`${mau.tep}: gọi vong-doi`), "chiều đỏ: cấy lại lời gọi vong-doi thì soát gọi đúng tệp bọc");
}

// Số 4, đo hai cây bằng cùng một lệnh và cùng bảng luật của từng cây.
const so4 = (goc) => {
  const r = spawnSync(process.execPath, [path.join(GOC, "scripts/ranh-gioi/sau-so.mjs"), "--goc", goc, "--json"], { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`sau-so.mjs thoát ${r.status}: ${r.stderr.slice(0, 200)}`);
  return JSON.parse(r.stdout).chi_tiet.so_4.length;
};
const tam = mkdtempSync(path.join(tmpdir(), "bt12-main-"));
const cayMain = path.join(tam, "main");
try {
  execFileSync("git", ["worktree", "add", "-q", "--detach", cayMain, "origin/main"], { cwd: GOC });
  const [nhanh, main] = [so4(GOC), so4(cayMain)];
  kiem(nhanh <= main, `số 4 của bảng sáu số: nhánh ${nhanh}, main ${main}`);
} catch (e) {
  kiem(false, `đo số 4: ${e.message}`);
} finally {
  spawnSync("git", ["worktree", "remove", "--force", cayMain], { cwd: GOC });
  rmSync(tam, { recursive: true, force: true });
}
console.log(loi.length ? `CHƯA ĐẠT: ${loi.length} vế sai` : "ĐẠT");
process.exitCode = loi.length ? 1 : 0;
