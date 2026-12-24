// tai-lieu.mjs — HT85 E10. Chỉ đọc: tờ áp, chữ trợ giúp của lệnh, nhật ký mẫu 05/12, sổ nguồn của DB trên máy (chỉ in số lần khớp).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const AP = path.join(GOC, "_acceptance/bat-lai-dong-bo-tang-dan/ap.md");
const MAU = path.join(GOC, "scripts/fixtures/dong-bo-tang-dan/cloud-sync-0512.txt");
const MUC = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
const PHAI_CO = [
  ["bước bật cần lời riêng", /\| Bật tăng dần[^\n]*\*\*cần lời riêng của Mạnh\*\*/],
  ["đo lại từng pha trước khi giữ bật", /đo lại từng pha trước khi giữ bật/],
  ["xem ba lượt đầu", /Ba lượt đầu/],
  ["cách mở khi bị chặn", /mo-chan --bang <bảng> --xoa <số khoá> --ly-do/],
  ["lùi khi quá 240 giây hai lần trong 24 giờ", /hai lượt quá 240 giây trong 24 giờ/],
  ["lùi khi số dòng cloud khác sổ", /số dòng một bảng trên cloud khác sổ mà không giải thích được/],
  ["đối chiếu số dòng", /Đối chiếu số dòng cloud với máy thu/],
];

export function soat(chu) {
  const loi = [];
  const than = new Map(chu.split(/^## /m).slice(1).map((d) => [d.split("\n")[0].trim(), d.split("\n").slice(1).join("\n").trim()]));
  for (const m of MUC) if (!than.get(m)) loi.push(`thiếu mục «${m}»`);
  for (const [ten, re] of PHAI_CO) if (!re.test(chu)) loi.push(`thiếu: ${ten}`);
  if (/eyJ[A-Za-z0-9_-]{20,}|sbp_[a-z0-9]{20,}|postgres(ql)?:\/\/[^\s]*:[^\s]*@/.test(chu)) loi.push("có chuỗi giống khoá");
  if (/chưa có số/.test(than.get("Số chạy thử") ?? "")) loi.push("mục «Số chạy thử» chưa có số");
  return loi;
}
/** Mỗi lệnh trong khối bash: chạy ở chế độ chỉ xem. Lệnh lạ thì đỏ, không bỏ qua. */
function chayLenh(chu) {
  const loi = [];
  const lenh = [...chu.matchAll(/^```bash\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].trim().split("\n"));
  const troGiup = spawnSync("node", ["scripts/cloud-sync-kieu.mjs", "--help"], { cwd: GOC, encoding: "utf8" });
  for (const l of lenh) {
    let m;
    if ((m = l.match(/^node scripts\/cloud-sync-kieu\.mjs ([a-z-]+)/))) {
      if (troGiup.status !== 0 || !troGiup.stdout.includes(`cloud-sync-kieu.mjs ${m[1]}`)) loi.push(`lệnh không có trong trợ giúp: ${m[1]}`);
    } else if (/^node scripts\/do-nhip-cloud-sync\.mjs /.test(l)) {
      const r = spawnSync("bash", ["-c", `${l} --log "$1" --den 2026-12-05T23:59:59Z --json`, "_", MAU], { cwd: GOC, encoding: "utf8" });
      if (![0, 1].includes(r.status)) loi.push(`lệnh đo nhịp thoát ${r.status}: ${String(r.stderr).slice(0, 160)}`);
    } else if (/^grep .*pipeline\/logs\/cloud-sync\.log/.test(l)) {
      const r = spawnSync("bash", ["-c", l.replace("pipeline/logs/cloud-sync.log", '"$1"').replace(/^grep/, "/usr/bin/grep"), "_", MAU], { cwd: GOC, encoding: "utf8" });
      if (r.stderr) loi.push(`lệnh grep hỏng: ${r.stderr.slice(0, 160)}`);
      if (/sync xong/.test(l) && !/^sync xong /m.test(r.stdout)) loi.push("lệnh đọc nhật ký không lấy được dòng «sync xong»");
    } else loi.push(`lệnh không nằm trong diện kiểm: ${l.slice(0, 80)}`);
  }
  if (lenh.length < 8) loi.push(`chỉ thấy ${lenh.length} lệnh`);
  return { loi, so: lenh.length };
}

const chu = readFileSync(AP, "utf8");
const loi = soat(chu);
const l = chayLenh(chu);
loi.push(...l.loi);
// Chiều đỏ: bản tạm bỏ mục «Cách lùi» phải bị nêu đúng tên mục.
const tam = mkdtempSync(path.join(tmpdir(), "ht85-tl-"));
try {
  const ban = path.join(tam, "ap.md");
  writeFileSync(ban, chu.replace(/^## Cách lùi\n[\s\S]*?(?=^## )/m, ""));
  const do_ = soat(readFileSync(ban, "utf8"));
  if (!do_.includes("thiếu mục «Cách lùi»")) loi.push("chiều đỏ: bỏ mục «Cách lùi» mà không bị nêu");
  else console.log("chiều đỏ: bỏ mục «Cách lùi» thì đỏ đúng tên mục");
} finally {
  rmSync(tam, { recursive: true, force: true });
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`tờ áp: ${MUC.length} mục, ${l.so} lệnh, ${loi.length} lỗi`);
if (loi.length) process.exit(1);

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const { docSourceNameEntries } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/source-name-entries.mjs")).href);
const { findSourceNames } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/mask-source-names.mjs")).href);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on", connectionTimeoutMillis: 5000 });
let so;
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
