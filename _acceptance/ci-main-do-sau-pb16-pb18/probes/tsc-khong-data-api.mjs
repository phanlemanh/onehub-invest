#!/usr/bin/env node
// E8 (AC-3) của hồ sơ ci-main-do-sau-pb16-pb18 — tsc của app trên bản chép giống bản build Vercel: cả cây HEAD (git archive),
// CHỈ app/node_modules (symlink về bản đang có), không node_modules của data-api hay module khác. GS 06/12: production đỏ từ
// #709 vì `typeof import("../../data-api/…")` trong app/tests/khach-api-ops.test.tsx kéo tsc vào data-api/src (TS2307 'pg',
// 'hono/factory'; TS7006 ở middleware/auth.ts).
//   ô hien-tai — cây HEAD: tsc thoát 0, không dòng lỗi nào trỏ data-api/.
//   ô ban-cu   — cây HEAD, riêng tệp test PB16 lấy bản main 7180644e: tsc thoát ≠ 0, có TS2307 trỏ data-api/src.
// Thoát 0 khi hai ô đúng · 1 khi một ô sai. Không DB, không mạng; bản chép tạm xoá khi xong.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = process.cwd();
const TEP = "app/tests/khach-api-ops.test.tsx";
const SHA_CU = "7180644e28da2d524bb8b61abb79c94da76e5e4f";
const TSC = join(realpathSync(join(GOC, "app/node_modules")), "typescript/bin/tsc");
const che = (s) => s.replace(/[Zz][Aa][Ll][Oo]/g, "<S03>");

function banChep() {
  const d = mkdtempSync(join(tmpdir(), "cimd-tsc-"));
  const tar = execFileSync("git", ["archive", "--format=tar", "HEAD"], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", d], { input: tar, maxBuffer: 1 << 30 });
  symlinkSync(realpathSync(join(GOC, "app/node_modules")), join(d, "app/node_modules"));
  return d;
}
function tsc(d) {
  const r = spawnSync(process.execPath, [TSC, "--noEmit", "-p", "."], { cwd: join(d, "app"), encoding: "utf8", maxBuffer: 1 << 28 });
  const loi = (r.stdout + r.stderr).split("\n").filter((l) => /error TS\d+/.test(l));
  return { rc: r.status, loi, dataApi: loi.filter((l) => /data-api\//.test(l)), ts2307: loi.filter((l) => /data-api\/src\/.*error TS2307/.test(l)) };
}

const sai = [];
const o = {};
for (const ten of ["hien-tai", "ban-cu"]) {
  const d = banChep();
  try {
    if (ten === "ban-cu") writeFileSync(join(d, TEP), execFileSync("git", ["show", `${SHA_CU}:${TEP}`]));
    o[ten] = tsc(d);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
  const r = o[ten];
  console.log(`${ten}: rc ${r.rc} · lỗi ${r.loi.length} · trỏ data-api ${r.dataApi.length} · TS2307 data-api/src ${r.ts2307.length}`);
  for (const l of r.loi.slice(0, 8)) console.log(`  ${che(l.trim())}`);
}
if (o["hien-tai"].rc !== 0 || o["hien-tai"].loi.length !== 0) sai.push("hien-tai");
if (o["ban-cu"].rc === 0 || o["ban-cu"].ts2307.length === 0) sai.push("ban-cu");
if (sai.length) { console.log(`tsc-khong-data-api: ${sai.length} ô sai: ${sai.join(", ")}`); process.exit(1); }
console.log("tsc-khong-data-api: đủ 2 ô");
