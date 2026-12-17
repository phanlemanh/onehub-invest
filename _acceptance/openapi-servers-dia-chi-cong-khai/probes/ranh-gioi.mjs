#!/usr/bin/env node
// PB27 AC-8 — nhánh không đổi hành vi xác thực, lớp, hạn mức: không tệp nào dưới data-api/src/{middleware,routes,db}/ đổi, và
// tệp đổi trong data-api/ chỉ thuộc danh sách cho phép. Chỉ đọc git. `--tu-kiem` chạy chiều đỏ trên danh sách giả.
import { execFileSync } from "node:child_process";

const CAM = ["data-api/src/middleware/", "data-api/src/routes/", "data-api/src/db/"];
const CHO = new Set([
  "data-api/src/app.ts", "data-api/src/contract/openapi.ts", "data-api/test/openapi-tai-lieu.test.ts",
  "data-api/README.md", "data-api/package.json", "data-api/package-lock.json",
]);

export function kiem(tep) {
  const lech = [];
  for (const f of tep) {
    if (!f.startsWith("data-api/")) continue;
    if (CAM.some((c) => f.startsWith(c)) || !CHO.has(f)) lech.push(`PB27 ngoài ranh giới: ${f}`);
  }
  return lech;
}

if (process.argv.includes("--tu-kiem")) {
  const r = kiem(["data-api/src/app.ts", "data-api/src/middleware/auth.ts", "docs/x.md"]);
  const mong = ["PB27 ngoài ranh giới: data-api/src/middleware/auth.ts"];
  if (JSON.stringify(r) !== JSON.stringify(mong)) { console.error(`tự kiểm đỏ: ${JSON.stringify(r)}`); process.exit(1); }
  console.log("tự kiểm: chiều đỏ đúng");
}
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const base = git("merge-base", "HEAD", "origin/main");
const tep = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
const lech = kiem(tep);
if (!tep.some((f) => f.startsWith("data-api/"))) { console.error("PB27 nhánh không đổi tệp data-api nào — đối chứng dương hỏng"); process.exit(1); }
if (lech.length) { lech.forEach((l) => console.error(l)); process.exit(1); }
console.log(`ranh giới đúng (${tep.filter((f) => f.startsWith("data-api/")).length} tệp data-api đổi so với ${base.slice(0, 12)})`);
