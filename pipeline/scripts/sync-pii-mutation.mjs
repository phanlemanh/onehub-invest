// sync-pii-mutation.mjs — chứng minh sync-pii.test.mjs ĐỎ khi ảnh PII lọt vào
// luồng sync: chép sync-cloud.mjs + test + mọi tệp hai tệp ấy nạp (HT107: rút từ lệnh nạp,
// không viết tay) sang thư mục tạm (không đụng cây làm việc; lib/ + node_modules trỏ về bản thật), cấy stg_zalo_posts vào FILL,
// chạy test, đòi đúng các ca gác FILL đỏ — không phải đỏ vì import lỗi.
//   M0 bản gốc (đối chứng)                 → phải XANH, không ca nào skip
//   M1 FILL += stg_zalo_posts, toàn bộ test → đỏ ĐÚNG ba ca gác FILL, ca khác xanh
//   M2 như M1 nhưng chỉ ca đọc schema DB    → đỏ ĐÚNG ca DB (ca DB tự bắt được,
//      không dựa vào ca tĩnh "không stg_*")
// Exit 0 = cả ba đúng kỳ vọng.
// --rang thêm chiều đỏ của chính phép chép: cây có tệp nạp mới vẫn xanh; bỏ một tệp khỏi cây chép thì đỏ và gọi tên tệp.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, copyFileSync, symlinkSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cayTepNap } from "../lib/check-cloud-sync-khai.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const LINKS = ["pipeline/node_modules", "pipeline/lib"];
/** Tệp phải chép: hai tệp gốc và mọi tệp chúng nạp; tệp trong lib/ đã có qua đường trỏ. */
const tepChep = (goc) => cayTepNap(goc, ["pipeline/sync-cloud.mjs", "pipeline/sync-pii.test.mjs"]).filter((f) => !f.startsWith("pipeline/lib/"));
function dungCay(goc, dich, bo) {
  for (const f of tepChep(goc)) {
    if (f === bo) continue;
    mkdirSync(join(dich, dirname(f)), { recursive: true });
    copyFileSync(join(goc, f), join(dich, f));
  }
  for (const l of LINKS) symlinkSync(join(ROOT, l), join(dich, l));
}

const T_STG = "FILL không chứa bảng staging stg_* nào";
const T_ZALO = "FILL không chứa stg_zalo_posts (media, media_files = ảnh PII tầng A)";
const T_DB = "không bảng nào trong FILL có cột ảnh media/media_files (schema DB local)";

/** Đọc kết quả từng ca cấp đỉnh từ TAP: { name → "pass" | "fail" | "skip" }. */
function parseTap(stdout) {
  const res = new Map();
  for (const m of stdout.matchAll(/^(not ok|ok) \d+ - (.+?)(?: # (SKIP|TODO)\b.*)?$/gm)) {
    res.set(m[2], m[3] ? "skip" : m[1] === "ok" ? "pass" : "fail");
  }
  return res;
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** Một lượt trên cây tạm. `goc` = cây nguồn, `bo` = tệp cố ý không chép; trả { dat, vanDe }. */
function run(label, { mutate, extraArgs = [], wantFail = [], goc = ROOT, bo = null, im = false }) {
  const dir = mkdtempSync(join(tmpdir(), "sync-pii-mut-"));
  try {
    dungCay(goc, dir, bo);
    if (mutate) {
      const p = join(dir, "pipeline/sync-cloud.mjs");
      const src = readFileSync(p, "utf8");
      const out = src.replace("export const FILL = [", 'export const FILL = [\n  "stg_zalo_posts",');
      if (out === src) throw new Error("không cấy được đột biến — FILL đổi hình dạng?");
      writeFileSync(p, out);
    }
    const r = spawnSync("node", ["--test", "--test-reporter=tap", ...extraArgs, "sync-pii.test.mjs"], {
      cwd: join(dir, "pipeline"),
      encoding: "utf8",
    });
    const cases = parseTap(r.stdout);
    const of = (s) => [...cases].filter(([, v]) => v === s).map(([k]) => k);
    const [failed, passed, skipped] = [of("fail"), of("pass"), of("skip")];
    const summary = `pass ${passed.length} · fail ${failed.length} · skip ${skipped.length}`;
    const problems = [];
    // Ca cấp đỉnh mang tên tệp = tệp test không nạp được (import lỗi) → đỏ giả
    if (cases.has("sync-pii.test.mjs")) problems.push(`tệp test không nạp được (import lỗi): ${r.stdout.match(/Cannot find module '([^']+)'/)?.[1].split("/pipeline/").at(-1) ?? "không rõ tệp"}`);
    if (skipped.length) problems.push(`ca bị skip: ${skipped.join(" | ")} — DB local không chạy?`);
    if (!sameSet(failed, wantFail)) {
      problems.push(`ca đỏ ${JSON.stringify(failed)} ≠ mong ${JSON.stringify(wantFail)}`);
    }
    if (wantFail.length ? r.status === 0 : r.status !== 0) problems.push(`exit ${r.status}`);
    if (!im) {
      const want = wantFail.length ? `mong ĐỎ đúng ${wantFail.length} ca` : "mong XANH";
      console.log(`${problems.length ? "SAI " : "ok  "} ${label}: ${want} → ${r.status === 0 ? "xanh" : "đỏ"} (${summary})`);
      for (const p of problems) console.log(`       ${p}`);
      if (problems.length && r.stdout.includes("ERR_")) console.log(r.stdout.split("\n").filter((l) => /Error|ERR_/.test(l)).slice(0, 3).join("\n"));
    }
    return { dat: problems.length === 0, vanDe: problems };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const results = [
  run("M0 bản gốc", { mutate: false }),
  run("M1 FILL += stg_zalo_posts", { mutate: true, wantFail: [T_STG, T_ZALO, T_DB] }),
  run("M2 FILL += stg_zalo_posts, chỉ ca schema DB", {
    mutate: true,
    extraArgs: ["--test-name-pattern=cột ảnh"],
    wantFail: [T_DB],
  }),
];
const rang = [];
if (process.argv.includes("--rang")) {
  const goc = mkdtempSync(join(tmpdir(), "sync-pii-goc-"));
  try {
    dungCay(ROOT, goc);
    const p = join(goc, "pipeline/sync-cloud.mjs");
    writeFileSync(p, `import "./tep-nap-moi.mjs";\n${readFileSync(p, "utf8")}`);
    writeFileSync(join(goc, "pipeline/tep-nap-moi.mjs"), "export {};\n");
    rang.push(["cây có thêm một tệp nạp mới vẫn xanh", run("", { goc, im: true }).dat && tepChep(goc).includes("pipeline/tep-nap-moi.mjs")]);
    for (const bo of ["pipeline/import-s08-row.mjs", "pipeline/tep-nap-moi.mjs"]) {
      const k = run("", { goc, bo, im: true });
      rang.push([`ĐỎ-ĐÚNG bỏ ${bo} khỏi cây chép: đỏ, gọi tên tệp`, !k.dat && k.vanDe.some((v) => v.includes("không nạp được") && v.includes(bo.replace("pipeline/", "")))]);
    }
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
  for (const [ten, dat] of rang) console.log(`${dat ? "PASS" : "SAI "} ${ten}`);
}
const pass = results.every((x) => x.dat) && rang.every(([, dat]) => dat);
console.log(pass ? "MUTATION PASS" : "MUTATION FAIL");
process.exit(pass ? 0 : 1);
