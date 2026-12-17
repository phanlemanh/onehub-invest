// cay-loi.mjs [--thuan] — bảng lỗi cấy DA14: sửa một chỗ trong mã thật, chạy bài kiểm, trả mã lại, ghi bài nào đỏ. Không phải eval.
// --thuan: chỉ lỗi bắt được bằng bài không DB (Mac mini được chạy). Không cờ: cả bảng, cần Docker (M5), ca DB trên cụm dùng một lần.
// BẮT = lệnh thoát ≠ 0, có bài đỏ, và có bài xanh (tệp không nạp được thì là KHÔNG ĐO). Cây bẩn thì từ chối.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const THUAN = process.argv.includes("--thuan");
const LIB = "pipeline/lib/muc-gan.mjs", DO = "pipeline/do-hang-ngay.mjs", TSX = "app/src/components/ops/quality/muc-gan.tsx",
  APP = "app/src/lib/do-hang-ngay.ts", S600 = "pipeline/sql/600_data_flow.sql";
const P = "_acceptance/chi-so-muc-gan/probes/";
const unit = ["bash", "-c", "cd pipeline && node --test --test-reporter=spec scripts/muc-gan.test.mjs"];
const db = (ac) => ["bash", `${P}db.sh`, `DA14-AC-${ac}`], app = (ac) => ["bash", `${P}app.sh`, `DA14-AC-${ac}`];
// [mã, tên lỗi, tệp, chữ cũ, chữ mới, lệnh]. `t*`: bài không DB.
const BANG = [
  ["A1t", "bỏ nguồn S05", LIB, 'NGUON = ["S03", "S05", "S06"]', 'NGUON = ["S03", "S06"]', unit],
  ["A1", "bỏ nguồn S05", LIB, 'NGUON = ["S03", "S05", "S06"]', 'NGUON = ["S03", "S06"]', db("1")],
  ["A2t", "không cảnh báo căn và trục", LIB, "for (let k = 0; k < SO_MUC_GAN; k++) {\n      const giam", "for (let k = 2; k < SO_MUC_GAN; k++) {\n      const giam", unit],
  ["A3", "so_ngay_ls luôn 0", LIB, "so_ngay_ls: lich.filter((d) => d.ngay >= luiNgay(ngay, NGUONG.cua_so)).length", "so_ngay_ls: 0", db("2")],
  ["A3b", "so_ngay_ls đếm cả D−8", LIB, "so_ngay_ls: lich.filter((d) => d.ngay >= luiNgay(ngay, NGUONG.cua_so)).length", "so_ngay_ls: lich.length", db("2")],
  ["A4", "báo chưa đủ ngày tới 7 ngày", TSX, "(data.so_ngay_ls ?? 0) < nguong.ngay_toi_thieu", "(data.so_ngay_ls ?? 0) < nguong.cua_so", app("6")],
  ["A4b", "báo chưa đủ ngày ở đúng 3 ngày", TSX, "(data.so_ngay_ls ?? 0) < nguong.ngay_toi_thieu", "(data.so_ngay_ls ?? 0) <= nguong.ngay_toi_thieu", app("6")],
  ["A5", "cảnh báo lẫn nguồn", TSX, "c.nguon === nguon && (loai", "(loai", app("6")],
  ["A6", "cảnh báo lẫn loại nhà", TSX, "c.nguon === nguon && (loai === TAT || c.loai === loai)", "c.nguon === nguon", app("6")],
  ["A7", "chỉ hiện một dòng cảnh báo", TSX, "canhBao.slice(0, 8).map", "canhBao.slice(0, 1).map", app("6")],
  ["A8", "nút «Tất cả loại» không làm gì", TSX, 'onClick={() => chon("muc-gan-loai", TAT, TAT)}', "onClick={() => {}}", app("6")],
  ["A9t", "dòng gộp vùng bỏ chua-ro", LIB, "for (const [m, k] of ks) cong(", 'for (const [m, k] of ks) if (!(m === gop && k.vung === "chua-ro")) cong(', unit],
  ["A9bt", "dòng gộp loại bỏ unknown", LIB, "for (const [m, k] of ks) cong(", 'for (const [m, k] of ks) if (!(m === gop && k.loai === "unknown")) cong(', unit],
  ["A10t", "trung bình gộp theo số tin", LIB, "cu.reduce((s, x) => s + congDon(x, { dotBien })[k], 0) / cu.length",
    "cu.reduce((s, x) => s + congDon(x, { dotBien })[k] * x.tong, 0) / cu.reduce((s, x) => s + x.tong, 0)", unit],
  ["B1", "tin hai dự án vẫn tính dự án", LIB, " FROM offer_project WHERE status = 'mot_du_an'", " FROM offer_project", db("1")],
  ["B2", "dự án xét trước toà", LIB, "WHEN b.m = 3 THEN 'toa'", "WHEN p.offer_id IS NOT NULL THEN 'du_an' WHEN b.m = 3 THEN 'toa'", db("1")],
  ["B3", "loại rỗng thành căn hộ", LIB, "''), 'unknown')", "''), 'apartment')", db("1")],
  ["B4", "ngày đo theo UTC", DO, 'a[a.indexOf("--ngay") + 1] : ngayVn(Date.now())', 'a[a.indexOf("--ngay") + 1] : new Date(Date.now()).toISOString().slice(0, 10)', db("2")],
  ["B5", "bỏ bo_qua khỏi detail", LIB, "canh_bao, bo_qua, so_ngay_ls", "canh_bao, so_ngay_ls", db("2")],
  ["B6t", "xoá mọi dòng do1-*", DO, "check_name IN ('do1-chuyen-bac', 'do1-giu-nhap', 'do1-bo-sot', 'do1-tin-hieu', 'do1-muc-gan')", "check_name LIKE 'do1-%'", unit],
  ["B7t", "ô mang thêm tên", LIB, "loai: k.loai, tong: 0,", "loai: k.loai, ten: k.vung, tong: 0,", unit],
  ["B8", "đổi nhãn Căn với Trục", APP, 'can: "Căn", truc: "Trục"', 'can: "Trục", truc: "Căn"', app("6")],
  ["B9", "nguồn mặc định S05", APP, '(v as string) : "S03")', '(v as string) : "S05")', app("6")],
  ["B10", "khu quốc gia tính là phường", S600, "a.region_type = 'submarket'/*CO_PHUONG>>>*/", "a.region_type <> 'market'/*CO_PHUONG>>>*/", db("7")],
  ["B11", "thiếu giá vẫn đủ trường lõi", S600, "AND o.price_vnd > 0 AND o.area_m2 > 0", "AND o.area_m2 > 0", db("7")],
].filter(([ma]) => !THUAN || ma.endsWith("t"));

