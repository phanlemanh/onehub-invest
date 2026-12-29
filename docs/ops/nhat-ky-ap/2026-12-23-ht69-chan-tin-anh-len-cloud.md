# HT69 chặn tin ảnh lên cloud — đã áp bước 4 (dọn ảnh), 23/12/2026

Bước 4 của `_acceptance/chan-tin-anh-len-cloud/ap.md` (hồ sơ đã ký, giữ nguyên). Chỉ số đếm: không đường công khai, không tên tệp ảnh. Bản đủ nằm ở máy thu, thư mục `~/.local/share/onehub/don-anh-tin-anh/`.

- **Lời Mạnh** (phiên FX, 23/12 07:08 giờ VN), nguyên văn: «dọn ảnh HT69: đồng ý cả hai việc, tải 189 tệp từ thùng công khai về Mac mini
  trước, đủ 189 tệp thì xoá 189 tệp ấy trên thùng và 195 dòng ở máy thu».
- **Trước khi chạy**: giám sát đợt soát mã ba lệnh.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 07:11 | Tải tệp về máy thu | 189 / 189 tệp, 3,14 MB, có sổ băm |
| 07:11 | So danh sách sắp xoá với bản đã trình Mạnh | trùng băm |
| 07:12:05–07:12:41 | Xoá, giữ khoá `s4` | 195 dòng `media_public`, 189 tệp, 0 lỗi, 0 tệp vắng, mã 0 |
| 07:13 | Đếm lại ở máy thu | 0 dòng, 0 tệp |
| 07:13 | Gọi lại 189 tệp đã xoá qua đường công khai | 189 / 189 trả 400, không lấy từ bộ đệm |
| 07:13 | Gọi 6 tệp dùng chung với tin khác | 6 / 6 trả 200 |

- **Số lệch với `ap.md`**: bản chép 20/12 có 199 dòng, 193 tệp; số thật ngày 23/12 là 195 dòng, 189 tệp. Lời Mạnh theo số thật.
- **Sao lưu**: 195 dòng (tệp JSON có băm) và 189 tệp ảnh, đều ở máy thu.
- **Lùi**: đẩy lại 189 tệp đúng tên cũ rồi nạp lại 195 dòng. Đẩy lại là ghi cloud, cần một lời riêng mới của Mạnh.
