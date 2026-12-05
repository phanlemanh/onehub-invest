// bang-gia-tri.mjs — bộ đọc chung bảng «Giá trị viết trước» của contract.md (TS1). Test E1, E4 đọc bảng qua đây, không chép tay.
// Ba đoạn: «Hướng (…):», «Pháp lý, … (…):», «Nội thất, … (…):» — thân bắt đầu sau «):» đầu tiên; mỗi mục «<chữ nguồn> → `<mã>` [→ «<chữ hiện>»]», cách nhau « · ».
// Pháp lý, nội thất hiện nguyên văn chữ nguồn nên chữ hiện = chữ nguồn.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HOP_DONG = join(dirname(fileURLToPath(import.meta.url)), "..", "contract.md");

function doan(text, dau) {
  const i = text.indexOf(dau);
  if (i < 0) throw new Error(`bang-gia-tri: không thấy đoạn «${dau}» trong contract.md`);
  const het = text.indexOf("\n\n", i);
  const than = text.slice(text.indexOf("):", i) + 2, het < 0 ? undefined : het).replace(/\s*\n\s*/g, " ");
  return than.split(" · ").map((m) => {
    const k = /^\s*(.+?) → `([a-z_]+)`(?: → «(.+?)»)?/.exec(m);
    if (!k) throw new Error(`bang-gia-tri: mục sai khuôn trong đoạn «${dau}»: ${m}`);
    return { chu: k[1].trim().normalize("NFC"), ma: k[2], hien: (k[3] ?? k[1]).trim().normalize("NFC") };
  });
}

/** @returns {{huong: {chu:string, ma:string, hien:string}[], phapLy: …[], noiThat: …[]}} */
export function bangGiaTri(tep = HOP_DONG) {
  const text = readFileSync(tep, "utf8");
  const huong = doan(text, "Hướng (trục `direction_faces`");
  // Câu đuôi «Mã ban công 1–8 đi qua cùng tám mã.» dính vào mục cuối của đoạn hướng.
  huong[huong.length - 1].hien = huong[huong.length - 1].hien.replace(/\.\s*Mã ban công.*$/, "");
  return {
    huong,
    phapLy: doan(text, "Pháp lý, trường `documents_available`").map((x) => ({ ...x, hien: x.chu })),
    noiThat: doan(text, "Nội thất, trường `furnished`").map((x) => ({ ...x, hien: x.chu })),
  };
}
