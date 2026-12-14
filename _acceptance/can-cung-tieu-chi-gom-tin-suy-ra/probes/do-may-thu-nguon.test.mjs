// do-may-thu-nguon.test.mjs — CG22 E6: nhánh chọn nguồn chép của do-may-thu.sh (thuần, không DB; phép dò DB thay bằng CG22_CO_DB_THU).
// Khuôn gan-tin-db.test.mjs (VT1 @f81be0b62). Chạy: node --test _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu-nguon.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "do-may-thu.sh");
const T = mkdtempSync(path.join(tmpdir(), "cg22-nguon-"));
const tep = (ten, noi) => { const p = path.join(T, ten); writeFileSync(p, noi); return p; };
const M5 = tep("m5.env", "VAI=may-phat-trien\nCAU=bridge0\n");
const THU = tep("thu.env", 'VAI="may-thu"\n');

function chon(env) {
  const r = spawnSync("bash", [SH, "--chon-nguon"], { env: { PATH: process.env.PATH, HOME: T, ...env }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
const CA = [
  ["CG22_NGUON thắng mọi thứ", { CG22_NGUON: "oneinvest_x", HAI_MAY_ENV: M5, CG22_CO_DB_THU: "1" }, "oneinvest_x (từ env)"],
  ["M5 có DB bản chép máy thu", { HAI_MAY_ENV: M5, CG22_CO_DB_THU: "1" }, "oneinvest_may_thu (từ vai-may)"],
  ["M5 thiếu DB bản chép", { HAI_MAY_ENV: M5, CG22_CO_DB_THU: "0" }, "oneinvest (từ mac-dinh)"],
  ["máy thu (Mac mini) có DB cùng tên vẫn giữ oneinvest", { HAI_MAY_ENV: THU, CG22_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
  ["không có tệp vai máy", { HAI_MAY_ENV: path.join(T, "vang.env"), CG22_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
];
for (const [ten, env, mong] of CA) {
  test(`CG22-NGUON/${ten}`, () => assert.equal(chon(env), `do-may-thu: nguồn chép ${mong}`));
}
