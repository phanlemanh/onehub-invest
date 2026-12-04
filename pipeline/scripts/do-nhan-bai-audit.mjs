#!/usr/bin/env node
// GT8 (ro-quang-cao-ngoai-so-tin) — thước nhãn bài S03 trên tập audit 10/11 (AC-2).
//
//   --ghim   băm sha256 + số dòng của các tệp đầu vào → _acceptance/ro-quang-cao-ngoai-so-tin/evidence/audit-bam.json
//            (chạy TRƯỚC khi viết luật; kho chỉ giữ băm, không chữ bài).
//   --kiem   (Task 3) kiểm băm rồi đo nhanBaiS03 trên 198 bản đồng thuận + tập quảng cáo.
//
// Tệp đầu vào chứa chữ bài, chỉ ở research-local/ của máy thu (tầng A không vào kho). Gốc research-local mặc định là
// research-local/ của checkout chính (suy từ git common dir); đổi bằng --goc <thư mục research-local>.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(HERE, "..", "..");
export const TEP_BAM = path.join(KHO, "_acceptance", "ro-quang-cao-ngoai-so-tin", "evidence", "audit-bam.json");
export const TEP_VAO = [
  "s03-gom-tin-audit-20261109/mau-gom.json",
  "s03-gom-tin-audit-20261109/gom-opus.json",
  "s03-gom-tin-audit-20261109/gom-sonnet.json",
  "s03-gom-tin-audit-20261109/gom-haiku.json",
  "gt8-tap-quang-cao/tap.json",
];

