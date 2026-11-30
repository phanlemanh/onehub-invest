// ap.mjs — ON19 E9 (AC-9): cột, bảng mới của 142 không lên cloud, và hồ sơ áp máy thu đủ năm thứ.
// Đọc NGUYÊN VĂN CLOUD_ALLOW bằng import (không regex chữ) và nội dung push-ops-facts.mjs; kiểm ap-may-thu.md theo năm mục viết
// trước. Mỗi lượt tự chạy hai đối chứng trên bản sao trong thư mục tạm: bỏ mục «Cách lùi», xoá thân «Số chạy thử» — cả hai phải đỏ
// đúng câu. In «ON19-AP OK» khi bản thật đạt và hai đối chứng đỏ.
// Dùng: node _acceptance/so-nhom-tieu-de-mo-ta/probes/ap.mjs [đường hồ sơ]   (có đối số: chỉ kiểm tệp đó, không chạy đối chứng)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "../../..");
const HO_SO = resolve(ROOT, "_acceptance/so-nhom-tieu-de-mo-ta/ap-may-thu.md");
const MUC = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
const CAM = ["collection_unit_meta_history", "collection_units"];

/** Tách hồ sơ theo tiêu đề `## `: tên mục → thân. */
export function tachMuc(md) {
  const out = new Map();
  let ten = null, than = [];
  for (const dong of md.split("\n")) {
    const m = /^##\s+(.+?)\s*$/.exec(dong);
    if (m) { if (ten) out.set(ten, than.join("\n")); ten = m[1]; than = []; } else if (ten) than.push(dong);
  }
  if (ten) out.set(ten, than.join("\n"));
  return out;
}

/** Khối lệnh ``` … ``` không rỗng trong một thân mục. */
export function khoiLenh(than) {
  return [...than.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1].trim()).filter(Boolean);
}

/** Kiểm hồ sơ áp; trả danh sách lỗi (rỗng = đạt). */
export function kiemHoSo(md) {
  const loi = [];
  const muc = tachMuc(md);
  for (const t of MUC) {
    if (!muc.has(t)) { loi.push(`thiếu mục: ${t}`); continue; }
    if (!muc.get(t).trim()) loi.push(`mục rỗng: ${t}`);
  }
  if (loi.length) return loi;
  const ap = khoiLenh(muc.get("Lệnh áp")).join("\n");
  const tep = [...new Set(ap.match(/\d{3}_[a-z0-9_]+\.sql/g) ?? [])];
  if (tep.length !== 1 || !tep[0].startsWith("142_")) loi.push(`Lệnh áp: cần đúng một tệp migration 142_*, thấy ${tep.join(", ") || "không có"}`);
  const so = muc.get("Số chạy thử");
  if (!khoiLenh(so).length || !/\|\s*\d+\s*\|/.test(so)) loi.push("Số chạy thử: cần một khối lệnh và ít nhất một con số đếm");
  for (const t of ["Cách lùi", "Lệnh kiểm sau"]) if (!khoiLenh(muc.get(t)).length) loi.push(`${t}: cần ít nhất một khối lệnh không rỗng`);
  if (!khoiLenh(muc.get("Sao lưu trước")).some((k) => /\bpg_dump\b/.test(k))) loi.push("Sao lưu trước: cần lệnh pg_dump");
  return loi;
}

/** Cột, bảng 142 không có trong đường lên cloud. */
async function kiemCloud() {
  const loi = [];
  const { CLOUD_ALLOW } = await import(pathToFileURL(resolve(ROOT, "pipeline/sync-cloud.mjs")).href);
  if (!CLOUD_ALLOW || typeof CLOUD_ALLOW !== "object") return ["sync-cloud.mjs không export CLOUD_ALLOW"];
  for (const [bang, cot] of Object.entries(CLOUD_ALLOW)) {
    for (const x of [bang, ...(Array.isArray(cot) ? cot : [])].map(String)) {
      if (CAM.some((c) => x.includes(c))) loi.push(`CLOUD_ALLOW có «${x}»`);
    }
  }
  const push = readFileSync(resolve(ROOT, "pipeline/push-ops-facts.mjs"), "utf8");
  for (const c of CAM) if (push.includes(c)) loi.push(`push-ops-facts.mjs nhắc «${c}»`);
  return loi;
}

const doiSo = process.argv[2];
if (doiSo) {
  const loi = kiemHoSo(readFileSync(resolve(doiSo), "utf8"));
  for (const l of loi) console.error(l);
  process.exit(loi.length ? 1 : 0);
}

const that = readFileSync(HO_SO, "utf8");
const loi = [...(await kiemCloud()), ...kiemHoSo(that)];

// Đối chứng: hai bản phá trên cùng hồ sơ thật phải đỏ đúng câu ghim.
const boLui = that.replace(/^## Cách lùi\n[\s\S]*?(?=^## )/m, "");
const rongSo = that.replace(/^(## Số chạy thử\n)[\s\S]*?(?=^## )/m, "$1\n");
for (const [ten, md, cau] of [["bỏ Cách lùi", boLui, "thiếu mục: Cách lùi"], ["xoá thân Số chạy thử", rongSo, "mục rỗng: Số chạy thử"]]) {
  if (md === that) { loi.push(`đối chứng «${ten}» không phá được bản sao — hồ sơ đổi khuôn`); continue; }
  const l = kiemHoSo(md);
  if (!l.includes(cau)) loi.push(`đối chứng «${ten}» không đỏ «${cau}» (ra: ${l.join("; ") || "xanh"})`);
}

if (loi.length) { for (const l of loi) console.error(`ON19-AP: ${l}`); process.exit(1); }
console.log("ON19-AP OK");
