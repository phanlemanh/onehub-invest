---
slug: nap-lai-raw-s03-chiu-ngat
at: 2026-12-30T02:05:04Z
verdict: findings
p0: 1
p1: 5
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | AC-8, E8 | Số 11.450 mâu thuẫn với 14.453 bài bù: phép đếm bỏ sót ảnh tải được mà thiếu mã băm | Bộ nạp đúng vẫn đỏ, mất lượt duy nhất ở máy thu | Đếm lại trên raw | fixed: 17.497 trên 24.850; tiêu chí so với số đếm trong cùng lượt, số ghi chỉ để đối chiếu; định nghĩa «tải được» ở AC-1 |
| P1 | E3, E4 | Chiều đỏ dùng tệp bọc cũ với cây đã xoá hàm xếp cuối | Đỏ vì thiếu hàm, không vì bỏ sót bản bù | Lấy cả hai tệp từ commit gốc | fixed: E3, E4 đòi đã nạp trên 0 bản, con trỏ qua 25/11, tập bị bỏ đúng tập bản bù |
| P1 | AC-6, E6 | Nạp hỏng rồi gặp 403 thì thoát mà không nêu bản hỏng | Bản thu nằm trên đĩa không ai biết | Máy chủ ảnh giả đếm lời gọi | fixed: hỏng thì dừng ngay, thoát 4 (theo liên làn); bị giết giữa chừng: khai giới hạn, lệnh tuần vớt |
| P1 | AC-1, AC-2 | Bộ link khác nhau giữa các bản thì kết quả phụ thuộc thứ tự; hai bản cùng tải được chọn theo thứ tự nạp | Ảnh mới bị bỏ khi bản cũ nạp sau | Đếm trên raw: 0 bài đổi bộ link | fixed: thu hẹp AC-1 về cùng bộ link, chọn bằng dữ liệu của phần tử; tách media vắng, null, rỗng ở E2; khai ngoài phạm vi |
| P1 | AC-10, Notes | ZC20 có bảy phép đo, hồ sơ chỉ nêu sáu | Phép thứ bảy thành cũ, chặn gộp | Đọc evals.yaml của ZC20 | fixed: khai thay cả bảy; thêm paths và bước dựng collector/dist |
| P1 | AC-1, E1 | Không đòi thứ tự ảnh; ảnh thiếu mã băm chưa có ca | Ảnh đầu của tin đổi mà phép đo vẫn xanh | So mảng có thứ tự | fixed: AC-1 và E1 so cả thứ tự, thêm ca thiếu mã băm, ca hai kết nối |
| P2 | AC-9, E9 | Vế đếm 35 trên đĩa không chạy được ở M5 mà vẫn đạt | Ghi đạt điều chưa đo | Đếm ở máy thu | fixed: chuyển sang E8; chữ ghi «tính tới 30/12» |
| P2 | Coverage | Thiếu hai nơi gọi bộ nạp; thiếu ngắt sau khi nạp mà chưa ghi con trỏ; tệp con trỏ rỗng | Lượt kế tự nạp lại từ đầu | Giết tệp bọc sau COMMIT | fixed: thêm chỗ ngắt thứ năm và hai nơi gọi; tệp con trỏ rỗng thành AC-11, E11 (liên làn phán gộp 30/12) |
