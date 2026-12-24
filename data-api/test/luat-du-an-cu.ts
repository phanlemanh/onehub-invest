/**
 * PB42 (du-an-cho-toa-treo-sau) — chiều đỏ của luật «dự án gần toà nhất»: trong lúc chạy `viec`, hai câu SQL của lib/du-an-gan-nhat.ts bị
 * thay bằng câu của một luật cũ ngay ở `pool.query` của test. Mã chạy thật không có cửa nào để đổi luật.
 *   hai-cap      luật DN4: chỉ nhận toà treo ở dự án hoặc ở phân khu con trực tiếp;
 *   subzone-gan  dự án đúng, nhưng `complexName` là nút subzone gần toà nhất (tên cụm).
 */
import type pg from "pg";

const HAI_CAP = `SELECT b.building_key, p.id AS du_an_id, p.name AS du_an_ten, CASE WHEN p.id IS NOT NULL AND n.node_type = 'subzone' THEN n.name END AS complex_name
      FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id
      LEFT JOIN asset_nodes p ON p.node_type = 'project' AND p.id = CASE n.node_type WHEN 'project' THEN n.id WHEN 'subzone' THEN n.parent_id END`;
export type LuatCu = "hai-cap" | "subzone-gan";

export async function chayLuatCu<T>(pool: pg.Pool, luat: LuatCu, viec: () => Promise<T>): Promise<T> {
  const { SQL_DU_AN_GAN_NHAT, SQL_TOA_CUA_DU_AN } = await import("../src/lib/du-an-gan-nhat.js");
  const goc = pool.query;
  let soLan = 0;
  (pool as any).query = async (cau: unknown, tham?: unknown[]) => {
    if (cau !== SQL_DU_AN_GAN_NHAT && cau !== SQL_TOA_CUA_DU_AN) return (goc as any).call(pool, cau, tham);
    soLan += 1;
    if (luat === "hai-cap") {
      return (goc as any).call(pool, cau === SQL_DU_AN_GAN_NHAT ? `SELECT * FROM (${HAI_CAP}) x WHERE building_key = ANY($1)`
        : `SELECT building_key FROM (${HAI_CAP}) x WHERE du_an_id = $1 ORDER BY building_key`, tham);
    }
    const kq = await (goc as any).call(pool, cau, tham);
    if (cau === SQL_TOA_CUA_DU_AN) return kq;
    const { rows } = await (goc as any).call(pool, `SELECT b.building_key, n.name FROM registry_buildings b
      JOIN asset_nodes n ON n.id = b.region_node_id AND n.node_type = 'subzone' WHERE b.building_key = ANY($1)`, tham);
    const gan = new Map(rows.map((r: any) => [r.building_key, r.name]));
    return { ...kq, rows: kq.rows.map((r: any) => ({ ...r, complex_name: gan.get(r.building_key) ?? null })) };
  };
  try {
    const ra = await viec();
    if (soLan === 0) throw new Error("chayLuatCu: route không chạy câu nào của lib/du-an-gan-nhat.ts — chiều đỏ không đo gì");
    return ra;
  } finally {
    (pool as any).query = goc;
  }
}
