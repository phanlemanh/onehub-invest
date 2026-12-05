# Áp migration 146 lên DB máy thu — DA14b bac-b1-chi-khu-cap-phuong

Theo AGENTS.md «Ai quyết gì»: chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp 146 lên DB máy thu, vì hồ sơ ghi đủ năm thứ dưới đây.
Người chạy: phiên được GS giao, sau khi PR gộp (và sau DA14 `chi-so-muc-gan`, hàng này dựng trên nó). Chạy ngoài 17:00–18:00Z và
khi tải máy dưới 14. Năm tệp: `README.md` (tệp này), `sao-luu.sh`, `so-chay-thu.md`, `146-lui.sql`, `kiem-sau.sql`.

1. **Sao lưu trước** — `bash _acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/sao-luu.sh`. Ghi bản lược đồ ra
   `~/onehub-backups/db/truoc-146-<UTC>.dump`, ngoài cây kho. 146 chỉ đổi thân một hàm và độ biến động hai hàm, không chạm dòng dữ liệu.
2. **Áp** — từ checkout chính sau khi đã kéo main:
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/146_bac_b1_chi_khu_cap_phuong.sql
   ```
   rồi làm tươi bậc và số đo hằng ngày:
   ```bash
   DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/bac-du-lieu.mjs --write
   DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/do-hang-ngay.mjs --write
   ```
3. **Số chạy thử** — `so-chay-thu.md`: áp 146, đo 610, áp tệp lùi trong một giao dịch rồi ROLLBACK trên chính DB máy thu (E6). Số
   thật sau khi áp phải khớp số này trong biên tin mới vào giữa hai lần đo.
4. **Lùi** (khi số kiểm sau lệch số chạy thử ngoài biên, hay một job đêm báo lỗi ở hàm bậc) —
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < _acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/146-lui.sql
   ```
   rồi chạy lại hai lệnh làm tươi ở bước 2. Tệp lùi trả `offer_core_complete` về thân 056 nguyên văn và `offer_data_level` về
   `IMMUTABLE`; chạy thử đã chứng minh định nghĩa sau lùi giống hệt trước khi áp. Bản lược đồ ở bước 1 là đường cuối. Lùi DB không
   cần revert mã cho bậc và DO1: cờ `core.area_id` của DO1 (`pipeline/do-hang-ngay.mjs`, CORE_SQL) đọc độ biến động của
   `offer_core_complete` trong DB — `STABLE` (146) thì luật phường, `IMMUTABLE` (thân 056) thì luật cũ — nên sau lùi DO1 tự về luật
   cũ, khớp bậc. Hai chỗ KHÔNG theo DB: đoạn `COMPLETE` của `pipeline/sql/600_data_flow.sql` và cột `ward` của
   `app/src/lib/data-flow-queries.ts` cứng luật phường từ DA14. Sau khi lùi, ô «đủ lõi» trên Ops (dòng chảy dữ liệu) vẫn đếm theo
   luật phường, lệch bậc khoảng số tin chỉ tới tỉnh (71 tin đo 04/12) tới khi áp lại 146 hoặc revert hai chỗ ấy.
5. **Kiểm sau** —
   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X < _acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql
   ```

**Từ lúc gộp tới lúc áp.** Các lượt DO1 mỗi giờ (`scripts/cloud-sync-do.sh`) chạy mã mới trên DB còn thân 056; CORE_SQL đọc độ
biến động của hàm trong DB nên vẫn dùng luật cũ, khớp bậc đang có. Riêng ô «đủ lõi» trên Ops (đoạn `COMPLETE` của 600 và
`data-flow-queries.ts`) đếm luật phường ngay khi gộp, nên trong khoảng gộp → áp nó lệch bậc khoảng số tin chỉ tới tỉnh (71 tin đo
04/12). Áp sớm sau khi kéo main để thu hẹp khoảng lệch này.

**DO1 ngày áp (Hỏi-1 lối A, Mạnh xác nhận 05/12): giữ thang `thang-0811`.** Lượt `do-hang-ngay --write` đầu tiên sau áp ghi khoảng 71
dòng chuyển bậc «tụt» về B0 (đo 04/12 trên DB máy thu: 66 đơn vị B1, 5 đơn vị B2 có khu không phải phường), mỗi dòng mang lý do
thiếu trường lõi phường. Đó là kết quả của luật mới, không phải dữ liệu xấu đi; số chính xác ở `so-chay-thu.md`. Số này tăng theo
số tin S03 chỉ tới tỉnh, nên ngày áp có thể cao hơn 71; lệch so với số chạy thử chỉ đáng dừng khi vượt số tin S03 mới vào giữa hai
lần đo.
