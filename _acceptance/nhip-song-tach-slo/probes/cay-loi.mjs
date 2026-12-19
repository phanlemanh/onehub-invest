// cay-loi.mjs [--thuan] — bảng lỗi cấy VH2 (bước 6 của kế hoạch): mỗi «chiều đỏ» khai trong evals.yaml là một chỗ sửa trong mã thật; chạy bài
// kiểm của eval ấy, trả mã lại, ghi bài nào đỏ. Không phải eval.
// --thuan: chỉ lỗi bắt bằng bài không DB (Mac mini chạy được). Không cờ: cả bảng; ca DB qua probes/db.sh (DB thử của riêng lượt — M5, hay Mac
// mini khi giữ s4). BẮT = lệnh thoát ≠ 0, có bài đỏ mang mã AC của dòng, và có bài xanh (tệp không nạp được thì KHÔNG ĐO). Cây bẩn thì từ chối.
// Ba chiều đỏ không có ở đây vì đã nằm trong chính bài kiểm: E6 (bỏ liveness khỏi OPS_FACT_BLOCKS), E7 (cấy tên nguồn), E8 (cấy lỗ 35 phút).
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const THUAN = process.argv.includes("--thuan");
const LIB = "scripts/lib/nhip-song.mjs", CLI = "scripts/check-freshness.mjs", PUSH = "pipeline/push-ops-facts.mjs";
const unit = (ac) => ["node", "--test", "--test-reporter=spec", "--test-name-pattern", `^VH2-AC-${ac} `, "scripts/nhip-song.test.mjs"];
const db = (ac) => ["bash", "_acceptance/nhip-song-tach-slo/probes/db.sh", `VH2-AC-${ac}`];
// [mã, eval, tên lỗi, tệp, chữ cũ, chữ mới, lệnh]. Mã kết thúc bằng `t`: bài không DB.
const BANG = [
  ["E1at", "E1", "biên ngày tới hết 22 giờ", LIB, "gio >= 7 && gio < 22", "gio >= 7 && gio <= 22", unit(1)],
  ["E1bt", "E1", "so bằng > thay >=", LIB, "status: ageSeconds >= thresholdSeconds", "status: ageSeconds > thresholdSeconds", unit(1)],
  ["E1ct", "E1", "khung ngày tới 23 giờ", LIB, "gio >= 7 && gio < 22", "gio >= 7 && gio < 23", unit(1)],
  ["E1dt", "E1", "ngưỡng đêm 60 phút", LIB, "NGUONG_DEM = 10_800", "NGUONG_DEM = 3_600", unit(1)],
  ["E1et", "E1", "lấy giờ địa phương của máy", LIB, "return new Date(ms + LECH_VN_MS).getUTCHours();", "return new Date(ms).getHours();", unit(1)],
  ["E2at", "E2", "luật giữ đỏ dùng >", LIB, "tuoi(moc22) >= NGUONG_NGAY", "tuoi(moc22) > NGUONG_NGAY", unit(2)],
  ["E2bt", "E2", "bỏ luật giữ đỏ", LIB, "held = m < moc22 && tuoi(moc22) >= NGUONG_NGAY;", "held = false;", unit(2)],
  ["E2ct", "E2", "lấy 22:00 hôm nay khi đã sau 0 giờ", LIB, "return moc <= ms ? moc : moc - NGAY_MS;", "return moc;", unit(2)],
  ["E3at", "E3", "ngưỡng ngày 1801 giây", LIB, "NGUONG_NGAY = 1_800", "NGUONG_NGAY = 1_801", unit(3)],
  ["E3bt", "E3", "đọc cả tệp", LIB, "if (!d.isDirectory()) continue;", "", unit(3)],
  ["E3ct", "E3", "chỉ đọc tầng 1", LIB, "ngan.push([p, readdirSync(p, { withFileTypes: true })]);", "void p;", unit(3)],
  ["E5t", "E5", "nuốt lỗi thành tuổi 0", LIB, 'return { code: "S03", status: "khong-do-duoc", reason: e.message, error: e.code };',
    'return { code: "S03", ...xetNhip({ now, moiNhat: now }) };', unit(5)],
  ["E4a", "E4", "đứt không đổi mã thoát", CLI, "saoLuu?.xau || dut ? 1 : 0", "saoLuu?.xau ? 1 : 0", db(4)],
  ["E4b", "E4", "đẩy dòng nhịp vào stdout của --json", CLI, "(dut || json ? stderr : stdout)", "(dut ? stderr : stdout)", db(4)],
  ["E4c", "E4", "không đo được in như sống", CLI, 'return `Nhịp sống S03: không đo được — ${n.reason}`;', 'return "Nhịp sống S03: sống — bản thu mới nhất 0 phút trước";', db(4)],
  ["E5", "E5", "bản tin nuốt lỗi thành sống", PUSH, "if (n.status === \"khong-do-duoc\") throw new Error(n.reason);", "", db(5)],
].filter(([ma]) => !THUAN || ma.endsWith("t"));

