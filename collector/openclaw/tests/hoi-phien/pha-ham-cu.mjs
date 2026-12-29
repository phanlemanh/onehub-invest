// pha-ham-cu.mjs (VHZ3) — hai bản phá của E4, chèn một dòng vào đầu hàm cũ checkZaloAuthenticated trong BẢN DỰNG TẠM.
import { readFileSync, writeFileSync } from "node:fs";
const [, , ban, kieu] = process.argv;
const DONG = {
  "chua-ro-la-con": `  if ((await queryZaloSession(profileInput)) !== "not-linked") return true;\n`,
  "ham-cu-goi-ham-moi": `  return (await queryZaloSession(profileInput)) === "linked";\n`,
}[kieu];
const tep = `${ban}/extensions/zalouser/src/zalo-js.ts`;
const s = readFileSync(tep, "utf8");
const m = /export async function checkZaloAuthenticated\([\s\S]*?\): Promise<boolean> \{\n/.exec(s);
if (!DONG || !m || !s.includes("export async function queryZaloSession(")) throw new Error(`không dựng được bản phá «${kieu}»`);
writeFileSync(tep, s.slice(0, m.index + m[0].length) + DONG + s.slice(m.index + m[0].length));
