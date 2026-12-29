// khoang-hang.mjs — khoảng commit của chính hàng HT99. Chưa vào main: từ điểm chung với main tới HEAD. Đã vào main: đúng commit gộp của hàng,
// để phép đo của hàng này không lặp lại lỗi nó đi sửa (so nhánh đang đứng với main sau khi đã gộp).
import { execFileSync } from "node:child_process";
const DAU_HIEU = "_acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs";
export function khoangHang(root) {
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
  const gop = git("log", "--first-parent", "--diff-filter=A", "--format=%H", "origin/main", "--", DAU_HIEU).split("\n").filter(Boolean).pop();
  if (gop) return { daGop: true, base: git("rev-parse", `${gop}^1`), dau: gop };
  return { daGop: false, base: git("merge-base", "HEAD", "origin/main"), dau: git("rev-parse", "HEAD") };
}
export const SAU = ["s01-luat-tuan-ghim-danh-sach", "s06-dung-som", "s06-thu-duoi-lich-va-chon-snapshot", "s06-thu-duoi-snapshot-hong-khong-chan",
  "sao-luu-ma-hoa-b2", "thu-duoi-nhuong-luot-khong-dung-may-that"];
