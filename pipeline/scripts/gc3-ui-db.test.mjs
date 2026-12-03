// node --test pipeline/scripts/gc3-ui-db.test.mjs — GC3 E6: rào của lệnh dựng bản chép (thuần, docker giả, không DB).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SH = path.join(path.dirname(fileURLToPath(import.meta.url)), "gc3-ui-db.sh");
/** Chạy với docker giả: ghi lại mọi lời gọi, trả `dap`. */
function chay(doi, vai, dap = "0", tenNoi = null) {
  const d = mkdtempSync(path.join(tmpdir(), "gc3ui-"));
  const so = path.join(d, "goi.txt");
  writeFileSync(path.join(d, "docker"), `#!/bin/sh\necho "$*" >> "${so}"\ncase "$*" in *" df "*) echo 99;; *) echo "${dap}";; esac\n`);
  chmodSync(path.join(d, "docker"), 0o755);
  // node và npm giả: `node -e` trả tên DB nối được (null = không nối được); lời gọi khác chỉ ghi sổ.
  writeFileSync(path.join(d, "node"), `#!/bin/sh\necho "node $1 $2" | head -1 >> "${so}"\n[ "$1" = -e ] || exit 0\n${tenNoi === null ? "exit 1" : `echo ${tenNoi}`}\n`);
  writeFileSync(path.join(d, "npm"), `#!/bin/sh\necho "npm $* $DATABASE_URL" >> "${so}"\n`);
  for (const x of ["node", "npm"]) chmodSync(path.join(d, x), 0o755);
  const f = path.join(d, "hai-may.env");
  writeFileSync(f, vai);
  const r = spawnSync("bash", [SH, ...doi], { encoding: "utf8", env: { PATH: `${d}:/usr/bin:/bin`, HOME: d, HAI_MAY_ENV: f } });
  return { ma: r.status, ra: r.stdout + r.stderr, goi: existsSync(so) ? readFileSync(so, "utf8") : "" };
}
const M5 = "VAI=may-phat-trien\n";

test("GC3-E6/db: máy thu hay máy không rõ vai thì thoát 3, không gọi docker", () => {
  for (const vai of ["VAI=may-thu\n", ""]) for (const c of ["dung", "dev", "don"]) {
    const r = chay([c], vai);
    assert.equal(r.ma, 3, r.ra);
    assert.equal(r.goi, "");
  }
});
test("GC3-E6/db: chế độ lạ thoát 2, không gọi docker", () => {
  for (const c of [[], ["la"]]) {
    const r = chay(c, M5);
    assert.equal(r.ma, 2);
    assert.equal(r.goi, "");
  }
});
test("GC3-E6/db: don chỉ xoá đúng bản chép; còn sót thì thoát 1", () => {
  const r = chay(["don"], M5);
  assert.equal(r.ma, 0, r.ra);
  assert.deepEqual(r.goi.split("\n").filter((x) => /dropdb/.test(x)).map((x) => x.split(" ").at(-1)), ["oneinvest_suite_gc3ui_e6"]);
  assert.equal(chay(["don"], M5, "1").ma, 1);
});
test("GC3-E6/db: thiếu DB nguồn thì thoát 4, không tạo hay xoá DB", () => {
  const r = chay(["dung"], M5, "");
  assert.equal(r.ma, 4, r.ra);
  assert.doesNotMatch(r.goi, /dropdb|createdb/);
});
test("GC3-E6/db: tên bản chép không rơi vào luật dọn mồ côi của db-thu.sh", () => {
  assert.doesNotMatch("oneinvest_suite_gc3ui_e6", /^oneinvest_suite_[a-z0-9_]+_[0-9]+$/);
  assert.match(readFileSync(SH, "utf8"), /^TEN=oneinvest_suite_gc3ui_e6$/m);
});
test("GC3-E6/db: cổng 5433 trỏ DB khác hay không nối được thì thoát 5, không ghi dải, không mở server", () => {
  for (const ten of ["oneinvest", "oneinvest_may_thu", null]) for (const c of ["dung", "dev"]) {
    const r = chay([c], M5, "1", ten);
    assert.equal(r.ma, 5, r.ra);
    assert.doesNotMatch(r.goi, /--write|dien-tich-suy-ra|npm|pg_dump/);
  }
});
test("GC3-E6/db: đúng DB thì dung ghi dải và dev mở server trên đúng DB", () => {
  const d = chay(["dung"], M5, "1", "oneinvest_suite_gc3ui_e6");
  assert.equal(d.ma, 0, d.ra);
  assert.match(d.goi, /dien-tich-suy-ra\.mjs --write/);
  const r = chay(["dev"], M5, "1", "oneinvest_suite_gc3ui_e6");
  assert.equal(r.ma, 0, r.ra);
  assert.match(r.goi, /npm --prefix app run dev -- -p 3456 postgres:\S+\/oneinvest_suite_gc3ui_e6/);
});
