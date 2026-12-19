# DA14 — bảng lỗi cấy (trước vòng 3)

Nguồn số: nhật ký M5 `nhat-ky-m5/` (commit 14ace3203, chạy ở caa86f1e3, 2026-12-03T11:44–13:11Z) và
`probes/cay-loi.mjs --thuan` ở Mac mini tại 3ee2b7f98 (2026-12-03T19:14:25Z).

## Lỗi cấy sẵn trong bài kiểm (chạy cùng mỗi lượt)

| Lỗi cấy | Tiêu chí | Bài bắt | Số thật |
|---|---|---|---|
| dem-xung-dot · tinh-la-phuong · dem-tin-nghi | AC-1 | «đột biến … đỏ, thông điệp nêu tên mức» (3 bài) | M5: 12/12 |
| luon-warn · luon-pass · lich-su-theo-checked-at | AC-2 | «đột biến … đỏ» (3 bài) | M5: 7/7 |
| nguong-6 | AC-2 | «đúng mép 5,0 điểm» | Mac mini: 9/9 |
| theo-muc-sau-nhat · canh-bao-gop | AC-3 | hai bài AC-3 | Mac mini: 3/3 |
| bo-cua-so | AC-4 | «ngày D−8 ngoài cửa sổ» | Mac mini: 3/3 |
| xoa-theo-gio · xoá nhầm năm loại do1-* · khong-xoa | AC-5 | «đột biến …» (7 bài) | M5: 10/10 |
| with_ward, complete trả `area_id IS NOT NULL` | AC-7 | hai bài «đột biến …» | M5: 4/4 |
| đổi mẫu số, đổi cột, đổi dòng, đổi nhãn cột | AC-6 | hai bài «đột biến …» | M5 ở b462277eb: 14/14 (theo tin GS); chưa có ở caa86f1e3 |

## Lỗi của lượt soát, cấy thật vào mã (`probes/cay-loi.mjs`, 25 lỗi)

Đã chạy 7/25, bắt 7/7, nền không cấy 21/0:

| Mã | Lỗi cấy | Xanh/đỏ | Bài bắt |
|---|---|---|---|
| A1t | bỏ nguồn S05 | 20/1 | AC-1 ba nguồn viết cứng |
| A2t | không cảnh báo căn và trục | 19/2 | AC-2 mức can, mức truc tụt 6 điểm |
| A9t | dòng gộp vùng bỏ chua-ro | 20/1 | AC-1 mọi dòng gộp bằng tổng ô nhỏ nhất |
| A9bt | dòng gộp loại bỏ unknown | 20/1 | cùng bài A9t |
| A10t | trung bình gộp theo số tin | 20/1 | AC-4 trung bình tỉ lệ từng ngày |
| B6t | xoá mọi dòng do1-* | 20/1 | AC-5 chữ câu xoá |
| B7t | ô mang thêm tên | 20/1 | AC-5 đúng năm khoá |

B6t bị bắt vì chữ câu xoá đổi, không phải vì một dòng do1-so-sanh thật bị mất.

Chưa chạy 18/25 (cần DB, chờ M5): A1, A3, A3b, A4, A4b, A5, A6, A7, A8, B1, B2, B3, B4, B5, B8, B9, B10, B11.

## Số khác ở caa86f1e3

- E10: KHỚP, 46 ô nhỏ nhất; 53 tin xung đột toà phải dời, đối chứng dời 53. S03 11.220 · S05 30 · S06 160.801 tin.
- gio-600: main fb0f05c73 38,8 giây · nhánh 38,9 giây (trung vị ba lần) · đổi 0,1 giây · tải cao nhất 3,9.
- E6 phạm vi sạch, E12 design-gate không lỗi (Mac mini).
- Chưa có ở bản này: app AC-6, app AC-7 (E7, E9), E11 ảnh, E15 bộ pipeline, 18 lỗi cấy cần DB.
  Từ b462277eb tới caa86f1e3 không tệp nào trong `app/` đổi.
