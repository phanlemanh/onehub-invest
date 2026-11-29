-- 139_sync_swap_role.sql — HT47 sync-cloud-swap-vuot-tran-cong-mgmt: role riêng quyền tối thiểu cho bước tráo của
-- pipeline/sync-cloud.mjs. Bước tráo chạy qua kết nối Postgres (session pooler) bằng role này thay cho một lời gọi cổng
-- mgmt bị cắt ở ~100 s (lỗi 524). Thiết kế: docs/superpowers/specs/2026-11-29-sync-cloud-swap-vuot-tran-cong-mgmt-design.md §4.
-- Lời Mạnh Hỏi-1 «Có, cho tạo» (29/11 00:28Z). Áp lên Supabase theo hồ sơ áp của hàng (_acceptance/<slug>/ap-may-thu/).
--
-- KHÔNG có mật khẩu ở đây (kho công khai): mật khẩu đặt riêng bằng scripts/sync-swap-mat-khau.mjs (bộ kiểm SCRAM tính trên
-- máy, không gửi chữ rõ), ghi vào ~/.oneinvest/cloud.env chmod 600. Role chưa có mật khẩu thì không đăng nhập bằng mật khẩu được.
--
-- Quyền đúng bằng các câu buildSwapSql sinh (test pipeline/sync-cloud-swap-pg.test.mjs E2 đối chiếu, thêm bảng FILL mà quên
-- danh sách dưới thì đỏ):
--   22 bảng FILL: SELECT, INSERT, DELETE (DELETE trọn / INSERT … SELECT / DELETE bù NOT EXISTS)
--   bảng giữ chỗ (FK từ bảng ngoài FILL, trên cloud: areas ← saved_markets): thêm UPDATE (ON CONFLICT DO UPDATE)
--   sync_stage.rows: SELECT, DELETE · sync_stage.swaps: SELECT, INSERT, DELETE · USAGE schema public, sync_stage
--   BYPASSRLS: bảng cloud bật RLS khoá anon, không policy; thiếu thì DELETE/INSERT dưới RLS âm thầm 0 dòng hoặc lỗi.
-- Không DDL, không schema khác, không auth, không user_events/user_profile. FK cascade (areas → saved_markets) chạy bằng
-- quyền chủ bảng (trigger RI), role không cần quyền trên saved_markets.
-- Tên bảng: trên cloud 6 bảng airdna_* mang tên ref_calib_* (RENAME của sync-cloud); ở DB máy và CI giữ tên gốc — cấp cho
-- tên nào đang có. Idempotent: chạy lại không lỗi.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    CREATE ROLE sync_swap LOGIN BYPASSRLS NOINHERIT;
  ELSE
    ALTER ROLE sync_swap LOGIN BYPASSRLS NOINHERIT;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO sync_swap;
DO $$
BEGIN
  IF to_regnamespace('sync_stage') IS NOT NULL THEN
    EXECUTE 'GRANT USAGE ON SCHEMA sync_stage TO sync_swap';
    IF to_regclass('sync_stage.rows') IS NOT NULL THEN
      EXECUTE 'GRANT SELECT, DELETE ON sync_stage.rows TO sync_swap';
    END IF;
    IF to_regclass('sync_stage.swaps') IS NOT NULL THEN
      EXECUTE 'GRANT SELECT, INSERT, DELETE ON sync_stage.swaps TO sync_swap';
    END IF;
  END IF;
END $$;

DO $$
DECLARE
  t text;
  fill text[] := ARRAY[
    'areas', 'listings', 'market_metrics', 'listing_stats', 'area_breakdowns', 'market_asset_stats', 'nights',
    'sale_offers', 'sellers', 'asset_nodes', 'properties', 'property_offers', 'area_sources', 'dq_check_results',
    'offer_price_rank', 'airdna_markets', 'airdna_scores', 'airdna_market_metrics', 'airdna_sub_monthly',
    'airdna_future_daily', 'airdna_listings', 'airdna_submarket_metrics'];
  giu_cho text[] := ARRAY['areas'];
  ten text;
BEGIN
  FOREACH t IN ARRAY fill LOOP
    FOREACH ten IN ARRAY ARRAY[t, regexp_replace(t, '^airdna_', 'ref_calib_')] LOOP
      IF to_regclass(format('public.%I', ten)) IS NOT NULL THEN
        EXECUTE format('GRANT SELECT, INSERT, DELETE ON public.%I TO sync_swap', ten);
        IF t = ANY (giu_cho) THEN
          EXECUTE format('GRANT UPDATE ON public.%I TO sync_swap', ten);
        END IF;
      END IF;
      EXIT WHEN ten = t AND t NOT LIKE 'airdna\_%';
    END LOOP;
  END LOOP;
END $$;
