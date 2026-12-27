// HT85-AC-8: lệnh đo số dòng danh bạ Người không nạp tệp đồng bộ khi chỉ đếm; mẫu tên cột cấm chỉ khai ở một chỗ. Chỉ đọc chữ, không nạp tệp
// nào được đo, trừ lib/cot-cam-cloud.mjs (không import gì).
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { MAU_COT_CAM_RE, NHANH_COT_CAM } from "./cot-cam-cloud.mjs";

const PIPELINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LENH_DO = "scripts/do-danh-ba-nguoi-cloud.mjs";

/** Lần theo mọi câu nạp tĩnh (`import … from`, `import "…"`, `export … from`) tới tệp trong kho, kể cả bắc cầu. Trả { tệp: đường nạp tới nó }. */
function importTinh(goc, tep) {
  const duong = new Map([[tep, [tep]]]);
  for (const hang = [tep]; hang.length; ) {
    const f = hang.shift();
    const chu = readFileSync(path.join(goc, f), "utf8");
    for (const [, a, b] of chu.matchAll(/^\s*(?:import|export)\b[^;"']*?\bfrom\s*["'](\.[^"']+)["']|^\s*import\s*["'](\.[^"']+)["']/gm)) {
      const d = path.join(path.dirname(f), a ?? b);
      if (duong.has(d) || !d.endsWith(".mjs")) continue;
      assert.ok(existsSync(path.join(goc, d)), `câu nạp trỏ tệp không có: ${f} → ${d}`);
      duong.set(d, [...duong.get(f), d]);
      hang.push(d);
    }
  }
  return duong;
}
function khongNapDongBo(goc) {
  const d = importTinh(goc, LENH_DO).get("sync-cloud.mjs");
  assert.ok(!d, `HT85-AC-8 lệnh đo nạp tệp đồng bộ: ${d?.join(" → ")}`);
}
const tepMjs = (goc) => readdirSync(goc, { recursive: true }).map(String).filter((f) => f.endsWith(".mjs") && !f.includes("node_modules"));
/** Tệp khai mẫu: mảng chữ có cả nhánh ngày sinh lẫn giới tính của mẫu. */
const noiKhai = (goc) => tepMjs(goc).filter((f) => !f.endsWith(".test.mjs") && /"birth"\s*,[^\]]*"gender"/.test(readFileSync(path.join(goc, f), "utf8")));

test("HT85-AC-8 lệnh đo không nạp tệp đồng bộ, kể cả bắc cầu; thêm lại câu nạp cũ thì đỏ, nêu đường nạp", () => {
  const that = importTinh(PIPELINE, LENH_DO);
  assert.ok(that.has("lib/cot-cam-cloud.mjs") && that.size > 3, "phép lần câu nạp không thấy tệp mẫu — đọc sai cú pháp");
  khongNapDongBo(PIPELINE);
  const tam = mkdtempSync(path.join(tmpdir(), "ht85-cot-cam-"));
  try {
    cpSync(PIPELINE, tam, { recursive: true, filter: (f) => !/\/(node_modules|state|logs|data)(\/|$)/.test(f.slice(PIPELINE.length)) });
    const f = path.join(tam, LENH_DO);
    const chu = readFileSync(f, "utf8");
    writeFileSync(f, chu.replace('from "../lib/cot-cam-cloud.mjs"', 'from "../sync-cloud.mjs"'));
    assert.throws(() => khongNapDongBo(tam), /lệnh đo nạp tệp đồng bộ: scripts\/do-danh-ba-nguoi-cloud\.mjs → sync-cloud\.mjs/);
    // Bắc cầu: một lib của lệnh đo nạp tệp đồng bộ cũng phải lộ.
    writeFileSync(f, chu);
    const lib = path.join(tam, "lib/cot-cam-cloud.mjs");
    writeFileSync(lib, `import "../sync-cloud.mjs";\n${readFileSync(lib, "utf8")}`);
    assert.throws(() => khongNapDongBo(tam), /cot-cam-cloud\.mjs → sync-cloud\.mjs/);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

test("HT85-AC-8 mẫu tên cột cấm khai đúng một chỗ, tệp đồng bộ xuất lại nó", () => {
  assert.deepEqual(noiKhai(PIPELINE), ["lib/cot-cam-cloud.mjs"]);
  const chu = readFileSync(path.join(PIPELINE, "sync-cloud.mjs"), "utf8");
  assert.match(chu, /^import \{ MAU_COT_CAM, MAU_COT_CAM_RE, NHANH_COT_CAM \} from "\.\/lib\/cot-cam-cloud\.mjs";$/m);
  assert.match(chu, /^export \{ MAU_COT_CAM, MAU_COT_CAM_RE, NHANH_COT_CAM \};$/m);
  assert.doesNotMatch(chu, /const (NHANH|MAU)_COT_CAM/, "tệp đồng bộ còn khai mẫu riêng");
  for (const n of NHANH_COT_CAM) assert.ok(MAU_COT_CAM_RE.test(`x_${n.toUpperCase()}_y`), `nhánh ${n} không khớp mẫu`);
  assert.ok(!MAU_COT_CAM_RE.test("zalo_display_name"));
});
