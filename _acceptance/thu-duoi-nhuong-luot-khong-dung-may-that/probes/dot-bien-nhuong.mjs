#!/usr/bin/env node
// dot-bien-nhuong.mjs — E3 của thu-duoi-nhuong-luot-khong-dung-may-that (HT46): tệp test mới phải ĐỎ khi nhánh nhường lượt
// của wrapper bị tắt. Bản chép đột biến ở thư mục tạm (mã thật không đụng), truyền cho test qua THU_DUOI_NHUONG_WRAPPER.
// Đối chứng dương: cùng tệp test trên bản thật phải xanh.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEST = join(ROOT, "pipeline/scripts/thu-duoi-nhuong-luot.test.mjs");
const TIM = 'if pgrep -f "scripts/chotot-daily.sh" >/dev/null 2>&1; then';
const chay = (env) => spawnSync(process.execPath, ["--test", TEST], { encoding: "utf8", env: { ...process.env, ...env }, timeout: 120_000 });
let loi = 0;
const that = chay({});
if (that.status === 0 && /so loi goi node: 0/.test(that.stdout)) console.log("ban that: test xanh · so loi goi node 0");
else { console.log(`BAN THAT DO (thoát ${that.status})\n${(that.stdout + that.stderr).slice(-800)}`); loi++; }
const goc = readFileSync(join(ROOT, "scripts/thu-duoi-s06.sh"), "utf8");
if (!goc.includes(TIM)) { console.log("KHONG TIM THAY CHO PHA (dòng nhường lượt đã đổi chữ)"); loi++; }
else {
  const T = mkdtempSync(join(tmpdir(), "ht46-dot-bien-"));
  try {
    const p = join(T, "thu-duoi-s06.sh");
    writeFileSync(p, goc.replace(TIM, "if false; then"));
    const r = chay({ THU_DUOI_NHUONG_WRAPPER: p });
    // đỏ phải vì ĐÚNG lý do: thiếu dòng nhường lượt (thông điệp ghim của test), và bản tắt có ≥1 lời gọi node — đối
    // chứng dương cho vế «0 lời gọi node» (shim node của test thật sự đếm được lời gọi).
    const n = Number((r.stdout.match(/so loi goi node: (\d+)/) ?? [])[1] ?? -1);
    if (r.status !== 0 && /THIEU DONG NHUONG LUOT/.test(r.stdout) && n >= 1)
      console.log(`dot bien tat nhuong luot: test do (dung) · so loi goi node ${n}`);
    else { console.log(`DOT BIEN SONG: test thoát ${r.status} · thông điệp ghim ${/THIEU DONG NHUONG LUOT/.test(r.stdout)} · lời gọi node ${n}`); loi++; }
  } finally { rmSync(T, { recursive: true, force: true }); }
}
// đột biến 2: wrapper bỏ qua THU_DUOI_S06_GOC (khoá về gốc mặc định của cây — ở đây là cây tạm của test) → ca phải đỏ đúng KHOA KHONG O GOC TAM
const TIM2 = 'GOC="${THU_DUOI_S06_GOC:-$ROOT/state/thu-duoi-s06}"';
if (!goc.includes(TIM2)) { console.log("KHONG TIM THAY CHO PHA (dòng GOC đã đổi chữ)"); loi++; }
else {
  const T2 = mkdtempSync(join(tmpdir(), "ht46-dot-bien-goc-"));
  try {
    const p2 = join(T2, "thu-duoi-s06.sh");
    writeFileSync(p2, goc.replace(TIM2, 'GOC="$ROOT/state/thu-duoi-s06"'));
    const r2 = chay({ THU_DUOI_NHUONG_WRAPPER: p2 });
    if (r2.status !== 0 && /KHOA KHONG O GOC TAM/.test(r2.stdout)) console.log("dot bien khoa ve goc mac dinh: test do (dung)");
    else { console.log(`DOT BIEN SONG goc: test thoát ${r2.status}`); loi++; }
  } finally { rmSync(T2, { recursive: true, force: true }); }
}
console.log(loi ? `DOT-BIEN-NHUONG DO (${loi})` : "DOT-BIEN-NHUONG OK");
process.exit(loi ? 1 : 0);
