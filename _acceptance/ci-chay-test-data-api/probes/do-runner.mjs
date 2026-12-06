#!/usr/bin/env node
// do-runner.mjs — HT61 ci-chay-test-data-api E6 (AC-6): lượt `ci-test` thật trên runner GitHub tại đúng một commit (mặc định
// `git rev-parse HEAD`). Chỉ đọc qua `gh`. Đòi: lượt đã xong, job data-api success, 58 ca thật (`ℹ pass` trừ dòng tên tệp không có
// ca con — lời Mạnh 05/12, bỏ ở HT62), `ℹ fail 0`, dòng helper
// `ci-can-du-lieu: data-api — bỏ qua 7 ca`, không dòng ✔/✖ cho bảy ca bỏ qua. In tests/pass/skipped, bảng thời lượng năm job
// cạnh số trước (design: data-api 0,3′, pipeline p50 11,5′) và dòng VƯỢT/KHÔNG VƯỢT so ngưỡng 690 s (GS phán 05/12 — không đỏ).
//   node _acceptance/ci-chay-test-data-api/probes/do-runner.mjs [--sha <40-hex>]
// Chiều đỏ: --sha 449a847fad325a7b75b1744e57fb5466d4e9ea07 (đường nền, 7 ca đỏ chưa bỏ qua) → exit 1 «fail 7».
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const NGUONG_S = 690;
const TRUOC = { "data-api": "0,3′", pipeline: "11,5′ (p50)", app: "6,7′ (p50)", scripts: "6,8′ (p50)", agent: "4,4′ (p50)" };
const PASS_MUON = 58;
const BO_QUA_MUON = 7;

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" }).trim();
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 1 << 28, cwd: ROOT });
const sha = arg("--sha") ?? git("rev-parse", "HEAD");
// Bảy tên ca đầy đủ đọc từ danh sách bỏ qua của HEAD (đường nền không có mục nào — vẫn soát theo tên của HEAD).
const DS = JSON.parse(readFileSync(path.join(ROOT, "scripts/ci-bo-qua.json"), "utf8"))["data-api"];
const BAY = DS.map((m) => m.ca);

const loi = [];
const runs = JSON.parse(gh("run", "list", "--workflow", "ci-test.yml", "--commit", sha, "--limit", "20", "--json", "databaseId,status,conclusion,event,createdAt"));
console.log(`commit ${sha}: ${runs.length} lượt ci-test`);
const run = runs.find((r) => r.status === "completed") ?? runs[0];
if (!run) {
  console.error("không có lượt ci-test cho commit này");
  process.exit(1);
}
console.log(`lượt ${run.databaseId} (${run.event}, ${run.createdAt}): ${run.status} · ${run.conclusion ?? "—"}`);
if (run.status !== "completed") {
  console.error(`lượt chưa xong (${run.status})`);
  process.exit(1);
}
const { jobs } = JSON.parse(gh("run", "view", String(run.databaseId), "--json", "jobs"));
const giay = (j) => (j.startedAt && j.completedAt ? (Date.parse(j.completedAt) - Date.parse(j.startedAt)) / 1000 : null);
const phut = (s) => (s == null ? "—" : `${Math.floor(s / 60)}′${String(Math.round(s % 60)).padStart(2, "0")}″`);
console.log("job | kết cục | thời lượng | trước");
for (const j of jobs) console.log(`${j.name} | ${j.conclusion} | ${phut(giay(j))} | ${TRUOC[j.name] ?? "—"}`);
const da = jobs.find((j) => j.name === "data-api");
if (!da) {
  console.error("lượt không có job data-api");
  process.exit(1);
}
if (da.conclusion !== "success") loi.push(`job data-api ${da.conclusion}`);

const log = gh("run", "view", String(run.databaseId), "--log", "--job", String(da.databaseId));

