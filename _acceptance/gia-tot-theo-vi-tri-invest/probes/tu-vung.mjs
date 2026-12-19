// tu-vung.mjs — gia-tot-theo-vi-tri-invest E14 (AC-11): CONTEXT.md có nghĩa mới của «Độ tin cậy» trên căn giá tốt (ba mức, ngưỡng
// 20 và 50) và tham số `project` của bộ lọc «Dự án»; chữ «độ tin cậy cao/trung bình/thấp» và «Xem mọi dự án» trong mã giao diện chỉ
// đến từ hằng một chỗ (app/src/lib/offers-filters.ts), không viết lại trong tệp giao diện.
// Đối chứng đỏ trong cùng lệnh: bản sao CONTEXT.md bỏ đoạn nghĩa mới phải làm bộ kiểm nêu thuật ngữ. Thoát 0 chỉ khi sạch và đối
// chứng đỏ đúng hướng.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const GOC = join(import.meta.dirname, "../../..");
const HANG = "app/src/lib/offers-filters.ts";
const VUNG_UI = ["app/src/components/listing", "app/src/app/(marketing)/methodology"];
const CHU_UI = [/độ tin cậy (cao|trung bình|thấp)/i, /Xem mọi dự án/];

/** Đoạn của một thuật ngữ trong CONTEXT.md: từ dòng `**<tên>**:` tới dòng trắng kế. */
function doan(context, ten) {
  const dau = context.indexOf(`**${ten}**:`);
  if (dau < 0) return null;
  const het = context.indexOf("\n\n", dau);
  return context.slice(dau, het < 0 ? undefined : het);
}

function kiemContext(context) {
  const loi = [];
  const tin = doan(context, "Độ tin cậy");
  if (!tin) loi.push("CONTEXT.md thiếu thuật ngữ «Độ tin cậy»");
  else {
    const can = ["căn giá tốt", "«cao»", "«trung bình»", "«thấp»", "50", "20"];
    const thieu = can.filter((x) => !tin.includes(x));
    if (thieu.length) loi.push(`«Độ tin cậy»: thiếu nghĩa trên căn giá tốt (${thieu.join(", ")})`);
  }
  const duAn = doan(context, "Dự án");
  if (!duAn) loi.push("CONTEXT.md thiếu thuật ngữ «Dự án»");
  else if (!/Tham số URL: `project`/.test(duAn) || !duAn.includes("Chỉ căn giá tốt")) loi.push("«Dự án»: thiếu tham số `project` của bộ lọc «Dự án»");
  return loi;
}

function tep(dir) {
  const p = join(GOC, dir);
  try {
    statSync(p);
  } catch {
    return [];
  }
  return readdirSync(p, { recursive: true })
    .map((f) => join(dir, String(f)))
    .filter((f) => /\.(tsx?|mdx?)$/.test(f));
}

function kiemHang() {
  const loi = [];
  const hang = readFileSync(join(GOC, HANG), "utf8");
  // Hằng thật, không phải chữ trong chú thích: mảng mức có đủ ba nhãn, hằng nút mang đúng chữ.
  const muc = hang.match(/export const OFFER_DEAL_CONFIDENCE = \[([\s\S]*?)\] as const/)?.[1] ?? "";
  for (const nhan of ["cao", "trung bình", "thấp"]) if (!muc.includes(`label: "${nhan}"`)) loi.push(`${HANG}: OFFER_DEAL_CONFIDENCE thiếu mức «${nhan}»`);
  if (!/export const offerDealConfidenceText = [^\n]*`độ tin cậy \$\{label\}`/.test(hang)) loi.push(`${HANG}: thiếu hằng offerDealConfidenceText`);
  if (!hang.includes('export const OFFER_PROJECT_ALL = "Xem mọi dự án"')) loi.push(`${HANG}: thiếu hằng OFFER_PROJECT_ALL`);
  for (const f of VUNG_UI.flatMap(tep)) {
    const s = readFileSync(join(GOC, f), "utf8");
    for (const re of CHU_UI) if (re.test(s)) loi.push(`${f}: viết lại chữ ${re} thay vì dùng hằng ở ${HANG}`);
  }
  return loi;
}

const context = readFileSync(join(GOC, "CONTEXT.md"), "utf8");
const loi = [...kiemContext(context), ...kiemHang()];

// Đối chứng đỏ: bỏ dòng nghĩa mới (dòng con «Trên căn giá tốt») khỏi bản sao trong bộ nhớ.
const banBo = context.replace(/\n- Trên căn giá tốt \(CG14\):[^\n]*/, "");
if (banBo === context) loi.push("đối chứng: không tìm thấy dòng nghĩa mới để bỏ");
else {
  const doi = kiemContext(banBo);
  if (doi.some((x) => x.includes("Độ tin cậy"))) console.log(`đối chứng đỏ: ${doi.join(" · ")} (đúng kỳ vọng)`);
  else loi.push("đối chứng: bỏ nghĩa mới mà bộ kiểm không nêu «Độ tin cậy»");
}

if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`);
  process.exit(1);
}
console.log("SẠCH: CONTEXT.md có hai nghĩa mới, chữ giao diện lấy từ hằng một chỗ");
