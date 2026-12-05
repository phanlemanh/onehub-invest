#!/usr/bin/env node
// E5 (AC-5): hai probe của hồ sơ đã ký (lich-nguon-kho/bo-nap-nhan.mjs, sync-cloud-che-ten-nguon-moi-cot/kiem-kho.mjs) dùng địa
// chỉ không có tài khoản mà vẫn giữ phép đo.
//  1. Chạy bo-nap-nhan.mjs (DB cổng chết, không chạm DB): in «BO NAP NHAN OK», thoát 0.
//  2. Sổ chạy của hai hồ sơ: dòng repin cuối có sha mà git diff tới HEAD rỗng ở hai probe; mọi evals_exit bằng 0; sổ của
//     sync-cloud-che-ten-nguon-moi-cot có E5 (eval chạy kiem-kho.mjs). Thiếu thì thoát 1.
// kiem-kho.mjs đọc DB máy thu nên probe này không chạy nó: nó chạy trong làn ghim của hồ sơ ấy, dưới khoá s4.
// Chạy: node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/hai-probe.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const HAI = [
  { slug: "lich-nguon-kho", probe: "_acceptance/lich-nguon-kho/probes/bo-nap-nhan.mjs", canEval: null },
  { slug: "sync-cloud-che-ten-nguon-moi-cot", probe: "_acceptance/sync-cloud-che-ten-nguon-moi-cot/probes/kiem-kho.mjs", canEval: "E5" },
];

function main() {
  let ma = 0;
  const r = spawnSync(process.execPath, [path.join(ROOT, HAI[0].probe)], { cwd: ROOT, encoding: "utf8", timeout: 10 * 60_000, maxBuffer: 1 << 26 });
  const okNap = r.status === 0 && /^BO NAP NHAN OK$/m.test(r.stdout ?? "");
  console.log(`1. bo-nap-nhan.mjs: thoát ${r.status}, ${okNap ? "in «BO NAP NHAN OK»" : "KHÔNG in «BO NAP NHAN OK»"}`);
  if (!okNap) { console.log((r.stdout ?? "").split("\n").filter((l) => /^(OK|SAI|BUILD)/.test(l)).join("\n")); ma = 1; }

  for (const { slug, probe, canEval } of HAI) {
    const so = path.join(ROOT, "_acceptance", slug, "run-log.jsonl");
    if (!existsSync(so)) { console.log(`2. ${slug}: không có run-log.jsonl`); ma = 1; continue; }
    const dong = readFileSync(so, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } });
    const repin = dong.filter((x) => x?.kind === "repin").at(-1);
    if (!repin) { console.log(`2. ${slug}: sổ không có dòng repin`); ma = 1; continue; }
    let diff;
    try {
      diff = execFileSync("git", ["-C", ROOT, "diff", "--name-only", repin.sha, "HEAD", "--", probe], { encoding: "utf8" }).trim();
    } catch {
      diff = "(sha không có trong kho)";
    }
    const ex = repin.evals_exit ?? {};
    const khac0 = Object.entries(ex).filter(([, v]) => v !== 0).map(([k, v]) => `${k}=${v}`);
    const coEval = !canEval || Object.hasOwn(ex, canEval);
    const dat = diff === "" && Object.keys(ex).length > 0 && !khac0.length && coEval;
    console.log(`2. ${slug}: repin ${repin.run_id ?? "?"} ở ${repin.sha?.slice(0, 12)} (${repin.ts}); probe đổi sau sha: ${diff === "" ? "không" : "CÓ"}; `
      + `evals_exit ${Object.keys(ex).length} eval, khác 0: ${khac0.length ? khac0.join(", ") : "không"}${canEval ? `; có ${canEval}: ${coEval ? "có" : "KHÔNG"}` : ""}`);
    if (!dat) ma = 1;
  }
  console.log(ma ? "E5 FAIL" : "E5 OK");
  process.exitCode = ma;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.log(`E5 FAIL — ${e?.message ?? e}`); process.exitCode = 1; }
}
