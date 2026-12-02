// gan-tin-db.test.mjs — VT1: nhánh chọn nguồn chép của gan-tin-db.sh (thuần, không DB; phép dò DB thay bằng VT1_CO_DB_THU).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "gan-tin-db.sh");
const T = mkdtempSync(path.join(tmpdir(), "vt1-nguon-"));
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
  ["VT1_NGUON thắng mọi thứ", { VT1_NGUON: "oneinvest_x", HAI_MAY_ENV: M5, VT1_CO_DB_THU: "1" }, "oneinvest_x (từ env)"],
  ["M5 có DB bản chép máy thu", { HAI_MAY_ENV: M5, VT1_CO_DB_THU: "1" }, "oneinvest_may_thu (từ vai-may)"],
  ["M5 thiếu DB bản chép", { HAI_MAY_ENV: M5, VT1_CO_DB_THU: "0" }, "oneinvest (từ mac-dinh)"],
  ["máy thu (Mac mini) có DB cùng tên vẫn giữ oneinvest", { HAI_MAY_ENV: THU, VT1_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
  ["không có tệp vai máy", { HAI_MAY_ENV: path.join(T, "vang.env"), VT1_CO_DB_THU: "1" }, "oneinvest (từ mac-dinh)"],
];
for (const [ten, env, mong] of CA) {
  test(`VT1-NGUON/${ten}`, () => {
    assert.equal(chon(env), `gan-tin-db: nguồn chép ${mong}`);
  });
}
