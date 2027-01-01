// luat-danh-ba-dot-bien.mjs — LC3: nạp một bản sao của pipeline/lib/luat-danh-ba.mjs với vài chữ bị thay, để thấy ca đỏ khi luật bị bỏ.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Thay chữ trong `s`; mỗi mỏ neo phải có đúng một lần, không thì bản đột biến không còn đột biến gì. */
export function thayChu(s, thay) {
  for (const [cu, moi] of thay) {
    assert.equal(s.split(cu).length, 2, `mỏ neo «${cu.slice(0, 60)}» phải có đúng một lần`);
    s = s.replace(cu, () => moi);
  }
  return s;
}
/** @param {[string, string][]} thay */
export async function dotBien(thay) {
  const d = mkdtempSync(path.join(tmpdir(), "lc3-"));
  try {
    writeFileSync(path.join(d, "m.mjs"), thayChu(readFileSync(new URL("../lib/luat-danh-ba.mjs", import.meta.url), "utf8"), thay));
    return await import(pathToFileURL(path.join(d, "m.mjs")).href);
  } finally { rmSync(d, { recursive: true, force: true }); }
}
