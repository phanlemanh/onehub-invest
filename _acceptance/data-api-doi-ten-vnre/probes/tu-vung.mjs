#!/usr/bin/env node
// PB36 (data-api-doi-ten-vnre) E11 — AC-9: CONTEXT.md có thuật ngữ «VNRE Data API» (dòng Code, _Avoid_ nêu tên cũ) và
// «Khoá khách», «Khoá thử» nói họ vnre_live_ / vnre_test_, tiền tố lưu 16 ký tự, không còn họ khoá cũ.
// Chiều đỏ: cùng hàm soát trên bản chép giữ họ cũ ở Khoá khách.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const GOC = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const HO_CU = "oh" + "k_";

/** Một mục thuật ngữ: từ dòng «**<tên>**:» tới trước dòng «**» kế tiếp. */
function muc(chu, ten) {
  const i = chu.indexOf(`\n**${ten}**:`);
  if (i < 0) return null;
  const j = chu.indexOf("\n**", i + 3);
  return chu.slice(i + 1, j < 0 ? undefined : j);
}

export function soat(ten, chu) {
  const loi = [];
  const vnre = muc(chu, "VNRE Data API");
  if (!vnre) loi.push(`AC-9 ${ten}: thiếu mục **VNRE Data API**`);
  else {
    if (!/^- Code: /m.test(vnre)) loi.push(`AC-9 ${ten}: mục VNRE Data API thiếu dòng Code`);
    const avoid = /^_Avoid_:(.*)$/m.exec(vnre)?.[1] ?? "";
    for (const cu of ["One" + "Hub Data API", "one" + "hub-data-api"]) if (!avoid.includes(cu)) loi.push(`AC-9 ${ten}: _Avoid_ thiếu «${cu}»`);
  }
  for (const [m, ho] of [["Khoá khách", "vnre_live_"], ["Khoá thử", "vnre_test_"]]) {
    const t = muc(chu, m);
    if (!t) { loi.push(`AC-9 ${ten}: thiếu mục **${m}**`); continue; }
    if (!t.includes(ho)) loi.push(`AC-9 ${ten}: ${m} không nêu ${ho}`);
    if (t.includes(HO_CU)) loi.push(`AC-9 ${ten}: ${m} còn họ khoá cũ`);
  }
  const kk = muc(chu, "Khoá khách") ?? "";
  if (!/16 ký tự đầu/.test(kk)) loi.push(`AC-9 ${ten}: Khoá khách không nói tiền tố lưu 16 ký tự`);
  return loi;
}

const chu = readFileSync(join(GOC, "CONTEXT.md"), "utf8");
const loi = soat("CONTEXT.md", chu);
const banCu = chu.replace(/(\n\*\*Khoá khách\*\*: Chuỗi bí mật )`[^`]*`/, `$1\`${HO_CU}…\``);
if (banCu === chu || !soat("bản chép", banCu).includes("AC-9 bản chép: Khoá khách còn họ khoá cũ")) loi.push("AC-9 chiều đỏ hỏng: không bắt họ cũ ở Khoá khách");
if (loi.length) {
  console.error(loi.join("\n"));
  process.exit(1);
}
console.log("AC-9 CONTEXT.md: VNRE Data API (Code, _Avoid_ tên cũ), Khoá khách vnre_live_ · 16 ký tự đầu, Khoá thử vnre_test_; chiều đỏ bắt bản chép họ cũ");
