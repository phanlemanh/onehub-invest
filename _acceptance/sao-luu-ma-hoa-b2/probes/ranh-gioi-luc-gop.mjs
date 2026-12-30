#!/usr/bin/env node
// ranh-gioi-luc-gop.mjs — E11 (AC-10) của sao-luu-ma-hoa-b2, sửa ở HT99 (d-20261228T121914Z-10).
// Công cụ sao lưu tự soát ranh giới bằng cách so <gốc> với nhánh ĐANG ĐỨNG, nên sau khi hàng gộp nó đo nhầm hàng khác. Probe này
// chép kho ra thư mục tạm, đứng ở đúng commit gộp của hàng, rồi chạy công cụ CỦA commit ấy với gốc là cha đầu của nó.
// Tên nguồn vẫn đọc từ bảng nguồn của DB máy thu (chỉ đọc) nên phần soát tên theo danh sách mới nhất. Không sửa cây làm việc.
// Mã thoát: 0 sạch · 1 phạm ranh giới, khoảng rỗng, thiếu commit · 2 công cụ không chạy được (vd không đọc được DB).
// PHAM_VI_KHOANG=<gốc>..<đầu> chỉ dành cho ca gài lỗi.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (cay, ...a) => execFileSync("git", ["-C", cay, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });
const commit = (ref) => {
  try { return git(ROOT, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`).trim(); }
  catch { console.log(`KHONG CO COMMIT «${ref}» — bản chép kho thiếu lịch sử?`); process.exit(1); }
};
const [base, dau] = (process.env.PHAM_VI_KHOANG ?? "8b4405212^1..8b4405212").split("..").map(commit);
const doi = git(ROOT, "diff", "--name-only", base, dau).split("\n").filter(Boolean);
console.log(`đã soát ${doi.length} tệp trong khoảng ${base.slice(0, 9)}..${dau.slice(0, 9)}`);
if (!doi.length) { console.log("KHOANG RONG: không có tệp nào để soát"); process.exit(1); }

const T = mkdtempSync(join(tmpdir(), "sl-ranh-gioi-"));
let ma = 2;
try {
  git(ROOT, "clone", "--quiet", "--shared", "--no-checkout", ROOT, join(T, "kho"));
  git(join(T, "kho"), "checkout", "--quiet", "--detach", dau);
  const congCu = (...them) => spawnSync(process.execPath, ["scripts/lib/sao-luu-ngoai-may.mjs", "--ranh-gioi", "--base", base, ...them], { cwd: join(T, "kho"), encoding: "utf8", timeout: 120_000 });
  const r = congCu();
  process.stdout.write(`${r.stdout ?? ""}${r.stderr ?? ""}`);
  ma = r.status ?? 2;
  if (ma === 0) { // đối chứng: công cụ gài một tên lấy từ chính danh sách; danh sách rỗng thì không gài được gì và lượt trên «sạch» vô nghĩa
    const dc = congCu("--thu-ten-nguon");
    if (dc.status !== 0 && /ten_nguon=[1-9]/.test(`${dc.stdout}${dc.stderr}`)) console.log("đối chứng: gài một tên của danh sách → đỏ (đúng)");
    else { console.log("TU DIEN RONG: gài tên nguồn mà công cụ không đỏ"); ma = 2; }
  }
} catch (e) { console.log(`PROBE HONG: ${e.message}`); }
finally { rmSync(T, { recursive: true, force: true }); }
if (ma === 0) for (const f of doi) console.log(`ok ${f}`); // danh sách chỉ in khi công cụ xác nhận sạch
console.log(ma === 0 ? "RANH-GIOI OK" : `RANH-GIOI DO (mã ${ma})`);
process.exit(ma);
