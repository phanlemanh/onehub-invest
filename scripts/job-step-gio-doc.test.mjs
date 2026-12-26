// node --test scripts/job-step-gio-doc.test.mjs
// job-step-gio-dong-ho (ZC29): dòng ghim JOB STEP thêm trường `luc` (giờ UTC lúc ghi dòng, ISO 8601) ở CUỐI dòng:
//   JOB STEP [<job>] bước <nhãn> mã <n> giây <s> nhanh <c> luc <YYYY-MM-DDTHH:MM:SSZ>
// Bộ test này canh PHÍA ĐỌC: dòng mới do chính bộ ghi thật sinh (không viết tay), log lẫn dòng cũ và dòng mới,
// bộ đo lượt đêm của s03-tran-thoi-gian-luot-nap, và lưới quét mọi bộ đọc trong kho neo cột `nhanh` ở cuối dòng.
// Không DB, không mạng, không ghi ngoài thư mục tạm.
// Tệp này nhắc tên job zalo-import-daily nên được kê trong sổ TEP_NHAC (PL34-AC-4 của zalo-import-job.test.mjs).
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(REPO, "scripts", "lib", "job-step.sh");
const DO_DEM = path.join(REPO, "_acceptance", "s03-tran-thoi-gian-luot-nap", "ap-may-thu", "do-luot-dem.sh");
const JOB = "zalo-import-daily";
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const DUOI_MA = /\.(?:sh|mjs|cjs|js|ts|tsx|py|awk)$/;
// Dòng mã IN dòng ghim (echo, printf, console.*, process.stderr.write) — khác dòng mã ĐỌC nó.
const VIET_GHIM = /\b(?:echo|printf|console\.\w+|\.write)\b.*JOB STEP \[/;
const KHUON_MOI = /^JOB STEP \[([^\]]+)\] bước (\S+) mã (\d+) giây (\d+) nhanh ([01]) luc (\S+)$/;

const tam = [];
after(() => { for (const d of tam) rmSync(d, { recursive: true, force: true }); });
function thuMuc() { const d = mkdtempSync(path.join(tmpdir(), "jsg-")); tam.push(d); return d; }

/** Chạy các bước qua job_step THẬT (source scripts/lib/job-step.sh), trả stderr. */
function ghiThat(buocs, { nhanh = false, job = JOB } = {}) {
  const env = { PATH: process.env.PATH, HOME: thuMuc() };
  if (nhanh) env.S03_LUOT_NHANH = "1";
  const than = [`source "${LIB}"`, ...buocs.map(([nhan, lenh]) => `job_step ${job} ${nhan} ${lenh}`), "exit 0"].join("\n");
  const r = spawnSync("bash", ["-c", than], { env, encoding: "utf8" });
  assert.equal(r.status, 0, `bash hỏng: ${r.stderr}`);
  return r.stderr;
}
const dongGhim = (err) => err.split("\n").filter((l) => l.startsWith("JOB STEP "));

/** Chạy bộ đo lượt đêm (hoặc bản sao đã đổi) trên một log; trả { rc, ra }. */
function doDem(log, doi = null) {
  const d = thuMuc();
  const tep = path.join(d, "log");
  writeFileSync(tep, log);
  let sc = DO_DEM;
  if (doi) { sc = path.join(d, "do-luot-dem.sh"); writeFileSync(sc, doi(readFileSync(DO_DEM, "utf8"))); }
  const r = spawnSync("bash", [sc, tep], { encoding: "utf8" });
  return { rc: r.status, ra: r.stdout.trim() };
}

