#!/usr/bin/env node
// PB36 (data-api-doi-ten-vnre) E9 — AC-7: đường đẩy data-api trỏ kho mới vnre-data-api.
// Soát tools/sync-public.sh: đúng hai lệnh đẩy của khối data-api, cả hai trỏ địa chỉ kho mới; không còn subtree; không còn
// địa chỉ kho cũ dưới tools/ và scripts/. Chiều đỏ: chạy cùng hàm soát trên bản chép mang địa chỉ cũ.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const GOC = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const KHO_MOI = "https://github.com/phanlemanh/vnre-data-api.git";
const KHO_CU = "onehub" + "-data-api";

export function soat(ten, chu) {
  const loi = [];
  const mac = /DATA_API_PUB="\$\{SYNC_PUBLIC_DATA_API_URL:-([^}]*)\}"/.exec(chu);
  if (!mac) loi.push(`AC-7 ${ten}: không thấy địa chỉ mặc định DATA_API_PUB`);
  else if (mac[1] !== KHO_MOI) loi.push(`AC-7 ${ten}: địa chỉ mặc định ${mac[1]} ≠ ${KHO_MOI}`);
  const day = chu.split("\n").filter((l) => /^\s*git push\b/.test(l) && /DATA_API_PUB|data-api/i.test(l));
  if (day.length !== 2) loi.push(`AC-7 ${ten}: ${day.length} lệnh đẩy data-api, mong 2`);
  for (const l of day) if (!l.includes('"$DATA_API_PUB"')) loi.push(`AC-7 ${ten}: lệnh đẩy không trỏ DATA_API_PUB: ${l.trim()}`);
  if (/git subtree/.test(chu)) loi.push(`AC-7 ${ten}: còn git subtree`);
  if (chu.includes(KHO_CU)) loi.push(`AC-7 ${ten}: còn địa chỉ kho cũ`);
  return loi;
}

const TEP = "tools/sync-public.sh";
const chu = readFileSync(join(GOC, TEP), "utf8");
const loi = soat(TEP, chu);
let cu = "";
try {
  cu = execFileSync("git", ["grep", "-n", KHO_CU, "--", "tools", "scripts"], { cwd: GOC, encoding: "utf8" });
} catch (e) {
  if (e.status !== 1) throw e; // 1 = không khớp
}
if (cu.trim()) loi.push(`AC-7 còn địa chỉ kho cũ dưới tools/ hay scripts/:\n${cu.trim()}`);

// Chiều đỏ: bản chép mang địa chỉ cũ.
const banCu = chu.split(KHO_MOI).join(`https://github.com/phanlemanh/${KHO_CU}.git`);
const doCu = soat(`${TEP} (bản chép địa chỉ cũ)`, banCu);
if (!doCu.some((l) => l.includes("bản chép địa chỉ cũ") && l.includes("còn địa chỉ kho cũ"))) loi.push("AC-7 chiều đỏ hỏng: không bắt địa chỉ cũ");

if (loi.length) {
  console.error(loi.join("\n"));
  process.exit(1);
}
console.log(`AC-7 đường đẩy trỏ ${KHO_MOI}: 2 lệnh đẩy, 0 địa chỉ cũ dưới tools/ và scripts/; chiều đỏ bắt được bản chép cũ`);
