// da-ky.mjs — HT115 E9c: mười tệp test đã ký chạy đủ, không ca nào bị sửa chữ so với commit mốc (chỉ cho thêm dòng), không ca nào đỏ hay bị bỏ qua.
//   node …/probes/da-ky.mjs <đầu ra 1> <đầu ra 2> <đầu ra 3>     db.sh da-ky gọi sau khi chạy ba lượt test
//   node …/probes/da-ky.mjs                                     chỉ so chữ và chạy chiều đỏ, không cần DB
// Thoát 0 đạt · 1 lệch, nêu tên.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../..");
const MOC = readFileSync(path.join(HERE, "khoang.txt"), "utf8").trim();
const TEP = ["pipeline/sync-cloud-swap-pg", "pipeline/sync-cloud-tang-dan-pg", "pipeline/sync-cloud-bat-lai-pg", "pipeline/sync-cloud-rieng-pg", "pipeline/sync-cloud-danh-ba-nguoi",
  "pipeline/sync-cloud", "scripts/cloud-sync-hong", "scripts/do-nhip-cloud-sync", "scripts/thuoc-dang-den-invest", "scripts/cloud-sync-nhip"].map((t) => `${t}.test.mjs`);
/** Hai ca mà hợp đồng nêu đích danh. */
const DICH_DANH = ["HT85-AC-4/pha:", "PL22-AC-6/soat-sau-ghi:"];

/** Dòng của `cu` không còn theo đúng thứ tự trong `moi`. Rỗng = `moi` chỉ thêm dòng. */
export function dongMat(cu, moi) {
  const m = moi.split("\n");
  const mat = [];
  let i = 0;
  for (const l of cu.split("\n")) {
    const j = m.indexOf(l, i);
    if (j < 0) mat.push(l);
    else i = j + 1;
  }
  return mat;
}
const soCa = (chu) => chu.match(/^ *(?:t|test|it)\(/gm)?.length ?? 0;
/** So một tệp với bản mốc; trả danh sách lỗi. */
export function soTep(ten, cu, moi) {
  const mat = dongMat(cu, moi);
  const thieu = soCa(cu) - soCa(moi);
  return [...(thieu > 0 ? [`${ten}: thiếu ${thieu} ca so với commit mốc`] : []), ...(mat.length ? [`${ten}: ${mat.length} dòng đã ký bị sửa hay xoá, dòng đầu «${mat[0].trim().slice(0, 100)}»`] : [])];
}

const moc = (t) => execFileSync("git", ["-C", ROOT, "show", `${MOC}:${t}`], { encoding: "utf8", maxBuffer: 1 << 26 });
const loi = [];
let tong = 0;
for (const t of TEP) {
  const cu = moc(t);
  tong += soCa(cu);
  loi.push(...soTep(t, cu, readFileSync(path.join(ROOT, t), "utf8")));
}
// Chiều đỏ: bớt một ca khỏi bản sao của một tệp thì phải đỏ và nêu số thiếu.
{
  const cu = moc("scripts/cloud-sync-nhip.test.mjs");
  const d = soTep("ban-sao", cu, cu.replace(/^test\([\s\S]*?^\}\);\n/m, ""));
  if (!d.some((x) => x.includes("thiếu 1 ca"))) loi.push(`chiều đỏ: bớt một ca mà không bị bắt (${d.join(" | ") || "xanh"})`);
}
const ra = process.argv.slice(2);
if (ra.length) {
  const chu = ra.map((f) => readFileSync(f, "utf8"));
  const dem = (ten) => chu.reduce((n, c) => n + Number(c.match(new RegExp(`^ℹ ${ten} (\\d+)$`, "m"))?.[1] ?? NaN), 0);
  const [tests, pass, fail, skipped, cancelled] = ["tests", "pass", "fail", "skipped", "cancelled"].map(dem);
  console.log(`da-ky: ${tests} ca chạy, ${pass} đạt, ${fail} đỏ, ${skipped} bỏ qua; commit mốc khai ${tong} lời gọi test`);
  if (!(fail === 0 && skipped === 0 && cancelled === 0 && pass >= tong)) loi.push("số ca đạt ít hơn commit mốc, hoặc có ca đỏ, bị bỏ qua hay không đọc được số đếm");
  for (const d of DICH_DANH) if (!chu.some((c) => new RegExp(`^ *✔ ${d}`, "m").test(c))) loi.push(`ca ${d.slice(0, -1)} không đạt hay không có mặt`);
}
for (const l of loi) console.log(`da-ky ĐỎ: ${l}`);
console.log(loi.length ? "da-ky: ĐỎ" : `da-ky: mười tệp đã ký chỉ thêm dòng so với ${MOC.slice(0, 9)}`);
process.exit(loi.length ? 1 : 0);
