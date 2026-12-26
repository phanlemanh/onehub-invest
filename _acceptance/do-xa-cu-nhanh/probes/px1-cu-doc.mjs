// px1-cu-doc.mjs — HT98: bộ in kết quả cho node --test (--test-reporter), mỗi ca một dòng kèm lời lỗi. Nhận thẳng sự kiện của node nên không
// phụ thuộc cách node cắt hay bọc chuỗi khi in TAP. Riêng ca reassign so hai chuỗi JSON: khi hai danh sách `moves` chỉ khác thứ tự dòng thì in
// «ok», khác nội dung thì giữ «not ok» và in số dòng khác. `node px1-cu-doc.mjs --tu-kiem` chạy chính bộ in này trên các ca cấy bằng node --test.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REASSIGN = /reassign mới cho cùng kết quả/;
const xep = (v) => { try { const o = JSON.parse(v); return Array.isArray(o?.moves) ? { ...o, moves: o.moves.map((m) => JSON.stringify(m)).sort() } : null; } catch { return null; } };
export default async function* bao(nguon) {
  for await (const { type, data } of nguon) {
    if ((type !== "test:pass" && type !== "test:fail") || data.nesting !== 0) continue;
    const ten = `${data.testNumber} - ${data.name}${data.skip !== undefined ? " # SKIP" : ""}`;
    if (type === "test:pass") { yield `ok ${ten}\n`; continue; }
    const loi = data.details?.error?.cause ?? data.details?.error, a = xep(loi?.actual), b = xep(loi?.expected);
    if (REASSIGN.test(data.name) && a && b) {
      if (JSON.stringify(a) === JSON.stringify(b)) { yield `ok ${ten}\n`; continue; }
      const co = new Set(b.moves);
      yield `not ok ${ten}\n  lỗi: nội dung khác, ${a.moves.filter((m) => !co.has(m)).length} dòng chỉ có ở một bên\n`; continue;
    }
    yield `not ok ${ten}\n  lỗi: ${String(loi?.message ?? loi ?? "không đọc được").split("\n")[0]}\n`;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "--tu-kiem") {
  const T = mkdtempSync(join(tmpdir(), "ht98-doc-"));
  try {
    writeFileSync(join(T, "a.test.mjs"), `import test from "node:test"; import assert from "node:assert/strict";
const m = (n) => ({ old_id: "khu-cu-'" + n, new_id: "khu-moi-" + n, n: 1 }), day = (n) => Array.from({ length: n }, (_, i) => m(i));
const so = (ten, a, b) => test("PX1-AC-10 reassign mới cho cùng kết quả " + ten, () => assert.equal(JSON.stringify(a), JSON.stringify(b)));
so("ngắn, khác thứ tự", { moves: [m(1), m(2)], stale: [] }, { moves: [m(2), m(1)], stale: [] });
so("400 dòng có dấu nháy, khác thứ tự", { moves: day(400), stale: [] }, { moves: day(400).reverse(), stale: [] });
so("400 dòng, một dòng khác", { moves: [...day(399), m(999)], stale: [] }, { moves: day(400).reverse(), stale: [] });
so("khác danh sách khác", { moves: [m(1)], stale: ["a"] }, { moves: [m(1)], stale: [] });
test("ca khác", () => { throw new Error("vượt trần 233"); });
test("ca đạt", () => {});
test("ca bỏ", { skip: "vì" }, () => {});
`);
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
    const ra = spawnSync(process.execPath, ["--test", `--test-reporter=${import.meta.url}`, join(T, "a.test.mjs")], { encoding: "utf8", env }).stdout.trim().split("\n");
    const mong = [/^ok 1 /, /^ok 2 /, /^not ok 3 /, /^  lỗi: nội dung khác, 1 dòng/, /^not ok 4 /, /^  lỗi: nội dung khác, 0 dòng/, /^not ok 5 - ca khác$/, /^  lỗi: vượt trần 233$/, /^ok 6 - ca đạt$/, /^ok 7 - ca bỏ # SKIP$/];
    const dat = ra.length === mong.length && mong.every((k, i) => k.test(ra[i]));
    console.log(dat ? "tự kiểm đạt: 7 ca chạy qua chính bộ in của node" : `ĐỎ tự kiểm:\n${ra.join("\n")}`);
    process.exitCode = dat ? 0 : 1;
  } finally { rmSync(T, { recursive: true, force: true }); }
}
