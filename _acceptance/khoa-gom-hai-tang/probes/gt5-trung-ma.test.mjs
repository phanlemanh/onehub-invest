// HT89: phép tự báo «hai phía cùng một mã» của cong-tac.sh. Không cần DB.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { baoDong } from "./gt5-trung-ma.mjs";

const LENH = fileURLToPath(new URL("./gt5-trung-ma.mjs", import.meta.url));
const THAT = fileURLToPath(new URL("../../../pipeline/transform-zalo.mjs", import.meta.url));
const dung = (goc, ten, sau) => {
  const d = join(goc, ten); mkdirSync(join(d, "lib"), { recursive: true });
  writeFileSync(join(d, "t.mjs"), 'import { a } from "./lib/a.mjs";\nconsole.log(a);\n');
  writeFileSync(join(d, "lib/a.mjs"), 'export { b as a } from "./b.mjs";\n'); writeFileSync(join(d, "lib/b.mjs"), `export const b = ${sau};\n`);
  return join(d, "t.mjs");
};
const chay = (...a) => { const r = spawnSync(process.execPath, [LENH, ...a], { encoding: "utf8" }); return { ma: r.status, ra: r.stdout + r.stderr }; };

test("HT89 trùng mã: thoát 3 và tự nói không có giá trị chứng; khác ở tệp nhập gián tiếp: thoát 0, nêu tệp", (t) => {
  const g = mkdtempSync(join(tmpdir(), "ht89-tm-")); t.after(() => rmSync(g, { recursive: true, force: true }));
  const [x, y, z] = [dung(g, "x", 1), dung(g, "y", 1), dung(g, "z", 2)];
  const trung = chay(x, y); assert.equal(trung.ma, 3); assert.match(trung.ra, /KHÔNG CÓ GIÁ TRỊ CHỨNG — 3 tệp/);
  const khac = chay(x, z); assert.equal(khac.ma, 0); assert.match(khac.ra, /có giá trị chứng — 1\/3 tệp mã khác đường chuẩn: lib\/b\.mjs/);
  assert.equal(chay(x, join(g, "khong-co.mjs")).ma, 2, "tệp vắng phải là không đo được, không phải trùng");
});
test("HT89 bao đóng của transform-zalo tới được mã gom tin", () => {
  const co = [...baoDong(THAT).keys()];
  for (const f of ["lib/gom-tin.mjs", "lib/gom-tin-hai-tang.mjs", "lib/gom-tin-ma.mjs", "lib/offer-key.mjs"]) assert.ok(co.includes(f), `thiếu ${f}`);
});
