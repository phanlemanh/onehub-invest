// bay-lop.mjs (VHZ3-AC-5) — readLockdown THẬT trên dữ liệu giả: đủ bảy lớp xanh, rồi phá từng lớp trong bốn lớp sau, đúng lớp ấy đỏ.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , kho, goc, logNgay] = process.argv;
const { readLockdown } = await import(pathToFileURL(path.join(kho, "scripts/lib/ops-local.mjs")).href);
const now = new Date();
const p2 = (n) => String(n).padStart(2, "0");
const tep = path.join(logNgay, `openclaw-${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}.log`);
const doc = async (them = {}, dong = "dong gia\n") => {
  writeFileSync(tep, dong);
  return (await readLockdown({ root: goc, agentLogDir: logNgay, now, probe: async () => true, pgrep: async () => true, ...them })).layers;
};
const loi = [];
const lanh = await doc();
if (lanh.length !== 7 || lanh.some((l) => l.ok !== true)) loi.push(`VHZ3-AC-5 chưa đủ bảy lớp xanh lúc lành: ${lanh.map((l) => `${l.layer}=${l.ok}`).join(" ")}`);
const CA = [
  ["bộ canh chạy", 3, () => doc({ now: new Date(now.getTime() + 60 * 60_000), agentLogDir: logNgay })],
  ["0 lượt máy trả lời", 4, () => doc({}, "x auto-reply/agent-turn-timing y\n")],
  ["gateway chạy", 5, () => doc({ pgrep: async () => false })],
  ["cổng nhận tin nghe", 6, () => doc({ probe: async () => false })],
];
for (const [ten, i, pha] of CA) {
  const l = await pha();
  const doRa = l.map((x, k) => (x.ok === false ? k : -1)).filter((k) => k >= 0);
  if (doRa.join() !== String(i)) loi.push(`VHZ3-AC-5 phá lớp «${ten}» mà lớp đỏ là [${doRa.map((k) => l[k].desc).join("; ")}]`);
  else console.log(`phá lớp «${ten}»: đúng lớp ấy đỏ`);
}
for (const l of loi) console.log(l);
process.exit(loi.length ? 1 : 0);
