// HT89: bộ cấy đột biến của cong-tac.sh, không cần DB. Chạy trên mã đang có trong cây.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cayDotBien } from "./gt5-cay-dot-bien.mjs";

const doc = (t) => readFileSync(new URL(`../../../pipeline/${t}`, import.meta.url), "utf8");
const TZ = doc("transform-zalo.mjs"); const GT = doc("lib/gom-tin.mjs");
const DONG_IMPORT = /^import \{[^}]*\bcongTacGom\b[^}]*\} from "\.\/lib\/gom-tin\.mjs";$/m;

test("HT89 B chịu được dòng import congTacGom đổi, tách, hay đổi chỗ", () => {
  assert.match(TZ, DONG_IMPORT, "tiền đề: transform-zalo còn nhập congTacGom");
  for (const [o, moi] of [["trước GT6", 'import { congTacGom } from "./lib/gom-tin.mjs";'],
    ["thêm tên", 'import { congTacGom, congTacDoiGia, themTen } from "./lib/gom-tin.mjs";'],
    ["tách hai dòng", 'import { congTacGom } from "./lib/gom-tin.mjs";\nimport { congTacDoiGia } from "./lib/gom-tin.mjs";']]) {
    const ra = cayDotBien("B", TZ.replace(DONG_IMPORT, () => moi));
    assert.ok(ra.includes("maMoiHt89(gatSo("), `ô ${o}: khoá cũ chưa nhận bộ tìm mã mới`);
    assert.ok(ra.trimEnd().endsWith('import { maMoi as maMoiHt89 } from "./lib/gom-tin-ma.mjs";'), `ô ${o}: thiếu dòng import`);
  }
});
test("HT89 A chỉ sửa câu đọc công tắc GT5, không chạm công tắc đổi giá", () => {
  const ra = cayDotBien("A", GT).split("\n"); const goc = GT.split("\n");
  const khac = goc.flatMap((d, i) => (d === ra[i] ? [] : [ra[i]]));
  assert.equal(khac.length, 1, `đổi ${khac.length} dòng`);
  assert.match(khac[0], /CONG_TAC_GOM\}' ORDER BY id ASC/);
});
test("HT89 neo mất hay khớp hai chỗ thì ném lỗi nêu neo và số lần khớp", () => {
  const NEO = ": repostKey(pr, chuKhoaGom ? ";
  assert.throws(() => cayDotBien("B", TZ.replace(NEO, ": khoaMoi(pr, chuKhoaGom ? ")), /đột biến B: neo «: repostKey.*khớp 0 chỗ/);
  assert.throws(() => cayDotBien("B", `${TZ}\n// ${NEO}`), /khớp 2 chỗ/);
  assert.throws(() => cayDotBien("A", GT.replace("ORDER BY id DESC", "ORDER BY id")), /đột biến A: neo .*khớp 0 chỗ/);
});
