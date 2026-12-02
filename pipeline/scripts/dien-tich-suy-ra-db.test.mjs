// node --test pipeline/scripts/dien-tich-suy-ra-db.test.mjs — GC2: chọn nguồn chép của dien-tich-suy-ra-db.sh (thuần, không DB).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "dien-tich-suy-ra-db.sh");
const chay = (env) => spawnSync("bash", [SH, "chon-nguon"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: mkdtempSync(path.join(tmpdir(), "gc2-")), ...env } });
const vai = (noi) => { const d = mkdtempSync(path.join(tmpdir(), "gc2v-")); const f = path.join(d, "hai-may.env"); writeFileSync(f, noi); return f; };

test("GC2-db/chon-nguon: env thắng · vai may-phat-trien có DB chép → oneinvest_may_thu · không vai hay không DB → oneinvest", () => {
  assert.match(chay({ GC2_NGUON: "oneinvest_x" }).stdout, /nguồn chép oneinvest_x \(từ env\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-phat-trien\n"), GC2_CO_DB_THU: "1" }).stdout, /nguồn chép oneinvest_may_thu \(từ vai-may\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-phat-trien\n"), GC2_CO_DB_THU: "0" }).stdout, /nguồn chép oneinvest \(từ mac-dinh\)/);
  assert.match(chay({ HAI_MAY_ENV: vai("VAI=may-thu\n"), GC2_CO_DB_THU: "1" }).stdout, /nguồn chép oneinvest \(từ mac-dinh\)/);
});

test("GC2-db/che-do-la: chế độ lạ thoát 2", () => {
  const r = spawnSync("bash", [SH, "la"], { encoding: "utf8", env: { PATH: process.env.PATH, GC2_NGUON: "oneinvest_x" } });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /chế độ lạ «la»/);
});

test("GC2-db/bang-vang: phép băm không đặt bảng có thể vắng (121) trong nhánh CASE — Postgres parse cả nhánh, bản chép chưa áp 121 thì lỗi", async () => {
  const { readFileSync } = await import("node:fs");
  const sh = readFileSync(SH, "utf8");
  assert.doesNotMatch(sh, /CASE WHEN to_regclass/, "còn chặn bảng vắng bằng CASE trong một câu");
  for (const b of ["project_area_band", "offer_inferred_price_range"]) assert.match(sh, new RegExp(`for bang in [^\\n]*${b}`), `${b} chưa dò riêng`);
});
