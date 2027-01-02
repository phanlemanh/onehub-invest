-- 194_noi_can_vao_thang_bac.sql — DO5 noi-can-vao-thang-bac: tin đã gắn đúng căn (view offer_unit, 160) được tính vào thang bậc B3–B5.
-- Trước 194 hai hàm của 087/105 hỏi offer_unit_key(), chỗ cắm luôn trả NULL, nên 0 căn dù 30/12 có 78 tin S03 gắn đúng 66 căn.
-- Thiết kế: docs/superpowers/specs/2026-12-30-noi-can-vao-thang-bac-design.md · hồ sơ _acceptance/noi-can-vao-thang-bac (Mạnh duyệt
-- phạm vi và kế hoạch 02/01/2027). Chỉ máy thu, KHÔNG sync cloud; không bảng, không cột, không field mới (ADR-0011 không áp).
--
-- VÁ THÂN ĐANG CHẠY, không chép thân từ tệp: unit_data_level() trên máy thu đã mang đoạn của 129, chép lại thân 087 là mất đoạn ấy.
--   unit_data_level()  — đọc offer_unit một lần cho cả tập, thay lời gọi offer_unit_key() theo từng tin;
--   data_level_units() — tính căn một lần; phía tin loại đúng những tin nằm trong danh sách của căn, không tự hỏi lại «đã gắn căn chưa».
--                        Hai phía hỏi hai kiểu thì tin gắn căn có loại nhà máy ghi tạm (129) biến mất: không là tin, không trong căn nào.
-- Kiểm đủ mọi đoạn của cả hai hàm rồi mới đổi hàm nào. Đoạn vắng hay có hơn một lần thì dừng, không đổi gì. Hàm đã có dấu «194 (DO5)» thì
-- bỏ qua; chạy lại không đổi gì và không thêm dòng ops_audit.
-- Dòng ops_audit 'thang-bac:noi-can' chỉ cho biết NGÀY nối; «đã nối hay chưa» báo cáo ngày xét theo dấu trong thân hàm.
-- Lùi: db/migrations/lui/lui-194.sql.

DO $va$
DECLARE
  ham  text[] := ARRAY['unit_data_level()', 'data_level_units()'];
  dau  constant text := '194 (DO5)';
  than text[] := '{}';
  cu   text[];
  moi  text[];
  d    text;
  i    integer;
  k    integer;
  lan  integer;
  da_doi text[] := '{}';
BEGIN
  IF to_regclass('public.offer_unit') IS NULL THEN
    RAISE EXCEPTION '194: cần áp 160 trước (chưa có view offer_unit)';
  END IF;

  FOR k IN 1 .. 2 LOOP
    IF to_regprocedure(ham[k]) IS NULL THEN
      RAISE EXCEPTION '194: cần áp 087 và 105 trước (chưa có %)', ham[k];
    END IF;
    d := pg_get_functiondef(ham[k]::regprocedure);
    IF position(dau IN d) > 0 THEN
      than := than || NULL::text;   -- đã vá: bỏ qua hàm này
      CONTINUE;
    END IF;
    IF k = 1 THEN
      cu := ARRAY[$q$JOIN units un ON un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'$q$];
      moi := ARRAY[$q$JOIN (WITH gc AS MATERIALIZED (SELECT ou.offer_id, ou.unit_key FROM offer_unit ou WHERE ou.muc = 'can')
            SELECT * FROM gc) gc ON gc.offer_id = o.offer_id   -- 194 (DO5): đọc offer_unit một lần cho cả tập
      JOIN units un ON un.unit_key = gc.unit_key AND un.status = 'active'$q$];
    ELSE
      cu := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an')$q$,
        $q$AND (NOT offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id)
          OR NOT EXISTS (SELECT 1 FROM units un WHERE un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'))$q$,
        $q$FROM unit_data_level() u$q$];
      moi := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an'),
  can AS MATERIALIZED (SELECT * FROM unit_data_level()),   -- 194 (DO5): tính căn một lần; tin bám đúng danh sách tin của căn
  trong_can AS MATERIALIZED (SELECT unnest(c.offer_ids) AS offer_id FROM can c)$q$,
        $q$AND NOT EXISTS (SELECT 1 FROM trong_can tc WHERE tc.offer_id = o.offer_id)$q$,
        $q$FROM can u$q$];
    END IF;
    FOR i IN 1 .. cardinality(cu) LOOP
      lan := (length(d) - length(replace(d, cu[i], ''))) / length(cu[i]);
      IF lan <> 1 THEN
        RAISE EXCEPTION '194: đoạn % cần thay trong % xuất hiện % lần, phải đúng một lần — dừng, không đổi gì', i, ham[k], lan;
      END IF;
    END LOOP;
    FOR i IN 1 .. cardinality(cu) LOOP
      d := replace(d, cu[i], moi[i]);
    END LOOP;
    than := than || d;
  END LOOP;

  FOR k IN 1 .. 2 LOOP
    IF than[k] IS NOT NULL THEN
      EXECUTE than[k];
      da_doi := da_doi || ham[k];
    END IF;
  END LOOP;

  IF cardinality(da_doi) > 0 THEN
    INSERT INTO ops_audit (actor, action, env, detail)
    VALUES ('migration:194', 'thang-bac:noi-can', 'local', jsonb_build_object('ham', da_doi));
  ELSE
    RAISE NOTICE '194: hai hàm đã nối — bỏ qua';
  END IF;
END $va$;

COMMENT ON FUNCTION offer_unit_key(text) IS
  '194 (DO5): không còn ai dùng, đọc view offer_unit. Giữ hàm vì 087 và 105 nạp lại vẫn gọi tên nó.';
