# Soát bộ trích chuỗi lượt: có lượt hỏng nào bị bỏ sót không

Đo 22/12 (giám sát giao sau khi vòng chấm 2 tìm ra bộ trích bỏ sót 34 lượt hỏng của job nạp S05). Cửa sổ 08–21/12, giờ UTC.
Lệnh, chỉ đọc: `python3 _acceptance/don-bao-dong-gia/do/dem-luot.py` (Mac mini). Lệnh đếm bằng đường khác bộ trích: lượt tính ở dòng
MỞ, hỏng tính ở mọi lối thoát mà script của job in ra, kể cả lối thoát sớm không có dòng `JOB STEP`.

| Job | Lượt mở (nhật ký) | Lượt bộ trích có | Thoát khác 0 (nhật ký) | Thoát khác 0 bộ trích thấy | launchd đếm / nhật ký đếm từ lần khởi động |
|---|---|---|---|---|---|
| cloud-sync | 685 | 685 | 45 | 45 | 244 / 241 |
| s03-nap-15phut | 846 | 845 | 4 | 4 | 316 / 314 |
| s03-nap-dem | 14 | 14 | 1 | 1 | 5 / 5 |
| thu-duoi-s06 | 3873 | 3558 | 5 | 5 | 1425 / 1421 |
| thu-so-s06 | 41 | 24 | 13 | 13 | 15 / 15 |
| nap-s05 | 55 | 55 | 34 | 34 | 20 / 18 |
| s09-danh-ba | 1 (cả tệp: 1 mở, 1 kết) | 1 | 1 | 1 | 0 / 0 |
| s10-bang-hang | 3 (cả tệp: 3 mở, 3 kết) | 3 | 0 | 0 | 1 / 1 |
| s16-thuoc-tinh | 1 (cả tệp: 2 mở, 2 kết) | 1 | 1 | 1 | 1 / 1 |
dem-luot: KHỚP — mọi lượt thoát khác 0 trong nhật ký đều có trong chuỗi trích

**Kết quả: không job nào còn lượt hỏng bị bỏ sót, con số 13 không đổi.** Trước khi sửa, dòng `nap-s05` là 30 lượt, 0 hỏng.

Chỗ số lượt không bằng nhau, đều không phải lượt hỏng:

- `thu-duoi-s06` 3873 và 3558: 315 lượt in «nhường lượt» rồi thoát 0.
- `thu-so-s06` 41 và 24: 17 lượt in «dừng theo ngày» rồi thoát 0.
- `s03-nap-15phut` 846 và 845: lượt mở 03:44Z ngày 17/12 bị cắt ngang khi máy khởi động lại, không có mã thoát.

Bộ trích không đưa hai nhóm thoát 0 đầu vào chuỗi. Lượt thoát 0 chỉ có thể ngắt chuỗi hỏng, nên không làm sót issue nào; và lượt
hỏng duy nhất có tính của `thu-so-s06` mở issue ngay từ lượt đầu, nên 13 cũng không giảm.

Đối chiếu với bộ đếm của launchd, chỉ có từ lần khởi động máy 03:51Z ngày 17/12. Phần chênh là lượt chạy ngay sau khởi động, khi DB chưa
nhận kết nối: lượt ấy không in giờ nên lệnh xếp nó theo giờ của lượt trước. Việc các lượt ấy chạy sau mốc khởi động là suy ra: nhật ký
báo DB từ chối kết nối, hoặc chờ khoá, và cộng vào thì khớp đúng số launchd ở cả bốn job.

| Job | launchd | nhật ký | lượt không in giờ quanh lần khởi động | lượt chưa in dòng mở lúc đo |
|---|---|---|---|---|
| cloud-sync | 244 | 241 | 2 | 1 |
| s03-nap-15phut | 316 | 314 | 2 | 0 |
| thu-duoi-s06 | 1425 | 1421 | 4 | 0 |
| nap-s05 | 20 | 18 | 2 | 0 |

Giới hạn: trước 17/12 không có bộ đếm launchd, chỉ có nhật ký. Lượt nào chết mà không in một dòng nào trước mốc ấy thì phép đo này không
thấy. Mười job còn lại trong bảng bật không ghi kết cục từng lượt nên không nằm trong 13 (E9 in danh sách ấy).
