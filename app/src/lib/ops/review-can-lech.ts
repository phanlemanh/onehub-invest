/**
 * Thẻ «Căn lệch» (DA43 AC-6): căn cao tầng S09 không khớp căn có sẵn của toà. Thẻ chỉ mang khoá toà và số đếm, nên tên toà đọc từ danh
 * bạ lúc nạp hàng duyệt. Duyệt thẻ không đổi dữ liệu: route decide chỉ ghi trạng thái và nhật ký cho loại `data_quality`.
 */
import { pool } from "@/lib/db";

import { laTheCanLech } from "./review-hang-muc";
import type { ReviewItem } from "./review-queue";

const khoaToa = (i: ReviewItem): string[] =>
  Array.isArray(i.evidence.building_keys) ? i.evidence.building_keys.filter((k): k is string => typeof k === "string") : [];

/** Tên toà: ưu tiên tên do S16, S08, S09 khai, rồi tên khác. */
export const TEN_TOA_SQL = `
  SELECT b.building_key,
         (SELECT a.value FROM registry_aliases a WHERE a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
           ORDER BY array_position(ARRAY['S16', 'S08', 'S09'], a.source) NULLS LAST, a.value LIMIT 1) AS ten,
         n.name AS khu
    FROM buildings b LEFT JOIN asset_nodes n ON n.id = b.region_node_id
   WHERE b.building_key = ANY($1)`;

/** Gắn `buildings` và tiêu đề có tên toà cho thẻ Căn lệch; thẻ khác giữ nguyên. Không thẻ Căn lệch nào thì không truy vấn. */
export async function ganTenToa(items: ReviewItem[], q: Pick<typeof pool, "query"> = pool): Promise<ReviewItem[]> {
  const keys = [...new Set(items.filter(laTheCanLech).flatMap(khoaToa))];
  if (keys.length === 0) return items;
  const { rows } = await q.query<{ building_key: string; ten: string | null; khu: string | null }>(TEN_TOA_SQL, [keys]);
  const theo = new Map(rows.map((r) => [r.building_key, r]));
  return items.map((i) => {
    if (!laTheCanLech(i)) return i;
    const buildings = khoaToa(i).map((k) => ({ name: theo.get(k)?.ten ?? null, project: theo.get(k)?.khu ?? null }));
    const ten = buildings.map((b) => b.name).filter(Boolean).join(", ");
    return { ...i, buildings, title: ten ? `Căn lệch S09: toà ${ten}` : i.title };
  });
}
