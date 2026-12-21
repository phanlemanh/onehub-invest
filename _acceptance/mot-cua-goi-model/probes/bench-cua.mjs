#!/usr/bin/env node
// bench-cua.mjs — mot-cua-goi-model E8 (AC-8): bench-extraction chạy thật trên DB dùng một lần với snapshot mẫu tự dựng.
// Không cờ: nhánh regex, không mở cửa. --llm: mở cửa việc «bench-extraction» (tiến trình cửa giả qua CUA_NODE nói đúng giao
// thức của agent/src/runtime/cua-dong.ts), dừng khi lớp het-tien. Ca ba nối vòng: --llm với tiến trình cửa THẬT
// (agent/src/runtime/cua-dong.ts) và máy chủ Anthropic giả trên 127.0.0.1 — đối chiếu khuôn bench đọc với khuôn cửa ghi, và sổ
// ai_calls thật của DB dùng một lần (052) nhận đúng một dòng mỗi lời. Không gọi model, không mạng ngoài máy.
//   bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node _acceptance/mot-cua-goi-model/probes/bench-cua.mjs
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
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

// Ca ba: cửa thật + máy chủ giả. Lời 1, 3 trả object đúng khuôn, lời 2 trả object thiếu ngoặc đóng (đầu ra hỏng).
const ghi = [];
const OBJ = (o) => ({ id: "msg_gia", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: o }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 200, output_tokens: 30 } });
const sv = createServer((req, res) => {
  let b = "";
  req.on("data", (d) => (b += d));
  req.on("end", () => {
    ghi.push({ url: req.url, xkey: req.headers["x-api-key"], auth: req.headers.authorization, body: JSON.parse(b) });
    const t = ghi.length === 2 ? '{"kind":"rent_lt","priceVnd":8000000' : '{"kind":"sale","priceVnd":2900000000,"pricePerm2Vnd":null,"areaM2":70,"bedrooms":2,"phuong":null}';
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(OBJ(t)));
  });
});
await new Promise((r) => sv.listen(0, "127.0.0.1", r));
const cauHinh = path.join(tam, "model-agent.json");
writeFileSync(cauHinh, JSON.stringify({ phien_ban: 1, mac_dinh: "haiku", tu_lui: false, model: { haiku: { gateway: "anthropic/claude-haiku-5.5", duong: ["anthropic"], gia_vao: 1, gia_ra: 5 } }, agent: { "bench-extraction": { model: "haiku", tran_usd: 0.2 } } }));
const demSo = () => Number(execFileSync("node", ["-e", `const pg=require("pg");const c=new pg.Client({connectionString:process.env.DATABASE_URL});c.connect().then(()=>c.query("SELECT count(*)::int n FROM ai_calls WHERE viec='bench-extraction' AND trace LIKE 'bench/%'")).then(r=>{console.log(r.rows[0].n);return c.end()})`], { cwd: path.join(ROOT, "pipeline"), encoding: "utf8" }).trim());
const soTruoc = demSo();
const envThat = { ...process.env, SNAPSHOT_ROOT: tam, CUA_NODE: "", MODEL_AGENT_CAU_HINH: cauHinh, ANTHROPIC_BASE_URL: `http://127.0.0.1:${sv.address().port}`, ANTHROPIC_API_KEY: "khoa-gia-bench", AI_GATEWAY_API_KEY: "" };
// spawn bất đồng bộ: máy chủ giả sống trong chính tiến trình này — spawnSync chặn vòng sự kiện, máy chủ không trả lời được lời nào.
const c3 = await new Promise((r) => {
  const p = spawn("node", [BENCH, "--llm"], { cwd: path.join(ROOT, "pipeline"), env: envThat });
  let stdout = "", stderr = "";
  p.stdout.setEncoding("utf8").on("data", (x) => { stdout += x; });
  p.stderr.setEncoding("utf8").on("data", (x) => { stderr += x; });
  p.on("close", (status) => r({ status, stdout, stderr }));
});
await new Promise((r) => sv.close(r));
console.log(c3.stdout.trim());
can(c3.status === 0, `CUA THAT: thoat ${c3.status} ${c3.stderr}`);
can(ghi.length === 3, `CUA THAT: may chu gia nhan ${ghi.length} loi != 3`);
can(ghi.every((g) => g.url === "/v1/messages" && (g.xkey === "khoa-gia-bench" || g.auth === "Bearer khoa-gia-bench") && g.body.model === "claude-haiku-5-5" && g.body.max_tokens === 800), `CUA THAT: loi toi nha cung cap sai duong, khoa, model hay max_tokens 800: ${JSON.stringify(ghi.map((g) => ({ url: g.url, xkey: g.xkey, auth: g.auth, model: g.body.model, max_tokens: g.body.max_tokens })))}`);
can(/llm lỗi gọi: 1\/3/.test(c3.stdout), "CUA THAT: bench phai dem dung 1 loi (dau ra hong) tren 3");
can(!/dừng vì/.test(c3.stdout), "CUA THAT: bench khong duoc dung giua chung");
const soMoi = demSo() - soTruoc;
can(soMoi === 3, `CUA THAT: ai_calls nhan ${soMoi} dong != 3 loi da gui`);

if (loi.length) { for (const x of loi) console.error(x); process.exit(1); }
console.log("bench-cua: đạt");
