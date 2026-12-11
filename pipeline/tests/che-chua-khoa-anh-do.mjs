// che-chua-khoa-anh-do.mjs — hồ sơ che-nguon-chua-khoa-anh (AC2 bước che chừa khoá ảnh): E8 · AC-8, phép đo trên từ điển tên nguồn
// thật. Đọc từ stdin mảng JSON dòng sổ {code, real_name, ids, match_whole} (lệnh ac2_do của _acceptance/config.yaml dựng từ bản chép
// máy thu trên M5, chỉ đọc); KHÔNG DB, KHÔNG cloud. Chỉ in số đếm — không dòng nào in tên nguồn.
//   … | node pipeline/tests/che-chua-khoa-anh-do.mjs [--n 200000]
// Thoát 0 đạt · 1 không đạt ngưỡng · 2 đầu vào hỏng.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

import { khoaCongKhai, tenTep } from "../lib/anh-cong-khai.mjs";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { entriesFromRows } from "../lib/source-name-entries.mjs";
import { cheDuLieu } from "../sync-cloud.mjs";

const a = process.argv.slice(2);
const iN = a.indexOf("--n");
const N = iN >= 0 ? Number(a[iN + 1]) : 200000;
if (!Number.isInteger(N) || N <= 0) { console.error("đo: --n phải là số nguyên dương"); process.exit(2); }

let entries;
try {
  const rows = JSON.parse(readFileSync(0, "utf8").trim() || "null");
  if (!Array.isArray(rows) || !rows.length) throw new Error("mảng dòng sổ rỗng");
  entries = entriesFromRows(rows);
  if (!entries.length) throw new Error("từ điển rỗng sau khi nạp");
} catch (e) {
  console.error(`đo: không đọc được sổ nguồn từ stdin — ${e.message}`);
  process.exit(2);
}

// (1) Hàm sinh mới: chuỗi trả ra trúng tên nguồn bao nhiêu lần (phải 0).
let trungKhoa = 0, trungTep = 0;
for (let i = 0; i < N; i++) {
  if (findSourceNames(khoaCongKhai(entries), entries).length) trungKhoa++;
  if (findSourceNames(tenTep(entries), entries).length) trungTep++;
}

// (2) Dòng giả sinh kiểu CŨ (không soát) — như dòng đã ghi trước AC2: bước che mới không được sửa ô khoá; bảng chừa rỗng (đối chứng)
// thì sửa; đếm đoạn trùng theo độ dài.
const cu = () => randomBytes(16).toString("base64url");
const COT = ["media_key", "originating_system_name", "resource_record_key", "media_order", "object_key", "image_width", "image_height"];
const dong = [];
const doDai = { 3: 0, 4: 0, 5: 0, 6: 0 };
for (let i = 0; i < N; i++) {
  const o = { media_key: cu(), originating_system_name: "S03", resource_record_key: `tin-${i}`, media_order: 0, object_key: `${cu()}.webp`,
    image_width: 480, image_height: 360 };
  for (const k of ["media_key", "object_key"]) {
    for (const h of findSourceNames(o[k], entries)) doDai[Math.min(6, Math.max(3, h.end - h.start))]++;
  }
  dong.push(JSON.stringify(o));
}
const suaO = (chua) => {
  const data = new Map([["media_public", [...dong]]]);
  cheDuLieu(data, entries, { columns: { media_public: COT }, ...(chua ? { chua } : {}) });
  let n = 0;
  data.get("media_public").forEach((j, i) => {
    const ra = JSON.parse(j), vao = JSON.parse(dong[i]);
    if (ra.media_key !== vao.media_key || ra.object_key !== vao.object_key) n++;
  });
  return n;
};
const cheMoi = suaO(null);
const doiChung = suaO({});

// (3) Chiều đỏ: cấy một tên nguồn vào resource_record_key của một dòng — bước che phải sửa ô ấy.
const cay = entries.find((e) => e.realName.length >= 4 && /\p{L}/u.test(e.realName)) ?? entries[0];
const dongDo = JSON.stringify({ ...JSON.parse(dong[0]), resource_record_key: `tin-${cay.realName}-1` });
const dataDo = new Map([["media_public", [dongDo]]]);
cheDuLieu(dataDo, entries, { columns: { media_public: COT } });
const doDung = JSON.parse(dataDo.get("media_public")[0]).resource_record_key !== JSON.parse(dongDo).resource_record_key ? 1 : 0;

console.log(`số mục từ điển: ${entries.length}`);
console.log(`sinh trúng: khoá ${trungKhoa}, tên tệp ${trungTep} / ${N}`);
console.log(`bước che mới sửa ô khoá: ${cheMoi} / ${N}`);
console.log(`đoạn trùng theo độ dài 3·4·5·≥6: ${doDai[3]}·${doDai[4]}·${doDai[5]}·${doDai[6]}`);
console.log(`đối chứng bảng chừa rỗng sửa ô khoá: ${doiChung}`);
console.log(`chiều đỏ resource_record_key: ${doDung}/1`);

const hong = [];
if (trungKhoa + trungTep > 0) hong.push("hàm sinh trả chuỗi trùng tên nguồn");
if (cheMoi > 0) hong.push("bước che mới sửa ô khoá");
if (doiChung === 0) hong.push("đối chứng bảng chừa rỗng không sửa ô nào — thước mù trên từ điển này");
if (doDai[6] >= doDai[3] + doDai[4] + doDai[5]) hong.push("đoạn trùng ≥6 không nhỏ hơn tổng 3–5");
if (doDung !== 1) hong.push("chiều đỏ resource_record_key không bị che");
for (const h of hong) console.log(`không đạt: ${h}`);
process.exit(hong.length ? 1 : 0);