// Lời Mạnh 05/12 (sổ quyết định của hồ sơ): E6 đếm 58 ca THẬT = `ℹ pass` trừ dòng tên tệp không có ca con. Node 24 báo một tệp
// thành một test qua khi --test-skip-pattern lọc hết mọi ca của tệp (test/anh-kho-rieng.test.ts: cả bốn ca PB4 bỏ qua trên CI).
// Chỉ trừ dòng `✔ test/<tệp>.test.ts (…ms)` ở cột 0, tệp có trong danh sách bỏ qua, và không có dòng `▶ test/<tệp>` (ca con).
// HT62 gỡ bảy ca khỏi danh sách bỏ qua thì bỏ phép trừ này.
const TEP_BO_QUA = new Set(DS.map((m) => m.tep.replace(/^data-api\//, "")));
const noiDung = (l) => l.replace(/^[^\t]*\t[^\t]*\t\S+ /, "");
function danhGia(nk) {
  const dong = nk.split("\n").map(noiDung);
  const so = (k) => {
    const m = dong.map((l) => l.match(new RegExp(`^ℹ ${k} (\\d+)$`))).filter(Boolean);
    return m.length ? m.reduce((n, x) => n + Number(x[1]), 0) : null;
  };
  const tests = so("tests"), pass = so("pass"), fail = so("fail"), skipped = so("skipped");
  const dongTep = dong
    .map((l) => l.match(/^✔ (test\/\S+\.test\.ts) \([\d.]+m?s\)$/))
    .filter((m) => m && TEP_BO_QUA.has(m[1]) && !dong.includes(`▶ ${m[1]}`))
    .map((m) => m[1]);
  const caThat = pass == null ? null : pass - dongTep.length;
  const l = [];
  if (caThat !== PASS_MUON) l.push(`ca thật ${caThat ?? "—"} ≠ ${PASS_MUON} (pass ${pass ?? "—"} − ${dongTep.length} dòng tệp)`);
  if (fail == null || fail > 0) l.push(`fail ${fail ?? "—"}`);
  return { tests, pass, fail, skipped, dongTep, caThat, loi: l };
}
const kq = danhGia(log);
console.log(`ℹ tests ${kq.tests ?? "—"} · ℹ pass ${kq.pass ?? "—"} · ℹ fail ${kq.fail ?? "—"} · ℹ skipped ${kq.skipped ?? "—"}`);
console.log(`dòng tên tệp không có ca con (trừ khỏi pass): ${kq.dongTep.length ? kq.dongTep.join(", ") : "không có"} · ca thật ${kq.caThat ?? "—"}`);
loi.push(...kq.loi);
// Chiều đỏ trên chính nhật ký này: bỏ một dòng ca thật (cột 0, không phải dòng tệp) và hạ `ℹ pass`/`ℹ tests` một → phải ĐỎ.
{
  const dong = log.split("\n");
  const i = dong.findIndex((l) => /^✔ /.test(noiDung(l)) && !/^✔ test\/\S+\.test\.ts \(/.test(noiDung(l)));
  if (i < 0) loi.push("chiều đỏ: không tìm được dòng ca thật để bỏ");
  else {
    const ten = noiDung(dong[i]).replace(/^✔ /, "").replace(/ \([\d.]+m?s\)$/, "");
    const bot = dong.filter((_, k) => k !== i).map((l) => l.replace(/ℹ (pass|tests) (\d+)$/, (_, k, n) => `ℹ ${k} ${Number(n) - 1}`)).join("\n");
    const d = danhGia(bot);
    const ok = d.loi.some((x) => x.startsWith("ca thật "));
    console.log(`chiều đỏ: bỏ ca «${ten}» → ${ok ? `ĐỎ (${d.loi[0]})` : "VẪN XANH"}`);
    if (!ok) loi.push("chiều đỏ: bỏ một ca thật mà phép đếm không đỏ");
  }
}
const helper = log.match(/ci-can-du-lieu: data-api — bỏ qua (\d+) ca/);
const boQua = helper ? Number(helper[1]) : 0;
console.log(helper ? `helper: ${helper[0]}` : "helper: không có dòng «ci-can-du-lieu: data-api — bỏ qua N ca»");
if (boQua !== BO_QUA_MUON) loi.push(`số ca bỏ qua ${boQua} ≠ ${BO_QUA_MUON}`);
const dongCa = log.split("\n").filter((l) => /[✔✖] /.test(l));
const vanChay = BAY.filter((ca) => dongCa.some((l) => l.includes(ca)));
if (vanChay.length) loi.push(`ca trong danh sách bỏ qua vẫn chạy: ${vanChay.join(" | ")}`);
const s = giay(da);
console.log(`${s != null && s > NGUONG_S ? "VƯỢT" : "KHÔNG VƯỢT"}: job data-api ${phut(s)} (${s ?? "—"} s) so ngưỡng ${NGUONG_S} s (11,5′, p50 pipeline)`);

if (loi.length) {
  console.error(`ĐỎ: ${loi.join(" · ")}`);
  process.exit(1);
}
console.log("KHỚP");
