// Hàm cũ của HT98: đọc bản chép nguyên văn trong pipeline/lib/do-xa-cu.test.mjs (đọc như chữ, không nạp tệp test).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const GOC = new URL("../../../", import.meta.url), SHA = "f173b6062";
const s = readFileSync(new URL("pipeline/lib/do-xa-cu.test.mjs", GOC), "utf8");
const m = s.match(/const BAN_CU = (String\.raw`[\s\S]*?\n\}`);/), b = s.match(/const BAM_BAN_CU = "([0-9a-f]{64})"/);
if (!m || !b) throw new Error("không đọc được bản chép hàm cũ");
export const BAN_CU = (0, eval)(m[1]);
if (createHash("sha256").update(BAN_CU).digest("hex") !== b[1]) throw new Error("bản chép hàm cũ lệch băm");
const THOAT = String.raw`const thoat = (s) => s.replace(/[.*+?^${"$"}{}()|[\]\\]/g, "\\$&");` + "\n";
export const { matchXaCuCoTienTo: cu } = await import("data:text/javascript," + encodeURIComponent(THOAT + BAN_CU));
/** So bản chép với tệp ở sha trước vòng; cần kho git. */
export function soVoiGit() {
  const goc = execFileSync("git", ["show", `${SHA}:pipeline/lib/dvhc.mjs`], { cwd: GOC, encoding: "utf8" });
  if (goc.split(BAN_CU).length !== 2 || goc.split(THOAT.trim()).length !== 2) throw new Error(`bản chép hàm cũ không nằm trong ${SHA}`);
  return SHA;
}
