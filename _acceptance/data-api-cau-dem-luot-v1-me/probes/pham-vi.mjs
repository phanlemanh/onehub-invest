#!/usr/bin/env node
// PB35 AC-4: hành vi mã không đổi — tệp đổi dưới data-api/src/ chỉ là openapi.ts, và trong đó chỉ một dòng mô tả usage.calls.
// Gốc so: merge-base HEAD với origin/main (hoặc --base <ref>). --tep-them <đường> giả lập một tệp đổi thêm (chiều đỏ).
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const goc = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (...a) => execFileSync("git", ["-C", goc, ...a], { encoding: "utf8" });
const arg = (ten) => { const i = process.argv.indexOf(ten); return i > 0 ? process.argv[i + 1] : undefined; };
const base = git("merge-base", "HEAD", arg("--base") ?? "origin/main").trim();
// Điều kiện trước: gốc so đã chứa PB28 (đường /v1/me), không thì diff kéo cả tệp PB28 và phép soát vô nghĩa.
try {
  execFileSync("git", ["-C", goc, "cat-file", "-e", `${base}:data-api/src/routes/me.ts`], { stdio: "ignore" });
} catch {
  console.error("PB35 phạm vi: gốc so chưa chứa PB28 (data-api/src/routes/me.ts) — cắt nhánh từ main sau khi PB28 gộp");
  process.exit(2);
}
const tep = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
const them = arg("--tep-them");
if (them) tep.push(them);
const loi = [];
const OPENAPI = "data-api/src/contract/openapi.ts";
for (const t of tep) {
  if (t.startsWith("data-api/src/") && t !== OPENAPI) loi.push(`PB35 phạm vi: tệp ngoài vùng ${t}`);
}
if (tep.includes(OPENAPI)) {
  const d = git("diff", "-U0", base, "HEAD", "--", OPENAPI).split("\n");
  const doi = d.filter((l) => /^[-+](?![-+]{2} )/.test(l));
  // Mọi dòng đổi phải nằm trong chuỗi mô tả usage.calls (một chuỗi một dòng: mở bằng khoá calls, chứa câu mở đầu của mô tả).
  for (const l of doi) {
    if (!(l.includes("calls: {") && l.includes("Requests counted today"))) loi.push(`PB35 phạm vi: openapi.ts đổi dòng ngoài mô tả usage.calls: ${l.slice(0, 80)}`);
  }
  if (doi.length === 0) loi.push("PB35 phạm vi: openapi.ts có trong diff mà không dòng nào đổi");
}
console.log(`PB35 phạm vi: gốc ${base.slice(0, 12)}, ${tep.length} tệp đổi`);
if (loi.length) {
  for (const x of loi) console.error(x);
  process.exit(1);
}
console.log("PB35 phạm vi: xanh");
