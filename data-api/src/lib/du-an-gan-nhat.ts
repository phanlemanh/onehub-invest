/**
 * PB42 (du-an-cho-toa-treo-sau) — luật «dự án gần toà nhất» (L11, docs/architecture/mo-hinh-danh-ba-du-an.md §3.2), một chỗ viết cho
 * mọi đường của data-api: phần tử toà (`projectId`, `subdivisionName`, `complexName`) và lọc `?project=`.
 *
 * Leo từ nút vùng hiệu lực của toà (`registry_buildings.region_node_id`) theo `parent_id`:
 *   - nút `project` đầu tiên gặp là dự án của toà (dừng leo ở đó — dự án con thắng dự án cha);
 *   - nút loại khác (ba nút `building` cũ, L1 — hàng DA8) leo qua;
 *   - hết nút, gặp lại nút đã qua (vòng), hay quá `BUOC_TOI_DA` bước → không có dự án, nên cũng không có phân khu.
 * Phân khu của toà (`complexName`, DA83) do luật tên ở `phan-khu-tra-ra.ts` quyết từ nút vùng ấy và các nút dưới dự án
 * (`SQL_NUT_DUOI_DU_AN`); câu SQL ở đây chỉ đọc nút, không mang luật tên.
 *
 * Bản chép của luật này cho sổ dự án nằm ở pipeline (hàm thuần `duAnCuaNut`); test đối chiếu giữ hai bản khớp (AC-6).
 */

/** Số bước leo tối đa kể từ nút vùng của toà (nút vùng là bước 0). Cây thật sâu nhất 2 bước (22/12). */
export const BUOC_TOI_DA = 10;

/**
 * CTE `du_an_gan_nhat(building_key, nut_vung, du_an_id, du_an_ten)` cho các toà của `registry_buildings` thoả `locToa`
 * (một biểu thức SQL trên bí danh `b`, vd `b.building_key = ANY($1)` hay `TRUE`). Mỗi toà một dòng; không có dự án thì hai cột cuối
 * là NULL. Ghép sau `WITH RECURSIVE`.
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
      SELECT t.building_key, t.nut AS nut_vung, p.nut AS du_an_id, p.name AS du_an_ten
        FROM (SELECT building_key, nut FROM leo WHERE buoc = 0) t
        LEFT JOIN (SELECT DISTINCT ON (building_key) building_key, nut, name FROM leo
                    WHERE node_type = 'project' ORDER BY building_key, buoc) p USING (building_key)
    )`;
}

/** Câu đọc dự án gần nhất của một danh sách toà ($1 = mảng building_key). */
export const SQL_DU_AN_GAN_NHAT = `WITH RECURSIVE ${cteDuAnGanNhat("b.building_key = ANY($1)")}
  SELECT building_key, nut_vung, du_an_id, du_an_ten FROM du_an_gan_nhat`;

/** Câu đọc toà có dự án gần nhất là $1, xếp theo building_key — hệ quả ngược của cùng luật (lọc `?project=`). */
export const SQL_TOA_CUA_DU_AN = `WITH RECURSIVE ${cteDuAnGanNhat("TRUE")}
  SELECT building_key FROM du_an_gan_nhat WHERE du_an_id = $1 ORDER BY building_key`;

/**
 * Các nút dưới một danh sách dự án ($1 = mảng id), mỗi dòng mang `du_an_id` — đầu vào của luật `phan-khu-tra-ra.ts`. Không đi vào dự án
 * con: nút dưới nó thuộc dự án con (cùng luật gần nhất ở trên). Dự án không nằm dưới nút con của nó nên đường đi xuống không có vòng.
 */
export const SQL_NUT_DUOI_DU_AN = `WITH RECURSIVE cay (du_an_id, id) AS (
      SELECT p, p FROM unnest($1::bigint[]) p
      UNION ALL
      SELECT c.du_an_id, n.id FROM cay c JOIN asset_nodes n ON n.parent_id = c.id WHERE n.node_type <> 'project'
    )
  SELECT c.du_an_id, n.id, n.name, n.aliases, n.node_type, n.parent_id, COALESCE((n.meta ->> 'nghi')::boolean, false) AS nghi
    FROM cay c JOIN asset_nodes n ON n.id = c.id WHERE n.node_type <> 'project'`;
