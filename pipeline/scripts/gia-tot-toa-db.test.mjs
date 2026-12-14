// gia-tot-toa-db.test.mjs — CG11: nhánh chọn nguồn chép của gia-tot-toa-db.sh (thuần, không DB; phép dò DB thay bằng CG11_CO_DB_THU).
// Khuôn gan-tin-db.test.mjs (VT1).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "gia-tot-toa-db.sh");
const T = mkdtempSync(path.join(tmpdir(), "cg11-nguon-"));
const tep = (ten, noi) => { const p = path.join(T, ten); writeFileSync(p, noi); return p; };
const M5 = tep("m5.env", "VAI=may-phat-trien\nCAU=bridge0\n");
const THU = tep("thu.env", 'VAI="may-thu"\n');

function chon(env) {
  const base = { PATH: process.env.PATH, HOME: T };
  const r = spawnSync("bash", [SH, "chon-nguon"], { env: { ...base, ...env }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
const CA = [
  ["CG11_NGUON thắng mọi thứ", { CG11_NGUON: "oneinvest_x", HAI_MAY_ENV: M5, CG11_CO_DB_THU: "1" }, "oneinvest_x (từ env)"],
  ["M5 có DB bản chép máy thu", { HAI_MAY_ENV: M5, CG11_CO_DB_THU: "1" }, "oneinvest_may_thu (từ vai-may)"],
  ["M5 thiếu DB bản chép", { HAI_MAY_ENV: M5, CG11_CO_DB_THU: "0" }, "oneinvest (từ mac-dinh)"],
  ["máy thu (Mac mini) có DB cùng tên vẫn giữ oneinvest", { HAI_MAY_ENV: THU, CG11_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
  ["không có tệp vai máy", { HAI_MAY_ENV: path.join(T, "vang.env"), CG11_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
];
for (const [ten, env, mong] of CA) {
  test(`CG11-NGUON/${ten}`, () => {
    assert.equal(chon(env), `gia-tot-toa-db: nguồn chép ${mong}`);
  });
}