export function gocMacDinh() {
  const common = execFileSync("git", ["-C", KHO, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  return path.join(path.dirname(common), "research-local");
}

export function bamTep(p) {
  const buf = fs.readFileSync(p);
  return { sha256: crypto.createHash("sha256").update(buf).digest("hex"), dong: buf.toString("utf8").split("\n").length };
}

/** Băm mọi tệp đầu vào. Tệp vắng → ném lỗi gọi tên tệp. */
export function bamDauVao(goc) {
  const ra = {};
  for (const t of TEP_VAO) {
    const p = path.join(goc, t);
    if (!fs.existsSync(p)) throw Object.assign(new Error(`VANG TEP ${t}`), { maThoat: 2 });
    ra[t] = bamTep(p);
  }
  return ra;
}

/** So băm hiện tại với tệp ghim. Lệch hay vắng → ném lỗi (maThoat 2) gọi tên tệp. */
export function kiemBam(goc, tepBam = TEP_BAM) {
  if (!fs.existsSync(tepBam)) throw Object.assign(new Error(`VANG TEP ${path.relative(KHO, tepBam)}`), { maThoat: 2 });
  const ghim = JSON.parse(fs.readFileSync(tepBam, "utf8")).tep;
  const nay = bamDauVao(goc);
  for (const t of TEP_VAO) {
    if (!ghim[t]) throw Object.assign(new Error(`CHUA GHIM ${t}`), { maThoat: 2 });
    if (ghim[t].sha256 !== nay[t].sha256) throw Object.assign(new Error(`BAM LECH ${t}`), { maThoat: 2 });
  }
  return nay;
}

export const NGUONG_KHOP = 0.95;
export const TRAN_MOT_CAN_SAI = 0.03;
const LOP = (n) => (n === "ro" || n === "quang-cao" ? "khong-thanh-tin" : n === "tim" ? "tim" : "mot_can");

/**
 * Đo hàm nhãn trên 198 bản đồng thuận (ba model cùng nhãn) và tập quảng cáo. Chỉ trả số đếm, không chữ bài.
 * @param {string} goc research-local
 * @param {(chu: string) => string|null} ham hàm nhãn trên chữ đọc
 * @param {(t: string) => string} chuDoc
 */
export function doNhan(goc, ham, chuDoc) {
  const doc = (t) => JSON.parse(fs.readFileSync(path.join(goc, t), "utf8"));
  const mau = doc(TEP_VAO[0]);
  const ba = [1, 2, 3].map((i) => doc(TEP_VAO[i]).loai);
  const nham = {};
  let tong = 0, khop = 0, motCan = 0, motCanSai = 0;
  for (const it of mau) {
    const ls = ba.map((g) => g[it.id]?.loai);
    if (!ls[0] || !ls.every((l) => l === ls[0])) continue;
    const vang = ls[0] === "ro" ? "khong-thanh-tin" : ls[0];
    const ra = LOP(ham(chuDoc(it.chu ?? "")));
    tong++;
    if (ra === vang) khop++;
    if (vang === "mot_can") { motCan++; if (ra !== "mot_can") motCanSai++; }
    nham[`${vang}→${ra}`] = (nham[`${vang}→${ra}`] ?? 0) + 1;
  }
  const qc = doc(TEP_VAO[4]).tap;
  let qcKhop = 0;
  const qcNham = {};
  for (const it of qc) {
    const vang = LOP(it.nhan === "mot_can" ? null : it.nhan), ra = LOP(ham(chuDoc(it.chu ?? "")));
    if (ra === vang) qcKhop++;
    qcNham[`${vang}→${ra}`] = (qcNham[`${vang}→${ra}`] ?? 0) + 1;
  }
  const tiLe = tong ? khop / tong : 0, tiLeMotCanSai = motCan ? motCanSai / motCan : 1;
  return {
    dong_thuan: { tong, khop, ti_le: tiLe, mot_can: motCan, mot_can_sai: motCanSai, ti_le_mot_can_sai: tiLeMotCanSai, nham },
    quang_cao: { tong: qc.length, khop: qcKhop, ti_le: qc.length ? qcKhop / qc.length : 0, nham: qcNham },
    dat: tiLe >= NGUONG_KHOP && tiLeMotCanSai <= TRAN_MOT_CAN_SAI,
  };
}

const laChinh = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laChinh) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const goc = arg("--goc") ?? gocMacDinh();
  try {
    if (process.argv.includes("--ghim")) {
      const tep = bamDauVao(goc);
      fs.mkdirSync(path.dirname(TEP_BAM), { recursive: true });
      fs.writeFileSync(TEP_BAM, JSON.stringify({ ghim_luc: new Date().toISOString(), ghi_chu: "Băm tập audit 10/11 và tập quảng cáo (Hỏi-1, d-11), ghim trước khi viết luật nhanBaiS03; chữ bài chỉ ở research-local của máy thu.", tep }, null, 2) + "\n");
      for (const [t, v] of Object.entries(tep)) console.log(`ghim ${t} ${v.sha256.slice(0, 12)} · ${v.dong} dòng`);
    } else if (process.argv.includes("--kiem")) {
      kiemBam(goc);
      const { nhanBaiS03, chuDocS03 } = await import("../transform-zalo.mjs");
      const kq = doNhan(goc, nhanBaiS03, chuDocS03);
      const d = kq.dong_thuan, q = kq.quang_cao;
      console.log(`đồng thuận: khớp ${d.khop}/${d.tong} = ${(d.ti_le * 100).toFixed(1)}% (ngưỡng ≥ ${NGUONG_KHOP * 100}%) · mot_can gắn nhãn khác ${d.mot_can_sai}/${d.mot_can} = ${(d.ti_le_mot_can_sai * 100).toFixed(2)}% (trần ≤ ${TRAN_MOT_CAN_SAI * 100}%)`);
      console.log(`bảng nhầm (đồng thuận): ${JSON.stringify(d.nham)}`);
      console.log(`tập quảng cáo (báo riêng, không gộp ngưỡng): khớp ${q.khop}/${q.tong} = ${(q.ti_le * 100).toFixed(1)}% · ${JSON.stringify(q.nham)}`);
      if (!kq.dat) { console.error(`DUOI NGUONG: ${d.ti_le < NGUONG_KHOP ? `khớp < ${NGUONG_KHOP * 100}%` : `mot_can sai > ${TRAN_MOT_CAN_SAI * 100}%`}`); process.exit(1); }
    } else {
      console.error("dùng: do-nhan-bai-audit.mjs --ghim | --kiem [--goc <research-local>]");
      process.exit(3);
    }
  } catch (e) {
    console.error(`do-nhan-bai-audit: ${e.message}`);
    process.exit(e.maThoat ?? 1);
  }
}
