#!/usr/bin/env node
// E5 (AC-5): ba probe của hồ sơ đã ký giữ nguyên bản đã ký và được miễn đích danh (Mạnh 11/12 «Miễn vật máy ghi + probe», sổ
// d-20261211T043006Z-11). Với từng probe:
//  1. hồ sơ của nó `signed-off`; probe không đổi từ verified_commit của báo cáo bằng chứng tới HEAD;
//  2. probe có trong PROBE_MIEN; quét HEAD không miễn thì luật bắt ít nhất một dòng ở probe, quét có miễn thì 0 (miễn đúng chỗ,
//     không phải luật bỏ sót).
//  3. Chạy bo-nap-nhan.mjs (DB cổng chết, không chạm DB): in «BO NAP NHAN OK», thoát 0.
// kiem-kho.mjs đọc DB máy thu, hai-chieu.mjs chạy test app: probe này không chạy chúng (không đổi, bằng chứng đã ký của hồ sơ giữ).
// Chạy: node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/hai-probe.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BA = [
  { slug: "ci-main-do-sau-pb16-pb18", probe: "_acceptance/ci-main-do-sau-pb16-pb18/probes/hai-chieu.mjs" },
  { slug: "lich-nguon-kho", probe: "_acceptance/lich-nguon-kho/probes/bo-nap-nhan.mjs" },
  { slug: "sync-cloud-che-ten-nguon-moi-cot", probe: "_acceptance/sync-cloud-che-ten-nguon-moi-cot/probes/kiem-kho.mjs" },
];

const docTruong = (tep, khoa) => {
  if (!existsSync(tep)) return null;
  const m = readFileSync(tep, "utf8").match(new RegExp(`^${khoa}:\\s*(\\S+)`, "m"));
  return m ? m[1] : null;
};

async function main() {
  const { PROBE_MIEN, khongMien, quetCay } = await import(pathToFileURL(path.join(ROOT, "scripts/lib/chuoi-ket-noi-gia.mjs")).href);
  let ma = 0;
  const tatMien = quetCay({ root: ROOT, rev: "HEAD", mien: khongMien });
  const batMien = quetCay({ root: ROOT, rev: "HEAD" });
  if (PROBE_MIEN.length !== BA.length) { console.log(`PROBE_MIEN có ${PROBE_MIEN.length} tệp, mong ${BA.length}`); ma = 1; }
  for (const { slug, probe } of BA) {
    const goc = path.join(ROOT, "_acceptance", slug);
    const trangThai = docTruong(path.join(goc, "contract.md"), "status");
    const vc = docTruong(path.join(goc, "evidence-report.md"), "verified_commit");
    let diff;
    try {
      diff = vc ? execFileSync("git", ["-C", ROOT, "diff", "--name-only", vc, "HEAD", "--", probe], { encoding: "utf8" }).trim() : "(không có verified_commit)";
    } catch {
      diff = "(verified_commit không có trong kho)";
    }
    const trongDs = PROBE_MIEN.includes(probe);
    const nTat = tatMien.filter((h) => h.tep === probe).length;
    const nBat = batMien.filter((h) => h.tep === probe).length;
    const dat = trangThai === "signed-off" && diff === "" && trongDs && nTat > 0 && nBat === 0;
    console.log(`${slug}: status ${trangThai}; probe đổi từ ${vc?.slice(0, 12) ?? "?"}: ${diff === "" ? "không" : `CÓ ${diff}`}; `
      + `trong PROBE_MIEN: ${trongDs ? "có" : "KHÔNG"}; luật bắt khi tắt miễn ${nTat} dòng, khi bật miễn ${nBat} dòng${dat ? "" : " — SAI"}`);
    if (!dat) ma = 1;
  }
  const r = spawnSync(process.execPath, [path.join(ROOT, BA[1].probe)], { cwd: ROOT, encoding: "utf8", timeout: 10 * 60_000, maxBuffer: 1 << 26 });
  const okNap = r.status === 0 && /^BO NAP NHAN OK$/m.test(r.stdout ?? "");
  console.log(`bo-nap-nhan.mjs: thoát ${r.status}, ${okNap ? "in «BO NAP NHAN OK»" : "KHÔNG in «BO NAP NHAN OK»"}`);
  if (!okNap) { console.log((r.stdout ?? "").split("\n").filter((l) => /^(OK|SAI|BUILD)/.test(l)).join("\n")); ma = 1; }
  console.log(ma ? "E5 FAIL" : "E5 OK");
  process.exitCode = ma;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.log(`E5 FAIL — ${e?.message ?? e}`); process.exitCode = 1; });
}
