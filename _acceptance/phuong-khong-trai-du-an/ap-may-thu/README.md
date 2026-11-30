# Áp migration 143 và 145 lên DB máy thu — DV5 phuong-khong-trai-du-an

Theo AGENTS.md «Ai quyết gì»: chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp 143 rồi 145 lên DB máy thu, vì hồ sơ ghi đủ năm thứ
dưới đây. Người chạy: phiên được GS giao, sau khi PR gộp, từ checkout chính đã kéo `main`. Chạy dưới khoá `s4` của đợt, ngoài
khung có giờ. Tệp của thư mục: `README.md` (tệp này), `sao-luu.sh`, `canh.sh`, `chay-thu.sh` + `chay-thu.md`, `145-lui.sql`, `143-lui.sql`, `dem.sql`.

145 vá phần chèn của 143 vào `resolve_offer_fields` (GS phán 30/11 sau soát M5: không sửa 143 đã commit): trả chữ của 099 về
nguyên văn, giữ nhãn `du-an-trai-tinh` bằng cột `fp_area_tt` và một vế đứng đầu biểu thức. Luôn áp đôi 143 → 145, lùi ngược.

1. **Sao lưu trước** — `bash _acceptance/phuong-khong-trai-du-an/ap-may-thu/sao-luu.sh`. Ghi hai bản ra
   `~/onehub-backups/db/`, ngoài cây kho: dữ liệu bảng `sale_offer_records` (143 + 145 đổi cột `area_id` và nhãn của 28 tin) và lược
   đồ (thân `resolve_offer_fields` trước áp).
2. **Áp** — chỉ khi không có lượt nạp S03 nào chạy: `bash _acceptance/phuong-khong-trai-du-an/ap-may-thu/canh.sh` thoát 0
   (không phiên nào đang chạm tin S03, phút mod 15 trong 3…11), rồi ngay sau đó:
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/143_phuong_khong_trai_du_an.sql
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/145_giu_nhan_trai_tinh.sql
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -c "SELECT resolve_offer_fields(array(SELECT offer_id FROM sale_offer_records WHERE source = 'S03'))"
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < pipeline/sql/450_dq_checks.sql
   ```
   Lượt nạp S03 kế (15 phút) cũng gọi `resolve_offer_fields` nên tin mới vào đi cùng luật; cột `area_id` lên cloud theo sync
   thường, không DDL cloud.
3. **Số chạy thử** — `chay-thu.md`: `bash db/db-thu.sh oneinvest_suite_pkt --chay bash _acceptance/phuong-khong-trai-du-an/ap-may-thu/chay-thu.sh`
   chạy trên BẢN CHÉP DB máy thu của riêng lượt (GS 30/11: không chạy trên DB sống, kể cả trong giao dịch ROLLBACK), một giao dịch rồi ROLLBACK:
   đếm → phân xử toàn S03 bằng luật hiện hành (đo giây) → áp 143 rồi 145 → phân xử (đo giây) → đếm → lùi → đếm. Số thật sau áp phải
   khớp số chạy thử trong biên tin mới vào giữa lúc chép và lúc áp. Số giây phân xử là số đo trên bản chép.
4. **Lùi** (nếu cần) — cũng sau `canh.sh` thoát 0:
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < _acceptance/phuong-khong-trai-du-an/ap-may-thu/145-lui.sql
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < _acceptance/phuong-khong-trai-du-an/ap-may-thu/143-lui.sql
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < pipeline/sql/450_dq_checks.sql
   ```
   Thứ tự lùi ngược thứ tự áp: `145-lui.sql` trả `resolve_offer_fields` về trạng thái sau 143, rồi `143-lui.sql` trả cột của tin mang nhãn `du-an-trai-tinh` về G (`goc` của nhãn), gỡ lời gọi hàm mới khỏi `resolve_offer_fields`,
   bỏ hàm, rồi phân xử lại các tin ấy bằng luật 099/102. Đã chạy trên DB thử: ca `PKT-AC-8` của
   `pipeline/scripts/phuong-khong-trai-du-an.test.mjs` (lùi 145 rồi 143: cột về G, thân `resolve_offer_fields` bằng bản không có 143, áp lại
   được; chiều đỏ bỏ bước trả cột thì đỏ) — và trên bản chép DB máy thu trong giao dịch chạy thử (bước «sau lùi» của `chay-thu.md`).
   Bản sao lưu ở bước 1 là đường cuối.
5. **Kiểm sau** —
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X < _acceptance/phuong-khong-trai-du-an/ap-may-thu/dem.sql
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -c "SELECT status, detail FROM dq_check_results WHERE check_name = 's03-phuong-trai-du-an'"
   ```
   Đạt khi: `trai_tinh` = 0; `dinh_vi` bằng số trước áp (định vị đọc dự án, không đọc khu vực); `doi_phuong`, `ve_tinh`,
   `de_trong` khớp chạy thử; kiểm `s03-phuong-trai-du-an` là `pass`. Lệch thì dừng và báo, không tự sửa cho khớp.
