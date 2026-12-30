#!/usr/bin/env node
// label-xuat-xu-rut-so.mjs — NB2 xuat-xu-nhan-lop-cho: đọc bốn sổ gắn nhãn (research-local/, có chữ bài) và rút ra một tệp CSV bảy cột
// không có chữ bài: ai lưu từng thẻ, nguồn nháp, model, lô, giờ duyệt. Chỉ đọc tệp, không mở DB. In băm và số đếm, không in chữ của sổ.
//   node pipeline/label-xuat-xu-rut-so.mjs --so <thư mục bốn sổ> --ra <tệp.csv>
// Thẻ mà sổ không ghi kết quả thì không vào tệp: nhãn của nó giữ «không rõ», không đoán. Thoát 0 xong · 1 sổ sai băm hay sai khuôn · 2 gọi sai.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const COT = Object.freeze(["lat", "item_id", "saved_by", "draft_source", "model", "ledger_batch", "reviewed_at"]);

/** Băm của bốn sổ thật ngày 26/12. Sổ đổi một chữ thì lệnh dừng. */
export const BAM_SO = Object.freeze({
  "hai-khu-ghep-b": "e9cfeccde281faa3c4985265eb48e3a0d759f3b6e65ee40ce086b00e2c983593",
  "hai-khu-ghep-c": "deaa76e7838557dfeb95c36234d54506af6044793c2b22578db45c0f39a1b87d",
  "hai-khu-truc": "e417d344748fc6f725afb1e7b22fd459df23e8b5940b83a5bf8accafd5459dc6",
  "s03-cuon-chieu": "b5e17c97b5323d57cb3b29891b131852f18240db47cca9291dfac7f1ee594d2d",
});
// Cột nói kết quả lưu. Ở sổ hai-khu-truc mọi thẻ đều do trợ lý lưu theo lô, nên chỉ cần số lô.
const COT_KET_QUA = { "hai-khu-ghep-b": "manh_sua", "hai-khu-ghep-c": "ket_qua_Manh", "hai-khu-truc": "lo", "s03-cuon-chieu": "ket_qua_Manh" };

/** CSV tối thiểu: ô trong nháy kép được chứa phẩy, xuống dòng và nháy đôi. */
export function docCsv(chu) {
  const dong = [];
  let hang = [], o = "", trong = false;
  for (let i = 0; i < chu.length; i++) {
    const c = chu[i];
    if (trong) {
      if (c !== '"') o += c;
      else if (chu[i + 1] === '"') { o += '"'; i++; } else trong = false;
    } else if (c === '"' && o === "") trong = true;
    else if (c === ",") { hang.push(o); o = ""; }
    else if (c === "\n") { hang.push(o.replace(/\r$/, "")); dong.push(hang); hang = []; o = ""; }
    else o += c;
  }
  if (o !== "" || hang.length) { hang.push(o); dong.push(hang); }
  return dong;
}

/** Sổ → các thẻ, mỗi thẻ gom mọi ô kết quả của nó. Dòng không có mã thẻ là số thì là chú thích, bỏ. */
function theCuaSo(ten, chu) {
  const dong = docCsv(chu.replace(/^\uFEFF/, ""));
  const dau = dong.findIndex((r) => r.includes("item_id"));
  const cotMa = dong[dau]?.indexOf("item_id"), cotKq = dong[dau]?.indexOf(COT_KET_QUA[ten]);
  if (dau < 0 || cotKq < 0) throw new Error(`label-xuat-xu-rut-so: sổ ${ten} thiếu cột item_id hay ${COT_KET_QUA[ten]}`);
  const the = new Map();
  for (const r of dong.slice(dau + 1)) {
    const ma = (r[cotMa] ?? "").trim();
    if (!/^\d+$/.test(ma)) continue;
    the.set(ma, [...(the.get(ma) ?? []), (r[cotKq] ?? "").normalize("NFC").trim()]);
  }
  return the;
}

function xepThe(ten, o) {
  const chu = o.filter(Boolean).join("\n");
  if (ten === "hai-khu-truc") return { saved_by: "machine", ledger_batch: chu };
  if (!chu) return null;
  const may = ten === "hai-khu-ghep-b" ? /^(lưu bởi trợ lý|trợ lý bấm lưu)/i.test(chu) : /duyệt lô|trợ lý lưu/i.test(chu);
  const ds = [...new Set(chu.match(/claude-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [])];
  const model = ds.length === 1 ? ds[0] : "";
  if (!may) return { saved_by: "human", draft_source: "labeling-assistant", model };
  const gio = ten === "hai-khu-ghep-b" ? chu.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z/)?.[0] : null;
  return { saved_by: "machine", model, ledger_batch: chu.match(/duyệt lô (c?\d+)/i)?.[1] ?? "", reviewed_at: gio ?? "" };
}

/** @returns {Record<string, string>[]} mỗi thẻ một dòng đủ bảy cột, xếp theo lát rồi mã thẻ */
export function rutSo({ thuMuc, bam = BAM_SO }) {
  const ra = [];
  for (const lat of Object.keys(COT_KET_QUA)) {
    const chu = readFileSync(path.join(thuMuc, `gan-nhan-nhap-${lat}.csv`));
    if (createHash("sha256").update(chu).digest("hex") !== bam[lat]) throw new Error(`label-xuat-xu-rut-so: sổ ${lat} sai băm — sổ đã đổi so với bản đã đếm`);
    for (const [item_id, o] of theCuaSo(lat, chu.toString("utf8"))) {
      const x = xepThe(lat, o);
      if (x) ra.push(Object.fromEntries(COT.map((c) => [c, { lat, item_id, ...x }[c] ?? ""])));
    }
  }
  return ra.sort((a, b) => a.lat.localeCompare(b.lat) || a.item_id - b.item_id);
}

export const veCsv = (dong) => [COT, ...dong.map((d) => COT.map((c) => d[c]))].map((r) => r.join(",")).join("\n") + "\n";

function main() {
  const a = process.argv.slice(2);
  const lay = (co) => (a.includes(co) ? a[a.indexOf(co) + 1] : null);
  const thuMuc = lay("--so"), tep = lay("--ra");
  if (!thuMuc || !tep || a.length !== 4) {
    console.error("dùng: node pipeline/label-xuat-xu-rut-so.mjs --so <thư mục bốn sổ> --ra <tệp.csv>");
    return 2;
  }
  const dong = rutSo({ thuMuc });
  const chu = veCsv(dong);
  writeFileSync(tep, chu);
  const may = dong.filter((d) => d.saved_by === "machine");
  console.log(`rút sổ: ${dong.length} thẻ · máy lưu ${may.length} (có giờ duyệt ${may.filter((d) => d.reviewed_at).length}) · người lưu ${dong.length - may.length}`);
  console.log(`sha256 ${createHash("sha256").update(chu).digest("hex")}`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(); } catch (e) { console.error(e.message ?? e); process.exitCode = 1; }
}
