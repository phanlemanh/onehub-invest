# Hồ sơ áp lên máy thu — slo-s02-tam-ngay-canh-bao-dem-dau (migration 140)

Áp SAU khi PR gộp, theo chữ ký Cổng Bằng chứng, từ `origin/main`. **Thứ tự: áp 140 khi checkout chính CHƯA kéo main**, rồi
mới kéo (mã mới ném «source_registry chưa có cột slo_hours — áp migration 140» khi sổ chưa có cột). Không có bước cloud:
`source_registry` không sync lên cloud.

Bản nháp ở S1 — số chạy thử và lệnh cụ thể điền ở S3/S4; thiếu một trong năm mục thì chữ ký không phủ việc áp.

1. **Sao lưu trước** — `pg_dump -t source_registry --data-only --column-inserts` vào `~/onehub-backups/db/source_registry-truoc-140-<giờ>.sql`
   (quyền 600). Số mong đợi: 17 dòng (đếm 29/11).
2. **Lệnh áp** — `git -C ~/dev/onehub-invest show origin/main:db/migrations/140_source_registry_slo_hours.sql` vào tệp tạm rồi
   `docker exec -i … psql -v ON_ERROR_STOP=1` hai lần; lần hai không đổi ô nào (AC-1).
3. **Số chạy thử** — AC-8 trên bản chép DB máy thu của lượt chấm: trước S02/vn `fresh` SLO 840; sau S02/vn theo kỳ vọng
   suy từ `max()`/`min()` (29/11: `stale`, ≈ 929 giờ, SLO 192). Điền số của lượt S4.
4. **Cách lùi** — `UPDATE source_registry SET cadence_hours = 840, slo_hours = NULL WHERE code = 'S02'`, rồi
   `ALTER TABLE source_registry DROP COLUMN slo_hours` chỉ khi đã lùi cả mã (mã mới cần cột); hoặc nạp lại tệp sao lưu bước 1.
   Chạy thử cách lùi trên bản chép ở S4.
5. **Lệnh kiểm sau** — `node scripts/check-freshness.mjs --json` trên DB chung: hàng S02/vn bằng số chạy thử (lệch thì dừng
   và báo); lượt `push-ops-facts` kế tiếp ghi khối `freshness` không lỗi và mang cùng hàng S02/vn.
