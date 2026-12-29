---
slug: hang-viec-chay-bong-s06
at: 2026-12-23T20:25:12Z
verdict: findings
p0: 0
p1: 5
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals, design | Báo cáo thoát 0 không đòi lượt khớp nào; ngưỡng 100% bị thu hẹp mà không có dòng sổ [so-luot-chay-moi-job#F2] | 14 lượt đều nạp hỏng, khớp 0, báo cáo vẫn ra mã 0 và BT8 được mở | Ma trận ca theo mã thoát, gồm 14 nạp hỏng và 14 khớp cộng 1 lệch | fixed: mã 0 đòi 14 lượt chạy trọn khớp hết; lệch có lý do cũng ra mã 1; cách đếm lượt lệnh cũ hỏng là Hỏi-1 trên thẻ |
| P1 | design, contract, evals | Không có mốc bật; không có đường đo lại; quyết bù sau khi bóng chết vẫn tính là chạy sống | Nhịp đầu ghi 14 lượt cũ là khớp; hoặc một ca không rõ ở ngày 2 làm báo cáo đỏ mãi | Ca đợt trước mốc, đợt vắt mốc, bóng nghỉ ba ngày, đặt mốc mới | fixed: bảng mốc, chế độ đặt mốc, cờ muộn quá 45 phút; số mốc cũ vẫn in |
| P1 | design, contract, evals | Không có luật khi nào lượt của lệnh cũ đã đóng [so-luot-chay-moi-job#F1] | Đối chiếu lúc mới nạp ba trên năm vùng thì ra nạp hỏng, và ô chỉ điền một lần nên sai vĩnh viễn | Dừng lượt ở ba điểm rồi chạy tiếp; lượt chết thật trước và sau 3 giờ | fixed: ba dấu hiệu đóng lượt ở design §3, vào AC-5 và AC-6 |
| P1 | contract, evals, design | Phép phát lại không nói danh sách vùng từng lúc lấy ở đâu; 115 không phải khớp cả năm bước | Dùng danh sách hiện tại thì lượt cũ ra thiếu vùng; người duyệt hiểu nhầm số 115 | In số lượt theo số vùng; tách 115 trên 116 thứ tự nạp và 73 trên 73 bước chế biến | fixed: khai nguồn và phần không chứng được ở AC-4; đo lại thấy vùng thứ sáu luôn rỗng nên đổi luật chờ |
| P1 | design, contract, evals | Không nói bộ thu ghi gì vào ghi chú khi một vùng lỗi, nên luật nhận lượt có thể ngược với AC-3 | Vùng giữa lỗi, đợt bị bỏ qua trong khi lệnh cũ vẫn chạy | Manifest cho ca thiếu vùng do chính bộ thu ghi ra khi bị cấy lỗi | fixed: đã đọc bộ thu, vùng lỗi vẫn có dòng ghi chú, trừ khi nguồn chặn cả lượt; dãy vùng tính thêm vùng của snapshot; E3 dùng bộ thu thật |

Ngoài trần năm phát hiện, người phản biện còn nêu ba chỗ hở, đều đã sửa: bộ thử BT5 chưa có phép đo (thêm E13), đợt lọc vùng nói khác nhau ở hai tệp (AC-2), log bị cắt chưa có ca (E6).
