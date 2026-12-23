// HT86 E4 (AC-4) — ca DB của thước chạy THẬT ở hai nơi: bước scripts của lượt chấm và job scripts của GitHub. Chạy trong cụm dùng một
// lần (rang/chay.sh E4 → db-thu.sh --chay-trong). Môi trường mỗi nơi đọc từ mã đang chạy, không gõ lại:
//   (a) lượt chấm: tên DB lấy từ mainScripts của scripts/suite-neu-doi.mjs; CI=true, DATABASE_URL trỏ DB ấy;
//   (b) GitHub: service và bước test của job `scripts` trong .github/workflows/ci-test.yml; CI, GITHUB_ACTIONS=true, không DATABASE_URL.
// Không phải lượt GitHub thật: nhật ký lượt CI của PR đọc riêng trước khi gộp (Notes của hợp đồng).
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { SERVICE_GITHUB } from "../../../scripts/lib/thuoc-dang-den-db-rieng.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = "scripts/thuoc-dang-den-invest.db.test.mjs";
const SHA_CU = "284b1ff4d410889b81461d2d4be9fd07b4165617";
const can = createRequire(path.join(ROOT, "app/package.json"));
if (!process.env.DB_THU_CONTAINER) { console.error("noi-chay: chỉ chạy trong cụm dùng một lần (rang/chay.sh E4)"); process.exit(2); }
const u = new URL(process.env.DATABASE_URL);
const url = (ten, cong = u.port) => `postgres://${u.username}:${u.password}@${u.hostname}:${cong}/${ten}`;
const loi = [];
const doi = (dung, chu) => { console.log(`${dung ? "đạt" : "ĐỎ "} ${chu}`); if (!dung) loi.push(chu); };

// ---- môi trường đọc từ mã
const snd = readFileSync(path.join(ROOT, "scripts/suite-neu-doi.mjs"), "utf8");
const tienTo = /const ten = `(oneinvest_ci_scripts_)\$\{process\.pid\}`;/.exec(snd)?.[1];
doi(Boolean(tienTo) && /env = \{ \.\.\.goc, CI: "true", DATABASE_URL: dbUrl\(ten\) \}/.test(snd), "bước scripts của lượt chấm vẫn cấp DATABASE_URL của DB trống oneinvest_ci_scripts_<pid>");
const quyTrinh = can("js-yaml").load(readFileSync(path.join(ROOT, ".github/workflows/ci-test.yml"), "utf8"));
const job = quyTrinh.jobs.scripts;
const pgSvc = job.services.postgres;
doi(pgSvc.ports.includes(`${SERVICE_GITHUB.cong}:5432`) && pgSvc.env.POSTGRES_USER === SERVICE_GITHUB.user && pgSvc.env.POSTGRES_PASS === SERVICE_GITHUB.pass,
  "cổng và tài khoản trong mã trùng service Postgres của job scripts");
const buocTest = job.steps.find((s) => s.name === "test");
doi(buocTest.run.includes("scripts/*.test.mjs") && !JSON.stringify([quyTrinh.env, job.env, buocTest.env]).includes("DATABASE_URL"), "bước test của job chạy mọi scripts/*.test.mjs và không đặt DATABASE_URL");

