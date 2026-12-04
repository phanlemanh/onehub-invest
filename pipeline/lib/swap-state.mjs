// swap-state.mjs — HT47 AC-6: đọc trạng thái bước tráo lượt cuối mà sync-cloud ghi ở pipeline/logs/cloud-sync-swap.json, để
// push-ops-facts chở lên ops_heartbeat (khoá `swap` của mục cloud-sync). Tách riêng để test đọc được mà không nạp push-ops-facts.
import { readFile } from "node:fs/promises";

/** Trạng thái bước tráo: { at, ket_cuc, duong, giay, cham, warn[≤3] }; tệp vắng hay hỏng → null. */
export async function docSwap(file) {
  try {
    const o = JSON.parse(await readFile(file, "utf8"));
    return { at: o.at ?? null, ket_cuc: o.ket_cuc ?? null, duong: o.duong ?? null, giay: o.giay ?? null, cham: !!o.cham, warn: Array.isArray(o.warn) ? o.warn.slice(0, 3) : [] };
  } catch {
    return null;
  }
}
