#!/usr/bin/env node
// dot-bien.mjs — E2 của thu-duoi-s06-transform-khi-dung-som (ZC30): chiều đỏ. Bản thật xanh 5 ca ZC30; wrapper
// TRƯỚC ZC30 (main efa86e070) và ba bản phá trên bản chép phải làm ĐỎ đúng ca của nó. Mã thật không bị đụng.
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEST = join(ROOT, "scripts/thu-duoi-s06.test.mjs");
const GOC_TRUOC = "efa86e070ff0559079ae7b7cf56dcac592be755e"; // main sau #696, trước ZC30
// Chỉ bốn ca hành vi ZC30 (ca phá trong tệp test tự đột biến bản thật — bỏ khỏi lượt chạy bản phá)
const MAU = "^ZC30: ";
const chay = (env) => spawnSync(process.execPath, ["--test", `--test-name-pattern=${MAU}`, TEST],
  { encoding: "utf8", env: { ...process.env, ...env }, timeout: 300_000 });
const doCa = (out) => [...new Set([...out.matchAll(/^✖ (ZC30: .+?) \(/gm)].map((m) => m[1]))];

let loi = 0;
const that = spawnSync(process.execPath, ["--test", "--test-name-pattern=^ZC30", TEST], { encoding: "utf8", timeout: 300_000 });
if (that.status === 0 && /ℹ pass 5\b/.test(that.stdout)) console.log("ban that: 5 ca ZC30 xanh");
else { console.log(`BAN-THAT-DO (thoát ${that.status})\n${that.stdout.slice(-600)}`); loi++; }

const goc = readFileSync(join(ROOT, "scripts/thu-duoi-s06.sh"), "utf8");
const ban = [
  { ten: "truoc-zc30", noiDung: () => execFileSync("git", ["-C", ROOT, "show", `${GOC_TRUOC}:scripts/thu-duoi-s06.sh`], { encoding: "utf8" }),
    doPhai: ["vùng sau collect lỗi 5", "vùng sau tra-stg lỗi"] },
  { ten: "bo-danh-dau-da-nap", tim: "      DA_NAP=1 # ZC30", thay: "      : # ZC30",
    doPhai: ["vùng sau collect lỗi 5", "vùng sau tra-stg lỗi"] },
  { ten: "mat-ma-thoat", tim: '  exit "$1"\n}', thay: "  exit 0\n}",
    doPhai: ["vùng sau collect lỗi 5", "cả hai vùng collect lỗi", "import lỗi không tính", "vùng sau tra-stg lỗi"] },
  { ten: "transform-khong-dieu-kien", tim: 'if [ "${DA_NAP:-0}" = "1" ]; then', thay: "if true; then",
    doPhai: ["cả hai vùng collect lỗi", "import lỗi không tính"] },
];
for (const b of ban) {
  let nd;
  if (b.noiDung) nd = b.noiDung();
  else if (!goc.includes(b.tim)) { console.log(`KHONG-TIM-THAY ${b.ten}`); loi++; continue; }
  else nd = goc.replace(b.tim, b.thay);
  const T = mkdtempSync(join(tmpdir(), "zc30-dot-bien-"));
  try {
    const f = join(T, "thu-duoi-s06.sh");
    writeFileSync(f, nd);
    const r = chay({ THU_DUOI_S06_TEST_WRAPPER: f });
    const ds = doCa(r.stdout);
    const thieu = b.doPhai.filter((m) => !ds.some((c) => c.includes(m)));
    const thua = ds.filter((c) => !b.doPhai.some((m) => c.includes(m)));
    if (r.status !== 0 && !thieu.length && !thua.length) console.log(`DOT-BIEN-BI-BAT ${b.ten}: đỏ đúng ${ds.length} ca`);
    else { console.log(`DOT-BIEN-SAI ${b.ten}: thoát ${r.status} · thiếu đỏ [${thieu.join(" | ")}] · đỏ thừa [${thua.join(" | ")}]`); loi++; }
  } finally { rmSync(T, { recursive: true, force: true }); }
}
console.log(loi ? `DOT-BIEN-ZC30 DO (${loi})` : "DOT-BIEN-ZC30 OK");
process.exit(loi ? 1 : 0);
