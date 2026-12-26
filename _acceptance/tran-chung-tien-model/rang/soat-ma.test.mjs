// soat-ma.test.mjs — HT87 E1, phần soát mã: cây thật sạch; bản sao cây có một tệp gọi thẳng, hay một đường chưa ghim, thì đỏ đúng dòng.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { soatMa } from "./soat-ma.mjs";

const KHO = path.resolve(import.meta.dirname, "../../..");
const SAO = mkdtempSync(path.join(tmpdir(), "ht87-soat-"));
for (const d of ["agent/src", "agent/scripts"]) cpSync(path.join(KHO, d), path.join(SAO, d), { recursive: true });
after(() => rmSync(SAO, { recursive: true, force: true }));
const voi = (chu, tep = "agent/src/agents/_thu.ts") => {
  writeFileSync(path.join(SAO, tep), chu);
  try { return soatMa(SAO).loi; } finally { rmSync(path.join(SAO, tep)); }
};

test("E1 cây thật: mọi đường gọi qua lớp trần, khớp danh sách ghim", () => {
  const r = soatMa(KHO);
  assert.deepEqual(r.loi, []);
  assert.equal(r.nhap.length, 9); // đường thứ mười, cửa BT9, đi qua vòng agent
});
test("E1 chiều đỏ: tệp gọi thẳng nhà cung cấp", () => {
  const dong2 = ["gọi ngoài lớp trần: agent/src/agents/_thu.ts:2"];
  assert.deepEqual(voi('// tệp thử\nimport { generateText as g } from "ai";\n'), dong2);
  assert.deepEqual(voi('// tệp thử\nimport Anthropic from "@anthropic-ai/sdk";\n'), dong2);
  assert.deepEqual(voi('// tệp thử\nconst { generateText } = await import("ai");\n'), dong2);
  assert.deepEqual(voi("// tệp thử\nexport const f = (k: any) => k.messages.create({});\n"), dong2);
  assert.deepEqual(voi('// tệp thử\nawait fetch("https://api.anthropic.com/v1/messages");\n'), dong2);
  assert.deepEqual(voi('// generateText của "ai", api.anthropic.com\nimport type { LanguageModel } from "ai";\nexport type T = LanguageModel;\n'), []);
});
test("E1 chiều đỏ: đường gọi mới chưa ghim", () => {
  assert.deepEqual(voi('import { sinhChu } from "../runtime/goi-model.js";\nexport const f = sinhChu;\n'), ["đường gọi chưa ghim ở duong-goi.json: agent/src/agents/_thu.ts"]);
});
