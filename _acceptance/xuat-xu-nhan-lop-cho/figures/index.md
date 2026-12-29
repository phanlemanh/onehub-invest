# Hình tại điểm quyết định — NB2

| Điểm | Đếm | Hình |
|---|---|---|
| Nhãn máy nộp nằm ở lớp chờ, chấp thuận mới thành nhãn (AC-2, AC-3, AC-4) | 3 bước, 3 nhánh | `duong-di-cua-lo.html`, `duong-di-cua-lo.png` |
| Nhãn cũ ghi theo sổ | 1 bước, 3 kết quả | dưới ngưỡng: bảng số trong thiết kế §1 đủ |
| Các lựa chọn còn lại trong sổ | 1 bước, không nhánh | dưới ngưỡng |

## Đề bài `duong-di-cua-lo`

- Loại: sơ đồ trạng thái, đọc trái sang phải, khổ ngang.
- Nút: «Máy nộp lô» → «Lớp chờ: chưa tính vào số nào» → «Người xem lô» rẽ ba: «Chấp thuận» → «Kho nhãn: ghi máy lưu, model, nấc, người duyệt, giờ duyệt»; «Trả» → «Không thành nhãn».
- Từ «Kho nhãn» có nhánh «Rút lô» → «Nhãn của lô rời kho, dấu vết còn».
- Nút rời ở trên: «Người bấm Lưu» đi thẳng vào «Kho nhãn: ghi người lưu».
- Từ «Máy nộp lô» nhánh lỗi: «Thiếu thông tin hay một thẻ sai» → «Từ chối cả lô».
