#!/usr/bin/env node
// pham-vi.mjs — HT61 ci-chay-test-data-api E7 (AC-7): tệp đổi của nhánh (merge-base với origin/main → HEAD) nằm trong danh sách
// cho phép, không chạm scripts/ci-db-init.mjs hay data-api/test/**; check bắt buộc của bảo vệ nhánh main đúng {gate, ui-lint}.
// Chỉ đọc (git, gh api). Chiều đỏ: --them <tệp> giả thêm một tệp vào danh sách đổi → exit 1 gọi tên tệp.
//   node _acceptance/ci-chay-test-data-api/probes/pham-vi.mjs [--them <tệp>]
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const CHO_PHEP = new Set([
  ".github/workflows/ci-test.yml",
  "data-api/package.json",
  "scripts/check-ci-test.mjs",
  "scripts/ci-test-local.mjs",
  "scripts/ci-bo-qua.json",
  "scripts/ci-bo-qua-data-api.test.mjs",
  // GS phán 08/12 (lối a, dòng revisit d-20261208T132856Z-34 chờ Mạnh phê ở «Treo»): test AU11 có sẵn trên main vấp thư mục db/migrations/lui.
  "scripts/ci-test-module.test.mjs",
  "PRODUCT-MAP.md",
  "LO-TRINH.html",
]);
const CAM = [/^scripts\/ci-db-init\.mjs$/, /^data-api\/test\//];
const CHECK_MUON = ["gate", "ui-lint"];

const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" }).trim();
const them = process.argv.includes("--them") ? process.argv[process.argv.indexOf("--them") + 1] : null;
const base = git("merge-base", "origin/main", "HEAD");
const doi = git("diff", "--name-only", `${base}..HEAD`).split("\n").filter(Boolean);
if (them) doi.push(them);
console.log(`merge-base ${base} → HEAD ${git("rev-parse", "HEAD")}: ${doi.length} tệp đổi${them ? ` (kể cả tệp giả --them ${them})` : ""}`);

const loi = [];
for (const f of doi) {
  if (CAM.some((re) => re.test(f))) loi.push(`chạm tệp cấm: ${f}`);
  else if (!f.startsWith("_acceptance/") && !CHO_PHEP.has(f)) loi.push(`tệp ngoài danh sách: ${f}`);
}
for (const f of doi) console.log(`  ${f}`);

const remote = git("remote", "get-url", "origin").match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1];
const prot = JSON.parse(execFileSync("gh", ["api", `repos/${remote}/branches/main/protection`], { encoding: "utf8" }));
const rsc = prot.required_status_checks ?? {};
const checks = [...new Set([...(rsc.contexts ?? []), ...(rsc.checks ?? []).map((c) => c.context)])].sort();
console.log(`bảo vệ nhánh main — check bắt buộc: ${checks.join(", ") || "—"}`);
if (JSON.stringify(checks) !== JSON.stringify([...CHECK_MUON].sort())) loi.push(`check bắt buộc ${checks.join(", ") || "—"} ≠ ${CHECK_MUON.join(", ")}`);

if (loi.length) {
  for (const l of loi) console.error(`ĐỎ: ${l}`);
  process.exit(1);
}
console.log("KHỚP: tệp đổi trong ranh giới AC-7, bảo vệ nhánh main không đổi");
