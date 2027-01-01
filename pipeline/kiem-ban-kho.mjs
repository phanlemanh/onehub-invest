// kiem-ban-kho.mjs — ZC37: bản thu S09, S10 vừa chốt có gì để nạp không. Tệp bọc lịch gọi ngay trước bộ nạp.
//   node pipeline/kiem-ban-kho.mjs s09|s10 <thư mục bản thu>
// Bộ thu thoát 0 và ghi item cho mọi trả lời, bộ nạp cũng nhận bản không đọc ra gì (nguồn lỗi, trả rỗng, đổi khuôn), nên hỏi đúng thứ bên đọc cần:
//   s09: có dự án đủ căn, cùng phép tính với cột «du» của v_s09_db_quy_can_doi_soat (migration 130). Trong các dự án ấy ít nhất
//        90% số căn mang mã căn và giá bán (bản lành thấp nhất tháng 12/2026: 100% và 97,99%), và mọi giá, diện tích, tổng số căn ép được sang số: một ô không ép được là view
//        v_s09_db_quy_can lỗi ở mọi dự án;
//   s10: mỗi loại bảng có hàng phải bóc ra mã căn ở ít nhất 90% số hàng (bản lành tháng 12/2026: 100%), theo bộ bóc của bộ nạp (lib/s10-bang-hang.mjs).
//        Số hàng lấy số nguồn khai (total_record) khi lớn hơn số hàng bộ bóc thấy: hàng đổi lớp thì bộ bóc không thấy hàng nào.
// Vài dự án hỏng vẫn đạt: chuẩn đầu ra từng nguồn (sql/470) đo số dự án, số căn. Thoát 0 có gì để nạp · 65 không, hay không đọc được tệp dữ liệu · 64 sai đối số.
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { bocS10, duBoLoc } from "./lib/s10-bang-hang.mjs";

const O_SO = ["min_area", "max_area", "min_selling_price", "max_selling_price", "min_unit_price", "max_unit_price"];
// Hẹp hơn ::numeric của Postgres: JS ép được cả [5] hay dấu cách lạ, Postgres thì không.
const laSo = (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && /^[+-]?\d+(\.\d+)?$/.test(v);
const du90 = (n, tong) => n * 10 >= tong * 9;

function lyDoS09(items) {
  const duAn = new Map();
  for (const { kind, meta, payload } of items) {
    if (kind !== "quy-can" || !meta?.duAnId || String(payload?.meta?.code ?? payload?.code ?? "") !== "200" || !Array.isArray(payload.data)) continue;
    const d = duAn.get(meta.duAnId) ?? { tong: 0, can: new Map() };
    const tong = meta.tongNguon ?? payload.meta?.total ?? 0;
    if (!laSo(tong)) return "có tổng số căn không phải số";
    if (meta.trang === 0) d.tong = Number(tong);
    for (const c of payload.data) if (String(c?.id ?? "").trim()) d.can.set(String(c.id), c);
    duAn.set(meta.duAnId, d);
  }
  const can = [...duAn.values()].filter((d) => d.tong === d.can.size).flatMap((d) => [...d.can.values()]);
  if (can.length === 0) return "không dự án nào đủ căn";
  if (can.some((c) => O_SO.some((k) => c[k] != null && !laSo(c[k])))) return "có giá hay diện tích không phải số";
  if (!du90(can.filter((c) => c.property_code).length, can.length)) return "dưới 90% số căn có mã căn";
  return du90(can.filter((c) => Number(c.min_selling_price) > 0).length, can.length) ? null : "dưới 90% số căn có giá bán";
}
function lyDoS10(items) {
  const loai = new Map();
  for (const it of items) {
    if (it.kind !== "stock_table" || !duBoLoc(it)) continue;
    const r = bocS10(it), bt = it.meta.request.block_type, d = loai.get(bt) ?? { hang: 0, coMa: 0 };
    d.hang += Math.max(r.soDongDoc, Number(it.payload?.total_record) || 0);
    d.coMa += r.dong.filter((x) => x.unit_number).length;
    loai.set(bt, d);
  }
  const co = [...loai].filter(([, d]) => d.hang > 0);
  if (co.length === 0) return "không lời gọi nào ra hàng";
  const hong = co.filter(([, d]) => !du90(d.coMa, d.hang)).map(([bt]) => bt);
  return hong.length ? `dưới 90% số hàng của bảng ${hong.join(", ")} bóc ra mã căn` : null;
}
const LUAT = { s09: lyDoS09, s10: lyDoS10 };

/** Lý do không nạp, hay null khi bản thu có gì để nạp. */
export function lyDoRong(nguon, thuMuc) {
  let items;
  try {
    items = readdirSync(thuMuc).filter((t) => /^items-.*\.json\.gz$/.test(t)).sort().flatMap((t) => JSON.parse(gunzipSync(readFileSync(join(thuMuc, t)))));
  } catch (e) {
    return `không đọc được tệp dữ liệu (${e.code ?? e.name})`;
  }
  return items.length === 0 ? "không có dữ liệu" : LUAT[nguon](items);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [nguon, thuMuc] = process.argv.slice(2);
  if (!LUAT[nguon] || !thuMuc) {
    console.error("cách gọi: node pipeline/kiem-ban-kho.mjs s09|s10 <thư mục bản thu>");
    process.exit(64);
  }
  const lyDo = lyDoRong(nguon, thuMuc);
  if (lyDo) console.error(`kiem-ban-kho ${nguon}: ${lyDo}`);
  process.exitCode = lyDo ? 65 : 0;
}
