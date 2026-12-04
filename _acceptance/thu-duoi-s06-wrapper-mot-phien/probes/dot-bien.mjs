#!/usr/bin/env node
// dot-bien.mjs — E6 của thu-duoi-s06-wrapper-mot-phien (ZC27): mỗi bản phá một phần sửa trên bản chép (thư mục tạm, mã thật
// không đụng) phải làm ĐÚNG ca của nó đỏ, đúng thông điệp ghim. Đối chứng dương: bản thật xanh cả bốn ca ZC27.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEST = join(ROOT, "scripts/thu-duoi-s06.test.mjs");
const chay = (env, mau) => spawnSync(process.execPath, ["--test", `--test-name-pattern=${mau}`, TEST],
  { encoding: "utf8", env: { ...process.env, ...env }, timeout: 180_000 });
const PHA = [
  { ten: "bo-mot-phien", tim: " --mot-lan --thoi-gian 5", thay: "", ca: "đúng MỘT phiên", dau: "THIEU --mot-lan" },
  { ten: "bo-han-cho", tim: 'HAN_THU_GIAY="${THU_DUOI_S06_HAN_THU_GIAY:-240}"', thay: "HAN_THU_GIAY=999999", ca: "bộ thu TREO", dau: "WRAPPER TREO" },
  { ten: "bo-kill", tim: 'kill -KILL "$PID_THU" 2>/dev/null', thay: ":", ca: "LỜ SIGTERM", dau: "WRAPPER TREO KHI CON LO TERM" },
  { ten: "bo-trap", tim: "trap 'dung_thu; exit 1' TERM INT", thay: "trap 'exit 1' TERM INT", ca: "SIGTERM giữa bước thu", dau: "BO THU MO COI" },
  { ten: "bo-cu-treo", tim: 'CU_TREO_PHUT="${THU_DUOI_S06_CU_TREO_PHUT:-10}"', thay: "CU_TREO_PHUT=999999", ca: "QUÁ 10 phút", dau: "thoát 8 (lượt cũ treo)" },
];
let loi = 0;
const that = chay({}, "^ZC27");
if (that.status === 0 && /ℹ pass 8\b/.test(that.stdout)) console.log("ban that: 8 ca ZC27 xanh");
else { console.log(`BAN THAT DO (thoát ${that.status})\n${that.stdout.slice(-600)}`); loi++; }
const goc = readFileSync(join(ROOT, "scripts/thu-duoi-s06.sh"), "utf8");
for (const p of PHA) {
  if (!goc.includes(p.tim)) { console.log(`KHONG TIM THAY CHO PHA ${p.ten}`); loi++; continue; }
  const T = mkdtempSync(join(tmpdir(), "zc27-dot-bien-"));
  try {
    const f = join(T, "thu-duoi-s06.sh");
    writeFileSync(f, goc.replace(p.tim, p.thay));
    const r = chay({ THU_DUOI_S06_TEST_WRAPPER: f }, `^ZC27.*${p.ca}`);
    if (r.status !== 0 && r.stdout.includes(p.dau)) console.log(`DOT BIEN BI BAT ${p.ten}: do dung ca «${p.ca}» (${p.dau})`);
    else if (r.status !== 0) { console.log(`DO SAI CA ${p.ten}: đỏ nhưng không có «${p.dau}»\n${r.stdout.slice(-500)}`); loi++; }
    else { console.log(`DOT BIEN SONG ${p.ten}: ca «${p.ca}» vẫn xanh`); loi++; }
  } finally { rmSync(T, { recursive: true, force: true }); }
}
console.log(loi ? `DOT-BIEN-ZC27 DO (${loi})` : "DOT-BIEN-ZC27 OK");
process.exit(loi ? 1 : 0);
