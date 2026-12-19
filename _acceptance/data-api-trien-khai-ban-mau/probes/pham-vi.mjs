#!/usr/bin/env node
// PB38 E10 (AC-9): tệp nhánh đổi chỉ nằm trong danh sách cho phép; không chạm src, api, vercel.json, schema.sql, seed.sql,
// README.md của data-api. Nền diff: điểm cắt với nhánh PB36 khi nhánh ấy còn trên origin và chưa vào main (tệp của PB36 không
// tính cho PB38), ngược lại điểm cắt với origin/main. Chạy trên diff thật (đòi không lỗi) rồi trên diff cấy thêm
// data-api/seed.sql (đòi đúng thông điệp ghim). Thoát 0 chỉ khi cả hai đúng.
import { execFileSync } from "node:child_process";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const coRef = (r) => {
  try {
    git("rev-parse", "--verify", "--quiet", r);
    return true;
  } catch {
    return false;
  }
};
const laToTien = (a, b) => {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", a, b], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

const PB36 = "origin/feat/pb36-doi-ten-vnre-data-api";
const nen = coRef(PB36) && !laToTien(PB36, "origin/main") ? git("merge-base", "HEAD", PB36) : git("merge-base", "HEAD", "origin/main");

const CHO_PHEP = [
  /^data-api\/scripts\/(dung-db-ban-mau\.mjs|kiem-db-ban-mau\.mjs|ban-mau-ky-vong\.json|kiem-ban-mau\.sh)$/,
  /^data-api\/test\/ban-mau[^/]*$/,
  /^docs\/ops\/ban-mau-data-api\.md$/,
  /^_acceptance\/data-api-trien-khai-ban-mau\//,
  /^_acceptance\/config\.yaml$/,
  /^docs\/superpowers\/specs\/2026-12-14-data-api-trien-khai-ban-mau-design\.md$/,
  /^docs\/superpowers\/plans\/2026-12-14-data-api-trien-khai-ban-mau\.md$/,
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];
const CAM = /^data-api\/(src\/|api\/|vercel\.json$|db\/schema\.sql$|seed\.sql$|README\.md$)/;

export function kiemPhamVi(tep) {
  return tep.filter((t) => CAM.test(t) || !CHO_PHEP.some((m) => m.test(t))).map((t) => `PB38 ngoài phạm vi: ${t}`);
}

const that = git("diff", "--name-only", `${nen}..HEAD`).split("\n").filter(Boolean);
console.log(`nền ${nen.slice(0, 12)} · ${that.length} tệp đổi`);
let hong = 0;
const ca = [
  { ten: "diff thật", tep: that, can: [] },
  { ten: "cấy data-api/seed.sql", tep: [...that, "data-api/seed.sql"], can: ["PB38 ngoài phạm vi: data-api/seed.sql"] },
];
if (that.length === 0) {
  console.error("KHÔNG ĐẠT diff thật: không có tệp nào — nền diff sai");
  process.exit(1);
}
for (const c of ca) {
  const loi = kiemPhamVi(c.tep);
  if (JSON.stringify(loi) === JSON.stringify(c.can)) console.log(`ĐẠT ${c.ten}${c.can.length ? `: ${c.can[0]}` : ""}`);
  else {
    hong += 1;
    console.error(`KHÔNG ĐẠT ${c.ten}: ${loi.join("; ") || "không lỗi nào"}`);
  }
}
process.exit(hong ? 1 : 0);
