#!/usr/bin/env node
// data-api-co-ban-chay E5 — ranh giới và tài liệu, chỉ đọc. Mỗi luật chạy trên vật thật (xanh) rồi trên một bản hỏng
// dựng trong bộ nhớ (phải đỏ với thông điệp ghim) — thước chưa từng đỏ không được tính.
//   L1 vercel.json: không runtime thiếu phiên bản đủ ba số; framework = "hono"
//   L2 README data-api: mục Vercel có lệnh dựng thử, lệnh kiểm bản chạy, vercel rollback, vercel promote
//   L3 tệp đổi so với origin/main nằm trong danh sách cho phép (không đổi mã src/, api/, test/ của data-api)
//   L4 tệp công khai mới/đổi trong data-api/ không mang tên miền *.vercel.app hay mã tài khoản Vercel
//   L5 data-api typecheck xanh
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: dirname(fileURLToPath(import.meta.url)), encoding: "utf8" }).trim();
const doc = (p) => readFileSync(join(ROOT, p), "utf8");
let hong = 0;
const ket = (ten, loi, mongDo) => {
  if (mongDo) {
    if (loi.length === 0) { hong++; console.error(`KHÔNG ĐẠT ${ten} (chiều đỏ): thước không đỏ trên bản hỏng`); }
    else console.log(`ĐẠT ${ten} (chiều đỏ): ${loi[0]}`);
  } else if (loi.length) { hong++; for (const l of loi) console.error(`KHÔNG ĐẠT ${ten}: ${l}`); }
  else console.log(`ĐẠT ${ten}`);
};

const L1 = (txt) => {
  const loi = [];
  const j = JSON.parse(txt);
  for (const [f, c] of Object.entries(j.functions ?? {}))
    if (c.runtime !== undefined && !/^[@\w./-]+@\d+\.\d+\.\d+$/.test(c.runtime)) loi.push(`L1 runtime thiếu phiên bản đủ: ${f} → ${c.runtime}`);
  if (j.framework !== "hono") loi.push(`L1 framework phải ghim "hono", thấy ${JSON.stringify(j.framework)}`);
  return loi;
};
const L2 = (txt) => {
  const m = txt.match(/### Vercel\n([\s\S]*?)(?=\n### |\n## )/);
  if (!m) return ["L2 README thiếu mục «### Vercel»"];
  const can = ["node scripts/kiem-vercel-build.mjs", "bash scripts/kiem-ban-chay.sh", "vercel rollback", "vercel promote"];
  return can.filter((c) => !m[1].includes(c)).map((c) => `L2 mục Vercel thiếu lệnh «${c}»`);
};
const CHO_PHEP = [
  /^data-api\/vercel\.json$/, /^data-api\/README\.md$/, /^data-api\/scripts\/kiem-ban-chay\.sh$/, /^data-api\/scripts\/kiem-vercel-build\.mjs$/,
  /^_acceptance\/config\.yaml$/, /^_acceptance\/data-api-co-ban-chay\//, /^docs\/superpowers\/specs\/[\d-]+data-api-co-ban-chay-design\.md$/,
  /^docs\/superpowers\/plans\/[\d-]+data-api-co-ban-chay\.md$/, /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/, /^docs\/ROADMAP\.md$/,
];
const L3 = (tep) => tep.filter((t) => !CHO_PHEP.some((r) => r.test(t))).map((t) => `L3 tệp ngoài ranh giới: ${t}`);
const CAM = [/[a-z0-9-]+\.vercel\.app/i, /phanlemanh-\d+/i, /prj_[A-Za-z0-9]{10,}/, /team_[A-Za-z0-9]{10,}/];
const L4 = (tepNoiDung) => {
  const loi = [];
  for (const [t, nd] of tepNoiDung) for (const r of CAM) { const m = nd.match(r); if (m) loi.push(`L4 ${t} mang chuỗi riêng «${m[0]}»`); }
  return loi;
};

const base = execFileSync("git", ["merge-base", "HEAD", "origin/main"], { cwd: ROOT, encoding: "utf8" }).trim();
const tep = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
const tepDapi = tep.filter((t) => t.startsWith("data-api/"));

ket("L1 vercel.json", L1(doc("data-api/vercel.json")));
ket("L1", L1(JSON.stringify({ framework: "hono", functions: { "api/[...route].ts": { runtime: "@vercel/node@5" } } })), true);
ket("L2 README mục Vercel", L2(doc("data-api/README.md")));
ket("L2", L2(doc("data-api/README.md").replace(/vercel rollback/g, "vercel rolback")), true);
ket(`L3 ranh giới (${tep.length} tệp so ${base.slice(0, 9)})`, L3(tep));
ket("L3", L3([...tep, "data-api/src/app.ts"]), true);
ket(`L4 không lộ tên miền/tài khoản (${tepDapi.length} tệp data-api)`, L4(tepDapi.map((t) => [t, doc(t)])));
ket("L4", L4([["data-api/README.md", "bash scripts/kiem-ban-chay.sh https://onehub-data-abc123-x.vercel.app"]]), true);
const tc = spawnSync("npm", ["run", "typecheck"], { cwd: join(ROOT, "data-api"), encoding: "utf8" });
ket("L5 data-api typecheck", tc.status === 0 ? [] : [`L5 typecheck thoát ${tc.status}: ${(tc.stdout + tc.stderr).trim().split("\n").slice(-3).join(" | ")}`]);

if (hong) { console.error(`pham-vi: ${hong} ô không đạt`); process.exit(1); }
console.log("pham-vi: đủ 9 ô");
