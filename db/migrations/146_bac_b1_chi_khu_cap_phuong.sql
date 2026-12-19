-- 146_bac_b1_chi_khu_cap_phuong.sql — DA14b bac-b1-chi-khu-cap-phuong (gánh phần thang bậc của DF7 phuong-that-trong-truong-loi):
-- bậc B1 «đủ trường lõi» chỉ nhận khu cấp phường.
-- docs/superpowers/specs/2026-12-01-bac-b1-chi-khu-cap-phuong-design.md · _acceptance/bac-b1-chi-khu-cap-phuong/ (Mạnh duyệt 01/12).
-- Số 146 do giám sát đợt dot0-cam-mau cấp (sổ SO-MIGRATION).
--
-- Thay THÂN offer_core_complete (056), giữ chữ ký năm tham số: vế phường đúng khi area_id là khu `region_type = 'submarket'`
-- (trước: mọi area_id khác rỗng, kể cả mã tỉnh/thành). Mọi hàm bậc gọi hàm này lúc chạy — offer_data_level (056/087),
-- property_data_level (056/059), data_level_units() (087/105), hàm của 129 — nên tự theo luật mới; KHÔNG sửa migration cũ.
-- Hàm nay đọc bảng `areas` nên khai STABLE; offer_data_level là bên gọi duy nhất đang khai IMMUTABLE (soát pg_proc máy thu 01/12)
-- nên hạ xuống STABLE cùng lúc (không đổi thân), để planner không gập hằng một hàm đọc bảng.
-- KHÔNG sync cloud: các hàm bậc chỉ ở máy thu (056/087). Áp lên DB máy thu là lời của chữ ký Cổng Bằng chứng theo hồ sơ
-- _acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/, sau gộp, kèm sao lưu. Lùi: ap-may-thu/146-lui.sql.
-- Idempotent: CREATE OR REPLACE + ALTER FUNCTION chạy lại không đổi gì.

CREATE OR REPLACE FUNCTION offer_core_complete(p_kind text, p_property_type text, p_price_vnd numeric, p_area_m2 numeric,
                                               p_area_id text)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce(p_kind <> '', false) AND coalesce(p_property_type <> 'unknown', false)
     AND coalesce(p_price_vnd > 0, false) AND coalesce(p_area_m2 > 0, false)
     AND EXISTS (SELECT 1 FROM areas a WHERE a.id = p_area_id AND a.region_type = 'submarket')
$$;

ALTER FUNCTION offer_data_level(text, text, numeric, numeric, text, boolean) STABLE;
