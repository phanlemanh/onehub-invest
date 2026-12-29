// tai-lieu.mjs — PL22 E12. Chỉ đọc: tờ áp, tệp lệnh nó nhắc, bộ đọc lệnh của lượt nhanh, sổ nguồn của DB trên máy (chỉ in số lần khớp).
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const chu = readFileSync(path.join(GOC, "_acceptance/duong-theo-tung-tin/ap.md"), "utf8");
const { docLenh } = await import(pathToFileURL(path.join(GOC, "pipeline/lan-nhanh-s03.mjs")).href);
const MUC = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
const PHAI_CO = [
  ["bậc đổi lịch nạp cần lời riêng", /^\| 2 \|.*\*\*cần lời riêng của Mạnh\*\* \(đổi lịch nạp\) \|$/m],
  ["bậc đẩy cloud cần lời riêng", /^\| 3 \|.*\*\*cần lời riêng của Mạnh\*\* \(ghi dữ liệu cloud/m],
  ["gộp không bật gì", /Gộp PR không bật gì\./],
];
const SO_PHAI_DO = ["Giây mỗi lượt nhanh", "Số tin khác lúc đối soát", "Lượt bị bỏ vì đụng khoá", "Số tin rút", "Dự trữ đọc ghi đĩa của cloud", "Phút từ lúc bài vào máy"];

// Chữ mà lệnh grep và cột «đọc ở đâu» tìm phải nằm trong một câu in của mã, không tính chú thích; không thì mức dừng ấy không bao giờ đếm được.
const CAU_IN = /\becho\b|\bprintf\b|\b(?:log|err|out|warn|error)\(|new (?:Nhuong|PhaseError)\(/;
const MA_IN = ["scripts/zalo-import-daily.sh", "scripts/lib/job-step.sh", "pipeline/lan-nhanh-s03.mjs", "pipeline/sync-cloud.mjs"]
  .flatMap((f) => readFileSync(path.join(GOC, f), "utf8").split("\n")).filter((l) => !/^\s*(?:#|\/\/|\*|\/\*)/.test(l) && CAU_IN.test(l));
/** Dòng nhường ghép từ hai câu: đầu dòng do bộ đẩy in, lý do do `Nhuong` mang; hai nửa phải cùng có. */
const inRa = (mau, ma) => mau.split(/(?<=^đẩy riêng nhường: )/).every((x) => ma.some((l) => l.includes(x)));

function soat(t, ma = MA_IN) {
  const loi = [];
  const than = new Map(t.split(/^## /m).slice(1).map((d) => [d.split("\n")[0].trim(), d.split("\n").slice(1).join("\n").trim()]));
  for (const m of MUC) if (!than.get(m)) loi.push(`thiếu mục «${m}»`);
  for (const [ten, re] of PHAI_CO) if (!re.test(t)) loi.push(`thiếu: ${ten}`);
  for (const s of SO_PHAI_DO) {
    const cot = t.split("\n").find((l) => l.startsWith(`| ${s}`))?.split("|").slice(1, -1).map((x) => x.trim());
    if (!cot) loi.push(`thiếu số phải đo «${s}»`);
    else if (cot.length !== 4 || !cot[3]) loi.push(`số «${s}» không có mức dừng`);
  }
  if (/eyJ[A-Za-z0-9_-]{20,}|sbp_[a-z0-9]{20,}|postgres(ql)?:\/\/[^\s]*:[^\s]*@/.test(t)) loi.push("có chuỗi giống khoá");
  if (/chờ số/.test(t)) loi.push("còn chữ «chờ số»");
  const soThu = [...(than.get("Số chạy thử") ?? "").matchAll(/\d+(?:,\d+)? giây/g)].length;
  if (soThu < 3) loi.push(`mục «Số chạy thử» chỉ có ${soThu} số giây`);
  const lenh = [...t.matchAll(/^```bash\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].trim().split("\n"));
  for (const l of lenh) {
    const m = l.match(/^node (\S+\.mjs)(.*)$/);
    if (m) {
      if (!existsSync(path.join(GOC, m[1]))) loi.push(`lệnh trỏ tệp không có: ${m[1]}`);
      const doi = [...m[2].matchAll(/"([^"]*)"|(\S+)/g)].map((x) => x[1] ?? x[2]);
      if (m[1] === "pipeline/lan-nhanh-s03.mjs") {
        try { docLenh(doi); } catch (e) { loi.push(`lệnh bị từ chối: ${doi.join(" ")} — ${e.message}`); }
      } else for (const co of doi.filter((x) => x.startsWith("--"))) if (!readFileSync(path.join(GOC, m[1]), "utf8").includes(`"${co}"`)) loi.push(`${m[1]} không có cờ ${co}`);
    } else if (!/^grep -E '[^']+' pipeline\/logs\/s03-nap-15phut\.log \| tail -\d+$/.test(l)) loi.push(`lệnh không nằm trong diện kiểm: ${l.slice(0, 80)}`);
    else for (const mau of l.match(/'([^']+)'/)[1].split("|")) if (!inRa(mau, ma)) loi.push(`lệnh tìm chữ mã không in: «${mau}»`);
  }
  for (const m of t.split("\n").filter((l) => SO_PHAI_DO.some((s) => l.startsWith(`| ${s}`))).flatMap((l) => [...l.matchAll(/`([^`]+)`/g)])) if (!inRa(m[1], ma)) loi.push(`bảng mức dừng trỏ chữ mã không in: «${m[1]}»`);
  if (lenh.length < 8) loi.push(`chỉ thấy ${lenh.length} lệnh`);
  return loi;
}

const loi = soat(chu);
// Chiều đỏ: bỏ một mục, bỏ mức dừng của một số, đổi tên cờ.
for (const [ban, mong, ma] of [
  [chu, "lệnh tìm chữ mã không in: «BỎ LƯỢT»", MA_IN.filter((l) => !l.includes("BỎ LƯỢT"))],
  [chu, "bảng mức dừng trỏ chữ mã không in: «đẩy riêng nhường: phải rút»", MA_IN.filter((l) => !l.includes("phải rút"))],
  [chu.replace(/^## Cách lùi\n[\s\S]*?(?=^## )/m, ""), "thiếu mục «Cách lùi»"],
  [chu.replace(/^(\| Số tin rút.*\|)[^|]+\|$/m, "$1 |"), "số «Số tin rút» không có mức dừng"],
  [chu.replace("--toi day", "--toi cloud"), "lệnh bị từ chối: bat --toi cloud"],
  [chu.replaceAll("ĐẨY RIÊNG S03 xong", "ĐẨY RIÊNG XONG"), "lệnh tìm chữ mã không in: «ĐẨY RIÊNG XONG»"],
]) {
  if (!soat(ban, ma).some((x) => x.startsWith(mong))) loi.push(`chiều đỏ không bắt được: ${mong}`);
  else console.log(`chiều đỏ: ${mong}`);
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`tờ áp: ${loi.length} lỗi`);
if (loi.length) process.exit(1);

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const { docSourceNameEntries } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/source-name-entries.mjs")).href);
const { findSourceNames } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/mask-source-names.mjs")).href);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on", connectionTimeoutMillis: 5000 });
let so = [];
try {
  await c.connect();
  so = await docSourceNameEntries(c);
} catch (e) {
  console.log(`tên nguồn: không đọc được sổ nguồn (${e.code ?? e.name}), chưa soát`);
  process.exit(3);
} finally {
  await c.end().catch(() => {});
}
if (!so.length) { console.log("tên nguồn: sổ nguồn rỗng, chưa soát"); process.exit(3); }
const khop = findSourceNames(chu, so).length;
console.log(`tên nguồn: ${khop} lần khớp`);
process.exit(khop ? 1 : 0);
