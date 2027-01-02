// tai-lieu.mjs — HT130 E8 (AC-8). Chỉ đọc: tờ áp, hai tài liệu vận hành, tệp và cờ của lệnh trong đó; chạy hai lệnh awk của tờ áp trên nhật ký mẫu.
//   node _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/tai-lieu.mjs      thoát 0 đạt · 1 thiếu hay sai, nêu tên
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DAY, "../../..");
const doc = (t) => readFileSync(path.join(GOC, t), "utf8");
const AP = doc("_acceptance/chua-bo-nho-cho-luot-dong-bo/ap.md");
const RM = doc("docs/ops/runtime-map.md");
const CB = doc("docs/ops/canh-bao-day.md");
const SH = doc("scripts/cloud-sync.sh");
const MUC = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau", "Hai điều kiện trước khi bật danh bạ Người (NG5) hay ảnh tin mới (AC7)"];
const PHAI_CO = [
  ["gộp là có hiệu lực ở lượt kế", /\*\*Gộp vào main rồi kéo về máy thu là có hiệu lực ở lượt kế\*\*/],
  ["làm trước khi bật NG5 và AC7", /Làm \*\*trước\*\* khi bật danh bạ Người \(NG5\) và ảnh tin mới \(AC7\)/],
  ["chờ một lượt vừa xong", /Chờ một lượt đồng bộ vừa xong và chưa có lượt mới mở/],
  ["điều kiện dưới 60%", /\*\*dưới 60%\*\*/],
  ["điều kiện thời gian 1.350 giây", /\*\*Thời gian\*\*[\s\S]{0,120}\*\*1\.350 giây\*\*/],
  ["ghim lại do-mot-can-nha", /\*\*Ghim lại hồ sơ `do-mot-can-nha`:\*\*/],
];

// Nhật ký mẫu: bốn lượt thật, mỗi lượt thêm một dòng đo ở đúng chỗ tệp bọc in nó. Lượt trọn hỏng đứng trước lượt trọn xong: lệnh phải bỏ qua nó.
const TI_LE = { "tang-dan": 21, hong: 33, tron: 47 };
function nhatKyMau(bo) {
  const ra = [];
  let tron = false, xong = false;
  for (const d of readFileSync(path.join(DAY, "nhat-ky-that.txt"), "utf8").split("\n")) {
    if (d.startsWith("sync bắt đầu")) tron = xong = false;
    if (/kiểu lượt: tron/.test(d)) tron = true;
    if (d.startsWith("sync xong")) xong = true;
    if (/^JOB STEP \[cloud-sync\] bước sync-cloud /.test(d) && !(bo && tron && xong)) {
      const t = tron ? (xong ? TI_LE.tron : TI_LE.hong) : TI_LE["tang-dan"];
      ra.push(`BO NHO [cloud-sync] ma ${xong ? 0 : 1} giu ${t * 80} MB tran 8384 MB ti-le ${t} rss 5000 MB don 90`);
    }
    ra.push(d);
  }
  return ra.join("\n");
}
/** Lượt trọn xong đầu tiên của mẫu: tổng tám pha, tính bằng mã khác với lệnh của tờ áp. */
const PHA = ["catalog", "gate-pre", "read", "so", "che", "scan", "stage", "swap"];
const dongTron = nhatKyMau().split(/^(?=sync bắt đầu)/m).find((l) => /kiểu lượt: tron/.test(l) && /^sync xong/m.test(l))?.match(/^sync xong .*$/m)[0] ?? "";
const GIAY = Math.floor(PHA.reduce((a, p) => a + Number(dongTron.match(new RegExp(`(?:[;·] )${p} ([0-9.]+)s`))?.[1] ?? NaN), 0));
const chayAwk = (lenh, chu) => {
  const d = mkdtempSync(path.join(tmpdir(), "ht130-tl-"));
  try {
    mkdirSync(path.join(d, "pipeline/logs"), { recursive: true });
    writeFileSync(path.join(d, "pipeline/logs/cloud-sync.log"), chu);
    return execFileSync("/bin/bash", ["-c", lenh], { cwd: d, encoding: "utf8" });
  } catch (e) { return `lỗi ${e.status}`; } finally { rmSync(d, { recursive: true, force: true }); }
};

