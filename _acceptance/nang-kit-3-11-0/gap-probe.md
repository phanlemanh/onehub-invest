---
slug: nang-kit-3-11-0
at: 2026-12-22T11:03:11Z
verdict: findings
p0: 2
p1: 16
p2: 8
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | tài liệu | Hoàn PR làm mất hồ sơ và tài liệu lùi, PR hoàn không qua được cổng | Lùi bị lưới CI chặn | E7 đọc tài liệu | fixed: lùi trên máy, không cần hoàn PR; hoàn hẳn là hàng riêng, giữ hồ sơ |
| P0 | tài liệu | Lùi trên Mac mini vẫn để 3.11.0 trong bộ đệm | Hai máy chạy hai bản mà không ai biết | E6 | fixed: kit-may.py lui dời 3.11.0 ở cả hai máy, E6 đo; ảnh hưởng tới kho kit là Hỏi-1 |
| P1 | tài liệu | Khe trống chỉ kiểm một lần | Lượt mới chen vào giữa lúc đổi bản | E7 đọc tài liệu | fixed: pha tam-dung làm lõi ngừng cấp mọi đơn; kiểm lại ngay trước bước 5 |
| P1 | tài liệu, evals | Thiếu bước lấy main sau HT72; paths của E2 quá rộng | PR bị chặn khi khe đã trống | E2 | fixed: năm điều kiện trước khoảng ngừng; paths E2 là đúng 34 tệp |
| P1 | evals | E1, E4 ghim cứng nền | Đỏ oan sau khi lấy main | E1, E4 | fixed: cả hai so với merge-base của origin/main |
| P1 | tài liệu | Lệnh lùi không chạy lại được khi đứt giữa chừng | M5 không còn gói nào | E6 | fixed: kit-may.py dựng bản cũ trước, chạy lại được; E6 có ca đứt giữa chừng |
| P1 | tài liệu | Sao lưu Mac mini thiếu, không kiểm đủ | Không có gì để lùi về | E7 đọc tài liệu | fixed: sao-luu chép năm gói trên cả hai máy và so trùng byte |
| P1 | tài liệu | Không kiểm sau khi lùi | Tưởng đã lùi mà chưa | E7 đọc tài liệu | fixed: lui kết thúc bằng kiem 3.10.0 |
| P1 | tài liệu | Lượt thử không kiểm nó chạy bằng 3.11.0 | Kết luận sai rồi mở lại mọi khe | E7 đọc tài liệu | fixed: đường gói 3.11.0 trong nhật ký là điều kiện đạt; bước 7 có lệnh tìm script ghi cứng |
| P1 | contract | Mac mini đã lẫn hai bản từ 16:58 22/12 | Người ký không biết | đọc hồ sơ | accepted: ghi vào Known limits, không chấm lại |
| P1 | contract | Chấm lại cùng lượt tự bật, có thể bỏ sót tệp mới chưa commit | Kết quả cũ được mang sang | đọc hồ sơ | accepted: ghi vào Known limits, dặn commit trước khi chấm |
| P1 | contract, evals | AC-5 nói mọi test nhưng E5 bỏ gen-registry | Người ký tưởng mọi test đạt | E5 | fixed: AC-5 nêu tên tệp; E5 so tập ca đỏ của gen-registry với hai bản gói |
| P1 | evals | Bảng băm của E2 do nhánh tự ghi | E2 tự so với chính nó | E2 | fixed: E2 đối chiếu bảng với kho kit ở thẻ, và với danh sách chép |
| P1 | evals | E3 thiếu đối chứng cho phép so | Hai bên chạy cùng một mã | đọc hồ sơ | fixed: in băm hai lớp chép, thêm bản phá một dòng |
| P1 | evals | E6 cũ đòi lệnh mà tài liệu không có | Trượt, hoặc giám sát tự viết lệnh lúc đang hỏng | đọc hồ sơ | fixed: mỗi bước có lệnh và câu đạt khi; lệnh soát khe đã thử trên cả hai máy |
| P1 | contract | Chưa lệnh nâng hay lùi nào từng chạy | Hỏng lần đầu ngay trên M5 | E6 | fixed: AC-6 mới, E6 diễn trong cấu hình tạm; đã diễn tay với claude thật |
| P1 | opportunity | Ngưỡng ghim lại nhánh mở không có lệnh đo | Dùng số cũ của ngày 22/12 | đọc hồ sơ | fixed: rang/do-ho-so-cu.cjs, điều kiện 5 trước khoảng ngừng |
| P1 | design | Câu dispatch trùng byte không kèm lệnh | Ký trên một câu không có bằng chứng | đọc hồ sơ | fixed: lệnh và kết quả ở mục Đo trước |
| P2 | tài liệu | Bước lõi không có câu đạt khi | Đợt không có lõi | E7 đọc tài liệu | fixed: tách ba lệnh, nêu đạt khi |
| P2 | tài liệu | Bản ghi mồ côi làm kiểm không đạt | Không biết lỗi hay rác | E7 đọc tài liệu | fixed: nang in tên, kiem bỏ qua thư mục đã mất |
| P2 | tài liệu | Mẫu ps khớp cả vòng chờ | Chờ vô ích | E7 đọc tài liệu | fixed: neo đầu dòng lệnh node, thêm duong-nen |
| P2 | tài liệu | Không nhắc E5 phải chấm ở Mac mini | Mất một lượt M5 | E7 đọc tài liệu | fixed: điều kiện 3 trước khoảng ngừng |
| P2 | evals | E5 không đòi đúng hai dòng đỏ có tên | Dòng đỏ thứ ba lọt | E5 | fixed: so theo tên dòng; paths của E4, E5 giữ hẹp, CI vẫn xét diff |
| P2 | tài liệu | Timebox và trần chờ không có | Khe đứng không | E7 đọc tài liệu | fixed: điều kiện 2, trần chờ 100 phút |
| P2 | tài liệu | VIOLATION lạ không có danh sách nền | Hai người phán khác nhau | E7 đọc tài liệu | fixed: lưu lưới trước lượt thử rồi so |
| P2 | tài liệu | Lùi ghi đè nguyên sổ cài | Mất bản ghi của gói khác | E7 đọc tài liệu | fixed: lui chỉ sửa bản ghi của năm gói |
