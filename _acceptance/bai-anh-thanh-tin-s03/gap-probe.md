---
slug: bai-anh-thanh-tin-s03
at: 2026-11-18T22:47:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Hỏi-1 và Hỏi-3 rời nhau, không nêu rằng số giá công khai vẫn có thể lệch khi dòng tin ở máy thu | Mạnh chọn chỉ ở máy thu và tính vào số giá, tin đọc sai làm lệch trung vị khu trên Invest dù không dòng tin nào rời máy | Đo số ô số giá tổng hợp đổi khi có tin ảnh; câu hỏi nêu rõ hệ quả, `kho_dao` đúng | fixed: gộp thành Hỏi-1 ba lối, `kho_dao: true`, AC-10 báo số ô đổi quá 2% |
| P0 | contract | Ngoại lệ luật 7 dựa trên mẫu 24 tin, không AC nào đo độ đúng đầu ra, không có trần sai | Lỗi làm 15% tin sai nhưng số tin vẫn đạt, người ký tin mức sai là 4% | Mẫu 100 tin hạt cố định đối chiếu ảnh gốc, cận trên Wilson 95% so trần | fixed: thêm AC-11, E11 và Hỏi-3 cho Mạnh chốt trần |
| P1 | evals | Tin trộn bài chữ và bài ảnh không có luật ưu tiên trường | Số đọc từ ảnh thành giá trị của tin chữ rồi lên Invest | So từng cột tin chữ với bản không móc | fixed: bài ảnh cùng khoá gom với bài chữ bị loại nên không có tin trộn; AC-5, AC-7, E5, E7 so từng cột |
| P1 | evals | E9 không có bản gốc của luật 7 để so | Sửa luật làm mất một câu cũ mà hội đồng vẫn chấm đạt | Script so từng câu với origin/main | fixed: thêm E12 |
| P1 | design | Chưa quy định móc làm gì khi đọc nhãn, đọc băm hay ghi sổ lỗi | Nuốt lỗi làm đối soát cho nghỉ hàng loạt tin ảnh | Tiêm lỗi ba điểm | fixed: thiết kế mục 9 dừng và hoàn lại cả lượt; AC-7, E7 |
