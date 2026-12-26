#!/usr/bin/env node
// do-truoc.mjs — s01-luat-tuan-ghim-danh-sach AC-10 (đỏ trước, xanh sau): tệp test mới chạy trên MÃ CŨ của hai tệp đổi
// (điểm chung với origin/main) phải đỏ đúng 10 ca và xanh đúng 4 ca giữ hành vi cũ; trên mã mới 14/14 xanh.
// Chạy trên bản chép trong thư mục tạm — không sửa cây làm việc, không DB, không nạp trang nguồn.
//
//   node _acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-truoc.mjs      (khoảng 30–60 giây: hai lần biên dịch)
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { banChep, bienDichVaChay, docGit, GIOI_HAN, repo } from "./cay-tam.mjs";

const TUAN = "pipeline/scripts/weekly-collect.sh";
const base = execFileSync("git", ["-C", repo, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
console.log(`mã cũ lấy tại điểm chung ${base.slice(0, 9)}`);

// Mười ca của hành vi mới — đỏ trên mã cũ.
const DO = [
  "pickDiscoveryDir: không ghim",
  "pickDiscoveryDir: ghim → đúng bản",
  "pickDiscoveryDir: ghim tên không có",
  "ghim bản tuần thì còn 110 căn",
  "ghim tên không có thì ném lỗi, không mở trình duyệt",
  "lô ra 0 item thì dừng ngay",
  "lô đầu đã 0 item",
  "lô bị bỏ qua",
  "ghim tên bản discovery vừa ghi",
  "discovery không in tên bản",
];
// Bốn ca giữ hành vi cũ — xanh trên cả hai bản (ca canh hồi quy).
const GIU = ["không ghim thì còn 7 căn", "vẫn theo tệp ID", "vẫn chạy đủ 20 lô", "discovery lỗi thì dừng"];

let doSo = 0;
const kiem = (nhan, dk, chiTiet) => {
  if (dk) console.log(`đạt: ${nhan} — ${chiTiet}`);
  else {
    console.log(`ĐỎ: ${nhan} — ${chiTiet}`);
    doSo++;
  }
};

{
  const t = banChep({ [GIOI_HAN]: docGit(base, GIOI_HAN), [TUAN]: docGit(base, TUAN) });
  const r = bienDichVaChay(t);
  rmSync(t, { recursive: true, force: true });
  const doSet = [...new Set(r.do)];
  const xanhSet = [...new Set(r.xanh)];
  const dung = doSet.length === DO.length && DO.every((c) => doSet.filter((n) => n.includes(c)).length === 1);
  const giu = xanhSet.length === GIU.length && GIU.every((c) => xanhSet.filter((n) => n.includes(c)).length === 1);
  kiem("mã cũ: đúng 10 ca đỏ, mỗi ca đỏ là một ca của hành vi mới", r.status !== 0 && dung, `${doSet.length} ca đỏ${dung ? "" : ` — lệch: ${doSet.filter((n) => !DO.some((c) => n.includes(c))).join(" | ") || DO.filter((c) => !doSet.some((n) => n.includes(c))).join(" | ")}`}`);
  kiem("mã cũ: đúng 4 ca xanh, đều là ca giữ hành vi cũ", giu, `${xanhSet.length} ca xanh: ${xanhSet.map((n) => n.slice(0, 48)).join(" · ")}`);
}
{
  const t = banChep();
  const r = bienDichVaChay(t);
  rmSync(t, { recursive: true, force: true });
  kiem("mã mới: 14/14 xanh", r.status === 0 && r.xanh.length === 14 && r.do.length === 0, `${r.xanh.length} xanh, ${r.do.length} đỏ`);
}
console.log(doSo ? `DO-TRUOC ĐỎ (${doSo})` : "DO-TRUOC OK");
process.exit(doSo ? 1 : 0);
