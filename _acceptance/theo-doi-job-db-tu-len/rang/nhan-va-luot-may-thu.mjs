#!/usr/bin/env node
/**
 * HT82 AC-7 (E7) — trên Mac mini thật, chỉ đọc bằng `launchctl list` và `launchctl print`:
 *   (1) mọi nhãn com.oneinvest.* đang nạp đều ở bảng bật hay bảng chưa bật; chiều đỏ: bớt một dòng khỏi bản sao bảng thì báo đúng một
 *   (2) một lượt launchd thật của bộ đẩy: số lượt tăng đúng 1 và trạng thái là running trong lúc chạy — tiền đề của cách nhận phiên mới
 * In tên trong bảng hoặc tám chữ băm, không in nhãn. Thoát 0 đạt · 1 đỏ · 2 không phải máy thu.
 */
import { taoGoiLenh, TIEN_TO } from "../../../scripts/canh-bao-day/goi-lenh.mjs";
import { BANG_JOB, CHUA_BAT, bamNhan, docLaunchctl } from "../../../scripts/lib/canh-bao/job.mjs";

const BO_DAY = `${TIEN_TO}canh-bao-day`;
const lenh = () => taoGoiLenh(); // mỗi lần đọc một bộ lời gọi mới: tổng giờ launchctl tính theo lượt
const ds = lenh().lietKe();
if (!ds?.includes(BO_DAY)) {
  console.log("không phải máy thu: launchd không có bộ đẩy cảnh báo — không đo");
  process.exit(2);
}
const loi = [];
const xet = (dat, cau) => {
  console.log(`${dat ? "đạt" : "ĐỎ "} ${cau}`);
  if (!dat) loi.push(cau);
};

const ngoai = (bang) => {
  const biet = new Set(bang.map((j) => j.bamNhan));
  return ds.map(bamNhan).filter((b) => !biet.has(b));
};
const bang = [...BANG_JOB, ...CHUA_BAT];
const la = ngoai(bang);
xet(la.length === 0, `(1) ${ds.length} nhãn đang nạp, ${la.length} ngoài hai bảng${la.length ? `: ${la.map((b) => b.slice(0, 8)).join(", ")}` : ""}`);
const thieu = ngoai(bang.filter((j) => j.ten !== "colima-tu-len")).map((b) => bang.find((j) => j.bamNhan === b)?.ten ?? b.slice(0, 8));
xet(thieu.length === la.length + 1 && thieu.includes("colima-tu-len"), "(1) chiều đỏ: bản sao bảng bớt colima-tu-len thì báo thêm đúng tên ấy");

const doc = () => docLaunchctl(lenh().inJob(BO_DAY));
const soLuot = (d) => d.xong + (d.dangChay ? 1 : 0);
const cho = (ms) => new Promise((r) => setTimeout(r, ms));
const han = Date.now() + 6 * 60e3;
let dau = doc();
while (dau?.dangChay && Date.now() < han) {
  await cho(200);
  dau = doc();
}
let thay = null;
while (!thay && Date.now() < han) {
  const d = doc();
  if (d?.dangChay) thay = d;
  else await cho(150);
}
xet(thay !== null, "(2) thấy bộ đẩy đang chạy trong 6 phút");
if (thay) {
  xet(soLuot(thay) === soLuot(dau) + 1, `(2) số lượt tăng đúng 1 (${soLuot(dau)} → ${soLuot(thay)}) và trạng thái running trong lúc chạy`);
}
console.log(loi.length ? `KHÔNG ĐẠT: ${loi.length} mục đỏ` : "ĐẠT");
process.exit(loi.length ? 1 : 0);
