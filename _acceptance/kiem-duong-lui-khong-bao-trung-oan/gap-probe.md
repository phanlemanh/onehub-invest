---
slug: kiem-duong-lui-khong-bao-trung-oan
at: 2026-12-22T16:07:31Z
verdict: findings
p0: 0
p1: 7
p2: 9
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E3 | Lệnh so của một hồ sơ lọc bỏ dòng «# du» | Dòng báo hỏng mang tiền tố ấy bị lọc mất, hai lượt hỏng lại so ra trùng | E3 | fixed: dòng báo hỏng mở đầu HONG; E3 chạy nguyên văn lệnh so của từng hồ sơ |
| P1 | evals E4 | Số dòng so bằng docker giả thì luôn bằng nhau | Câu mới đếm sai mà vẫn xanh | E1 | fixed: E1 so số dòng và băm lược đồ trên DB thật |
| P1 | evals E2 | Chưa nói cách qua trigger chặn sửa | Tắt trigger làm chính băm lược đồ lệch | E2 | fixed: session_replication_role = replica, có COMMIT; từ chối DB không phải của lượt |
| P1 | AC-7 | Miễn theo cặp tệp và bảng mở lỗ | Thêm field_assertions vào tệp đã miễn mà E4 vẫn xanh | E7 | fixed: lý do gắn với băm của dòng mã; E7 thêm chiều đỏ ấy |
| P1 | evals E7 | Hai bảng để rỗng trên bản chép luôn đo ra 0 | Băm bảng ấy trên DB thật vượt trần mà không ai báo | E7 | fixed: bảng để rỗng bị coi là quá ngưỡng; thêm ca đỏ stg_calendar |
| P1 | AC-5 | Chưa định nghĩa phần sửa của HT80 | Chốt hai mốc quá sớm thì commit thêm sau đó không ai thấy | E5 | fixed: chỉ chốt sau khi HT80 vào main, commit cuối chưa vào main thì FAIL |
| P1 | sổ quyết định | Câu hỏi nói năm hồ sơ đã ký, thật ra HT80 chưa ký | Người duyệt trả lời trên điều sai | đọc hồ sơ | fixed: bốn hồ sơ đã ký; HT80 ký và gộp trước |
| P2 | nơi gọi | head -1 dưới pipefail có thể làm script chết vì ống đóng | Diễn tập DA42 dừng oan | E3 | fixed trong thiết kế: script gom đủ rồi in một lần |
| P2 | AC-1 | Bảng rỗng in «0 -» | Đỏ oan | E1 | fixed: cho phép khi số dòng là 0 |
| P2 | evals E3 | Chỉ thử một kiểu hỏng | pg_dump chết giữa chừng mà không ai thấy | E3 | fixed: ba kiểu hỏng |
| P2 | evals E6 | Thiếu mẫu lành dễ bắt nhầm | Quét đỏ oan câu ép chữ một cột | E6 | fixed: thêm ba dòng thật làm mẫu lành |
| P2 | AC-7 | E4 không quét _acceptance | Script thứ năm chép từ bản cũ không ai thấy | — | accepted: ghi ở Out of scope |
| P2 | Out of scope | Script lùi khác có thể cũng nuốt lỗi | Báo xanh khi câu hỏng cả hai lượt | — | accepted: ghi rõ ở Out of scope, chưa tái hiện |
| P2 | AC-8 | Phép đo E3 mới hiểu câu «diff của nhánh» theo khoảng đã gộp | Lời và phép đo lệch nhau | E8 | fixed: ghi một dòng sổ ở HT80 |
| P2 | evals | paths thiếu tệp | Bằng chứng cũ mà không ai biết | đọc hồ sơ | fixed |
| P2 | evals E2 | Trần 25 phút chưa có số đo | Quá trần thì lượt chấm kẹt | E2 | fixed: bản cũ chỉ chạy một script, trần 40, đo lại trước lượt chấm |
