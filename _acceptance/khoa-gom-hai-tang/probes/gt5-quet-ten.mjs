// gt5-quet-ten.mjs — GT5 E9 (AC-9): quét payload mẫu giữ riêng tìm tên nguồn thật. Danh sách tên nạp qua bộ nạp chung
// pipeline/lib/source-name-entries.mjs (cờ match_whole của migration 112, hồ sơ che-ten-nguon-khong-lay-tu-dau, và mọi định danh
// source_ids) — cùng luật với bộ che thật (sync-cloud, tier-a-guard). Sửa 04/12: bản cũ tự SELECT real_name, không mang cờ, nên sinh
// biến thể «từ đầu» của tên hai từ và báo khớp giả.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const { findSourceNames } = await import(join(ROOT, "pipeline/lib/mask-source-names.mjs"));
const { docSourceNameEntries } = await import(join(ROOT, "pipeline/lib/source-name-entries.mjs"));

/** Mã các bản chữ trong payload có tên nguồn theo `entries` (khuôn của entriesFromRows). */
export function quetPayload(payload, entries) {
  return payload.flatMap((t) => t.ban_chu.filter((b) => findSourceNames(b.chu, entries).length).map((b) => b.id));
}

/** Nạp danh sách tên qua bộ nạp chung; rỗng → null (bên gọi đóng chặt). */
export async function napTen(client) {
  const e = await docSourceNameEntries(client);
  return e.length ? e : null;
}
