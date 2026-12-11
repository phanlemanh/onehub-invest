# Ghi chú cho lượt chấm DA13 (trang-du-an-invest)

GS phán 05/12: E9 chụp trong lượt chấm S4 trên M5, không chụp trước. Ghi chú này để người chấm dựng bản chạy đúng một lần.

## Dựng bản chạy cho E9 (M5)

1. **DB riêng lượt, không đụng bản chép gốc.** Chép `oneinvest_may_thu` (bản chép máy thu trên M5) sang một DB tên
   `oneinvest_suite_da13ui`, ví dụ `CREATE DATABASE oneinvest_suite_da13ui TEMPLATE oneinvest_may_thu;` trong container
   `one-invest-db` (không phiên nào được nối vào bản mẫu lúc chép). Không ghi gì vào `oneinvest_may_thu` hay DB `oneinvest`.
2. **Áp migration 164 vào DB riêng lượt đó** (chỉ tạo một view):
   `docker exec -i one-invest-db psql -U oneinvest -d oneinvest_suite_da13ui -v ON_ERROR_STOP=1 < db/migrations/164_project_public_profiles.sql`.
   Thiếu view thì mọi trang dự án ra 404 và thẻ tin không có liên kết — không phải lỗi của hàng.
3. **Dev server của worktree ở :3456** (`.claude/launch.json`, cấu hình `app`) với `DATABASE_URL` tường minh trỏ
   `oneinvest_suite_da13ui`. Biến rỗng hay trỏ DB `oneinvest` thì dừng, không chụp (luật ui-capture, sự cố 03/12).
4. **Sáu ảnh theo `evals.yaml` E9**, đặt ở `evidence/E9-step1.png` … `E9-step6.png`:
   - step1: dự án đủ trường CĐT nhất, 1280 px, sáng. Chọn bằng
     `SELECT slug, market_area_id FROM project_public_profiles ORDER BY (investor IS NULL), (legal_status IS NULL), (project_scale IS NULL), (cdt_price_min_vnd IS NULL), building_count DESC NULLS LAST LIMIT 1;`
   - step2: dự án thiếu mọi trường CĐT (`investor`, `legal_status`, `project_scale`, giá CĐT đều NULL).
   - step3 và step4: trên dự án đủ, tab Cho thuê (trống thì chụp trạng thái trống có nút sang Bán), rồi trang 2 tab Bán nếu có.
   - step5: cùng trang ở 390 px, tối; ghi `scrollWidth` và `clientWidth` vào observed.
   - step6: slug không đạt, ví dụ `/vn/hanoi/projects/khong-co-du-an-nay` → 404 «Không tìm thấy dự án» có nút về thị trường.
   URL trang: `/vn/<phần sau «vn-» của market_area_id>/projects/<slug>`.
5. Xong thì xoá `oneinvest_suite_da13ui`.

## Phải có trong báo cáo và thẻ

- **Ô scripts `chep-db-sang-m5.test.mjs` đỏ có sẵn trên main**, không do hàng này: `os.userInfo()` ném ENOENT khi nạp tệp trong
  container M5 (`scripts/chep-db-sang-m5.mjs:29`). Sửa ở HT58, PR phanlemanh/onehub-invest#684. Soát M5 ở 170fdc530: các ô khác xanh
  (app 1381/1381 gồm sáu ca DB của DA13, pipeline 1320/1320, agent, data-api).
- `da13_dem` chạy với `--ap-tam-164` (dựng view trong một giao dịch rồi lùi; lệnh từ chối DB tên `oneinvest`). Đây là đổi cách đo
  của E17, chờ Mạnh phê ở mục Treo (dòng sổ revisit E17).
- E15: câu hỏi cho Mạnh ở Cổng Bằng chứng (người dùng không đăng nhập có cần đọc thẳng bảng không), dòng sổ revisit E15. Gói xin lời
  cloud ở `ap.md` mục «Gói xin lời Mạnh».
