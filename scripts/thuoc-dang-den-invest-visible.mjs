// Điều kiện hiện của cổng Invest, rút thẳng từ mã app (HT86) — cho ca so tập và phép đo trên dữ liệu thật của thước TT1.
// VISIBLE trong app/src/lib/offers-public.ts mang mã giữ chỗ `__TÊN__` mà app thay lúc chạy (GC3: `__DIEN_TICH__`). Bộ rút đọc
// luôn vế thay trong mã app, lấy nhánh «có bảng dải»; mã nào không có vế thay thì ném lỗi nêu tên, không để nguyên cho Postgres.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { docHangSoVisible } from "./thuoc-dang-den-invest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEP = "app/src/lib/offers-public.ts";
const MA = /__[A-Z][A-Z0-9_]*?__/g;

/** Vế thay của từng mã giữ chỗ trong app: `.replaceAll("__X__", co ? HANG_A : …)` → Map("__X__" → giá trị chuỗi của HANG_A). */
export function veThay(src) {
  const ra = new Map();
  for (const [, ma, hang] of src.matchAll(/\.replaceAll\("(__[A-Z][A-Z0-9_]*?__)", \w+ \? (\w+) : /g)) {
    const m = new RegExp(`const ${hang} = "([^"\\n]*)";`).exec(src) ?? new RegExp(`const ${hang} = \`([^\`]*)\`;`).exec(src);
    if (m) ra.set(ma, m[1]);
  }
  return ra;
}

/** Chuỗi SQL của VISIBLE với mọi hằng số và mã giữ chỗ đã thay. `goc` cho test trỏ vào bản sao. */
export function rutVisible(goc = ROOT) {
  const src = readFileSync(path.join(goc, TEP), "utf8");
  const m = /const VISIBLE = `([\s\S]*?)`;\n/.exec(src);
  if (!m) throw new Error(`không rút được VISIBLE từ ${TEP}`);
  const h = docHangSoVisible(goc);
  const hang = {
    "KIND.sale": h.KIND_SALE,
    "KIND.rent_lt": h.KIND_RENT_LT,
    "PROPERTY_TYPE.unknown": h.PROPERTY_TYPE_UNKNOWN,
    OFFER_SALE_MIN_VND: h.OFFER_SALE_MIN_VND,
    OFFER_RENT_MIN_VND: h.OFFER_RENT_MIN_VND,
    OFFER_RENT_MAX_VND: h.OFFER_RENT_MAX_VND,
    OFFER_RECENT_DAYS: h.OFFER_RECENT_DAYS,
  };
  const thay = veThay(src);
  const s = m[1]
    .replace(/\$\{OFFER_PORTAL_SOURCES\.map\([\s\S]*?\.join\(", "\)\}/, h.OFFER_PORTAL_SOURCES.map((x) => `'${x}'`).join(", "))
    .replace(/\$\{([A-Za-z_.]+)\}/g, (all, k) => {
      if (!(k in hang)) throw new Error(`VISIBLE có biểu thức lạ: ${all}`);
      return String(hang[k]);
    })
    .replace(MA, (ma) => {
      if (!thay.has(ma)) throw new Error(`VISIBLE mang mã giữ chỗ chưa biết thay: ${ma}`);
      return thay.get(ma);
    });
  if (s.includes("${")) throw new Error("VISIBLE còn biểu thức chưa thay");
  return s;
}

/** Bản 460 trước BT11 nhận ở $11 danh sách nguồn ẩn; đổi đúng vế ấy sang danh sách nguồn được phép để chạy chung tham số hôm nay. */
export function cauCuThamSoMoi(sql) {
  const cu = "o.source <> ALL($11::text[])";
  if (sql.split(cu).length !== 2) throw new Error("câu 460 cũ không có đúng một vế nguồn ẩn ở $11");
  return sql.replace(cu, "o.source = ANY($11::text[])");
}
