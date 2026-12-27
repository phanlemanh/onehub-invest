---
slug: phep-do-nguon-an-chay-lai-duoc
at: 2026-12-27T07:55:08Z
verdict: findings
p0: 1
p1: 6
p2: 6
---

Một lượt, tác tử context sạch, đọc hồ sơ, bốn hồ sơ cũ, phép của BT11, mã data-api và luật phép thay của kit; không chạy test, không DB. Máy soạn
kiểm lại từng điểm nặng trên mã trước khi sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-7; evals E10; design | Năm phép vẫn thoát 0 nhưng chữ đã ký tả mã trước BT11, mà phép kiểm chỉ đọc mã thoát | Hồ sơ ghim xanh với câu «216 ô» trong khi ca kiểm đo 324 | So chữ và số với ca kiểm hiện hành | fixed: thêm nhóm sửa chữ 5 phép, E10 so số, câu hỏi cho chủ kho nêu đủ |
| P1 | design; evals E3, E4 | Không nói chữ của sáu phép sửa thước có viết lại | Phép so trên dữ liệu thật ghim xanh cho câu không còn ai đo | Kiểm chữ của 11 phép | fixed: thiết kế ghi rõ, E10 kiểm |
| P1 | contract AC-5; design | Cho E2 nghỉ làm rơi vùng scripts và thư mục con của pipeline | Viết tay danh sách nguồn ở một script mới, không phép nào đỏ | Quét hai vùng ấy | fixed: thêm E8; đo 27/12 là 0 tệp mã, bốn tệp test |
| P1 | evals E5 | Cho E1 nghỉ làm rơi vế tệp sinh khớp sổ trên cây thật | Sửa sổ mà quên sinh lại, API vẫn trả tin nguồn vừa bị rút quyền | Kiểm sổ trên cây thật | fixed: thêm vào E8; đo 27/12 là 5/5 đích khớp |
| P1 | evals E3 | Ô rút quyền S06 xanh cả khi API đóng hẳn | Cấy làm hỏng sổ, mọi đường trả 503, phép vẫn báo đạt | Đòi tin S01 vẫn có mặt | fixed: thêm điều kiện và ô tự đỏ |
| P1 | evals E10 | Bộ test app được coi là đạt nhờ suite, mà suite có thể tự bỏ qua | Bộ test app đỏ, hồ sơ vẫn báo 28 phép đạt | Chạy thẳng bộ test app | fixed: thêm E12 |
| P1 | design Thứ tự | Khai nghỉ trước chữ ký thì lưới trước khi đẩy chặn | Nhánh không đẩy được giữa chừng | Thứ tự ký, ghim, đẩy | fixed: chỉ đẩy phần khai nghỉ sau khi ghim |
| P2 | design Thứ tự | Làn ghim năm hồ sơ vượt trần mặc định 80 phút | Làn dừng, không ghim | Trần theo số đo | fixed |
| P2 | evals E4 | Chưa định nghĩa nguồn không được phép và cách xếp tin thuê ngắn hạn | Tin nguồn lạ không rơi vào nhóm nào | Định nghĩa phần bù | fixed |
| P2 | evals E8 cũ | Tài liệu mã 503 chỉ kiểm một đường, chưa xét tên tệp | Đường một tin mất dòng 503 | Kiểm hai đường, cả tên tệp | fixed: E9 |
| P2 | evals E3 | Nhánh thuê ngắn hạn không có ô phá | Bỏ câu lọc nhánh ấy, không phép nào đỏ | Ô rút quyền S01 | fixed: thêm ô thứ tư |
| P2 | evals E9 cũ | Không thử bằng luật thật của kit | Con trỏ sai chỉ lộ sau chữ ký | Gọi luật của kit trên bản chép | fixed: E10 |
| P2 | design | Vế cây nguồn không đổi của E3 cũ không chuyển sang | Không có, phép mới chỉ ghi vào bản sao | Nêu trong thiết kế | fixed |
