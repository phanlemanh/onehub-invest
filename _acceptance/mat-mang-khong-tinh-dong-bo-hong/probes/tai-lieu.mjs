// tai-lieu.mjs — HT115 E10. Chỉ đọc: tờ áp, tệp và cờ của lệnh trong đó, chữ mã in ra, sổ tên nguồn của DB trên máy (chỉ in số lần khớp).
//   node _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/tai-lieu.mjs      thoát 0 đạt · 1 thiếu, nêu tên · 3 đạt nhưng chưa soát được tên nguồn
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { docSoNguon, findSourceNames, GOC } from "./so-nguon.mjs";

const chu = readFileSync(path.join(GOC, "_acceptance/mat-mang-khong-tinh-dong-bo-hong/ap.md"), "utf8");
const MUC = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
const PHAI_CO = [
  ["gộp là có hiệu lực ở lượt kế", /\*\*Gộp vào main rồi kéo về máy thu là có hiệu lực ở lượt kế\*\*/],
  ["việc xem ở ba lượt đầu", /\*\*Ba lượt đầu, xem đủ ba thứ ở mỗi lượt:\*\*/],
  ["không kéo cùng ngày với lượt đẩy đầu của NG5", /Không kéo cùng ngày với lượt đẩy/],
  ["chờ một lượt vừa xong", /Chờ một lượt đồng bộ vừa xong và chưa có lượt mới mở/],
];
const SC = readFileSync(path.join(GOC, "pipeline/sync-cloud.mjs"), "utf8");
const CF = readFileSync(path.join(GOC, "scripts/check-freshness.mjs"), "utf8");
const SH = ["scripts/cloud-sync.sh", "scripts/lib/job-step.sh"].map((f) => readFileSync(path.join(GOC, f), "utf8")).join("\n");
/** Chữ tờ áp bảo người trực tìm, và nơi mã in nó. */
const MA_IN = [["kiểu lượt", SC], ["đổi kiểu", SC], ["sync xong", SC], ["SYNC FAIL", SC], ["cổng soát lần", SC], ["sync bắt đầu", SC], ["chưa gửi gì", SC], ["đã ghi, chưa soát được", SC], ["LEAK GATE FAIL", SC],
  ["lượt không tới được cloud trước khi gửi trong 24 giờ", CF], ["JOB STEP [", SH]];

function soat(t) {
  const loi = [];
  const than = new Map(t.split(/^## /m).slice(1).map((d) => [d.split("\n")[0].trim(), d.split("\n").slice(1).join("\n").trim()]));
  for (const m of MUC) if (!than.get(m)) loi.push(`thiếu mục «${m}»`);
  for (const [ten, re] of PHAI_CO) if (!re.test(t)) loi.push(`thiếu: ${ten}`);
  if (/eyJ[A-Za-z0-9_-]{20,}|sbp_[a-z0-9]{20,}|postgres(ql)?:\/\/[^\s]*:[^\s]*@/.test(t)) loi.push("có chuỗi giống khoá");
  for (const [c, ma] of MA_IN) {
    if (!t.replaceAll("\\", "").includes(c)) loi.push(`tờ áp không nêu «${c}»`);
    if (!ma.includes(c)) loi.push(`mã không in «${c}»`);
  }
  if (!/3 đợt/.test(t) || !/dotDut: 3\b/.test(CF)) loi.push("mức đợt trong tờ áp khác hằng số");
  const lenh = [...t.matchAll(/^```bash\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].trim().split("\n"));
  for (const l of lenh) {
    const m = l.match(/^node (\S+\.mjs)(.*)$/);
    if (m) {
      if (!existsSync(path.join(GOC, m[1]))) { loi.push(`lệnh trỏ tệp không có: ${m[1]}`); continue; }
      const ma = readFileSync(path.join(GOC, m[1]), "utf8");
      for (const x of m[2].trim().split(/\s+/).filter(Boolean)) if (!ma.includes(`"${x}"`)) loi.push(`${m[1]} không có lệnh hay cờ ${x}`);
    } else if (/^grep -E '[^']+' pipeline\/logs\/cloud-sync\.log \| tail -\d+$/.test(l)) continue;
    else if (l === "git -C ~/dev/onehub-invest pull --ff-only origin main") continue;
    else if (l === "pgrep -fl 'pipeline/(sync-cloud|lan-nhanh-s03)\\.mjs'") {
      for (const f of ["sync-cloud", "lan-nhanh-s03"]) if (!existsSync(path.join(GOC, `pipeline/${f}.mjs`))) loi.push(`lệnh trỏ tệp không có: pipeline/${f}.mjs`);
    } else loi.push(`lệnh không nằm trong diện kiểm: ${l.slice(0, 80)}`);
  }
  if (lenh.length < 7) loi.push(`chỉ thấy ${lenh.length} lệnh`);
  return loi;
}

const loi = soat(chu);
const boMuc = (m) => chu.replace(new RegExp(`^## ${m}\\n[\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m"), "");
for (const [ban, mong] of [
  ...MUC.map((m) => [boMuc(m), `thiếu mục «${m}»`]),
  [chu.replaceAll("--chi-cloud-sync", "--chi-cloud"), "scripts/check-freshness.mjs không có lệnh hay cờ --chi-cloud"],
  [chu.replace("là có hiệu lực ở lượt kế", "là xong"), "thiếu: gộp là có hiệu lực ở lượt kế"],
]) {
  if (ban === chu || !soat(ban).includes(mong)) loi.push(`chiều đỏ không bắt được: ${mong}`);
  else console.log(`chiều đỏ: ${mong}`);
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`tờ áp: ${loi.length} lỗi`);
if (loi.length) process.exit(1);
try {
  const n = findSourceNames(chu, await docSoNguon()).length;
  console.log(`tên nguồn: ${n} lần khớp`);
  process.exit(n ? 1 : 0);
} catch (e) {
  console.log(`tên nguồn: ${e.message}, chưa soát`);
  process.exit(3);
}
