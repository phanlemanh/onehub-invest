/**
 * Chọn tên toà của danh bạ (bí danh `ten`) — MỘT chỗ cho route `/v1/properties` và phép đo VT1 (`gan-tin-len-cloud`, AC-3):
 * view `registry_buildings` của máy thu phải ra đúng tên data-api ra.
 */

/** Thứ tự nguồn khi chọn tên toà. */
export const THU_TU_TEN = ["S09", "S08", "S16", "S03"];

/** Câu đọc bí danh tên của các toà: trong một nguồn, bí danh cũ nhất đứng trước ($1 = mảng building_key). */
export const CAU_TEN_TOA = `SELECT object_key, source, value FROM registry_aliases
        WHERE kind = 'ten' AND retired_at IS NULL AND object_key = ANY($1)
        ORDER BY object_key, first_seen, id`;

/** Tên toà từ các dòng bí danh của MỘT toà (đúng thứ tự CAU_TEN_TOA trả): nguồn đầu tiên theo THU_TU_TEN có tên thì lấy. */
export function chonTenToa(tens: ReadonlyArray<Record<string, unknown>>, thuTu: readonly string[] = THU_TU_TEN): string | null {
  for (const nguon of thuTu) {
    const t = tens.find((x) => x.source === nguon);
    if (t) return String(t.value);
  }
  return null;
}
