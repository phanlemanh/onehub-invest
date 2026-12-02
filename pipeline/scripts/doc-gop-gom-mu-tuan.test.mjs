// doc-gop-gom-mu-tuan.test.mjs — GT4 kiem-dinh-gop-trung E9 (AC-7): bước gom tuần trong pipeline/doc-gop-hang-ngay.sh.
// Không DB, không model: node giả của PL34 (DOC_GOP_NODE) và node giả riêng của bước gom (DOC_GOP_GOM_NODE) cùng ghi một sổ
// thứ tự, trả mã dựng sẵn.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Hai node giả cùng ghi sổ `so`: PL34 trả mã theo thứ tự `maPl34`, bước gom trả `maGom`. */
function dung(maPl34, maGom) {
  const d = mkdtempSync(path.join(tmpdir(), "gt4-lich-"));
  const so = path.join(d, "so.txt");
  const pl = path.join(d, "node-pl34.sh"), gom = path.join(d, "node-gom.sh"), dem = path.join(d, "dem.txt");
  writeFileSync(pl, `#!/bin/bash\necho "pl34 $*" >> "${so}"\necho x >> "${dem}"\nn=$(wc -l < "${dem}" | tr -d ' ')\nma=(${maPl34.join(" ")})\nexit "\${ma[$((n-1))]:-0}"\n`);
  writeFileSync(gom, `#!/bin/bash\necho "gom $*" >> "${so}"\nexit ${maGom}\n`);
  chmodSync(pl, 0o755); chmodSync(gom, 0o755);
  return { pl, gom, so: () => { try { return readFileSync(so, "utf8").trim().split("\n"); } catch { return []; } } };
}

function chay(maPl34, maGom = 0, tep = path.join(ROOT, "pipeline/doc-gop-hang-ngay.sh")) {
  const g = dung(maPl34, maGom);
  const r = spawnSync("bash", [tep], {
    env: { ...process.env, DOC_GOP_NODE: g.pl, DOC_GOP_GOM_NODE: g.gom, DOC_GOP_BAY_GIO: "2026-12-02T01:00:00+07:00" }, encoding: "utf8",
  });
  return { status: r.status, stderr: r.stderr, so: g.so() };
}

// Ma trận viết trước: mã của bước PL34 (đặt cho hôm qua, hôm kia 0) → bước gom có chạy không, mã tệp.
const MA = [
  { ma: 0, gom: true, tep: 0 },
  { ma: 1, gom: true, tep: 1 },
  { ma: 3, gom: true, tep: 3 },
  { ma: 4, gom: false, tep: 4 },
  { ma: 5, gom: false, tep: 5 },
  { ma: 75, gom: false, tep: 75 },
];

test("E9 ma trận sáu mã của bước hôm qua", () => {
  assert.equal(MA.length, 6);
  for (const c of MA) {
    const r = chay([c.ma, 0]);
    const coGom = r.so.some((x) => x.startsWith("gom "));
    assert.equal(coGom, c.gom, `mã ${c.ma}: gom ${coGom ? "chạy" : "không chạy"} — ${r.so.join(" | ")}`);
    assert.equal(r.status, c.tep, `mã ${c.ma}: mã tệp ${r.status}`);
    if (c.gom) assert.equal(r.so.at(-1).startsWith("gom "), true, `mã ${c.ma}: gom không đứng SAU hai bước PL34 — ${r.so.join(" | ")}`);
  }
});

test("E9 bước hôm kia thoát 4, 5, 75 thì không gom; thoát 3 thì gom", () => {
  for (const [ma, gom] of [[4, false], [5, false], [75, false], [3, true]]) {
    const r = chay([0, ma]);
    assert.equal(r.so.some((x) => x.startsWith("gom ")), gom, `hôm kia mã ${ma}: ${r.so.join(" | ")}`);
    assert.equal(r.status, ma);
  }
});

test("E9 gom hỏng: JOB WARN, mã tệp vẫn theo PL34; gom thoát 6 thì im", () => {
  const a = chay([0, 0], 1);
  assert.equal(a.status, 0);
  assert.ok(a.stderr.includes("JOB WARN [doc-gop-hang-ngay] gom-mu-tuan ma 1"), a.stderr);
  const b = chay([0, 0], 6);
  assert.equal(b.status, 0);
  assert.ok(!b.stderr.includes("gom-mu-tuan"), b.stderr);
});

test("E9 test PL34 cũ chỉ khai DOC_GOP_NODE thì bước gom không chạy (giữ số lời gọi của các test cũ)", () => {
  const g = dung([0, 0], 0);
  const r = spawnSync("bash", [path.join(ROOT, "pipeline/doc-gop-hang-ngay.sh")], {
    env: { ...process.env, DOC_GOP_NODE: g.pl, DOC_GOP_GOM_NODE: "", DOC_GOP_BAY_GIO: "2026-12-02T01:00:00+07:00" }, encoding: "utf8",
  });
  assert.equal(r.status, 0);
  assert.equal(g.so().length, 2, g.so().join(" | "));
});

test("E9 chiều đỏ: bản chép cho gom chạy sau mã 75 thì ca 75 đỏ", () => {
  const d = mkdtempSync(path.join(tmpdir(), "gt4-lich-do-"));
  mkdirSync(path.join(d, "pipeline")); mkdirSync(path.join(d, "scripts", "lib"), { recursive: true });
  symlinkSync(path.join(ROOT, "agent"), path.join(d, "agent"));
  copyFileSync(path.join(ROOT, "scripts/lib/job-step.sh"), path.join(d, "scripts/lib/job-step.sh"));
  const tep = path.join(d, "pipeline/doc-gop-hang-ngay.sh");
  writeFileSync(tep, readFileSync(path.join(ROOT, "pipeline/doc-gop-hang-ngay.sh"), "utf8").replace("  0|1|3) ;;", "  0|1|3|75) ;;"));
  const r = chay([0, 75], 0, tep);
  assert.equal(r.so.some((x) => x.startsWith("gom ")), true, "bản chép đỏ không làm gom chạy — phép đo ca 75 không phân biệt được");
});
