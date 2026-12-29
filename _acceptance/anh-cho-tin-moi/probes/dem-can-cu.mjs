#!/usr/bin/env node
// dem-can-cu.mjs — AC7: ảnh bị loại vì `lo_nguon`: căn cứ model ghi (cột quote) có tên nguồn trong sổ, tên ứng dụng hay trang web, hay chỉ
// là logo và chữ khác. Xếp nhóm theo từ khoá, mỗi ảnh vào nhóm khớp đầu tiên: là số ước, không phải mắt người.
// Chỉ in số, không in căn cứ. Đọc bản chép DB máy thu trên M5, chỉ đọc.
import { spawnSync } from "node:child_process";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { entriesFromRows } from "../../../pipeline/lib/source-name-entries.mjs";
const doc = (sql) => { const r = spawnSync("docker", ["exec", "-i", "one-invest-db", "psql", "-d", process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@127.0.0.1:5432/oneinvest_may_thu", "-X", "-At"], { input: `SET default_transaction_read_only=on;\n${sql}`, encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status) throw new Error(r.stderr); return r.stdout.split("\n").filter((l) => /^[[{]/.test(l)).map((l) => JSON.parse(l)); };
const so = entriesFromRows(doc("SELECT json_build_object('code',code,'real_name',real_name,'ids',coalesce(source_ids,'{}'),'match_whole',match_whole) FROM source_registry;"));
const dong = doc("SELECT json_build_object('q',quote) FROM media_anh_kiem WHERE ket_qua='lo_nguon';");
const khong = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
const NHOM = [
  ["man_hinh_bai_dang_hay_chat", /(mang xa hoi|mang hoi|giao dien|bai dang|man hinh|\d+ ?(phut|gio|ngay)\b|ket ban|binh luan|thich|chia se|tin nhan|nhom chat|nguoi dang|hoi thoai)/],
  ["web_hay_ung_dung", /(https?:|www\.|\.(com|vn|net)\b|tiktok|youtube|telegram|instagram|viber|whatsapp|\bapp\b|ung dung|trang web|website|trang rao|tin rao)/],
  ["chu_dau_tu_hay_du_an", /(vinhome|vingroup|vincom|\bvin\b|masteri|masterise|sun ?group|novaland|ecopark|gamuda|capitaland|ocean|smart ?city|royal|times city|golden|park|mik|imperia|lumiere|sunshine|chu dau tu|du an|residence|tower|city|garden)/],
  ["san_hay_moi_gioi", /(land\b|realty|real estate|bat dong san|\bbds\b|group|homes?\b|house|agency|propert|moi gioi|dai ly|invest|holdings?)/],
  ["logo_khac", /logo|watermark|bieu tuong/],
];
const dem = { tong: dong.length, ten_nguon_trong_so: 0 };
for (const { q } of dong) {
  if (findSourceNames(q ?? "", so).length) { dem.ten_nguon_trong_so++; continue; }
  const n = NHOM.find(([, re]) => re.test(khong(q ?? "")))?.[0] ?? "khac";
  dem[n] = (dem[n] ?? 0) + 1;
}
console.log(JSON.stringify(dem, null, 1));