// ---- chạy tệp ca
const nen = { PATH: process.env.PATH, HOME: process.env.HOME, CI: "true" };
const pg = can("pg");
const hoi = async (cau) => { const c = new pg.Client({ connectionString: url("postgres") }); await c.connect(); try { return (await c.query(cau)).rows; } finally { await c.end(); } };
const tam = mkdtempSync(path.join(tmpdir(), "ht86-e4-"));
const cay = path.join(tam, "cay.mjs");
writeFileSync(cay, 'import { test } from "node:test"; test("cấy ca đỏ", () => { throw new Error("đỏ cố ý"); });\n');
const LENH_TEST = "node --test scripts/*.test.mjs";
doi(buocTest.run.split(LENH_TEST).length === 2 && buocTest.run.includes("ci-can-du-lieu.mjs"), `bước test của job là «${LENH_TEST}» sau bộ lọc ca của scripts/ci-bo-qua.json`);
/** Chạy nguyên bước test của job (cả bộ lọc ca; lượt chấm chạy cùng bước ấy), chỉ thu glob về tệp ca của thước. */
function chay(goc, env, them = "") {
  return new Promise((xong) => {
    const con = spawn("bash", ["-e", "-c", buocTest.run.replace(LENH_TEST, `node --test --test-reporter=tap ${them} ${TEP}`)], { cwd: goc, env: { ...nen, ...env } });
    let out = "";
    con.stdout.on("data", (b) => (out += b));
    con.stderr.on("data", (b) => (out += b));
    con.on("close", (ma) => {
      const so = (k) => Number(new RegExp(`^# ${k} (\\d+)$`, "m").exec(out)?.[1] ?? NaN);
      const ten = [...out.matchAll(/^\s*(?:not )?ok \d+ - (.+?)(?: # .*)?$/gm)].map((m) => m[1]).filter((t) => !t.endsWith(".test.mjs"));
      xong({ ma, out, ten, so });
    });
  });
}
// tên ca: lượt không DB in đủ tên mọi ca (E5 giữ nó bằng đúng danh sách khai trong tệp)
// đọc tên bằng lệnh trần, không qua bộ lọc: ca bị lọc phải hiện ra là «thiếu»
const tenTran = (goc) => [...execFileSync(process.execPath, ["--test", "--test-reporter=tap", TEP], { cwd: goc, env: nen, encoding: "utf8" }).matchAll(/^\s*(?:not )?ok \d+ - (.+?)(?: # .*)?$/gm)].map((m) => m[1]).filter((t) => !t.endsWith(".test.mjs"));
const khai = tenTran(ROOT);
doi(khai.length >= 20, `tệp khai ${khai.length} ca`);

/** Phép kiểm một nơi: trả danh sách lý do đỏ. */
function kiem(r) {
  const ra = [];
  if (!r.ten.length) ra.push("không ca nào chạy");
  const thieu = khai.filter((t) => !r.ten.includes(t));
  if (r.ten.length && thieu.length) ra.push(`thiếu tên ca: ${thieu.join("; ")}`);
  if (r.so("pass") !== khai.length) ra.push(`pass ${r.so("pass")} ≠ ${khai.length}`);
  if (r.so("skipped") !== 0) ra.push(`skipped ${r.so("skipped")}`);
  if (r.ma !== 0) ra.push(`thoát ${r.ma}`);
  return ra;
}

const tenA = `${tienTo}${process.pid}`;
await hoi(`CREATE DATABASE ${tenA} TEMPLATE template0`);
const A = { DATABASE_URL: url(tenA) };
const B = { GITHUB_ACTIONS: "true", TT1_GITHUB_CONG: u.port };

// bản main cũ: cây tạm mang tệp cũ, phần còn lại trỏ về kho
const cu = path.join(tam, "cu");
mkdirSync(path.join(cu, "scripts"), { recursive: true });
const git = (tep) => execFileSync("git", ["-C", ROOT, "show", `${SHA_CU}:${tep}`], { encoding: "utf8" });
for (const t of [TEP, "scripts/thuoc-dang-den-invest.mjs"]) writeFileSync(path.join(cu, t), git(t));
cpSync(path.join(ROOT, "scripts/lib"), path.join(cu, "scripts/lib"), { recursive: true });
cpSync(path.join(ROOT, "scripts/ci-bo-qua.json"), path.join(cu, "scripts/ci-bo-qua.json"));
for (const t of ["pipeline", "app"]) symlinkSync(path.join(ROOT, t), path.join(cu, t));

// chiều đỏ của bộ lọc: cây tạm khai thêm một ca của thước vào scripts/ci-bo-qua.json (không cần DB, chỉ xem tên)
const loc = path.join(tam, "loc");
cpSync(path.join(ROOT, "scripts"), path.join(loc, "scripts"), { recursive: true });
for (const t of ["pipeline", "app", "collector", "agent"]) symlinkSync(path.join(ROOT, t), path.join(loc, t));
const caLoc = "HT86-AC-1 tập tin thước bằng tập cổng: sáu loại tin theo diện tích và dải";
const boQua = JSON.parse(readFileSync(path.join(loc, "scripts/ci-bo-qua.json"), "utf8"));
boQua.scripts.push({ tep: TEP, ca: caLoc, ly_do: "cấy" });
writeFileSync(path.join(loc, "scripts/ci-bo-qua.json"), JSON.stringify(boQua));
const lLoc = kiem(await chay(loc, {}));
doi(lLoc.includes(`thiếu tên ca: ${caLoc}`), `chiều đỏ: một ca của thước vào ci-bo-qua.json thì phép kiểm gọi «${lLoc.find((x) => x.startsWith("thiếu")) ?? "không gì"}»`);

try {
  // hai lượt một: mỗi lượt áp trọn migration, không dồn bốn lượt lên một cụm
  const [ra, rb] = await Promise.all([chay(ROOT, A), chay(ROOT, B)]);
  for (const [noi, r] of [["(a) bước scripts của lượt chấm", ra], ["(b) job scripts của GitHub, dựng lại", rb]]) {
    const l = kiem(r);
    doi(!l.length, `${noi}: ${r.so("pass")}/${khai.length} ca chạy, ${r.so("skipped")} bỏ qua${l.length ? ` — ${l.join(" · ")}` : ""}`);
    if (l.length) console.log(r.out.split("\n").filter((x) => /^not ok|error:|Error/.test(x.trim())).slice(0, 12).join("\n"));
  }
  const [ca, cb, hong, truoc] = await Promise.all([
    chay(ROOT, A, `--import ${pathToFileURL(cay).href}`),
    chay(ROOT, B, `--import ${pathToFileURL(cay).href}`),
    chay(ROOT, { ...B, TT1_GITHUB_CONG: "1" }),
    chay(cu, B),
  ]);
  for (const [noi, r] of [["(a)", ca], ["(b)", cb]]) doi(r.ma !== 0 && r.so("fail") === 1 && r.ten.includes("cấy ca đỏ"), `${noi} cấy một ca đỏ: thoát ${r.ma}, đỏ ${r.so("fail")}`);
  doi(hong.ma !== 0 && hong.so("skipped") === 0 && hong.so("pass") === 0, `(b) Postgres của job không nối được: thoát ${hong.ma}, ${hong.so("skipped")} bỏ qua — đỏ, không im lặng`);
  const lCu = kiem(truoc);
  doi(truoc.ma === 0 && lCu.includes("không ca nào chạy"), `chiều đỏ: tệp ca của main cũ ở (b) thoát ${truoc.ma} mà phép kiểm gọi tên «${lCu[0] ?? "không gì"}»`);
  const sot = await hoi("SELECT datname FROM pg_database WHERE datname ~ '^oneinvest_suite_tt1_[0-9]+$'");
  doi(sot.length === 0, `còn ${sot.length} DB oneinvest_suite_tt1_<pid> sau mọi lượt, kể cả lượt đỏ`);
} finally {
  await hoi(`DROP DATABASE IF EXISTS ${tenA} WITH (FORCE)`).catch(() => {});
  rmSync(tam, { recursive: true, force: true });
}
if (loi.length) { console.log(`HT86 E4 ĐỎ: ${loi.length} mục`); process.exit(1); }
console.log("HT86 E4 ĐẠT");
