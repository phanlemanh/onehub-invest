# E7 — chấm đọc ngữ cảnh sạch (tác tử feature-loop:cham-doc), đầu vào ở 7e321e296

VERDICT: PASS

Đủ năm thứ (trạng thái trước HS 10–23, số chạy thử HS 25–44, lệnh áp HS 46–62, cách lùi HS 64–72, lệnh kiểm sau HS 74–116);
đủ bốn bước diễn tập (HS 78–85, 93–102, 103–104, 105–113); tạm dừng job thật bằng bootout HS 86–91, nạp lại HS 112–113;
runbook: Mạnh tạo token đúng quyền RB 17–24, đường cất + 0600 RB 26/35, gỡ RB 68–73, thu hồi RB 39–40;
không câu nào giao token cho agent (RB 19, HS 8).

Chỗ mơ hồ, không đổi kết quả:
- HS 40, 98: bộ bọc cai-boc.mjs nhận đường tệp token qua CANH_BAO_TOKEN_TEP; câu lệnh không bảo agent đọc hay in giá trị.
- HS 108: bước 4 gọi `go` khi job đã bootout ở bước 2; hai tệp không nói `go` xử lý ca job không còn nạp.
- HS 111: bước 4 nói «không còn plist» nhưng không ghi lệnh kiểm plist cụ thể.
