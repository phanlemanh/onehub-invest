#!/usr/bin/env node
// kiem.mjs — bộ kiểm MỘT snapshot theo bản máy kiểm (hop-dong.mjs), CHỈ ĐỌC
// (BT3, claudedp-1712-4). Chạy:
//   node collector/contract/kiem.mjs <đường-thư-mục-snapshot>
// In kết quả từng nhóm (manifest · files sha256 · item theo khuôn · meta theo
// kind) với số ĐẠT trên TỔNG và mọi lệch gọi tên cụ thể (snapshotId, thứ tự
// item, tên trường). Exit 0 khi mọi nhóm đạt, 1 khi có lệch.
// Không ghi gì vào snapshot; không đụng DB, launchd, plist.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { HOP_DONG, khopKieu } from "./hop-dong.mjs";

const duong = process.argv[2];
if (!duong || !existsSync(join(duong, "manifest.json"))) {
  console.error("dùng: node kiem.mjs <đường-thư-mục-snapshot> (phải có manifest.json)");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8"));
// 1712-4 mở lại (1): tên nguồn lấy từ TÊN THƯ MỚC snapshot (khuôn
// '<city>__<nguồn>__<mốc>') rồi SO với manifest.source — gán nguon từ
// manifest.source thì phép so là so với chính nó, không bao giờ bắt lệch.
const tenThuMuc = basename(duong);
const phanTachTen = tenThuMuc.split("__");
const nguonTuTen = phanTachTen.length >= 2 ? phanTachTen[1] : null;
const cityTuTen = phanTachTen.length >= 1 ? phanTachTen[0] : null;
const nguon = nguonTuTen;
const khai = HOP_DONG.nguon[nguon];
// 2012-4: city KHAI TRONG BẢNG (khai.city) là chuẩn so — tiền tố tên thư mục
// chỉ giữ làm phép so phụ
const cityKhai = khai ? khai.city : null;
const lech = [];
const dung = (nhom, ghiChu) => console.log(`ĐẠT  [${nhom}] ${ghiChu}`);

// ---- Nhóm 1: manifest theo khuôn ----
if (!khai) {
  lech.push(`manifest: nguồn '${nguon}' không có trong bản máy kiểm (chỉ nguồn đang thu)`);
} else {
  // snapshot 0 item (vd lượt hết việc) KHÔNG có tệp items — hợp lệ về hình dạng;
  // chỉ counts.items > 0 mà không có tệp items mới là lệch
  const soTepItems = (manifest.files ?? []).filter((f) => /^items-\d+\.json\.gz$/.test(f.name)).length;
  const soItemKhai = manifest.counts?.items ?? 0;
  if (soItemKhai > 0 && soTepItems === 0)
    lech.push(`manifest.files: thiếu tệp items (counts.items = ${soItemKhai} nhưng không có tệp items nào)`);
  for (const [truong, kieu] of Object.entries(HOP_DONG.manifest.batBuoc)) {
    const giaTri = manifest[truong];
    if (giaTri === undefined) lech.push(`manifest: thiếu trường bắt buộc '${truong}'`);
    else if (!khopKieu(giaTri, kieu)) lech.push(`manifest: trường '${truong}' sai kiểu (kỳ vọng ${kieu})`);
  }
  if (manifest.source !== nguon)
    lech.push(`manifest: source '${manifest.source}' không khớp tên nguồn từ tên thư mục '${nguonTuTen}'`);
  // city khai có thể là MẢNG (vd S06 thu năm thành phố) — thuộc mảng là khớp
  const khopCityKhai = Array.isArray(cityKhai)
    ? cityKhai.includes(manifest.city)
    : manifest.city === cityKhai;
  if (khai && !khopCityKhai)
    lech.push(`manifest: city '${manifest.city}' không khớp city khai trong bảng máy kiểm ('${Array.isArray(cityKhai) ? cityKhai.join(", ") : cityKhai}')`);
  if (khai && cityTuTen && manifest.city !== cityTuTen)
    lech.push(`manifest: city '${manifest.city}' không khớp tiền tố city của tên thư mục ('${cityTuTen}')`);
  if (!khai.schemaVersions.includes(manifest.schemaVersion))
    lech.push(`manifest: schemaVersion ${manifest.schemaVersion} không nằm trong danh sách hợp lệ [${khai.schemaVersions.join(", ")}] của nguồn`);
  for (const f of manifest.files ?? []) {
    for (const [truong, kieu] of Object.entries(HOP_DONG.manifest.filesMoiDong)) {
      if (f[truong] === undefined) lech.push(`manifest.files '${f.name}': thiếu trường bắt buộc '${truong}'`);
      else if (!khopKieu(f[truong], kieu)) lech.push(`manifest.files '${f.name}': trường '${truong}' sai kiểu (kỳ vọng ${kieu})`);
    }
  }
}

// ---- Nhóm 2: sha256 từng tệp items (Quy tắc tiêu thụ mục 2 — chỉ đọc) ----
let tongItem = 0, itemLoi = 0;
const items = [];
if (khai) {
  for (const f of manifest.files ?? []) {
    const tep = join(duong, f.name);
    if (!existsSync(tep)) { lech.push(`files: tệp '${f.name}' khai trong manifest nhưng không có trên đĩa`); continue; }
    const buf = readFileSync(tep);
    const bam = createHash("sha256").update(buf).digest("hex");
    if (bam !== f.sha256) { lech.push(`files: checksum sai '${f.name}'`); continue; }
    if (/^items-\d+\.json\.gz$/.test(f.name)) {
      const doc = JSON.parse(gunzipSync(buf).toString("utf8"));
      const mang = Array.isArray(doc) ? doc : doc.items;
      items.push(...mang);
    }
  }
  tongItem = items.length;
}

// ---- Nhóm 3: từng item theo khuôn chung ----
let demItemDung = 0;
if (khai) {
  if (tongItem === 0) dung("item", "snapshot 0 item (hợp lệ về hình dạng — vd lượt hết việc)");
  items.forEach((it, soThuTu) => {
    let ok = true;
    for (const [truong, kieu] of Object.entries(HOP_DONG.item.batBuoc)) {
      if (it[truong] === undefined) { lech.push(`item #${soThuTu}: thiếu trường bắt buộc '${truong}'`); ok = false; continue; }
      if (!khopKieu(it[truong], kieu)) { lech.push(`item #${soThuTu} (${it.sourceId ?? "?"}): trường '${truong}' sai kiểu (kỳ vọng ${kieu})`); ok = false; }
    }
    if (it.source !== nguon) { lech.push(`item #${soThuTu}: source '${it.source}' không khớp nguồn snapshot`); ok = false; }
    if (!khai.kinds.includes(it.kind)) { lech.push(`item #${soThuTu} (${it.sourceId ?? "?"}): kind '${it.kind}' không thuộc danh sách kinds của nguồn`); ok = false; }
    if (ok) demItemDung++;
    else itemLoi++;
  });
  if (tongItem > 0)
    console.log(`item khuôn chung: đạt ${demItemDung}/${tongItem} (lỗi ${itemLoi})`);
}

// ---- Nhóm 4: meta bắt buộc theo kind ----
let demMetaDung = 0, demMetaTong = 0;
if (khai) {
  for (const [i, it] of items.entries()) {
    // 1712-4 mở lại (3): hợp đồng HỨA kiểm metaEnum S08 (metaEnum) và
    // payloadBatBuoc S09 (payload phải có {code, data[data]}) — kiểm thật
    const enumKhai = khai.metaEnum?.[it.kind];
    if (enumKhai) {
      for (const [truong, danhSach] of Object.entries(enumKhai)) {
        const giaTri = it.meta?.[truong];
        if (giaTri !== undefined && !danhSach.includes(giaTri))
          lech.push(`item #${i} (${it.sourceId ?? "?"}): meta.${truong}='${giaTri}' không thuộc giá trị hợp lệ [${danhSach.join(", ")}] của kind '${it.kind}'`);
      }
    }
    const payloadKhai = khai.payloadBatBuoc?.chung;
    if (payloadKhai) {
      for (const truong of payloadKhai) {
        const giaTri = it.payload?.[truong];
        if (giaTri === undefined)
          lech.push(`item #${i} (${it.sourceId ?? "?"}): payload thiếu trường bắt buộc '${truong}' theo payloadBatBuoc của nguồn`);
        else if (truong === "data" && !Array.isArray(giaTri))
          lech.push(`item #${i} (${it.sourceId ?? "?"}): payload.${truong} phải là mảng`);
      }
    }
    const bang = khai.metaBatBuoc[it.kind];
    if (!bang) continue; // kind không khai meta bắt buộc riêng — nhóm chung đã kiểm
    demMetaTong++;
    const thieu = bang.filter((t) => it.meta?.[t] === undefined);
    const haiHai = khai.metaMotTrongHai?.[it.kind];
    let du = thieu.length === 0;
    if (!du && Array.isArray(haiHai)) {
      // khuôn cho phép MỘT TRONG HAI bộ trường (vd can-thap-tang 19/11 vs bù 20/11)
      du = haiHai.some((bo) => bo.every((t) => it.meta?.[t] !== undefined));
      if (du) thieu.length = 0;
    }
    if (du) demMetaDung++;
    else lech.push(`item #${i} (${it.sourceId ?? "?"}): meta thiếu trường bắt buộc ${JSON.stringify(thieu)} cho kind '${it.kind}'`);
  }
  if (demMetaTong > 0)
    console.log(`meta theo kind: đạt ${demMetaDung}/${demMetaTong}`);
}

// ---- Kết luận ----
const soLech = lech.length;
for (const l of lech) console.log(`LỆCH ${l}`);
if (soLech === 0) {
  console.log(`KẾT QUẢ: ĐẠT — snapshot ${basename(duong)} (nguồn ${nguon}, schemaVersion ${manifest.schemaVersion}, ${tongItem} item) khớp bản máy kiểm`);
  process.exit(0);
}
console.log(`KẾT QUẢ: HỎNG — ${soLech} lệch`);
process.exit(1);
