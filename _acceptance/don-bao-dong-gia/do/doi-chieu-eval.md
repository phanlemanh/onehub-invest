# Đối chiếu kế hoạch đo với bản Mạnh đã duyệt

Soát 22/12 trước vòng chấm 3 (giám sát giao). Bản chuẩn: `evals.yaml` Mạnh duyệt ở Cổng Phạm vi 21/12 (43aaa0c4b) và Cổng 1.5 22/12
(d9a21229b). Người soát là một tác tử đọc độc lập, tách `expected` của mười eval thành 148 vế rồi tìm phép khẳng định trong mã test, có
thử đột biến. Kết quả lần đầu: 116 vế khớp, 32 vế không khớp. Ngoài E9 không có vế nào bị đảo kỳ vọng.

## 1. Chữ trong `evals.yaml` khác bản đã duyệt

| Eval | Khác gì | Vì sao |
|---|---|---|
| E9 | Đối chứng S05 bị đổi ngày 21/12 thành «0 issue S05», nay **trả lại** chữ đã duyệt: thêm S05 thì tổng khác 13 (đo ra 28) | Đổi sai: bộ trích bỏ sót 34 lượt S05 thoát mã 1 ở bước chờ khoá |
| E9 | Thêm một đối chứng: bỏ mã 2 khỏi danh sách không tính của thu-so-s06 thì tổng khác 13 | Thêm trong lần đổi sai ở trên, giữ lại vì là phép đo thêm |
| E6, E9 | Thêm tệp vào `paths`, chữ `expected` của E6 không đổi | Bên ghi nhật ký hay lệnh thước đổi thì phải chấm lại |
| E11 | Eval mới, chạy bộ test `pipeline_that` với trần 180 phút | Hạ tầng, không chấm tiêu chí nào; giám sát phán 22/12 |

Hợp đồng: từ Cổng 1.5 chỉ đổi dòng trạng thái, không đổi tiêu chí nào.

## 2. Test đo yếu hơn chữ đã duyệt: đã siết

- E1: nhãn vắng, đầu ra thiếu dòng `runs` nay đi qua bộ đẩy và đòi đúng một WARN; độ dài chuỗi đỏ được khẳng định ở từng ô; khuôn dựng ma
  trận phải trùng từng chữ với 23 mục chụp từ máy thu.
- E2: lượt đỏ là 0→1 thật; đòi chưa đóng ở lượt xanh đầu; chiều đỏ dùng cùng phép khẳng định với mã thật.
- E3: ba nhãn mang tên nguồn so bằng tám chữ đầu của băm. E4: nhãn lạ đi qua lượt gửi thật với `gh` giả, 0 gói.
- E5: deadlock của lượt trước không được gắn vào lượt sau, nay đòi ở cả ba job.
- E6: mốc giờ đúng 23:55 và 24:00 (trước là 23:50 và 23:55); mở issue được đo ở cả ba bước model, không chỉ đọc gộp.
- E7: bốn tổ hợp chạy qua lượt gửi thật, `gh` giả, lệnh thước thật và máy chủ đếm POST (0).
- E9: trên máy thu, test gọi thẳng lệnh `phat-lai-14-ngay.py` và `dem-luot.py`; khẳng định đúng 8 job đã bật có dữ liệu.
- E10: thử nhánh «không phải máy thu» (thoát 2); ba lần đo đều bị lượt thật chen giữa thì không đạt.

## 3. Chỗ còn khác chữ đã duyệt

| Eval | Chữ đã duyệt | Thực tế | Vì sao |
|---|---|---|---|
| E1 | WARN nêu nhãn | WARN nêu tên job trong bảng | Sáu nhãn mang tên nguồn thật, không in ra |
| E1 | Ma trận rút từ `launchctl print` thật | Ô đỏ dựng theo khuôn chụp thật | Lúc chụp 21/12 không job nào đỏ |
| E2 | Đối chứng dùng cùng chuỗi qua khối JOB FAIL cũ | Đối chứng cho khối cũ dòng JOB tự đặt | Nhật ký S09 thật không có dòng JOB: khối cũ không thấy gì, 0 mở (test khẳng định luôn điều này) |
| E5 | Ba job, từ ba lượt thật có deadlock | Ba lượt thật thuộc hai job; ca s03-nap-dem là đêm 27/11 thật có chèn một dòng deadlock | 14 ngày qua không đêm nào có deadlock |
| E5 | Deadlock ở lượt trước, lượt này đỏ → 0 mở | s03-nap-dem mở 1, không mang DEADLOCK | Ngưỡng của job này là 1 |
| E5 | Đoạn nhật ký chỉ giữ dòng JOB và dòng deadlock | Còn dòng «sync bắt đầu» và «lượt nhanh» thật | Cần để cắt đúng lượt |
| E6 | Đọc gộp hỏng 27/11 | Dùng lượt 15/11 cho ô «chỉ lỗi model», 27/11 làm ca lỗi thật, và thêm dòng kết bước enrich-run | Đêm 27/11 có thêm bước khác hỏng |
| E6 | Đoạn rút từ lượt thật | Năm ô của bước enrich-run gõ theo khuôn | Nhật ký thật không có lượt enrich-run hỏng vì model |
| E8 | Gói mở, nhắc có mã thoát hoặc tín hiệu dừng | Khi chỉ thước «Đồng bộ cloud» đỏ, gói ghi «Mã thoát: chưa có» | Lượt launchd gần nhất thoát 0, không có mã hỏng để ghi |
| E8 | Đặt nhãn gốc của ba job làm tên | Nhãn gốc S06 thử ở E10 trên máy thu | Không dựng lại được nhãn ấy từ danh sách của kho |
| E8 | Bộ đọc của workflow đang cài | Test gọi bản trong kho; bản đang cài ở kho cảnh báo trùng từng byte, so 22/12 | Test không gọi mạng |
| E9 | Giờ lượt trích từ nhật ký thật | Lượt S05 dừng ở khoá mang giờ nội suy; s03-nap-15phut cách nhau tối thiểu 6 phút | Các lượt ấy không in giờ |

Số trong phần bối cảnh của hợp đồng (45/663 lượt cloud-sync, 33/52 lượt S05) là lúc đo 21/12; chuỗi trích trọn cửa sổ là 45/685 và 34/55.
