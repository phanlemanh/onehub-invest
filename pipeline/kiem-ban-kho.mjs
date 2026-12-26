// kiem-ban-kho.mjs — ZC37: bản thu S09, S10 vừa chốt có gì để nạp không. Tệp bọc lịch gọi ngay trước bộ nạp.
//   node pipeline/kiem-ban-kho.mjs s09|s10 <thư mục bản thu>
// Bộ thu thoát 0 và ghi item cho mọi trả lời, bộ nạp cũng nhận bản không đọc ra gì (nguồn lỗi, trả rỗng, đổi khuôn), nên hỏi đúng thứ bên đọc cần:
//   s09: có dự án đủ căn, cùng phép tính với cột «du» của v_s09_db_quy_can_doi_soat (migration 130). Trong các dự án ấy ít nhất
//        một nửa số căn mang mã căn và giá bán (bản lành: 100% và 98%), và mọi giá, diện tích ép được sang số: một ô không ép được là view
//        v_s09_db_quy_can lỗi ở mọi dự án;
//   s10: mỗi loại bảng có hàng phải bóc ra mã căn ở ít nhất một nửa số hàng (bản lành: 100%), theo bộ bóc của bộ nạp (lib/s10-bang-hang.mjs).
// Vài dự án hỏng vẫn đạt: chuẩn đầu ra từng nguồn (sql/470) đo số dự án, số căn. Thoát 0 có gì để nạp · 65 không, hay không đọc được tệp dữ liệu · 64 sai đối số.
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { bocS10, duBoLoc } from "./lib/s10-bang-hang.mjs";

const O_SO = ["min_area", "max_area", "min_selling_price", "max_selling_price", "min_unit_price", "max_unit_price"];
const laSo = (v) => String(v).trim() !== "" && Number.isFinite(Number(v));
const quaNua = (n, tong) => n * 2 >= tong;

function lyDoS09(items) {
  const duAn = new Map();
  for (const { kind, meta, payload } of items) {
    if (kind !== "quy-can" || !meta?.duAnId || String(payload?.meta?.code ?? payload?.code ?? "") !== "200" || !Array.isArray(payload.data)) continue;
    const d = duAn.get(meta.duAnId) ?? { tong: 0, can: new Map() };
    if (meta.trang === 0) d.tong = Number(meta.tongNguon ?? payload.meta?.total ?? 0);
    for (const c of payload.data) if (String(c?.id ?? "").trim()) d.can.set(String(c.id), c);
    duAn.set(meta.duAnId, d);
  }
  const can = [...duAn.values()].filter((d) => d.tong === d.can.size).flatMap((d) => [...d.can.values()]);
  if (can.length === 0) return "không dự án nào đủ căn";
  if (can.some((c) => O_SO.some((k) => c[k] != null && !laSo(c[k])))) return "có giá hay diện tích không phải số";
  if (!quaNua(can.filter((c) => c.property_code).length, can.length)) return "quá nửa số căn không có mã căn";
  return quaNua(can.filter((c) => c.min_selling_price != null).length, can.length) ? null : "quá nửa số căn không có giá bán";
}
function lyDoS10(items) {
  const loai = new Map();
  for (const it of items) {
    if (it.kind !== "stock_table" || !duBoLoc(it)) continue;
    const r = bocS10(it), bt = it.meta.request.block_type, d = loai.get(bt) ?? { hang: 0, coMa: 0 };
    d.hang += r.soDongDoc;
    d.coMa += r.dong.filter((x) => x.unit_number).length;
    loai.set(bt, d);
  }
  const co = [...loai].filter(([, d]) => d.hang > 0);
  if (co.length === 0) return "không lời gọi nào ra hàng";
  const hong = co.filter(([, d]) => !quaNua(d.coMa, d.hang)).map(([bt]) => bt);
  return hong.length ? `quá nửa số hàng của bảng ${hong.join(", ")} không bóc ra mã căn` : null;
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
