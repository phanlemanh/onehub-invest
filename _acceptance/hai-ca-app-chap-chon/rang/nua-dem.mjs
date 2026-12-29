// Năm lượt của ca DB «DO3-AC-7 khối Làm giàu» trên cùng DB thử (chạy qua db/db-thu.sh --chay, không tự tạo DB):
//   1. test hiện tại, giờ thật     → xanh, không dựng lại
//   2. test hiện tại, đồng hồ giả  → xanh, dựng lại đúng một lần
//   3. bản bỏ bước dựng lại (hành vi trước HT90), đồng hồ giả → đỏ đúng thông điệp trong nhật ký đêm 07/12
//   4. mã sản phẩm hỏng (quên đếm người ghi đè), trọn ngày → test hiện tại vẫn đỏ, không dựng lại
//   5. mã sản phẩm hỏng VÀ vắt qua nửa đêm → dựng lại một lần rồi vẫn đỏ: bước dựng lại không che lỗi thật
// Bản 3 sinh từ test hiện tại bằng thay đúng một đoạn, nằm trong app/tests và xoá khi xong. Tên không có dấu chấm đầu (tsconfig bỏ
// tệp ẩn nên JSX hỏng, bản 3 đỏ vì «React is not defined» chứ không vì nửa đêm) và không có đuôi .test (npm test không nhặt).
// Nửa đêm THẬT rơi vào một lượt đo thì bỏ lượt ấy và chạy lại, không tính là trượt.
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DAY = dirname(fileURLToPath(import.meta.url)), APP = resolve(DAY, "../../../app");
const TEN = "tests/do-lam-giau.test.tsx", MUT = `tests/ht90-mut-${process.pid}-do-lam-giau.tsx`;
const CA = "^DO3-AC-7 khối Làm giàu", LAI = "DO3-AC-7 dựng số vắt qua nửa đêm", CU = "tiền đề: dựng thử có một lần người ghi đè";
const TU = "await dungTrongMotNgay(c, () => dungThu(c, { log: () => {} }), () => ngayVn(Date.now()))", SANG = "await dungThu(c, { log: () => {} })";
if (!process.env.DATABASE_URL) { console.error("nua-dem: thiếu DATABASE_URL — chạy qua db/db-thu.sh --chay"); process.exit(2); }

const ngayVn = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
/** Chạy `luot`; ngày VN đổi trong lúc chạy thì bỏ kết quả và chạy lại một lần. */
const trongMotNgay = (luot, homNay = ngayVn) => {
  const dau = homNay(), k = luot();
  if (homNay() === dau) return k;
  if (homNay === ngayVn) console.log("nua-dem: nửa đêm thật rơi vào lượt đo — bỏ lượt ấy, chạy lại");
  return luot();
};
{
  const dem = (ngay) => { let n = 0; trongMotNgay(() => ++n, () => ngay.shift()); return n; };
  if (dem(["a", "a"]) !== 1 || dem(["a", "b"]) !== 2) { console.error("nua-dem: TỰ KIỂM HỎNG ở bước chạy lại khi ngày đổi"); process.exit(2); }
  console.log("nua-dem: tự kiểm bước chạy lại khi ngày đổi: đạt");
}
const chay = (tep, gia, hong = false) => {
  const r = spawnSync(process.execPath, ["--import", "tsx", "--import", join(DAY, "gio-gia.mjs"), "--test", "--test-reporter=spec",
    `--test-name-pattern=${CA}`, tep], { cwd: APP, encoding: "utf8", env: { ...process.env, ONEHUB_SUITE_CHUNG: "1", HT90_GIO: gia ? "nua-dem" : "", HT90_SAN_PHAM: hong ? "hong" : "" } });
  const ra = r.stdout + r.stderr;
  return { ra, ma: r.status, xanh: /^✔ DO3-AC-7 khối/m.test(ra), do: /^✖ DO3-AC-7 khối/m.test(ra), lai: ra.split(LAI).length - 1, gia: ra.includes("gio-gia: qua nửa đêm"), hong: ra.includes("gio-gia: mã sản phẩm đã bị làm hỏng"), cu: ra.includes(CU) };
};
const loi = [];
const soat = (ten, k, dat) => {
  console.log(`${dat ? "ĐẠT" : "TRƯỢT"} ${ten}: mã ${k.ma}, xanh ${k.xanh}, đỏ ${k.do}, dựng lại ${k.lai} lần, đồng hồ giả ${k.gia}, sản phẩm hỏng ${k.hong}, thông điệp cũ ${k.cu}`);
  if (!dat) { loi.push(ten); console.log(k.ra.split("\n").slice(-40).join("\n")); }
};
const src = readFileSync(join(APP, TEN), "utf8");
if (src.split(TU).length !== 2) { console.error("nua-dem: không tìm thấy đúng một đoạn dựng số để đột biến"); process.exit(2); }
const a = trongMotNgay(() => chay(TEN, false));
soat("1 test hiện tại, giờ thật", a, a.ma === 0 && a.xanh && a.lai === 0 && !a.gia && !a.hong);
const b = trongMotNgay(() => chay(TEN, true));
soat("2 test hiện tại, vắt qua nửa đêm", b, b.ma === 0 && b.xanh && b.lai === 1 && b.gia && !b.hong);
try {
  writeFileSync(join(APP, MUT), src.replace(TU, SANG));
  const c = trongMotNgay(() => chay(MUT, true));
  soat("3 bản trước HT90, vắt qua nửa đêm", c, c.ma !== 0 && c.do && c.lai === 0 && c.gia && !c.hong && c.cu);
} finally {
  rmSync(join(APP, MUT), { force: true });
}
const d = trongMotNgay(() => chay(TEN, false, true));
soat("4 mã sản phẩm hỏng, trọn ngày", d, d.ma !== 0 && d.do && d.lai === 0 && !d.gia && d.hong && d.cu);
const e = trongMotNgay(() => chay(TEN, true, true));
soat("5 mã sản phẩm hỏng, vắt qua nửa đêm", e, e.ma !== 0 && e.do && e.lai === 1 && e.gia && e.hong && e.cu);
console.log(loi.length ? `nua-dem: TRƯỢT ${loi.length}/5` : "nua-dem: ĐẠT 5/5");
process.exit(loi.length ? 1 : 0);