// ---------------------------------------------------------------- JSG-AC-1 --
test("JSG-AC-1 dòng mới đúng khuôn đủ trường, luc là giờ kết thúc, giờ bắt đầu suy được = luc − giây", () => {
  const t0 = Math.floor(Date.now() / 1000);
  const err = ghiThat([["cham", "/bin/sleep 2"], ["hong", "/bin/sh -c 'exit 3'"]]);
  const t1 = Math.ceil(Date.now() / 1000);
  const g = dongGhim(err);
  assert.equal(g.length, 2, `JSG-AC-1 phải đúng hai dòng ghim:\n${err}`);
  for (const l of g) assert.match(l, KHUON_MOI, `JSG-AC-1 dòng ghim sai khuôn mới: ${l}`);
  const [, , , , giay, nhanh, luc] = KHUON_MOI.exec(g[0]);
  assert.match(luc, ISO, `JSG-AC-1 luc không phải ISO UTC giây: ${luc}`);
  assert.equal(nhanh, "0");
  const ket = Date.parse(luc) / 1000;
  const bat = ket - Number(giay);
  assert.ok(ket >= t0 + 2 && ket <= t1 + 1, `JSG-AC-1 luc không phải giờ kết thúc bước (t0=${t0}, luc=${ket}, t1=${t1})`);
  assert.ok(bat >= t0 - 1 && bat <= t0 + 1, `JSG-AC-1 giờ bắt đầu suy ra lệch (t0=${t0}, luc−giây=${bat})`);
  // bước hỏng: dòng ghim có luc vẫn đứng TRƯỚC dòng JOB FAIL nguyên văn
  const dong = err.split("\n");
  const iStep = dong.findIndex((l) => l.startsWith(`JOB STEP [${JOB}] bước hong mã 3 `));
  const iFail = dong.indexOf(`JOB FAIL [${JOB}] bước hong mã 3`);
  assert.ok(iStep >= 0 && iFail > iStep, `JSG-AC-1 bước hỏng mất thứ tự JOB STEP → JOB FAIL:\n${err}`);
});

test("JSG-AC-1 một bộ ghi: mọi chỗ trong mã in dòng ghim JOB STEP đều đi qua job_step_ghi của scripts/lib/job-step.sh", () => {
  const ds = execFileSync("git", ["-C", REPO, "ls-files", "-z"], { encoding: "utf8" }).split("\0")
    .filter((f) => DUOI_MA.test(f) && !/\.(test|itest)\./.test(f) && !f.startsWith("_acceptance/") && !f.includes("node_modules/"));
  const ghi = [];
  for (const f of ds) {
    let noi = "";
    try { noi = readFileSync(path.join(REPO, f), "utf8"); } catch { continue; }
    noi.split("\n").forEach((l, i) => { if (VIET_GHIM.test(l)) ghi.push(`${f}:${i + 1}`); });
  }
  assert.equal(ghi.length, 1, `JSG-AC-1 có bộ ghi dòng ghim ngoài job_step_ghi: ${ghi.join(", ")}`);
  assert.match(ghi[0], /^scripts\/lib\/job-step\.sh:\d+$/, `JSG-AC-1 có bộ ghi dòng ghim ngoài job_step_ghi: ${ghi[0]}`);
  // chiều đỏ: một echo dòng ghim viết tay trong tệp bọc bị bắt
  assert.ok(VIET_GHIM.test(`  echo "JOB STEP [$JOB] bước x mã 0 giây 1 nhanh 1" >&2`));
  assert.ok(VIET_GHIM.test("console.error(`JOB STEP [${job}] bước ${n} mã 0 giây 0 nhanh 0`);"));
  assert.ok(!VIET_GHIM.test("const RE = /^JOB STEP \\[cloud-sync\\] bước (\\S+)/;"));
});

// ---------------------------------------------------------------- JSG-AC-3 --
const LUOT_CU = [   // lượt 00:00 trong log trước ZC29 — dạng dòng cũ, không luc
  `JOB STEP [${JOB}] bước truoc-lan-claude mã 0 giây 3600 nhanh 0`,
  `JOB STEP [${JOB}] bước transform-zalo mã 0 giây 7200 nhanh 0`,
].join("\n");

function luotMoi() {   // lượt 00:00 sau ZC29 — dòng do bộ ghi thật sinh, kèm một dòng lượt nhanh lẫn vào giữa
  return [
    ghiThat([["truoc-lan-claude", "/usr/bin/true"], ["transform-zalo", "/usr/bin/true"]]).trim(),
    ghiThat([["transform-zalo", "/usr/bin/true"]], { nhanh: true }).trim(),
    ghiThat([["refresh-bait-gap", "/usr/bin/true"]]).trim(),
  ].join("\n");
}

test("JSG-AC-3 bộ đo lượt đêm: log lẫn dòng cũ rồi dòng mới → chấm lượt mới, không cộng dòng lượt nhanh", () => {
  const moi = luotMoi();
  assert.ok(dongGhim(moi).every((l) => / luc \S+$/.test(l)), `JSG-AC-3 lượt mới phải do bộ ghi có luc sinh:\n${moi}`);
  const { rc, ra } = doDem(`${LUOT_CU}\n${moi}\n`);
  assert.equal(rc, 0, `JSG-AC-3 mã thoát: ${ra}`);
  assert.match(ra, /^lượt 00:00 gần nhất: 3 bước, [0-2] giây \(0h00m\) — ĐẠT$/, `JSG-AC-3 bộ đo bỏ sót dòng có luc — «${ra}»`);
});