const g = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8" }).trim();
if (g("status", "--porcelain", "--untracked-files=no")) { console.error("cay-loi: cây bẩn, từ chối chạy"); process.exit(2); }
console.log(`# Lỗi cấy DA14 @${g("rev-parse", "HEAD")} — ${new Date().toISOString()}${THUAN ? " — chỉ bài không DB" : ""}\n`);
console.log("| Mã | Lỗi cấy | Kết | Xanh/đỏ | Bài đỏ |\n|---|---|---|---|---|");
let hong = 0, dangSua = null;
const traLai = () => { if (dangSua) writeFileSync(dangSua[0], dangSua[1]); dangSua = null; };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { traLai(); process.exit(130); });
const chay = (lenh) => {
  const r = spawnSync(lenh[0], lenh.slice(1), { cwd: GOC, encoding: "utf8", maxBuffer: 64e6 });
  const ra = `${r.stdout}${r.stderr}`;
  const so = (x) => Number(ra.match(new RegExp(`ℹ ${x} (\\d+)`))?.[1] ?? -1);
  const bai = [...new Set([...ra.matchAll(/^✖ (DA14-.+?) \([\d.]+ms\)/gm)].map((m) => m[1]))];
  return { ma: r.status, xanh: so("pass"), do: so("fail"), bai, ra };
};
// Đối chứng: không cấy gì thì mọi lệnh trong bảng phải xanh.
for (const l of [...new Set(BANG.map((b) => b[5].join(" ")))]) {
  const r = chay(BANG.find((b) => b[5].join(" ") === l)[5]);
  const ok = r.ma === 0 && r.xanh > 0 && r.do === 0;
  if (!ok) hong++;
  console.log(`| — | không cấy: ${l.replace(P, "").replace(/^bash -c /, "")} | ${ok ? "XANH" : "HỎNG NỀN"} | ${r.xanh}/${r.do} | ${r.bai.join("; ") || "—"} |`);
}
for (const [ma, ten, tep, cu, moi, lenh] of BANG) {
  const d = join(GOC, tep), goc = readFileSync(d, "utf8");
  if (goc.split(cu).length !== 2) { hong++; console.log(`| ${ma} | ${ten} | KHÔNG CẤY ĐƯỢC (khớp ${goc.split(cu).length - 1} chỗ) | — | — |`); continue; }
  let r;
  try { dangSua = [d, goc]; writeFileSync(d, goc.replace(cu, () => moi)); r = chay(lenh); } finally { traLai(); }
  const ket = r.xanh <= 0 || r.do < 0 ? "KHÔNG ĐO" : r.ma !== 0 && r.bai.length ? "BẮT" : "LỌT";
  if (ket !== "BẮT") hong++;
  console.log(`| ${ma} | ${ten} | ${ket} | ${r.xanh}/${r.do} | ${r.bai.map((b) => b.slice(0, 110)).join("; ") || r.ra.slice(-160).replace(/[\n|]/g, " ")} |`);
}
console.log(`\nKẾT: ${BANG.length} lỗi cấy · ${hong} dòng không đạt`);
process.exit(hong ? 1 : 0);
