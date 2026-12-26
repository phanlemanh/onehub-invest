---
slug: script-kiem-dung-tren-mac-mini
at: 2026-12-21T12:27:58Z
verdict: findings
p0: 1
p1: 6
p2: 7
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, design | Có PID chỉ nói tiến trình đang sống, không nói lần khởi động sau DB sẽ tự lên; hợp đồng hứa rộng hơn | Từ 09/12 tới 17/12 lệnh sẽ xanh, rồi máy sập và DB không tự lên | Thu lời hứa về điều đo được, nêu giới hạn | fixed: Context, tên hồ sơ, Đường đo và mục ngoài phạm vi viết lại; dòng sổ mới thay dòng 2 |
| P1 | contract AC-1, AC-3; evals E1, E3 | Bỏ sót vòng lặp chạy lại 10 giây một lần, đã gặp 23–24/11 | Lệnh đọc đúng lúc PID chớp hiện thì xanh | Đòi tiến trình sống đủ lâu | fixed: ngưỡng 60 giây, thêm ca 59 và 60 giây |
| P1 | evals E6; contract AC-3 | Nói dòng đỏ luôn là lần khởi động máy gần nhất hỏng | Tác vụ bị dừng sau khi đã lên cũng đỏ, người đọc kết luận sai | Nêu cả hai khả năng | fixed: chữ thành «launchd không giữ colima», E6 đòi tài liệu nêu cả hai khả năng |
| P1 | design, contract AC-6 | Kể 17/12 thiếu đoạn chờ đăng nhập và lỗi ha.sock | Quy hết thời gian DB chết cho colima | Ghi đủ hai mốc | fixed: thiết kế mục 1, AC-6 và E6 |
| P1 | contract AC-6; evals E6 | Không nói thứ tự đưa về xanh | Chỉ khởi động tác vụ mà không dừng máy ảo thì sinh lại vòng lặp | Ghi thứ tự trong tài liệu | fixed: AC-6 và E6 đòi thứ tự |
| P1 | contract Notes | Danh sách hồ sơ đã ký bị chạm chưa đủ | Ghim lại hồ sơ cũ thì đỏ, không ai biết vì sao | Liệt đủ, nêu ai duyệt | fixed: Notes nêu ba hồ sơ, phép đo nào, cần Mạnh duyệt gì |
| P1 | contract AC-4; evals E4 | Trên máy thật chỉ chứng được chiều đỏ | Mã đọc sai dòng PID thật mà vẫn khớp vì tác vụ đang dừng | Nói thẳng; mẫu PID lấy từ tác vụ đang chạy thật; hẹn đo lại | fixed: AC-4 nêu giới hạn, mẫu lấy từ tác vụ thật; Notes hẹn đo lại chiều xanh |
| P2 | design, evals E3, E4 | Giải mã trạng thái thoát chưa chặt, số 0 gộp hai nghĩa | Tác vụ chưa chạy lần nào bị ghi «thoát 0» | Chốt luật giải mã | fixed: thiết kế mục 2, E3, E4 |
| P2 | contract AC-1 | Thiếu ca hai nhãn cùng nạp | Chọn nhầm nhãn thì đỏ nhầm | Ưu tiên nhãn có PID | fixed: AC-1, E1 |
| P2 | contract AC-2 | Không thấy nhãn bị tắt mà tác vụ vẫn sống | Lệnh xanh, lần khởi động sau tác vụ không nạp | Đọc cờ tắt hoặc khai giới hạn | wontfix: khai vào mục ngoài phạm vi; hôm nay nhãn không bị tắt |
| P2 | design, ledger | Ghi sai lúc nhãn đổi | Hiểu nhầm rằng nhãn chỉ đổi khi đổi máy | Sửa theo dấu tệp 15/11 | fixed: dòng sổ mới thay dòng 4 |
| P2 | design | Tỉ lệ lỗi 1/15 trộn hai máy | Người duyệt thấy lỗi hiếm hơn thật | Tách theo máy | fixed: thiết kế nêu một trong ba lần khởi động máy từ 04/12 |
| P2 | evals E1–E3 | CI Linux bỏ qua cả tệp test | Sửa sau này làm hỏng luật mà CI vẫn xanh | Giả luôn plutil | fixed: phép đo chạy được trên Linux |
| P2 | evals E3, E4 | Khai thiếu tệp đối chứng trong paths | Đổi bộ so mà bằng chứng không cũ | Thêm vào paths | fixed |
