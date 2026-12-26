// tai-lieu.mjs — E10 (AC-9): đọc ap.md như người sắp áp. Chiều đỏ tự chạy trên bản trong bộ nhớ: xoá mục cách lùi thì phải đỏ nêu tên mục.
import { readFileSync } from "node:fs";
export const cauLui = (ap) => ap.split(/^## \d\. Cách lùi.*$/m)[1]?.split(/^## /m)[0]?.match(/UPDATE field_assertions[^"]*?RETURNING 1/)?.[0] ?? null;
export function loiAp(ap) {
  const loi = [];
  const muc = (t) => ap.split(new RegExp(`^## \\d\\. ${t}.*$`, "m"))[1]?.split(/^## /m)[0]?.trim() ?? "";
  for (const t of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) if (muc(t).length < 40 || /___|TODO|chưa điền/.test(muc(t))) loi.push(`mục «${t}» trống hay chưa điền`);
  if (!/thuoc-tinh-can-s16\.mjs --ghi --db-that/.test(muc("Lệnh áp"))) loi.push("lệnh áp thiếu --ghi --db-that");
  if (!/pg_dump/.test(muc("Sao lưu trước"))) loi.push("sao lưu thiếu pg_dump");
  const lui = cauLui(ap) ?? "";
  for (const [chu, ten] of [["run_id = '<run_id>'", "run_id của lượt chạy"], ["evidence ->> 'nguon' = 'S16'", "nguồn S16"], ["retracted_at IS NULL", "chỉ dòng còn sống"]]) if (!lui.includes(chu)) loi.push(`câu lùi không lọc ${ten}`);
  for (const chu of ["v_toa_l4", "registry_units", "Ocean Park 3", "Ocean Park 2", "Grand Park", "Ocean Park 1"]) if (!muc("Lệnh kiểm sau").includes(chu)) loi.push(`mục kiểm sau thiếu ${chu}`);
  const lo = ap.match(/\b[a-z0-9-]+__[a-z0-9_-]+__[0-9T:.-]+/g) ?? [];
  if (lo.length) loi.push(`${lo.length} chữ có khuôn tên lần thu`);
  return loi;
}
if (process.argv[1]?.endsWith("tai-lieu.mjs")) {
  const ap = readFileSync(new URL("../ap.md", import.meta.url), "utf8");
  const loi = loiAp(ap);
  const hong = loiAp(ap.replace(/^## \d\. Cách lùi[\s\S]*?(?=^## )/m, ""));
  if (hong.some((x) => x.includes("«Cách lùi»"))) console.log(`chiều đỏ: ${hong[0]}`); else loi.push("chiều đỏ: xoá mục cách lùi mà phép kiểm không nêu tên mục");
  for (const l of loi) console.error(`ĐỎ ${l}`);
  if (loi.length) process.exit(1);
  console.log("tai-lieu: ap.md đủ năm mục");
}
