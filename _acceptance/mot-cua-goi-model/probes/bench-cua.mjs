#!/usr/bin/env node
// bench-cua.mjs — mot-cua-goi-model E8 (AC-8): bench-extraction chạy thật trên DB dùng một lần với snapshot mẫu tự dựng.
// Không cờ: nhánh regex, không mở cửa. --llm: mở cửa việc «bench-extraction» (tiến trình cửa giả qua CUA_NODE nói đúng giao
// thức của agent/src/runtime/cua-dong.ts), dừng khi lớp het-tien. Không gọi model, không mạng.
//   bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node _acceptance/mot-cua-goi-model/probes/bench-cua.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BENCH = path.join(ROOT, "pipeline/scripts/bench-extraction.mjs");
const URL_DB = process.env.DATABASE_URL;
const loi = [];
const can = (dk, msg) => { if (!dk) loi.push(msg); };

if (!URL_DB || !/^\/oneinvest_[^/]+$/.test(new URL(URL_DB).pathname)) {
  console.error("bench-cua: chỉ chạy trên DB dùng một lần oneinvest_* (db/db-thu.sh --chay-trong)");
  process.exit(2);
}
const src = readFileSync(BENCH, "utf8");
can(!/OLLAMA/.test(src), "BENCH CON OLLAMA");
can(/from "\.\.\/lib\/cua-agent\.mjs"/.test(src), "BENCH KHONG NHAP lib/cua-agent.mjs");

// Snapshot mẫu có meta.gt.
const tam = mkdtempSync(path.join(tmpdir(), "bench-cua-"));
const snap = path.join(tam, "hanoi__zalo-mock__2026-12-20T000000");
mkdirSync(snap);
const items = [
  { payload: { text: "Bán căn hộ 2PN 70m2 giá 2.9 tỷ" }, meta: { gt: { kind: "sale", priceVnd: 2900000000, pricePerm2Vnd: null, areaM2: 70, bedrooms: 2, phuong: null } } },
  { payload: { text: "Cho thuê căn 1PN 45m2 8tr/tháng" }, meta: { gt: { kind: "rent_lt", priceVnd: 8000000, pricePerm2Vnd: null, areaM2: 45, bedrooms: 1, phuong: null } } },
  { payload: { text: "Bán gấp căn 3PN 100m2 5 tỷ" }, meta: { gt: { kind: "sale", priceVnd: 5000000000, pricePerm2Vnd: null, areaM2: 100, bedrooms: 3, phuong: null } } },
];
writeFileSync(path.join(snap, "items-0.json.gz"), gzipSync(JSON.stringify(items)));

// Tiến trình cửa giả: ghi đối số và từng dòng vào; lời 1 trả JSON, lời 2 trả lớp het-tien.
const so = path.join(tam, "cua.jsonl");
const gia = path.join(tam, "cua-gia.mjs");
writeFileSync(gia, `import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";
const so = ${JSON.stringify(so)};
appendFileSync(so, JSON.stringify({ args: process.argv.slice(2) }) + "\\n");
console.log(JSON.stringify({ san: true, viec: "bench-extraction", model: "anthropic/claude-haiku-5.5", tran_usd: 0.2 }));
let n = 0;
createInterface({ input: process.stdin }).on("line", (d) => {
  const v = JSON.parse(d); n++;
  appendFileSync(so, JSON.stringify({ vao: v }) + "\\n");
  console.log(JSON.stringify(n === 1
    ? { id: v.id, ok: true, text: '{"kind":"sale","priceVnd":2900000000,"pricePerm2Vnd":null,"areaM2":70,"bedrooms":2,"phuong":null}', finish: "end_turn", usage: { in: 10, out: 10 } }
    : { id: v.id, ok: false, lop: "het-tien", loi: "Loi 402" }));
}).on("close", () => console.log(JSON.stringify({ het: true, da_chi: 0.0001 })));
`);
const nodeGia = path.join(tam, "node-gia.sh");
writeFileSync(nodeGia, `#!/bin/bash\nexec node ${JSON.stringify(gia)} "$@"\n`);
chmodSync(nodeGia, 0o755);

const env = { ...process.env, SNAPSHOT_ROOT: tam, CUA_NODE: nodeGia };
const chay = (args) => spawnSync("node", [BENCH, ...args], { cwd: path.join(ROOT, "pipeline"), env, encoding: "utf8" });
const dem = () => Number(execFileSync("node", ["-e", `const pg=require("pg");const c=new pg.Client({connectionString:process.env.DATABASE_URL});c.connect().then(()=>c.query("SELECT count(*)::int n FROM dq_check_results WHERE check_name='extraction-quality'")).then(r=>{console.log(r.rows[0].n);return c.end()})`], { cwd: path.join(ROOT, "pipeline"), encoding: "utf8" }).trim());

const truoc = dem();
const a = chay([]);
console.log(a.stdout.trim());
can(a.status === 0, `KHONG CO: thoat ${a.status} ${a.stderr}`);
can(/regex\s+F1:/.test(a.stdout), "KHONG CO: thieu dong regex F1");
can(/llm: chưa bật \(--llm\)/.test(a.stdout), "KHONG CO: thieu dong llm chua bat");
can(!existsSync(so), "KHONG CO MA VAN MO CUA");
can(dem() === truoc + 2, "KHONG CO: khong ghi du hai dong dq_check_results");

const b = chay(["--llm"]);
console.log(b.stdout.trim());
can(b.status === 0, `--llm: thoat ${b.status} ${b.stderr}`);
const dong = existsSync(so) ? readFileSync(so, "utf8").trim().split("\n").map((x) => JSON.parse(x)) : [];
const args = dong.find((x) => x.args)?.args ?? [];
const vao = dong.filter((x) => x.vao).map((x) => x.vao);
can(args.includes("bench-extraction"), `--llm: doi so cua thieu ten viec: ${args.join(" ")}`);
can(args.join(" ").includes("--max-tokens 800"), "--llm: doi so cua thieu --max-tokens 800");
can(vao.length === 2, `--llm: so loi qua cua ${vao.length} != 2 (dung sau het-tien)`);
can(vao.every((v) => v.kieu_ra === "json-object" && /^bench\//.test(v.trace)), "--llm: loi thieu kieu_ra hay trace");
can(/dừng vì het-tien/.test(b.stdout), "--llm: khong in dung vi het-tien");
can(/model anthropic\/claude-haiku-5\.5/.test(b.stdout), "--llm: khong in model cua cua");
can(dem() === truoc + 4, "--llm: khong ghi du hai dong dq_check_results");

if (loi.length) { for (const x of loi) console.error(x); process.exit(1); }
console.log("bench-cua: đạt");
