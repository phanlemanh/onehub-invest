#!/usr/bin/env node
// PB38 E7 (AC-7): soát docs/ops/ban-mau-data-api.md — đủ sáu bước, bốn bước cloud mỗi bước xin lời riêng và có cách lùi,
// lệnh trỏ tệp có thật, đủ biến, có điều kiện /sync-public, không chuỗi kết nối, khoá hay máy chủ DB thật.
// Chạy trên tệp thật (đòi không lỗi) rồi trên ba bản phá trong bộ nhớ (đòi đúng thông điệp ghim). Thoát 0 chỉ khi cả bốn đúng.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = path.join(GOC, "docs/ops/ban-mau-data-api.md");
const BUOC_CLOUD = [
  ["DB", /Bước \d+ — Tạo DB/],
  ["Vercel", /Bước \d+ — Tạo project Vercel/],
  ["tên miền", /Bước \d+ — Gắn tên miền/],
  ["khoá thử", /Bước \d+ — Cấp khoá thử/],
];

/** Chia văn bản theo đề mục «## »; trả [đề mục, thân]. */
function muc(vanBan) {
  return vanBan.split(/^(?=## )/m).map((k) => [k.split("\n")[0], k]);
}

export function kiemHuongDan(vanBan, goc) {
  const loi = [];
  const cacMuc = muc(vanBan);
  const buoc = cacMuc.filter(([d]) => /^## Bước \d+/.test(d));
  if (buoc.length !== 6) loi.push(`PB38 hướng dẫn có ${buoc.length} mục «## Bước», cần 6`);
  for (const [ten, mau] of BUOC_CLOUD) {
    const m = cacMuc.find(([d]) => mau.test(d));
    if (!m) {
      loi.push(`PB38 hướng dẫn thiếu bước: ${ten}`);
      continue;
    }
    if (!/cần lời riêng của Mạnh/i.test(m[1])) loi.push(`PB38 hướng dẫn thiếu lời riêng: ${ten}`);
    if (!m[1].includes("Cách lùi")) loi.push(`PB38 hướng dẫn thiếu cách lùi: ${ten}`);
  }
  const khoiMa = [...vanBan.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((x) => x[1]).join("\n");
  for (const p of new Set(khoiMa.match(/data-api\/scripts\/[A-Za-z0-9._-]+/g) ?? [])) {
    if (!existsSync(path.join(goc, p))) loi.push(`PB38 hướng dẫn trỏ tệp không có: ${p}`);
  }
  const pkg = JSON.parse(readFileSync(path.join(goc, "data-api/package.json"), "utf8"));
  for (const s of new Set([...khoiMa.matchAll(/npm run ([a-z:_-]+)/g)].map((x) => x[1]))) {
    if (!pkg.scripts?.[s]) loi.push(`PB38 hướng dẫn gọi script npm không có: ${s}`);
  }
  for (const can of ["DATABASE_URL", "DATA_API_ENVIRONMENT=test", "DATA_API_AUTH", "LISTING_KEY_SECRET", "/sync-public"]) {
    if (!vanBan.includes(can)) loi.push(`PB38 hướng dẫn thiếu: ${can}`);
  }
  const b1 = cacMuc.find(([d]) => BUOC_CLOUD[0][1].test(d))?.[1] ?? "";
  if (!/trực tiếp/.test(b1) || !/pooler/.test(b1)) loi.push("PB38 hướng dẫn thiếu hai chuỗi kết nối (trực tiếp, pooler) ở bước DB");
  if (/postgres(ql)?:\/\/[^<\s]*@/.test(vanBan)) loi.push("PB38 hướng dẫn chứa chuỗi kết nối");
  if (/vnre_(test|live)_[A-Za-z0-9_-]{43}/.test(vanBan)) loi.push("PB38 hướng dẫn chứa khoá");
  if (/[a-z0-9-]+\.(supabase\.co|pooler\.supabase\.com|neon\.tech|aws\.neon\.tech)\b/.test(vanBan)) loi.push("PB38 hướng dẫn chứa máy chủ DB");
  return loi;
}

const vanBan = existsSync(TEP) ? readFileSync(TEP, "utf8") : "";
const ca = [
  { ten: "tệp thật", vb: vanBan, can: [] },
  {
    ten: "xoá cách lùi ở bước tên miền",
    vb: vanBan.replace(/(## Bước \d+ — Gắn tên miền[\s\S]*?)\*\*Cách lùi:\*\*/, "$1**Lùi:**"),
    can: ["PB38 hướng dẫn thiếu cách lùi: tên miền"],
  },
  { ten: "cấy khoá", vb: `${vanBan}\nvnre_test_${"A".repeat(43)}\n`, can: ["PB38 hướng dẫn chứa khoá"] },
  { ten: "cấy máy chủ DB", vb: `${vanBan}\nep-abc-123.ap-southeast-1.aws.neon.tech\n`, can: ["PB38 hướng dẫn chứa máy chủ DB"] },
];
let hong = 0;
if (!vanBan) {
  console.error("KHÔNG ĐẠT tệp thật: thiếu docs/ops/ban-mau-data-api.md");
  process.exit(1);
}
for (const c of ca) {
  const loi = kiemHuongDan(c.vb, GOC);
  const dung = JSON.stringify(loi) === JSON.stringify(c.can);
  if (dung) console.log(`ĐẠT ${c.ten}${c.can.length ? `: ${c.can.join("; ")}` : ""}`);
  else {
    hong += 1;
    console.error(`KHÔNG ĐẠT ${c.ten}: được ${JSON.stringify(loi)}, cần ${JSON.stringify(c.can)}`);
  }
}
process.exit(hong ? 1 : 0);
