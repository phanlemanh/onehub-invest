// ap.mjs — LC3 E10: soát tờ áp. Cùng lượt cấy năm lần bỏ mục và một lần sửa số: phép soát phải gọi đúng tên chỗ hỏng.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const SLUG = "kiem-luat-cau-truc-hang-dem", KQ = `.acceptance-runs/${SLUG}/that.json`;
const MUC = { "Lệnh áp": "pull --ff-only origin main", "Số chạy thử": "| L1 |", "Sao lưu trước": "pg_dump", "Cách lùi": "Hoàn commit gộp", "Lệnh kiểm sau": "probes/may-thu.sh" };
const MA_DEM = ["pipeline/lib/luat-danh-ba.mjs", "pipeline/do-luat-danh-ba.mjs"];
const SO_3012 = { L1: 3, L2: 26, L3: 4, L4: 41, L5: 5, L6: 19, L7: 5, L8: 0 };

if (!existsSync(KQ)) { console.error(`ap: chưa có ${KQ}; chạy that.sh trước`); process.exit(2); }
const that = JSON.parse(readFileSync(KQ, "utf8"));
const git = (...a) => { try { return execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };

/** Mọi chỗ hỏng của tờ áp, mỗi chỗ một câu mở đầu bằng tên mục. */
function soat(chu) {
  const hong = [];
  const phan = Object.fromEntries(chu.split(/^## \d\. /m).slice(1).map((p) => [p.split("\n")[0].trim(), p]));
  for (const [m, can] of Object.entries(MUC)) if (!phan[m]?.includes(can)) hong.push(`mục «${m}»: thiếu, hay thiếu «${can}»`);
  const so = phan["Số chạy thử"] ?? "";
  if (so.match(/lấy lúc: (\S+)/)?.[1] !== that.chep) hong.push(`mục «Số chạy thử»: giờ bản chép phải là ${that.chep}`);
  const sha = so.match(/Mã ở commit: ([0-9a-f]{40})$/m)?.[1];
  if (!sha || git("diff", "--name-only", sha, "HEAD", "--", ...MA_DEM) !== "") hong.push("mục «Số chạy thử»: commit thiếu, hay mã đếm đã đổi sau commit ấy");
  for (const [ma, cu] of Object.entries(SO_3012)) {
    const o = so.match(new RegExp(`^\\| ${ma} \\| (\\S+) \\| (\\S+) \\|(.*)\\|$`, "m"));
    if (!o || o[1] !== String(cu) || o[2] !== String(that.so[ma])) hong.push(`mục «Số chạy thử»: ${ma} phải là ${cu} rồi ${that.so[ma]}`);
    else if (that.so[ma] > cu && !o[3].trim()) hong.push(`mục «Số chạy thử»: ${ma} tăng mà không nói ở đâu`);
  }
  return hong;
}

const chu = readFileSync(`_acceptance/${SLUG}/ap.md`, "utf8");
const hong = soat(chu);
if (hong.length) { console.error(`ap: ${hong.join("\nap: ")}`); process.exit(1); }
for (const m of Object.keys(MUC)) {
  const r = soat(chu.replace(new RegExp(`^## \\d\\. ${m}$[\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m"), ""));
  if (!r.some((x) => x.startsWith(`mục «${m}»`))) { console.error(`ap: bỏ mục «${m}» mà phép soát không thấy`); process.exit(1); }
}
const sai = soat(chu.replace(`| L2 | 26 | ${that.so.L2} |`, `| L2 | 26 | ${that.so.L2 + 1} |`));
if (sai.length !== 1 || !sai[0].includes("L2")) { console.error("ap: sửa số của L2 mà phép soát không thấy"); process.exit(1); }
console.log("ap: đủ năm mục, tám số trùng lượt chạy thử; bỏ từng mục hay sửa một số đều bị gọi tên");
