---
slug: luot-chay-tren-ops
at: 2026-12-23T23:08:34Z
verdict: findings
p0: 0
p1: 5
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | AC-5, E5, design §4 | Tên lịch lạ được in ra màn, không tiêu chí nào chặn | Làn thu thêm lịch mang tên nguồn thật thì trang in nguyên tên ấy | Cấy tên giả vào cả ba cột: lịch, tác vụ, bước | fixed: không in tên lịch; AC-5 thêm tên lịch; E5 cấy ba cột |
| P1 | evals | E5 chỉ quét tên ngoài danh mục, bỏ tên mang tên nguồn thật đã có nhãn qua băm | Mã truyền cả tên gốc lẫn nhãn xuống ngăn: màn đẹp mà dữ liệu lộ tên | Quét mọi giá trị của ba cột, thêm mục danh mục thử có băm | fixed: E5 quét trọn, có nhánh băm và đối chứng |
| P1 | contract, evals | AC-3 và AC-4 đi qua DB nhưng chỉ có phép đo thuần, dữ liệu dựng tay | View trả lượt đang chạy, app ghi «Dừng giữa chừng», phép đo vẫn xanh; mốc giờ gom trộn hai lịch | Ca nạp qua bên ghi thật cho bốn kết quả, lượt không giờ, hai lịch cùng tên | fixed: thẻ cross-layer, thêm E12 và E13 |
| P1 | contract, design, decisions | «3 nguồn» nói quá: S06 chỉ có phần chế biến, S03 chỉ phần nạp; sáu lịch không chờ hàng nào [so-luot-chay-moi-job#F2] | Người duyệt tưởng đã thấy lượt thu của ba nguồn; lịch thu S06 hỏng cả tuần mà chú thích không nhắc S06 | Đường đo ghi 7 trên 25 tác vụ; chú thích nêu nguồn đo một phần | fixed: Hỏi-1, Đường đo, AC-4, E4 và bản mẫu |
| P1 | contract, evals, design | Ngưỡng nói «trên Ops máy thu» mà không bước nào mở màn máy thu; số 3 phụ thuộc ngày của bản chép | Hồ sơ xanh trong khi màn thật chưa có vùng; bản chép cũ làm E10 đỏ dù mã đúng | Bước kiểm sau gộp ghi hai cột số; E10 so tập nguồn với câu đếm độc lập | fixed: thiết kế §9, Đường đo, E10; Notes nói rõ S05 vẫn chạy |

Ngoài năm phát hiện, người phản biện nêu ba chỗ hở nhỏ, đều đã sửa: AC-2 nói rõ 375 px và nền tối; AC-7 có ui-check và ca bấm «Thử lại»; hai dòng sổ có lý do «lối chết» viết lại.
