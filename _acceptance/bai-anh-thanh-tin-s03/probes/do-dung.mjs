// do-dung.mjs — GT9 E11 (AC-11): đọc bảng đối chiếu 100 tin đọc từ ảnh với ảnh gốc, tính cận trên Wilson 95% của tỉ lệ tin sai.
// Bảng `_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv` chép từ `.acceptance-runs/bai-anh-thanh-tin-s03/mau-100.csv` do
// do-may-thu.mjs sinh trên bản chép máy thu (hạt gt9-1911), rồi điền bốn cột chấm: kind_ok, price_ok, bedrooms_ok, area_ok ∈
// {dung, sai, khong-co} — «khong-co» khi tin và ảnh cùng không mang trường đó. Một tin sai khi có một trường «sai».
// Đỏ (thoát 1) khi: không đúng 100 dòng · stt không chạy 1..100 · cột bam không bằng sha256(hạt:mã tin) hay không tăng dần ·
// một ô chấm trống hoặc giá trị lạ · cận trên > 10% · còn dòng chưa người chấm (ghi_chu khác «manh-cham», vd «nhap-may» là nháp
// model so model — S4 vòng 4 finding AC-11: nháp không phải đáp án so với ảnh gốc). Mỗi lượt chạy kèm đối chứng: đổi 11 dòng đúng
// thành sai phải ra đỏ.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const TEP = process.argv[2] ?? resolve(ROOT, "_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv");
const HAT = "gt9-1911";
const TRAN = 0.10;
const COT_CHAM = ["kind_ok", "price_ok", "bedrooms_ok", "area_ok"];
const HOP_LE = new Set(["dung", "sai", "khong-co"]);
/** Chỉ dòng người đã chấm so ảnh gốc mới là đáp án; mọi nhãn khác (nhap-may, trống) là chưa chấm. */
const NGUOI_CHAM = "manh-cham";

/** Cận trên Wilson 95% (z = 1,96) của k thành công trên n lần. */
export function wilsonTren(k, n, z = 1.96) {
  if (n === 0) return 1;
  const p = k / n, z2 = z * z;
  return (p + z2 / (2 * n) + z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
}

/** Kiểm bảng; trả { loi: string[], sai, n, tren }. */
export function cham(dong) {
  const loi = [];
  if (dong.length !== 100) loi.push(`bảng có ${dong.length} dòng, cần đúng 100`);
  let truoc = "";
  dong.forEach((r, i) => {
    if (Number(r.stt) !== i + 1) loi.push(`dòng ${i + 1}: stt = ${r.stt}`);
    const b = createHash("sha256").update(`${HAT}:${r.offer_id}`).digest("hex");
    if (r.bam !== b) loi.push(`dòng ${i + 1}: bam không bằng sha256(${HAT}:${r.offer_id})`);
    if (r.bam <= truoc) loi.push(`dòng ${i + 1}: bam không tăng dần — mẫu không theo thứ tự hạt`);
    truoc = r.bam;
    for (const k of COT_CHAM) if (!HOP_LE.has(r[k])) loi.push(`dòng ${i + 1}: ${k} = «${r[k] ?? ""}» (cần dung · sai · khong-co)`);
  });
  const chuaCham = dong.filter((r) => r.ghi_chu !== NGUOI_CHAM);
  if (chuaCham.length) {
    const theoNhan = {};
    for (const r of chuaCham) theoNhan[r.ghi_chu || "(trống)"] = (theoNhan[r.ghi_chu || "(trống)"] ?? 0) + 1;
    loi.push(`${chuaCham.length}/${dong.length} dòng chưa người chấm so ảnh gốc (${Object.entries(theoNhan).map(([k, v]) => `${k} ${v}`).join(", ")}) — `
      + `stt ${chuaCham.slice(0, 12).map((r) => r.stt).join(", ")}${chuaCham.length > 12 ? ", …" : ""}`);
  }
  const sai = dong.filter((r) => COT_CHAM.some((k) => r[k] === "sai")).length;
  const tren = wilsonTren(sai, dong.length);
  return { loi, sai, n: dong.length, tren, nguoi: dong.length - chuaCham.length };
}

function docCsv(tep) {
  const [dau, ...dong] = readFileSync(tep, "utf8").trim().split("\n");
  const cot = dau.split(",");
  return dong.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cot[i], v.trim()])));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!existsSync(TEP)) {
    console.error(`do-dung: ĐỎ — chưa có bảng đối chiếu ${TEP} (sinh mẫu bằng probes/do-may-thu.sh trên máy thu rồi chấm)`);
    process.exit(1);
  }
  const dong = docCsv(TEP);
  const kq = cham(dong);
  // Đối chứng: 11 dòng đang không sai thành sai → cận trên phải vượt trần, và bộ chấm phải báo đỏ.
  const dongDc = dong.map((r) => ({ ...r }));
  let doi = 0;
  for (const r of dongDc) { if (doi >= 11) break; if (!COT_CHAM.some((k) => r[k] === "sai")) { r.kind_ok = "sai"; doi++; } }
  const dc = cham(dongDc);
  const pct = (x) => `${(x * 100).toFixed(1)}%`;
  console.log(`do-dung: người chấm ${kq.nguoi}/${kq.n} dòng`);
  console.log(`do-dung: ${kq.sai}/${kq.n} tin sai · cận trên Wilson 95% ${pct(kq.tren)} (trần ${pct(TRAN)})`);
  console.log(`do-dung: đối chứng đổi ${doi} dòng thành sai → ${dc.sai}/${dc.n} · cận trên ${pct(dc.tren)}`);
  if (dc.loi.length === 0 && dc.tren <= TRAN) {
    console.error("do-dung: ĐỎ — đối chứng 11 dòng sai vẫn dưới trần: thước không phân biệt");
    process.exit(1);
  }
  if (kq.loi.length) { console.error(`do-dung: ĐỎ — bảng hỏng:\n  ${kq.loi.slice(0, 20).join("\n  ")}`); process.exit(1); }
  if (kq.tren > TRAN) { console.error(`do-dung: ĐỎ — cận trên ${pct(kq.tren)} > ${pct(TRAN)}`); process.exit(1); }
  console.log("do-dung: XANH");
}
