#!/usr/bin/env node
// PB27 AC-9 — dòng PUBLIC_URL của data-api/README.md và câu giao PB27 trong docs/plan/lo-trinh.json khớp mã. Chỉ đọc tệp.
// `--tu-kiem` chạy chiều đỏ trên dòng README cũ.
import { readFileSync } from "node:fs";

const README_CAN = ["https", "trailing slash", "localhost", "production"];
const CAU_GIAO_CAN = ["servers", "PUBLIC_URL", "tham số", "X-API-Key", "401", "403", "429"];

export function kiemReadme(noiDung) {
  const dong = noiDung.split("\n").find((l) => l.startsWith("| `PUBLIC_URL` |"));
  if (!dong) return ["PB27 README thiếu dòng PUBLIC_URL"];
  return README_CAN.filter((t) => !dong.includes(t)).map((t) => `PB27 README thiếu: ${t}`);
}
export function kiemCauGiao(loTrinh) {
  const hang = findHang(loTrinh);
  if (!hang) return ["PB27 lộ trình không có hàng PB27"];
  return CAU_GIAO_CAN.filter((t) => !String(hang.cau_giao).includes(t)).map((t) => `PB27 câu giao thiếu: ${t}`);
}
function findHang(o) {
  if (Array.isArray(o)) { for (const x of o) { const r = findHang(x); if (r) return r; } return undefined; }
  if (o && typeof o === "object") {
    if (o.ma === "PB27") return o;
    for (const v of Object.values(o)) { const r = findHang(v); if (r) return r; }
  }
  return undefined;
}

if (process.argv.includes("--tu-kiem")) {
  const r = kiemReadme("| `PUBLIC_URL` | *(empty)* | Public URL for OpenAPI servers list |");
  if (!r.includes("PB27 README thiếu: https")) { console.error(`tự kiểm đỏ: ${JSON.stringify(r)}`); process.exit(1); }
  console.log("tự kiểm: chiều đỏ đúng");
}
const lech = [
  ...kiemReadme(readFileSync("data-api/README.md", "utf8")),
  ...kiemCauGiao(JSON.parse(readFileSync("docs/plan/lo-trinh.json", "utf8"))),
];
if (lech.length) { lech.forEach((l) => console.error(l)); process.exit(1); }
console.log("README và lộ trình khớp");
