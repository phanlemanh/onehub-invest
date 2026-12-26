// e6.mjs — hồ sơ pipeline-that-chia-phan, E6 (AC-6 đo thật trên M5): soát tệp đầu ra của lượt m5-luot.sh.
// Đòi: băm hai tệp mã bằng băm trong cây, vai may-phat-trien, ba thợ, ít nhất một DB lượt của khe khác lúc khởi, đủ ca, ℹ fail 0,
// ℹ skipped 0, ℹ pass bằng ℹ tests, giờ của chín ca nặng, dưới 2.700 giây, 0 DB của lượt còn lại, RAM và đĩa trước, sau.
// Mỗi lượt tự chạy chiều đỏ trên năm bản sao hỏng của chính tệp đầu ra.
//   node e6.mjs [tệp]   (mặc định evidence/m5-ba-tho.txt)
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const GOC = path.resolve(import.meta.dirname, "../../..");
const TEP = process.argv[2] ?? path.join(GOC, "_acceptance/pipeline-that-chia-phan/evidence/m5-ba-tho.txt");
const bam = (t) => createHash("sha256").update(readFileSync(path.join(GOC, t))).digest("hex");
const TRAN_GIAY = 2700;

// Chín tên ca nặng đọc từ mã (khối CA_NANG_THAT), không chép tay.
const nguon = readFileSync(path.join(GOC, "pipeline/chay-that.mjs"), "utf8");
const khoi = nguon.match(/const CA_NANG_THAT = \[([\s\S]*?)\];/)?.[1] ?? "";
const CA_NANG = [...khoi.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);

export function loiE6(txt) {
  const loi = [];
  const khoa = (k) => txt.match(new RegExp(`^${k} (.*)$`, "m"))?.[1]?.trim();
  for (const t of ["pipeline/chay-that.mjs", "db/db-thu.sh"]) {
    const co = txt.match(new RegExp(`^bam ${t.replace(/[./]/g, "\\$&")} ([0-9a-f]{64})$`, "m"))?.[1];
    if (co !== bam(t)) loi.push(`băm ${t} của lượt (${co ?? "không có"}) khác băm trong cây`);
  }
  if (khoa("vai") !== "may-phat-trien") loi.push(`vai «${khoa("vai") ?? ""}», phải may-phat-trien`);
  const tho = new Set([...txt.matchAll(/^── thợ (\d+) · đơn vị/gm)].map((m) => m[1]));
  if (tho.size !== 3) loi.push(`lượt chạy trên ${tho.size} thợ, phải 3`);
  if (!(khoa("khe_khac_db") ?? "").split(",").filter(Boolean).length) loi.push("lúc khởi không có DB lượt nào của khe khác");
  if (/ca không có kết quả|ca bị bỏ qua|bị giết/.test(txt)) loi.push("có ca không có kết quả, bị bỏ qua hay đơn vị bị giết");
  const so = (k) => [...txt.matchAll(new RegExp(`^ℹ ${k} (\\d+)$`, "gm"))].map((m) => Number(m[1]));
  const [tests, pass, fail, skipped] = ["tests", "pass", "fail", "skipped"].map(so);
  if (tests.length !== 1 || pass.length !== 1 || fail.length !== 1 || skipped.length !== 1) loi.push("không đúng một bộ dòng ℹ tổng");
  else {
    if (fail[0] !== 0) loi.push(`ℹ fail ${fail[0]}`);
    if (skipped[0] !== 0) loi.push(`ℹ skipped ${skipped[0]}`);
    if (pass[0] !== tests[0]) loi.push(`ℹ pass ${pass[0]} khác ℹ tests ${tests[0]}`);
  }
  if (CA_NANG.length !== 9) loi.push(`đọc ra ${CA_NANG.length} ca nặng từ mã, phải 9`);
  for (const t of CA_NANG) {
    const e = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`^── thợ \\d+ · đơn vị \\d+/\\d+ «${e}» \\(.*\\) · \\d+ s · mã 0$`, "m").test(txt)) loi.push(`thiếu giờ của ca nặng «${t}»`);
  }
  const giay = Number(khoa("giay"));
  if (!Number.isFinite(giay) || !(giay < TRAN_GIAY)) loi.push(`lượt ${khoa("giay") ?? "?"} giây, phải dưới ${TRAN_GIAY}`);
  if (khoa("ma") !== "0") loi.push(`mã lượt ${khoa("ma") ?? "?"}`);
  if (khoa("db_con_lai") !== "0") loi.push(`còn ${khoa("db_con_lai") ?? "?"} DB của lượt sau khi xong`);
  for (const k of ["ram_truoc", "ram_sau", "dia_truoc", "dia_sau"]) if (!khoa(k)) loi.push(`thiếu ${k}`);
  return loi;
}

if (!existsSync(TEP)) { console.log(`E6 ĐỎ: chưa có tệp đầu ra lượt M5 (${path.relative(GOC, TEP)})`); process.exit(1); }
const txt = readFileSync(TEP, "utf8");
const loi = loiE6(txt);
// Chiều đỏ: năm bản sao hỏng, mỗi bản phải đỏ đúng chỗ.
const hong = [
  ["băm cũ", txt.replace(/^(bam pipeline\/chay-that\.mjs )[0-9a-f]{64}$/m, `$1${"0".repeat(64)}`), /băm pipeline\/chay-that\.mjs/],
  ["fail 1", txt.replace(/^ℹ fail 0$/m, "ℹ fail 1"), /ℹ fail 1/],
  ["skipped 1", txt.replace(/^ℹ skipped 0$/m, "ℹ skipped 1"), /ℹ skipped 1/],
  ["2.701 giây", txt.replace(/^giay \d+$/m, "giay 2701"), /2701 giây/],
  ["còn DB", txt.replace(/^db_con_lai 0$/m, "db_con_lai 1"), /còn 1 DB/],
];
for (const [ten, ban, mong] of hong) {
  if (ban === txt) { loi.push(`tự kiểm: bản hỏng «${ten}» không đổi được tệp`); continue; }
  if (!loiE6(ban).some((l) => mong.test(l))) loi.push(`tự kiểm: bản hỏng «${ten}» không đỏ`);
}
for (const l of loi) console.log(`E6 ĐỎ: ${l}`);
if (!loi.length) console.log(`E6 xanh — ${khoaIn(txt, "giay")} giây, ba thợ, khe khác ${khoaIn(txt, "khe_khac_db")}`);
process.exit(loi.length ? 1 : 0);
function khoaIn(t, k) { return t.match(new RegExp(`^${k} (.*)$`, "m"))?.[1] ?? "?"; }
