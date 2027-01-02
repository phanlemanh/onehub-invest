// gop-anh-bai.mjs — ZC25: luật ghi danh sách ảnh và mã bản thu của một bài khi bài ấy được nạp thêm lần nữa.
// Dùng trong câu `INSERT INTO stg_zalo_posts … ON CONFLICT (post_id) DO UPDATE SET` của import-airbnb.mjs.
//
// Trước ZC25, `media_files` lấy trọn bản nạp sau, nên bản gốc ghi «tải lỗi» nạp sau bản bù thì xoá ảnh đã bù. Nay mỗi link chọn một
// phần tử bằng chính dữ liệu của nó, không bằng thứ tự nạp: nạp xuôi, nạp ngược, nạp lại hay bị ngắt đều ra một kết quả.
// Gộp nằm trong một câu ghi: hai tiến trình nạp cùng bài thì câu sau chờ khoá dòng rồi gộp trên dòng mới nhất.
//
// Giới hạn: link nào thuộc bài thì theo cột `media` của bản nạp sau, như trước. Raw tới 30/12/2026 không có bài nào đổi bộ link.

const CU = "stg_zalo_posts";
const MOI = "EXCLUDED";

/** Thứ bậc một phần tử: tải được (có tệp, không lỗi) < link chết < lỗi khác. Số nhỏ thắng. */
const BAC = `CASE WHEN e->>'file' IS NOT NULL AND e->>'error' IS NULL THEN 0 WHEN e->>'error' = 'http-404' THEN 1 ELSE 2 END`;

/**
 * media_files sau khi gộp. Bản nạp sau không có danh sách thì giữ danh sách cũ. Mỗi link: bậc nhỏ hơn, rồi có mã băm, rồi mã bản thu
 * lớn hơn; vế cuối (chữ của phần tử) chỉ để hai phần tử khác nhau trong CÙNG bản thu vẫn có một thứ tự cố định.
 * Thứ tự kết quả là thứ tự link trong bài (media-rows.mjs lấy thứ tự ảnh trên tin từ đây); một link lặp trong bài thì lặp như danh sách đã có.
 * Phần tử của bản nạp sau mà link không có trong `media` (hay `media` không phải danh sách) đứng cuối, theo thứ tự của bản ấy.
 */
export const SQL_GOP_MEDIA_FILES = `CASE
  WHEN ${MOI}.media_files IS NULL THEN ${CU}.media_files
  WHEN jsonb_typeof(${CU}.media_files) IS DISTINCT FROM 'array' OR jsonb_typeof(${MOI}.media_files) <> 'array' THEN ${MOI}.media_files
  ELSE (
    WITH ung AS (
      SELECT e, e->>'url' AS url, moi, tt, row_number() OVER (PARTITION BY moi, e->>'url' ORDER BY tt) AS lan
      FROM (
        SELECT c.e, c.tt, false AS moi FROM jsonb_array_elements(${CU}.media_files) WITH ORDINALITY AS c(e, tt)
        UNION ALL
        SELECT m.e, m.tt, true FROM jsonb_array_elements(${MOI}.media_files) WITH ORDINALITY AS m(e, tt)
      ) hai
    ),
    chon AS (
      SELECT DISTINCT ON (url) url, e, max(lan) OVER (PARTITION BY url) AS so_lan
      FROM ung WHERE url IS NOT NULL
      ORDER BY url, ${BAC}, (e->>'sha256' IS NULL), (e->>'snapshotId') COLLATE "C" DESC NULLS LAST, e::text COLLATE "C"
    ),
    link AS (
      SELECT l.e->>'url' AS url, l.tt, row_number() OVER (PARTITION BY l.e->>'url' ORDER BY l.tt) AS lan
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(COALESCE(${MOI}.media, ${CU}.media)) = 'array'
                                     THEN COALESCE(${MOI}.media, ${CU}.media) ELSE '[]'::jsonb END) WITH ORDINALITY AS l(e, tt)
    )
    SELECT jsonb_agg(ra.e ORDER BY ra.ngoai, ra.tt)
    FROM (
      SELECT chon.e, false AS ngoai, link.tt FROM link JOIN chon USING (url) WHERE link.lan <= chon.so_lan
      UNION ALL
      SELECT COALESCE(chon.e, ung.e), true, ung.tt FROM ung LEFT JOIN chon USING (url)
      WHERE ung.moi AND NOT EXISTS (SELECT 1 FROM link WHERE link.url = ung.url)
    ) ra
  )
END`;

/**
 * snapshot_id của bài: bản thu có giờ thu sớm nhất, cùng luật với `captured_at` ngay cạnh; bằng giờ thì mã nhỏ hơn. Dòng cũ trống
 * `captured_at` thì giữ mã cũ. Không có luật này thì bỏ xếp bản bù xuống cuối sẽ làm 695 bài mang mã bản bù thay cho bản gốc.
 */
export const SQL_SNAPSHOT_ID_SOM_NHAT = `CASE
  WHEN ${MOI}.captured_at < ${CU}.captured_at
    OR (${MOI}.captured_at = ${CU}.captured_at AND ${MOI}.snapshot_id COLLATE "C" < ${CU}.snapshot_id COLLATE "C")
  THEN ${MOI}.snapshot_id ELSE ${CU}.snapshot_id END`;
