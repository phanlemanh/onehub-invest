-- lui-185.sql — lùi 185_hang_viec.sql (BT7 hang-viec-chay-bong-s06): bỏ hai bảng của hàng việc chạy bóng cùng ba hàm của nó.
-- XOÁ mọi quyết định đã ghi, không lấy lại được: trên DB máy thu cần lời riêng của Mạnh. Không chạm bảng nào khác; bóng tự về «chưa áp 185».
-- Chạy lại được.

BEGIN;

DROP TABLE IF EXISTS work_items;
DROP TABLE IF EXISTS work_batches;
DROP FUNCTION IF EXISTS work_decision_same_tx();
DROP FUNCTION IF EXISTS work_decision_fill_once();
DROP FUNCTION IF EXISTS work_decision_reject();

COMMIT;
