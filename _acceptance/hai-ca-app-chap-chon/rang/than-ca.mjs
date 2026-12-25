// AC-2: các ca đã ký giữ nguyên thân, chỉ đổi đúng chỗ vòng này khai. Lấy thân ca ở main trước vòng (GOC), áp các thay đổi đã
// khai, rồi đòi BẰNG thân ca hiện tại từng ký tự: hạ sàn, bớt lượt, thêm `return` hay đợi `exit` trở lại đều lệch.
// Tự kiểm: năm bản làm hỏng sinh từ mã hiện tại phải bị bắt, nêu đúng tên ca.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const GOC = "344ef227713813fc8f8a1a50efad0ac9c5de91f5"; // main trước vòng HT90
const TEP_AN = "app/tests/api-surface-tep-an.test.tsx", LAM_GIAU = "app/tests/do-lam-giau.test.tsx";
const DOI = {
  [TEP_AN]: { ca: ["TA-AC-1 ", "TA-AC-2 ", "TA-AC-3 "], thay: [
    [`  let dem = ""\n  con.stdout.on("data", (d) => (dem += d))\n  const xong = new Promise<number>((ok) => con.on("exit", (c) => ok(c ?? 1)))\n`, `  const xong = gomDauRa(con)\n`],
    ["  assert.ok(Number(dem) >= 1000, `TA-AC-3: tải sinh-xoá không chạy (chỉ ${dem || 0} tệp)`)\n", "  kiemTai(await xong)\n"],
  ] },
  [LAM_GIAU]: { ca: ["DO3-AC-7 khối", "DO3-AC-7 trống"], thay: [
    [`    const kq = await dungThu(c, { log: () => {} })\n`, `    const { ngayVn } = await import("../../pipeline/lib/do-hang-ngay.mjs")\n    const kq = await dungTrongMotNgay(c, () => dungThu(c, { log: () => {} }), () => ngayVn(Date.now()))\n`],
  ] },
};
// Hai hàm chung mà TA-AC-3 gọi: mặc định đợi close, sàn 1000 như cũ.
const HAM = ['function gomDauRa(con: ChildProcess, suKien: "close" | "exit" = "close") {', "  assert.ok(Number(ra) >= 1000, `TA-AC-3: tải sinh-xoá không chạy (chỉ ${ra || 0} tệp, mã thoát ${ma})`)\n"];

const than = (src, ten) => {
  const i = src.indexOf(`test("${ten}`);
  if (i < 0 || src.indexOf(`test("${ten}`, i + 1) >= 0) return null;
  return src.slice(i, src.indexOf("\n})\n", i) + 4);
};
/** Tên các chỗ lệch giữa `src` và bản đã ký cộng thay đổi đã khai. */
function lech(tep, src) {
  const { ca, thay } = DOI[tep], cu = execFileSync("git", ["show", `${GOC}:${tep}`], { cwd: ROOT, encoding: "utf8" });
  let mong = cu;
  for (const [tu, sang] of thay) {
    if (mong.split(tu).length !== 2) throw new Error(`than-ca: không thấy đúng một chỗ khai thay trong ${tep}`);
    mong = mong.replace(tu, () => sang);
  }
  const ra = ca.filter((t) => than(mong, t) === null || than(src, t) !== than(mong, t)).map((t) => t.trim());
  if (tep === TEP_AN) for (const h of HAM) if (src.split(h).length !== 2) ra.push(h.startsWith("function") ? "gomDauRa" : "kiemTai");
  return ra;
}
const doc = (t) => readFileSync(join(ROOT, t), "utf8");
const that = Object.keys(DOI).flatMap((t) => lech(t, doc(t)));
if (that.length) { console.error(`THÂN CA ĐÃ KÝ BỊ ĐỔI NGOÀI KHAI BÁO: ${that.join(", ")}`); process.exit(1); }
console.log("ĐẠT thân năm ca đã ký bằng bản trước vòng cộng đúng ba thay đổi đã khai");
const HONG = [
  ["hạ sàn 1000 còn 1", TEP_AN, "Number(ra) >= 1000", "Number(ra) >= 1", "kiemTai"],
  ["5 lượt còn 1", TEP_AN, "i < 5; i++", "i < 1; i++", "TA-AC-3"],
  ["TA-AC-3 đợi exit trở lại", TEP_AN, "const xong = gomDauRa(con)\n", `const xong = gomDauRa(con, "exit")\n`, "TA-AC-3"],
  ["mặc định của hàm chung về exit", TEP_AN, `= "close") {`, `= "exit") {`, "gomDauRa"],
  ["DO3-AC-7 bỏ kiểm người ghi đè", LAM_GIAU, "tiền đề: dựng thử có một lần người ghi đè", "", "DO3-AC-7 khối"],
];
let sot = 0;
for (const [ten, tep, tu, sang, mong] of HONG) {
  const src = doc(tep);
  if (src.split(tu).length !== 2) { console.error(`TỰ KIỂM HỎNG: «${ten}» không có đúng một chỗ`); process.exit(2); }
  const k = lech(tep, src.replace(tu, () => sang)).join(", ");
  console.log(`${k === mong ? "BẮT" : "SÓT"} bản làm hỏng «${ten}»: lệch ở ${k || "không đâu"}`);
  if (k !== mong) sot++;
}
console.log(sot ? `than-ca: SÓT ${sot}/5` : "than-ca: ĐẠT, bắt 5/5 bản làm hỏng");
process.exit(sot ? 1 : 0);