const g = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8" }).trim();
if (g("status", "--porcelain", "--untracked-files=no")) { console.error("cay-loi: cây bẩn, từ chối chạy"); process.exit(2); }
console.log(`# Lỗi cấy VH2 @${g("rev-parse", "HEAD")} — ${new Date().toISOString()}${THUAN ? " — chỉ bài không DB" : ""}\n`);
console.log("| Mã | Eval | Lỗi cấy | Kết | Xanh/đỏ | Bài đỏ |\n|---|---|---|---|---|---|");
let hong = 0, dangSua = null;
const traLai = () => { if (dangSua) writeFileSync(dangSua[0], dangSua[1]); dangSua = null; };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { traLai(); process.exit(130); });
const chay = (lenh) => {
  const r = spawnSync(lenh[0], lenh.slice(1), { cwd: GOC, encoding: "utf8", maxBuffer: 64e6 });
  const ra = `${r.stdout}${r.stderr}`;
  const so = (x) => Number(ra.match(new RegExp(`ℹ ${x} (\\d+)`))?.[1] ?? -1);
  const bai = [...new Set([...ra.matchAll(/^✖ (VH2-.+?) \([\d.]+ms\)/gm)].map((m) => m[1]))];
  return { ma: r.status, xanh: so("pass"), do: so("fail"), bai };
};
// Đối chứng: không cấy gì thì mọi lệnh trong bảng phải xanh.
for (const lenh of [...new Map(BANG.map((d) => [d[6].join(" "), d[6]])).values()]) {
  const r = chay(lenh);
  const ok = r.ma === 0 && r.do === 0 && r.xanh > 0;
  if (!ok) hong++;
  console.log(`| đối chứng | — | \`${lenh.slice(-2).join(" ")}\` | ${ok ? "XANH" : "ĐỎ SẴN"} | ${r.xanh}/${r.do} | ${r.bai.join("; ") || "—"} |`);
}
for (const [ma, ev, ten, tep, cu, moi, lenh] of BANG) {
  const p = join(GOC, tep);
  const goc = readFileSync(p, "utf8");
  if (goc.split(cu).length !== 2) { hong++; console.log(`| ${ma} | ${ev} | ${ten} | KHUÔN LỆCH | — | chữ cũ không xuất hiện đúng một lần trong ${tep} |`); continue; }
  dangSua = [p, goc];
  writeFileSync(p, goc.replace(cu, moi));
  let r;
  try { r = chay(lenh); } finally { traLai(); }
  const ac = lenh.join(" ").match(/VH2-AC-\d+/)[0];
  const bat = r.ma !== 0 && r.do > 0 && r.xanh >= 0 && r.bai.some((b) => b.startsWith(`${ac} `));
  const ket = bat ? "BẮT" : r.xanh < 0 ? "KHÔNG ĐO" : "LỌT";
  if (!bat) hong++;
  console.log(`| ${ma} | ${ev} | ${ten} | ${ket} | ${r.xanh}/${r.do} | ${r.bai.join("; ") || "—"} |`);
}
if (g("status", "--porcelain", "--untracked-files=no")) { console.error("cay-loi: cây không về như cũ sau khi trả mã"); process.exit(3); }
console.log(`\n${hong === 0 ? "Mọi lỗi cấy bị bắt, đối chứng xanh." : `${hong} dòng không đạt.`}`);
process.exit(hong === 0 ? 0 : 1);
