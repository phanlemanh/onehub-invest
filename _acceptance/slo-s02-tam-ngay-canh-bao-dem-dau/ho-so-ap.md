# Hồ sơ áp lên máy thu — slo-s02-tam-ngay-canh-bao-dem-dau (migration 140)

Áp SAU khi PR gộp, theo chữ ký Cổng Bằng chứng, từ `origin/main`. **Thứ tự: áp 140 khi checkout chính CHƯA kéo main**, rồi
mới kéo (mã mới ném «source_registry chưa có cột slo_hours — áp migration 140» khi sổ chưa có cột). Không có bước cloud:
`source_registry` không sync lên cloud.

Số chạy thử và chạy thử cách lùi đo 01/12 12:10Z trên bản chép DB máy thu (`db/db-thu.sh oneinvest_suite_ht48 --chay`, dưới
khoá s4, GS phán 01/12), một lệnh, cùng một bản chép:
`sh -c 'node …/probes/may-thu.mjs; node …/probes/lui-thu.mjs'` — `may-thu.mjs` thoát 0, `lui-thu.mjs` thoát 0.

1. **Sao lưu trước** — `pg_dump -t source_registry --data-only --column-inserts` vào `~/onehub-backups/db/source_registry-truoc-140-<giờ>.sql`
   (quyền 600). Số mong đợi: 17 dòng (đếm 01/12 12:10Z trên DB chung, chỉ đọc).
2. **Lệnh áp** — `git -C ~/dev/onehub-invest show origin/main:db/migrations/140_source_registry_slo_hours.sql` vào tệp tạm rồi
   `docker exec -i … psql -v ON_ERROR_STOP=1` hai lần; lần hai không đổi ô nào (AC-1).
3. **Số chạy thử** — AC-8 (`probes/may-thu.mjs`) trên bản chép, 01/12 12:10Z:
   - `TRUOC S02/vn fresh slo=840` (mã cũ, sổ chưa áp 140).
   - `KY-VONG status=stale ageHours=983 sloHours=192 ly_do=vòng quay` (suy độc lập từ `min(captured_at)` thị trường vn).
   - `SAU status=stale ageHours=983 sloHours=192 ly_do=vòng quay` (CLI thật sau áp) — bằng kỳ vọng từng trường.
   - `KHAC 0` (mọi hàng mã khác bằng nhau trước/sau) · `DO-CHUNG ok` · `DB-CHUNG khong doi` (DB chung không bị ghi).
   - `source_registry`: 17 dòng trước và sau.
   - Nghĩa là ngay sau áp S02/vn sẽ ĐỎ «vòng quay» (thị trường cũ nhất 983 giờ > SLO 192) — đỏ trung thực, đúng chủ đích hàng.
     Số giờ tăng theo đồng hồ; lệnh kiểm sau so trạng thái, SLO, lý do và tuổi ±(giờ đã trôi từ 12:10Z).
4. **Cách lùi** — `UPDATE source_registry SET cadence_hours = 840, slo_hours = NULL WHERE code = 'S02'`, rồi
   `ALTER TABLE source_registry DROP COLUMN slo_hours` chỉ khi đã lùi cả mã (mã mới cần cột); hoặc nạp lại tệp sao lưu bước 1.
   **Đã chạy thử** (`probes/lui-thu.mjs`, cùng bản chép vừa áp 140, 01/12 12:10Z):
   - sau `UPDATE`: `LUI-1 ma-moi S02/vn status=fresh ageHours=23 sloHours=840` (mã mới vẫn chạy);
   - sau `DROP COLUMN`: `LUI-2 ma-cu S02/vn status=fresh ageHours=23 sloHours=840` (mã cũ đọc như trước 140);
   - `LUI-KHOP`: sổ sau lùi bằng sổ DB chung (chưa áp 140) từng ô, 17 = 17 dòng.
5. **Lệnh kiểm sau** — `node scripts/check-freshness.mjs --json` trên DB chung: hàng S02/vn bằng số chạy thử (lệch thì dừng
   và báo); lượt `push-ops-facts` kế tiếp ghi khối `freshness` không lỗi và mang cùng hàng S02/vn.
