#!/usr/bin/env node
// dot-bien.mjs — ZC28 AC-6: ba bản phá, mỗi bản phải làm đúng ca của nó đỏ. Chạy trên bản chép trong thư mục tạm,
// không sửa cây làm việc, không DB, không nạp trang nguồn.
//
//   node _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs
//
//  bo-ten-moi   bộ lọc lịch quay về chỉ nhận «PdpAvailabilityCalendar» liền chữ → đỏ ca «kể cả tên mới» (AC-1)
//  khoa-cung    bộ nạp quay về khoá cứng data.node.pdpAvailabilityCalendar      → đỏ ca «khoá node khác» (AC-2)
//  bo-da-roi    isGoneState luôn false (bỏ nhánh lỗi quyền / chuyển /404)       → đỏ ca «Permission denied» (AC-3)
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repo = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const nm = (m) => {
  // node_modules của worktree có thể là symlink về checkout chính — lấy đường thật
  const p = join(repo, m, "node_modules");
  return p;
};

function banChep() {
  const t = mkdtempSync(join(tmpdir(), "zc28-dotbien-"));
  for (const p of ["collector/src", "collector/tsconfig.json", "collector/package.json", "pipeline/lib", "pipeline/tests/import-s01-lich.test.mjs"]) {
    cpSync(join(repo, p), join(t, p), { recursive: true });
  }
  symlinkSync(nm("collector"), join(t, "collector/node_modules"));
  return t;
}

function pha(t, tep, tu, sang) {
  const f = join(t, tep);
  const s = readFileSync(f, "utf8");
  if (!s.includes(tu)) return false;
  writeFileSync(f, s.replace(tu, sang));
  return true;
}

function chayCollector(t, testTep) {
  const c = join(t, "collector");
  const b = spawnSync("npx", ["tsc", "-p", "tsconfig.json"], { cwd: c, encoding: "utf8" });
  if (b.status !== 0) return { status: b.status, out: b.stdout + b.stderr };
  const r = spawnSync("node", ["--test", `dist/test/${testTep}`], { cwd: c, encoding: "utf8" });
  return { status: r.status, out: r.stdout + r.stderr };
}
const chayPipeline = (t) => {
  const r = spawnSync("node", ["--test", "tests/import-s01-lich.test.mjs"], { cwd: join(t, "pipeline"), encoding: "utf8" });
  return { status: r.status, out: r.stdout + r.stderr };
};
const doTen = (out, ten) => out.split("\n").some((l) => l.startsWith("not ok") && l.includes(ten)) || out.split("\n").some((l) => l.includes("✖") && l.includes(ten));

const BAN = [
  {
    ten: "bo-ten-moi",
    tep: "collector/src/collectors/airbnb-listing.ts",
    tu: "return /\\/api\\/v\\d+\\/[A-Za-z0-9]*AvailabilityCalendar[A-Za-z0-9]*\\//iu.test(url);",
    sang: 'return /\\/api\\/v\\d+\\//u.test(url) && url.includes("PdpAvailabilityCalendar");',
    chay: (t) => chayCollector(t, "s01-bat-lich.test.js"),
    ca: "kể cả tên mới",
  },
  {
    ten: "khoa-cung",
    tep: "pipeline/lib/s01-lich.mjs",
    tu: "export function calendarMonthsOf(calendar, maxDepth = 8) {",
    sang: "export function calendarMonthsOf(calendar) { return calendar?.data?.node?.pdpAvailabilityCalendar?.calendarMonths ?? []; }\nfunction _cu(calendar, maxDepth = 8) {",
    chay: chayPipeline,
    ca: "khoá node khác",
  },
  {
    ten: "bo-da-roi",
    tep: "collector/src/collectors/airbnb-listing.ts",
    tu: "export function isGoneState(state: unknown): boolean {",
    sang: "export function isGoneState(state: unknown): boolean {\n  if (state !== Symbol.for(\"zc28\")) return false;",
    chay: (t) => chayCollector(t, "s01-hang-doi-id.test.js"),
    ca: "Permission denied",
  },
];

let hong = 0;
// bản thật: cả hai tệp test xanh trên bản chép không phá
{
  const t = banChep();
  const a = chayCollector(t, "s01-bat-lich.test.js");
  const b = chayCollector(t, "s01-hang-doi-id.test.js");
  const c = chayPipeline(t);
  rmSync(t, { recursive: true, force: true });
  if (a.status === 0 && b.status === 0 && c.status === 0) console.log("ban that: 3 tep test ZC28 xanh");
  else {
    console.log(`BAN THAT DO (bat-lich ${a.status}, hang-doi-id ${b.status}, import-s01-lich ${c.status})`);
    hong++;
  }
}
for (const d of BAN) {
  const t = banChep();
  if (!pha(t, d.tep, d.tu, d.sang)) {
    console.log(`KHONG TIM THAY CHO PHA ${d.ten}`);
    hong++;
    rmSync(t, { recursive: true, force: true });
    continue;
  }
  const r = d.chay(t);
  rmSync(t, { recursive: true, force: true });
  if (r.status === 0) {
    console.log(`DOT BIEN SONG ${d.ten}`);
    hong++;
  } else if (!doTen(r.out, d.ca)) {
    console.log(`DO SAI CA ${d.ten}: khong thay ca «${d.ca}» do`);
    hong++;
  } else console.log(`DOT BIEN BI BAT ${d.ten}: do dung ca «${d.ca}»`);
}
console.log(hong ? `DOT-BIEN-ZC28 DO (${hong})` : "DOT-BIEN-ZC28 OK");
process.exit(hong ? 1 : 0);
