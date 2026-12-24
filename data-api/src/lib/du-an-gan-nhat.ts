/**
 * PB42 (du-an-cho-toa-treo-sau) — luật «dự án gần toà nhất» (L11, docs/architecture/mo-hinh-danh-ba-du-an.md §3.2), một chỗ viết cho
 * mọi đường của data-api: phần tử toà (`projectId`, `subdivisionName`, `complexName`) và lọc `?project=`.
 *
 * Leo từ nút vùng hiệu lực của toà (`registry_buildings.region_node_id`) theo `parent_id`:
 *   - nút `project` đầu tiên gặp là dự án của toà (dừng leo ở đó — dự án con thắng dự án cha);
 *   - phân khu của toà (`complexName`) là nút `subzone` con trực tiếp của dự án ấy trên đường leo. Cụm nằm dưới phân khu là nút bên
 *     trong kho, không trả ra ngoài (ROADMAP §3 mục 81): toà ở cụm mang tên phân khu chứa cụm;
 *   - nút loại khác (ba nút `building` cũ, L1 — hàng DA8) leo qua, không là phân khu;
 *   - hết nút, gặp lại nút đã qua (vòng), hay quá `BUOC_TOI_DA` bước → không có dự án, nên cũng không có phân khu.
 *
 * Bản chép của luật này cho sổ dự án nằm ở pipeline (hàm thuần `duAnCuaNut`); test đối chiếu giữ hai bản khớp (AC-6).
 */

/** Số bước leo tối đa kể từ nút vùng của toà (nút vùng là bước 0). Cây thật sâu nhất 2 bước (22/12). */
export const BUOC_TOI_DA = 10;

/**
 * CTE `du_an_gan_nhat(building_key, du_an_id, du_an_ten, complex_name)` cho các toà của `registry_buildings` thoả `locToa`
 * (một biểu thức SQL trên bí danh `b`, vd `b.building_key = ANY($1)` hay `TRUE`). Mỗi toà một dòng; không có dự án thì cả ba cột
 * sau là NULL. Ghép sau `WITH RECURSIVE`.
 */
export function cteDuAnGanNhat(locToa: string): string {
  return `leo AS (
      SELECT b.building_key, n.id AS nut, n.node_type, n.name, n.parent_id, 0 AS buoc, ARRAY[n.id] AS da_qua
        FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id
       WHERE ${locToa}
      UNION ALL
      SELECT l.building_key, p.id, p.node_type, p.name, p.parent_id, l.buoc + 1, l.da_qua || p.id
        FROM leo l JOIN asset_nodes p ON p.id = l.parent_id
       WHERE l.node_type <> 'project' AND l.buoc < ${BUOC_TOI_DA} AND NOT p.id = ANY(l.da_qua)
    ),
    du_an_gan_nhat AS (
      SELECT t.building_key, p.nut AS du_an_id, p.name AS du_an_ten, s.name AS complex_name
        FROM (SELECT DISTINCT building_key FROM leo) t
        LEFT JOIN (SELECT DISTINCT ON (building_key) building_key, nut, name, buoc FROM leo
                    WHERE node_type = 'project' ORDER BY building_key, buoc) p USING (building_key)
        LEFT JOIN leo s ON s.building_key = t.building_key AND s.buoc = p.buoc - 1 AND s.node_type = 'subzone'
    )`;
}

/** Câu đọc dự án gần nhất của một danh sách toà ($1 = mảng building_key). */
export const SQL_DU_AN_GAN_NHAT = `WITH RECURSIVE ${cteDuAnGanNhat("b.building_key = ANY($1)")}
  SELECT building_key, du_an_id, du_an_ten, complex_name FROM du_an_gan_nhat`;

/** Câu đọc toà có dự án gần nhất là $1, xếp theo building_key — hệ quả ngược của cùng luật (lọc `?project=`). */
export const SQL_TOA_CUA_DU_AN = `WITH RECURSIVE ${cteDuAnGanNhat("TRUE")}
  SELECT building_key FROM du_an_gan_nhat WHERE du_an_id = $1 ORDER BY building_key`;
