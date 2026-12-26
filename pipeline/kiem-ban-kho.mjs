// kiem-ban-kho.mjs — ZC37: bản thu S09, S10 vừa chốt có gì để nạp không. Tệp bọc lịch gọi ngay trước bộ nạp.
//   node pipeline/kiem-ban-kho.mjs s09|s10 <thư mục bản thu>
// Bộ thu thoát 0 và ghi item cho mọi trả lời, bộ nạp cũng nhận bản không đọc ra gì (nguồn lỗi, trả rỗng, đổi khuôn), nên hỏi đúng thứ bên đọc cần:
//   s09: ít nhất một dự án đủ căn, cùng phép tính với cột «du» của v_s09_db_quy_can_doi_soat (migration 130), tổng lớn hơn 0;
//   s10: ít nhất một dòng mà bộ nạp nhận và bóc ra mã căn (lib/s10-bang-hang.mjs).
// Hỏng một phần vẫn đạt: chuẩn đầu ra từng nguồn đo việc ấy. Thoát 0 có gì để nạp · 65 không có gì, hay không đọc được tệp dữ liệu · 64 sai đối số.
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { bocS10, duBoLoc } from "./lib/s10-bang-hang.mjs";

function coDuAnDu(items) {
  const duAn = new Map();
  for (const { kind, meta, payload } of items) {
    if (kind !== "quy-can" || !meta?.duAnId || String(payload?.meta?.code ?? payload?.code ?? "") !== "200" || !Array.isArray(payload.data)) continue;
    const d = duAn.get(meta.duAnId) ?? { tong: 0, id: new Set() };
    if (meta.trang === 0) d.tong = Number(meta.tongNguon ?? payload.meta?.total ?? 0);
    for (const c of payload.data) if (String(c?.id ?? "").trim()) d.id.add(String(c.id));
    duAn.set(meta.duAnId, d);
  }
  return [...duAn.values()].some((d) => d.tong > 0 && d.tong === d.id.size);
}
const coDongCoMa = (items) => items.some((it) => it.kind === "stock_table" && duBoLoc(it) && bocS10(it).dong.some((d) => d.unit_number));
const LUAT = { s09: [coDuAnDu, "không dự án nào đủ căn"], s10: [coDongCoMa, "không dòng nào bóc ra mã căn"] };

/** Lý do không nạp, hay null khi bản thu có gì để nạp. */
export function lyDoRong(nguon, thuMuc) {
  const [co, lyDo] = LUAT[nguon];
  let items;
  try {
    items = readdirSync(thuMuc).filter((t) => /^items-.*\.json\.gz$/.test(t)).sort().flatMap((t) => JSON.parse(gunzipSync(readFileSync(join(thuMuc, t)))));
  } catch (e) {
    return `không đọc được tệp dữ liệu (${e.code ?? e.name})`;
  }
  return items.length === 0 ? "không có dữ liệu" : co(items) ? null : lyDo;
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
