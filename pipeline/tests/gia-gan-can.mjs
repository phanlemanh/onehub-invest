// gia-gan-can.mjs — DO5 noi-can-vao-thang-bac: dữ liệu giả dùng chung cho các bộ kiểm cần «tin đã gắn đúng căn» mà không dựng cả chuỗi phát
// biểu của bộ gắn. Từ migration 194 thang bậc đọc view offer_unit, nên giả việc gắn là thay view ấy trong giao dịch của bên gọi (bên gọi
// ROLLBACK). Bảng đứng sau view là bảng thường tạo trong giao dịch: view thường trỏ vào bảng tạm thì Postgres biến nó thành view tạm.
// Bộ kiểm nào đo bậc của căn thì gọi napThang (nạp lại thân từ kho) hoặc nap194 trước khi đo; hai hàm ấy ném «đang đo thân cũ» khi thân đang
// chạy chưa nối.
import { readFileSync } from "node:fs";

const doc = (ten) => readFileSync(new URL(`../../db/migrations/${ten}`, import.meta.url), "utf8");
export const DAU_194 = "194 (DO5)";
export const SQL_194 = doc("194_noi_can_vao_thang_bac.sql");

/** Khối cuối của 129, chỗ vá unit_data_level(). Không nạp cả tệp: phần đầu ALTER enrichment_proposals, khoá bảng ấy tới hết giao dịch và kẹt
 * chéo với bộ kiểm khác chạy cùng lúc trên một DB. */
function khoiVa129() {
  const s = doc("129_ghi_tam_lo.sql");
  const dau = s.lastIndexOf("DO $va$");
  const cuoi = s.indexOf("END $va$;", dau);
  if (dau < 0 || cuoi < 0 || !s.slice(dau, cuoi).includes("unit_data_level()")) throw new Error("gia-gan-can: không thấy khối vá unit_data_level của 129");
  return s.slice(dau, cuoi + "END $va$;".length);
}

/** Thân hai hàm đang chạy phải mang dấu 194; không thì mọi số đo bậc căn là số của thân cũ. Trả dấu để bộ kiểm in ra. */
export async function kiemThan(c) {
  const { rows } = await c.query(`SELECT f, position($1 IN pg_get_functiondef(f::regprocedure)) > 0 AS co
    FROM unnest(ARRAY['unit_data_level()', 'data_level_units()']) AS f`, [DAU_194]);
  const thieu = rows.filter((r) => !r.co).map((r) => r.f);
  if (thieu.length) throw new Error(`đang đo thân cũ: ${thieu.join(", ")} không có dấu «${DAU_194}»`);
  return DAU_194;
}

/** Áp 194 lên thân đang chạy (DB của lượt chép từ máy thu có thể chưa áp). */
export async function nap194(c) {
  await c.query(SQL_194);
  return kiemThan(c);
}

/** Dựng lại hai hàm bậc từ kho: 087, 105, khối của 129, rồi 194. `bo194` chỉ cho chiều đỏ của phép đo. */
export async function napThang(c, { bo194 = process.env.DO5_BO_194 === "1" } = {}) {
  await c.query(doc("087_thang_bac_moi.sql"));
  await c.query(doc("105_offer_project.sql"));
  await c.query(khoiVa129());
  if (!bo194) await c.query(SQL_194);
  return kiemThan(c);
}

/** Thay view offer_unit bằng danh sách `cap` = [[offer_id, unit_key], …]; gọi lại thì thêm cặp. `cap` rỗng: không tin nào gắn căn. */
export async function giaGanCan(c, cap = []) {
  await c.query("CREATE TABLE IF NOT EXISTS gia_gan_can (offer_id text PRIMARY KEY, unit_key text NOT NULL)");
  await c.query(`CREATE OR REPLACE VIEW offer_unit AS
    SELECT g.offer_id, 'gan'::text AS status, 'can'::text AS muc, u.building_key, u.stack_key, u.floor, g.unit_key
      FROM gia_gan_can g LEFT JOIN units u ON u.unit_key = g.unit_key`);
  for (const [o, u] of cap) await c.query("INSERT INTO gia_gan_can VALUES ($1, $2)", [o, u]);
}

/** Gỡ tin khỏi căn. */
export const boGanCan = (c, offerIds) => c.query("DELETE FROM gia_gan_can WHERE offer_id = ANY ($1)", [offerIds]);
