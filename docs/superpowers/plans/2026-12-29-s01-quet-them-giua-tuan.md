# ZC42 S01 quét thêm giữa tuần — kế hoạch

**Mục tiêu:** thứ Tư S01 quét đủ 15 trang thay lượt thử một trang; trang 1 ra 0 thẻ thì lượt báo hỏng.

**Thiết kế:** `docs/superpowers/specs/2026-12-29-s01-quet-them-giua-tuan-design.md`. Mạnh duyệt phạm vi 29/12/2026, kèm hai khuyến nghị: bắt đầu 06/01/2027,
và đổi hai cảnh trong phép đo đã ký của ZC36 in giờ từng bước thu.

**Làn:** phiên ZCode `s02` viết tệp bọc và ca thử AC-1, 2, 3, 5; LL viết lệnh kiểm chuẩn, ca thử AC-4, và soát. Mã viết trước lúc duyệt theo lời giám sát
29/12, chưa chạy với nguồn thật lần nào.

- [x] **Việc 1. Tệp bọc** `scripts/smoke-daily.sh`: chọn lượt sau cổng nguồn, một bước thu, xét kết quả trong hàm bước. Phục vụ E1, E2, E3, E5.
- [x] **Việc 2. Lệnh kiểm chuẩn** `scripts/chuan-dau-ra/ban-thu.mjs`: lượt thứ Tư 20 giờ là loại riêng. Phục vụ E4, E6.
- [x] **Việc 3. Ngày bắt đầu** `GIUA_TUAN_TU="2027-01-06"`, kèm ca kiểm ngày ấy là thứ Tư. Bộ ca chạy xanh cả khi ngày để trống, tức là lùi được.
- [x] **Việc 4. Phép đo ZC36** `probes/truoc-sau.mjs`: cảnh «lành» và «0 thẻ» đòi đúng giá trị mới; bản phá của tệp bọc S01 nay lộ thêm cảnh «0 thẻ»; đồng hồ
  giả đứng ở thứ Năm, không có nó thì phép đo đỏ mỗi thứ Tư từ 06/01.
- [ ] **Việc 5. Chấm** E1–E6, rồi ghim lại hồ sơ ZC36 vì tệp bọc và phép đo của nó đổi.
- [ ] **Việc 6. PR và Cổng Bằng chứng.** Thẻ nêu rõ phần thêm ở Việc 4 ngoài hai cảnh đã duyệt.

**Sau khi gộp và kéo `main`:** lượt thật đầu tiên 20:00 ngày 06/01/2027. Đo mỗi thứ Năm bằng `do-can-moi.mjs`; đủ ba lượt thì báo giám sát.
