---
slug: transform-phan-moi-lo-nho
at: 2026-12-03T14:38:18Z
verdict: findings
p0: 1
p1: 7
p2: 0
---

## Findings

Bản thiết kế «đọc hết, chỉ ghi phần đổi» (lối B). Cột Xử lý: `chờ` = đợi GS phán lối A hay B; lối A không có đường ghi riêng nên phần lớn không còn.

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, design | Không nói so dòng thế nào khi SĐT và năm cột do bước khác dựng (write-offers.mjs:48, gan-sdt-qua-nguoi.mjs:44) | Tin mất số riêng giữ số cũ, hoặc mọi tin luôn bị coi là đổi | Ca số suy thành số riêng và ngược lại, so `seller_phone`, `field_provenance` với lượt đầy đủ | chờ |
| P1 | design §3.4 | «Tin có thay đổi» không định nghĩa, trong khi lượt đầy đủ phân xử mọi tin (write-offers.mjs:69) | Bộ khác ghi phát biểu ở tin không có bài mới thì năm cột cũ | Chèn, rút phát biểu và thẻ trên tin ngoài lô rồi so | chờ |
| P1 | AC-7 | Không định nghĩa «bài mới» và mốc lưu ở đâu | Giao dịch commit trễ hay bài sửa tại chỗ bị sót | Ca commit đảo thứ tự, bài sửa, lô lỗi giữa chừng | chờ |
| P1 | AC-6 | Không ghi khoá lấy lúc nào; lượt đầy đủ gặp lô thì bỏ lượt | Lượt 00:00 thoát 0, mất lưới an toàn | Lượt đầy đủ chờ có trần; ca kill | chờ |
| P1 | AC-1, AC-9 | Không AC cho gắn toà, căn, phường từ dự án, ảnh, hạng giá | Tin có trong `sale_offers` nhưng thiếu phường hay ảnh tới lượt sau | So kết quả các bước sau với chuỗi đầy đủ, đo cả giây | chờ |
| P1 | AC-4, AC-5 | Không có ca tin nghỉ sống lại; không liệt cột băm loại trừ | Tin nghỉ bị sót hay AC-4 đỏ oan | Ca nghỉ rồi sống lại; liệt cứng cột loại trừ; chiều đỏ | chờ |
| P1 | AC-8 | Đo trong ROLLBACK, chưa gồm COMMIT, bước sau, lúc đang nạp; ngưỡng phụ thuộc máy | Đạt lúc máy rỗi, trễ lịch khi máy nạp | So tỉ lệ từng cặp, thêm trần khi nạp giả | chờ |
| P1 | contract | Khai T2 dù ghi đường tin lõi; không sửa `write-offers` buộc chép lại bộ ghi, mà chỗ tiêm `ghiTin` chỉ cho test (transform-zalo.mjs:1062) | Bản chép lệch khi `write-offers` đổi, không test nào đỏ | Nâng T3 hay xin sửa `write-offers`; test tương đương | chờ |