function soat({ ap = AP, rm = RM, cb = CB } = {}) {
  const loi = [];
  const than = new Map(ap.split(/^## /m).slice(1).map((d) => [d.split("\n")[0].trim(), d.split("\n").slice(1).join("\n").trim()]));
  for (const m of MUC) if (!than.get(m)) loi.push(`thiếu mục «${m}»`);
  for (const [ten, re] of PHAI_CO) if (!re.test(ap)) loi.push(`thiếu: ${ten}`);
  if (/CHƯA ĐO/.test(ap)) loi.push("bảng số chạy thử còn ô CHƯA ĐO");
  if (/eyJ[A-Za-z0-9_-]{20,}|sbp_[a-z0-9]{20,}|postgres(ql)?:\/\/[^\s]*:[^\s]*@/.test(ap)) loi.push("có chuỗi giống khoá");
  const lenh = [...ap.matchAll(/^```bash\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].trim().split("\n"));
  const awk = [];
  for (const l of lenh) {
    const m = l.match(/^node (\S+\.mjs) (\S+)$/);
    if (m) {
      if (!existsSync(path.join(GOC, m[1]))) loi.push(`lệnh trỏ tệp không có: ${m[1]}`);
      else if (!doc(m[1]).includes(`"${m[2]}"`)) loi.push(`${m[1]} không có lệnh ${m[2]}`);
    } else if (/^awk '[^']+' pipeline\/logs\/cloud-sync\.log$/.test(l)) awk.push(l);
    else if (!/^grep (-E )?'[^']+' pipeline\/logs\/cloud-sync\.log \| tail -\d+$/.test(l) && l !== "git -C ~/dev/onehub-invest pull --ff-only origin main" && l !== "sysctl vm.swapusage kern.memorystatus_level") loi.push(`lệnh không nằm trong diện kiểm: ${l.slice(0, 80)}`);
  }
  for (const [i, ten, mong] of [[0, "lệnh đọc tỉ lệ lượt trọn đầu", TI_LE.tron], [1, "lệnh cộng giây lượt trọn đầu", GIAY]]) {
    const r = awk[i] ? chayAwk(awk[i], nhatKyMau()) : "không có lệnh";
    if (r !== `${mong}\n`) loi.push(`${ten}: phải in đúng ${mong}, ra «${r.trim().slice(0, 60)}»`);
    else if (chayAwk(awk[i], nhatKyMau(true)).trim() !== "") loi.push(`${ten}: chưa có lượt trọn nào xong mà vẫn in số`);
  }
  // Hai tài liệu vận hành.
  const mucRm = rm.split("\n- ").find((d) => d.startsWith("**Bộ nhớ của bước `sync-cloud` (HT130")) ?? "";
  if (!mucRm) loi.push("runtime-map.md thiếu mục bộ nhớ của bước sync-cloud");
  else for (const c of ["CLOUD_SYNC_HEAP_MB", "BO NHO [cloud-sync]", "ti-le", "8192", "4096", "16384", "bash scripts/cloud-sync.sh", "không đóng cảnh báo", "Ngày nào cũng có một lượt chép trọn"]) if (!mucRm.includes(c)) loi.push(`runtime-map.md không nêu «${c}»`);
  const hang = cb.split("\n").filter((d) => d.startsWith("| `cloud-sync-bo-nho` |"));
  const o = hang[0]?.split("|").map((x) => x.trim()) ?? [];
  if (hang.length !== 1 || o.length !== 6 || o.slice(1, 5).some((x) => !x)) loi.push("canh-bao-day.md thiếu dòng của cloud-sync-bo-nho kèm việc phải làm");
  for (const c of ["CLOUD_SYNC_HEAP_MB:-8192", "-lt 4096", "-gt 16384", "scripts/lib/do-bo-nho.cjs"]) if (!SH.includes(c)) loi.push(`cloud-sync.sh không còn «${c}» mà tài liệu nêu`);
  for (const t of ["scripts/lib/do-bo-nho.cjs", "scripts/cloud-sync.sh", "_acceptance/danh-ba-nguoi-len-cloud/xin-loi-cloud.md", "_acceptance/do-mot-can-nha/contract.md"]) if (!existsSync(path.join(GOC, t))) loi.push(`tài liệu nêu tệp không có: ${t}`);
  if (!/1\.350 giây/.test(doc("_acceptance/danh-ba-nguoi-len-cloud/xin-loi-cloud.md"))) loi.push("NG5 không còn ghi ngưỡng 1.350 giây");
  return loi;
}

const loi = soat();
const thoat = (m) => m.replace(/[()]/g, "\\$&");
const boMuc = (m) => AP.replace(new RegExp(`^## ${thoat(m)}\\n[\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m"), "");
const CAY = [
  ...MUC.map((m) => [{ ap: boMuc(m) }, `thiếu mục «${m}»`]),
  [{ ap: AP.replace("là có hiệu lực ở lượt kế", "là xong") }, "thiếu: gộp là có hiệu lực ở lượt kế"],
  [{ ap: AP.replace("**dưới 60%**", "thấp") }, "thiếu: điều kiện dưới 60%"],
  [{ ap: AP.replace("ngưỡng dừng **1.350 giây**", "ngưỡng dừng") }, "thiếu: điều kiện thời gian 1.350 giây"],
  [{ ap: AP.replace("**Ghim lại hồ sơ", "**Xem hồ sơ") }, "thiếu: ghim lại do-mot-can-nha"],
  [{ ap: AP.replace("ma 0 /{for", "ma /{for") }, "lệnh đọc tỉ lệ lượt trọn đầu: phải in đúng"],
  [{ ap: AP.replace("|stage|swap)", "|swap)") }, "lệnh cộng giây lượt trọn đầu: phải in đúng"],
  [{ ap: AP.replace("cloud-sync-kieu.mjs xem", "cloud-sync-kieu.mjs soi") }, "scripts/cloud-sync-kieu.mjs không có lệnh soi"],
  [{ rm: RM.replace("**Bộ nhớ của bước `sync-cloud` (HT130", "**Khác (HT130") }, "runtime-map.md thiếu mục bộ nhớ"],
  [{ rm: RM.replace("nên không đóng cảnh báo", "nên xem ở đó") }, "runtime-map.md không nêu «không đóng cảnh báo»"],
  [{ cb: CB.replace("| `cloud-sync-bo-nho` |", "| `khac` |") }, "canh-bao-day.md thiếu dòng của cloud-sync-bo-nho"],
];
for (const [ban, mong] of CAY) {
  const [k, v] = Object.entries(ban)[0];
  if (v === { ap: AP, rm: RM, cb: CB }[k] || !soat(ban).some((l) => l.startsWith(mong))) loi.push(`chiều đỏ không bắt được: ${mong}`);
  else console.log(`chiều đỏ: ${mong}`);
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`tài liệu: ${loi.length} lỗi, ${CAY.length} bản cấy; nhật ký mẫu: lượt trọn đầu ${TI_LE.tron}%, ${GIAY} giây`);
process.exit(loi.length ? 1 : 0);
