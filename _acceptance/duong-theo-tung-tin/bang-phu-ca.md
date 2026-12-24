# Bảng phủ ca: tin P1 đi thẳng tới Invest

Số đếm từ bản chép DB máy thu chụp 03:15:57 ngày 25/12 và nhật ký máy thu, chỉ đọc. Không số nào từ dữ liệu viết tay. Tệp số: `discovery/`.

## 1. Tin mới của tuần 18–24/12 rơi vào đâu

| Ca | Số tin | Hàng này | Ai đọc phía sau |
|---|---:|---|---|
| Tin chữ hiện được, có m² | 632 | trong phạm vi, AC-1, AC-4 | cổng Invest, API |
| Tin chữ hiện được, chỉ có dải diện tích | 540 | trong phạm vi, AC-1, AC-4 | cổng Invest, API |
| Tin chỉ đọc từ ảnh | 408 | ngoài phạm vi: luật giữ ở máy thu; AC-5 chặn | Ops máy thu |
| Tin chữ thiếu trường (diện tích 656, loại hình 233, phường 126, giá 5; một tin có thể thiếu nhiều ô) | 842 | ngoài phạm vi: thiếu trường, không phải chậm | Ops |

## 2. Bài vào máy lúc nào

| Ca | Bài trong tuần | Tin 22–24/12 | Hôm nay p50 / p90 (phút) | AC |
|---|---:|---:|---|---|
| 7–22 giờ | 73.591 | 523 | 47,5 / 71,8 | AC-3, AC-4 |
| 22–24 giờ | 5.929 | 36 cho cả 22–7 giờ | 120 / 387 cho cả 22–7 giờ | AC-7 |
| 0–2 giờ, khi lượt đêm giữ khoá để model đọc bài | 1.411 | như trên | như trên | AC-7 |
| 2–7 giờ | 2.283 | như trên | như trên | AC-7 |
| Chờ bổ sung trường quá 5 phút | không đếm riêng | 34 trên 559 | giữ nguyên quãng chờ trong mô phỏng | thước AC-9 thấy, không sửa |

## 3. Bài mới làm gì với tin (thả lại bài thật ngày 24/12)

| Ca | 15 phút, 194 bài | 2 giờ, 1.766 bài | AC |
|---|---:|---:|---|
| Mở tin mới | 1 | 10 | AC-1, AC-4 |
| Đổi tin mang chính bài vừa thả, gồm tin mới | 53 | 329 | AC-1 |
| Đổi tin khác của cùng người đăng (đổi số người bán, dải, nơi gắn) | 14 | 10 | AC-1 |
| Tin của người khác chỉ đổi cột nhật ký xuất xứ | 111 | 2 | AC-1: không ghi lại, không gửi |
| Tin của người khác đổi cột lên cloud | 0 | 0 | AC-1 đỏ nếu lượt nhanh bỏ sót |
| Tin nghỉ | không tách riêng; nhật ký: 21 tin trong 180 lượt nạp | như trên | AC-1, AC-4, AC-6 |
| Đổi giá, nối hai tin | không tách riêng ở hai lần thả | không tách riêng | AC-1 cấy riêng từng ca trên DB dựng từ migration |
| Bài không đổi tin nào (không giá, lặp) | phần còn lại | phần còn lại | AC-4: không gọi cloud |

## 4. Thứ đổi ngoài bài mới

| Ca | Số hôm nay | Phải xảy ra | AC |
|---|---|---|---|
| Thẻ địa chỉ nhóm được duyệt hay sửa | 43 thẻ đã duyệt | áp cho mọi bài của nhóm ở lượt kế | AC-2 |
| Danh bạ khu vực, tên xã cũ đổi | hàm dò xã cũ chiếm 104 giây một lượt, do HT98 rút | danh sách dựng lại mỗi lượt, không dùng bản cũ | AC-2 |
| Công tắc gom tin hai tầng, đổi giá | đang tắt | cả hai trạng thái cho kết quả bằng lượt thường | AC-1 |
| Bản luật đọc đổi sau khi gộp mã | mỗi lần gộp | lượt kế ghi mọi tin đổi theo luật mới | AC-2 |
| Nhãn đọc gộp mới từ lượt đêm | một lượt mỗi đêm, khoảng 7.050–7.560 giây | lên theo lượt nhanh kế | AC-1 |

## 5. Các lượt gặp nhau

| Ca | Số hôm nay | Phải xảy ra | AC |
|---|---|---|---|
| Đồng bộ thường đang chạy, tăng dần | 60–130 giây, ước, chưa đo trên cloud thật | đẩy riêng nhường, lượt nhanh kế gửi | AC-6 |
| Chép trọn 03:00 | 790–814 giây | như trên | AC-6 |
| Đẩy riêng đang chạy thì tới giờ đồng bộ thường | chưa có | lượt thường chờ rồi chạy | AC-6 |
| Đẩy đứt sau khi cloud đã nhận | chưa có đường này nên chưa có số | so mã lượt như HT85 | AC-6 |
| Lượt đêm giữ khoá nạp | 02:04–02:13 mới nhả, ba đêm gần nhất | nhả trước bước model | AC-7 |
| Khu vực của tin chưa có trên cloud | khoá ngoại duy nhất của ba bảng | hoãn tin ấy, tin khác vẫn lên | AC-4 |
| Nơi gắn trỏ toà chưa có trên cloud | không khoá ngoại, sẽ trỏ vào chỗ trống | hoãn phần nơi gắn | AC-4 |
| Bước ảnh, giá mồi, hạng giá đang chạy | 74, 26, 25 giây mỗi lượt | không chặn lượt nhanh | AC-7 |
| Bước đọc gộp, làm giàu của lượt đêm | 7.050–7.560 và 4–6 giây | không chặn, không dựng lại tin | AC-7 |
| Hai lượt nhanh chồng nhau | 37 lượt bỏ trong nhật ký đang giữ | bỏ, in một dòng, bài vào lượt kế | AC-7 |
| Máy ngủ, DB tắt giữa lượt | không đếm được từ nhật ký | con trỏ nạp đứng yên, lượt kế nạp lại | AC-7 |

## 6. Nội dung không được lên cloud

| Ca | Lớp chặn hôm nay | AC |
|---|---|---|
| Tên nguồn thật trong tên người bán, chữ tin | bộ che, bộ soát tên trước khi gửi | AC-5 |
| Tin chỉ đọc từ ảnh | mệnh đề lọc, 408 tin mới một tuần | AC-5 |
| Ngày sinh, giới tính, mã tài khoản | danh sách cột và mẫu cột cấm | AC-5 |
| Mất quá nửa số tin | chặn xoá của HT85 | AC-5 |
| Mất nhiều tin mà chưa quá nửa | 21 tin rút trong 180 lượt nạp gần nhất, nhiều nhất 5 | rút quá 100 tin thì đẩy riêng không gửi, AC-5 |
| Tên nguồn mới thêm vào từ điển giữa hai lượt | HT10: chép trọn | AC-5, AC-6: đẩy riêng nhường lượt trọn |