test("JSG-AC-3 bộ đo lượt đêm: dòng cũ sau dòng mới vẫn đọc như trước ZC29", () => {
  const { rc, ra } = doDem(`${luotMoi()}\n${LUOT_CU}\n`);
  assert.equal(rc, 0, ra);
  assert.match(ra, /^lượt 00:00 gần nhất: 2 bước, 10800 giây \(3h00m\) — ĐẠT$/, `JSG-AC-3 dòng cũ không còn đọc được — «${ra}»`);
});

test("JSG-AC-3 chiều đỏ: bản sao bộ đo neo `nhanh 0$` như trước vòng → chấm nhầm lượt cũ", () => {
  const neoCu = (s) => s.replaceAll(" nhanh 0( luc [^ ]+)?$/", " nhanh 0$/");
  assert.notEqual(neoCu(readFileSync(DO_DEM, "utf8")), readFileSync(DO_DEM, "utf8"), "đột biến không đổi được bản bộ đo");
  const { ra } = doDem(`${LUOT_CU}\n${luotMoi()}\n`, neoCu);
  assert.throws(
    () => assert.match(ra, /^lượt 00:00 gần nhất: 3 bước, [0-2] giây/, `JSG-AC-3 bộ đo bỏ sót dòng có luc — «${ra}»`),
    /JSG-AC-3 bộ đo bỏ sót dòng có luc/,
  );
  assert.match(ra, /10800 giây/, `bản đột biến phải chấm lượt cũ — «${ra}»`);
});

