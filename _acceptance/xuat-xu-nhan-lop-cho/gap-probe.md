---
slug: xuat-xu-nhan-lop-cho
at: 2026-12-26T01:32:34Z
verdict: findings
p0: 5
p1: 6
p2: 1
---

Một lượt, tác tử ngữ cảnh sạch, chỉ đọc năm tệp hồ sơ, không đọc mã nguồn. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design; evals E8, E9 | Tệp rút gọn không mang nguồn nháp | 134 thẻ lưu sau nháp ra «gắn mù», nhóm mạnh nhất, mà số đếm vẫn đúng | So nguồn nháp từng thẻ | fixed: thêm cột nguồn nháp; E8 so từng thẻ, E9 đòi 0 thẻ «gắn mù» trong 698 |
| P0 | decisions; design; contract AC-2 | Lô nhận nấc 1 hay 2 cho mọi ô, không kiểm chữ ký lên nấc | Nhãn vào kho với nấc 2 mà Mạnh chưa ký cho ô ấy | Ca ô chưa ký bị từ chối | fixed: chỉ nhận nấc 2 và ô có trong danh sách đã ký; danh sách giao kèm rỗng; E2 đo |
| P0 | decisions; design | Gán giờ duyệt ước cho 459 thẻ; 134 thẻ người lưu không có luật giờ | Kho ghi giờ duyệt mà không sổ nào có | Đếm giờ duyệt theo nhóm | fixed: 459 thẻ để rỗng, 134 thẻ lấy giờ lưu; DB cho phép thiếu giờ chỉ ở nhãn máy ghi lại theo sổ |
| P0 | decisions; design; contract AC-4 | Rút lô là xoá dòng mà sổ không ghi | Mạnh ký mà không thấy một đường xoá nhãn mới | Dựng lại từng dòng đã rời | human-gate1: câu hỏi 1; E4 thêm phép dựng lại từ bản chờ |
| P0 | decisions | Căn cứ của bảng chờ và của tệp ngoài kho không quyết được lựa chọn | Người duyệt tin là không còn lối khác | Viết lại căn cứ | fixed: hai dòng sổ mới thay dòng cũ, nêu lối khác hỏng vì sao |
| P1 | design; evals E9, E10 | Không nói nhãn cũ có mã lô không | Lùi migration bị chặn ngay sau khi ghi xuất xứ | Chạy lùi sau khi ghi | fixed: nhãn cũ để rỗng mã lô; E9 lùi ngay sau khi ghi |
| P1 | contract AC-3 | Không nói nhãn máy đứng tên ai | Người chấp thuận đã gắn một thẻ của lô thì trùng khoá | Ca lát hai người | fixed: đứng tên người chấp thuận; thẻ người ấy đã gắn thì bỏ qua; E3 thêm ca |
| P1 | contract AC-1, AC-4 | Người lưu lại thẻ đã có nhãn từ lô | Rút lô xoá nhãn người vừa sửa | Ca lưu đè | fixed một phần: màn hôm nay đã từ chối lưu đè thẻ đã gắn; E3 đo ca ấy trả 409 |
| P1 | design; contract AC-1 | Nháp có thể đổi giữa lúc mở thẻ và lúc lưu | Ghi nhầm model của nháp người gắn chưa thấy | Ca đổi nháp | fixed: biểu mẫu gửi kèm khoá nháp, lệch thì trả 409; E1 thêm ca |
| P1 | evals E2; Coverage | Không có danh sách trọn các chỗ đọc | Một chỗ đọc đếm nhầm mà phép đo vẫn xanh | Bảng viết trước | fixed: bảng 22 tệp ở thiết kế, 16 tệp chạy thật, sáu script đã đóng chỉ soát chữ; chiều đỏ đòi cả 16 đổi |
| P1 | contract Out of scope | Trợ lý cầm phiên của Mạnh cũng tự chấp thuận được | Kho ghi Mạnh duyệt mà không ai xem | Khai giới hạn | fixed: ghi ở Out of scope, sổ và thẻ; danh sách ô nấc 2 rỗng nên chưa có lô thật |
| P2 | contract AC-1, AC-3, AC-4; evals E4 | Thiếu nhãn cross-layer; trả và rút chưa đo quyền | Mã máy rút được lô | Bốn ca từ chối | fixed: gắn nhãn; E4 đo đủ bốn ca cho cả trả và rút |
