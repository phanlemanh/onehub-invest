/**
 * Luật cũ cho chiều đỏ của PB42 (du-an-cho-toa-treo-sau) và DA83 (phan-khu-thay-cum). Mã chạy thật không có cửa nào để đổi luật.
 *   chayLuatCu       PB42: trong lúc chạy `viec`, hai câu SQL của lib/du-an-gan-nhat.ts bị thay ngay ở `pool.query` bằng câu của luật
 *                    DN4 hai cấp (chỉ nhận toà treo ở dự án hoặc ở phân khu con trực tiếp);
 *   tenSubzoneGan    `complexName` nếu lấy nút subzone gần toà nhất (tên cụm) — luật trước PB42;
 *   tenPhanKhuPB42   `complexName` nếu lấy mọi nút subzone con trực tiếp của dự án — luật PB42, trước khi DA83 xét theo tên.
 */
import type pg from "pg";

const HAI_CAP = `SELECT b.building_key, p.id AS du_an_id, p.name AS du_an_ten, n.id AS nut_vung
      FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id
      LEFT JOIN asset_nodes p ON p.node_type = 'project' AND p.id = CASE n.node_type WHEN 'project' THEN n.id WHEN 'subzone' THEN n.parent_id END`;

export async function chayLuatCu<T>(pool: pg.Pool, viec: () => Promise<T>): Promise<T> {
  const { SQL_DU_AN_GAN_NHAT, SQL_TOA_CUA_DU_AN } = await import("../src/lib/du-an-gan-nhat.js");
  const goc = pool.query;
  let soLan = 0;
  (pool as any).query = async (cau: unknown, tham?: unknown[]) => {
    if (cau !== SQL_DU_AN_GAN_NHAT && cau !== SQL_TOA_CUA_DU_AN) return (goc as any).call(pool, cau, tham);
    soLan += 1;
    return (goc as any).call(pool, cau === SQL_DU_AN_GAN_NHAT ? `SELECT * FROM (${HAI_CAP}) x WHERE building_key = ANY($1)`
      : `SELECT building_key FROM (${HAI_CAP}) x WHERE du_an_id = $1 ORDER BY building_key`, tham);
  };
  try {
    const ra = await viec();
    if (soLan === 0) throw new Error("chayLuatCu: route không chạy câu nào của lib/du-an-gan-nhat.ts — chiều đỏ không đo gì");
    return ra;
  } finally {
    (pool as any).query = goc;
  }
}

type Ten = Map<string, string | null>;
const docTen = async (pool: pg.Pool, cau: string, keys: readonly string[]): Promise<Ten> =>
  new Map((await pool.query(cau, [keys])).rows.map((r) => [String(r.building_key), r.ten as string | null]));

export const tenSubzoneGan = (pool: pg.Pool, keys: readonly string[]) => docTen(pool, `SELECT b.building_key, n.name AS ten
    FROM registry_buildings b LEFT JOIN asset_nodes n ON n.id = b.region_node_id AND n.node_type = 'subzone' WHERE b.building_key = ANY($1)`, keys);

export async function tenPhanKhuPB42(pool: pg.Pool, keys: readonly string[]): Promise<Ten> {
  const { cteDuAnGanNhat } = await import("../src/lib/du-an-gan-nhat.js");
  return docTen(pool, `WITH RECURSIVE ${cteDuAnGanNhat("b.building_key = ANY($1)")}
    SELECT t.building_key, s.name AS ten FROM du_an_gan_nhat t
      LEFT JOIN leo p ON p.building_key = t.building_key AND p.nut = t.du_an_id
      LEFT JOIN leo s ON s.building_key = t.building_key AND s.buoc = p.buoc - 1 AND s.node_type = 'subzone'`, keys);
}