// ---------------------------------------------------------------- JSG-AC-4 --
// Mẫu NGUỒN của một bộ đọc neo cột nhanh ở cuối dòng mà không chừa trường luc: `nhanh 0$`, `nhanh [01]$`,
// `nhanh ([01])$`, `nhanh \d$`, `nhanh \d+$`, `nhanh (\d+)$`; và họ tách cột theo token trên dòng nói về dòng ghim
// (`$NF`, `.at(-1)`, `.pop()`, `endsWith(`) — lấy token CUỐI làm cột nhanh thì đọc phải luc.
const NEO_CUOI = /nhanh (?:\[01\]|[01]|\(\[01\]\)|\\d\+?|\(\\d\+?\))\$/;
const TOKEN_CUOI = /(?:JOB STEP| nhanh [01"'`]).*(?:\$NF\b|\.at\(-1\)|\.pop\(\)|\.endsWith\()|(?:\$NF\b|\.at\(-1\)|\.pop\(\)|\.endsWith\().*(?:JOB STEP| nhanh [01"'`])/;
const TU_THAN = "scripts/job-step-gio-doc.test.mjs";

function quetNeo(tep) {   // tep: [{ duong, noi }] → [ "duong:dòng" ] các chỗ neo cuối dòng
  const ra = [];
  for (const { duong, noi } of tep) {
    noi.split("\n").forEach((l, i) => { if (NEO_CUOI.test(l) || TOKEN_CUOI.test(l)) ra.push(`${duong}:${i + 1}`); });
  }
  return ra;
}

test("JSG-AC-4 lưới quét: không bộ đọc nào trong kho neo cột nhanh ở cuối dòng mà không chừa luc", () => {
  const ds = execFileSync("git", ["-C", REPO, "ls-files", "-z"], { encoding: "utf8" })
    .split("\0").filter((f) => DUOI_MA.test(f) && f !== TU_THAN && !f.includes("node_modules/"));
  assert.ok(ds.length > 100, `lưới quét quá ít tệp (${ds.length}) — git ls-files hỏng?`);
  const tep = ds.map((duong) => { try { return { duong, noi: readFileSync(path.join(REPO, duong), "utf8") }; } catch { return { duong, noi: "" }; } });
  assert.deepEqual(quetNeo(tep), [], "JSG-AC-4 bộ đọc neo cột nhanh ở cuối dòng, sẽ bỏ sót dòng có luc");
});

test("JSG-AC-4 chiều đỏ và ô dương của lưới quét", () => {
  const doc = (noi) => quetNeo([{ duong: "x.sh", noi }]);
  assert.deepEqual(doc("awk '/bước .* nhanh 0$/ { n++ }'"), ["x.sh:1"]);
  assert.deepEqual(doc("const m = / nhanh ([01])$/.exec(l);"), ["x.sh:1"]);
  assert.deepEqual(doc("const K = /giây \\d+ nhanh [01]$/;"), ["x.sh:1"]);
  assert.deepEqual(doc("x = /nhanh \\d+$/"), ["x.sh:1"]);
  assert.deepEqual(doc("x = /giây (\\d+) nhanh (\\d+)$/"), ["x.sh:1"]);
  assert.deepEqual(doc("const K = /nhanh \\d$/;"), ["x.sh:1"]);
  assert.deepEqual(doc("const cot = l.split(\" \").pop(); // cột nhanh của dòng JOB STEP"), ["x.sh:1"]);
  // họ token: lấy token cuối của dòng ghim làm cột nhanh
  assert.deepEqual(doc("awk '/^JOB STEP / { if ($NF == \"0\") n++ }'"), ["x.sh:1"]);
  assert.deepEqual(doc("const cot = l.split(\" \").at(-1); // cột nhanh của dòng JOB STEP"), ["x.sh:1"]);
  assert.deepEqual(doc("if (!nhanh.endsWith(\"main\")) return;"), []);   // biến nhánh git, không phải cột nhanh
  assert.deepEqual(doc("if (l.startsWith(\"JOB STEP \") && l.endsWith(\" nhanh 1\")) n++;"), ["x.sh:1"]);
  assert.deepEqual(doc("const cuoi = ngay.at(-1);"), []);
  // ô dương: bản đã chừa luc, và bộ đọc không neo đáy
  assert.deepEqual(doc("awk '/bước .* nhanh 0( luc [^ ]+)?$/ { n++ }'"), []);
  assert.deepEqual(doc("const m = / nhanh ([01])(?: luc \\S+)?$/.exec(l);"), []);
  assert.deepEqual(doc("const m = /mã (\\d+) giây (\\d+) nhanh ([01])/.exec(l);"), []);
});

// ---------------------------------------------------------------- JSG-AC-6 --
const DUOC_DOI = new Set([
  "scripts/lib/job-step.sh",
  "scripts/job-step-thoi-luong.test.mjs",
  "scripts/zalo-import-chia-tran-zcode.test.mjs",
  "scripts/zalo-import-job.test.mjs",
  TU_THAN,
  "_acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.sh",
  "_acceptance/config.yaml",
  "PRODUCT-MAP.md",
  "LO-TRINH.html",
]);
const duocDoi = (f) => DUOC_DOI.has(f) || f.startsWith("_acceptance/job-step-gio-dong-ho/")
  || /^_acceptance\/(?:job-step-ghi-thoi-luong|s03-tran-thoi-gian-luot-nap)\/(?:evals\.yaml|run-log\.jsonl|evidence-report\.md)$/.test(f)
  || /^docs\/superpowers\/(specs\/[0-9-]+job-step-gio-dong-ho-design|plans\/[0-9-]+job-step-gio-dong-ho)\.md$/.test(f) || f.startsWith("docs/plan/");

// Khoảng diff của vòng (lệ khoangVong() của scripts/dong-bang-khong-ghi.test.mjs): vòng chưa vào nhánh chính →
// merge-base..cây làm việc (main đi tiếp không làm ca này đỏ oan); đã vào → đúng commit đưa vòng vào nhánh chính
// (cha thứ nhất..nó). KHÔNG so merge-base trên mọi PR sau: tệp này chạy trong CI của mọi PR, và PR sau đổi tệp ngoài
// DUOC_DOI là việc hợp lệ (S4-r1 review ZC29).
const DAU = "nhanh $nhanh luc $(date -u";
const git = (...a) => execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const nhanhChinh = () => ["origin/main", "main"].find((r) => { try { git("rev-parse", "--verify", "-q", `${r}^{commit}`); return true; } catch { return false; } });
export function khoangVong(main = nhanhChinh()) {
  let daVao = false;
  try { daVao = git("show", `${main}:scripts/lib/job-step.sh`).includes(DAU); } catch { daVao = false; }
  if (!daVao) return { tu: git("merge-base", main, "HEAD").trim(), den: null };
  const L = git("log", "--first-parent", "--reverse", "--format=%H", "-S", DAU, main, "--", "scripts/lib/job-step.sh").trim().split("\n")[0];
  if (!L) throw new Error(`JSG-AC-6 không tìm thấy commit đưa vòng vào ${main}`);
  return { tu: `${L}^1`, den: L };
}
const KHOANG = khoangVong();
const khoangArgs = (k = KHOANG) => [k.tu, ...(k.den ? [k.den] : [])];
function diffMain(...duong) {
  return git("diff", "-U0", ...khoangArgs(), "--", ...duong);
}
/** Dòng thêm/bớt KHÔNG phải chú thích của một diff -U0. */
const dongMa = (d) => d.split("\n").filter((l) => /^[+-](?![+-])/.test(l) && !/^[+-]\s*(#|\/\/)/.test(l) && l.slice(1).trim() !== "");

test("JSG-AC-6 phạm vi: chỉ tệp đã kê đổi; job-step.sh đổi đúng dòng echo; tệp bọc và plist không đổi", () => {
  const doi = git("diff", "--name-only", ...khoangArgs()).split("\n").filter(Boolean);
  const ngoai = doi.filter((f) => !duocDoi(f));
  assert.deepEqual(ngoai, [], "JSG-AC-6 vòng đổi tệp ngoài phạm vi");
  const ma = dongMa(diffMain("scripts/lib/job-step.sh"));
  if (ma.length) {
    assert.equal(ma.length, 2, `JSG-AC-6 job-step.sh đổi quá một dòng mã:\n${ma.join("\n")}`);
    assert.match(ma[0], /^- +echo "JOB STEP \[\$1\] bước \$2 mã \$3 giây \$4 nhanh \$nhanh" >&2$/);
    assert.match(ma[1], /^\+ +echo "JOB STEP \[\$1\] bước \$2 mã \$3 giây \$4 nhanh \$nhanh luc \$\(date -u \+%Y-%m-%dT%H:%M:%SZ\)" >&2$/);
  }
  assert.equal(diffMain(`scripts/${JOB}.sh`, "pipeline/cron/"), "", "JSG-AC-6 tệp bọc lượt nạp hay plist đã đổi");
  // bộ đo lượt đêm: chỉ hai dòng awk 19–20 đổi, và chỉ ở đuôi neo
  const dem = dongMa(diffMain("_acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.sh"));
  for (const l of dem) assert.match(l, /nhanh 0(?:\( luc \[\^ \]\+\)\?)?\$\//, `JSG-AC-6 bộ đo lượt đêm đổi ngoài đuôi neo: ${l}`);
  assert.ok(dem.length === 0 || dem.length === 4, `JSG-AC-6 bộ đo lượt đêm đổi ${dem.length} dòng, đợi 4 (hai bớt, hai thêm)`);
});

test("JSG-AC-6 khoảng vòng: sau khi vòng vào nhánh chính, ca chỉ xét commit đưa vòng vào, không xét PR sau", () => {
  // Giả nhánh chính = HEAD (đã có dòng echo mới): khoảng phải là đúng commit đầu tiên trên cha-thứ-nhất mang dấu,
  // không phải merge-base..cây — thì một PR sau đổi README không lọt vào khoảng.
  const k = khoangVong("HEAD");
  assert.ok(k.den, "đối chứng: HEAD có dòng echo mới thì phải nhận là vòng đã vào");
  assert.ok(git("show", `${k.den}:scripts/lib/job-step.sh`).includes(DAU), "commit đưa vòng vào phải mang dấu");
  assert.ok(!git("show", `${k.tu}:scripts/lib/job-step.sh`).includes(DAU), "cha của nó chưa mang dấu");
  const doi = git("diff", "--name-only", ...khoangArgs(k)).split("\n").filter(Boolean);
  assert.ok(doi.includes("scripts/lib/job-step.sh"), "khoảng phải thấy tệp vòng đổi");
  // Chiều ngược: ref chưa có dấu (cha của commit đưa vòng vào) → khoảng là merge-base..cây, như trước khi gộp.
  assert.equal(khoangVong(k.tu).den, null);
});

test("JSG-AC-6 chiều đỏ: bộ lọc dòng mã bắt một dòng mã lạ trong job-step.sh", () => {
  const gia = ["@@ -1 +1 @@", "-  local nhanh=0", "+  local nhanh=1", "+# chú thích", "+"].join("\n");
  assert.deepEqual(dongMa(gia), ["-  local nhanh=0", "+  local nhanh=1"]);
  assert.equal(duocDoi(`scripts/${JOB}.sh`), false);
  assert.equal(duocDoi("pipeline/cron/com.oneinvest.zalo-import.plist"), false);
});
