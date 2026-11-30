---
slug: tin-rao-doi-chieu-mot-anh-chup
at: 2026-11-30T02:20:00Z
verdict: findings
p0: 0
p1: 2
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, evals | Lời «giao dịch ngắn» không có AC hay eval đo thời lượng ảnh chụp trên DB máy thu | Ảnh chụp ôm AccessShareLock lâu, lượt nạp cần khoá mạnh xếp hàng hay bỏ bước (lớp SLT-DC) mà E5 vẫn xanh | E5 in thời lượng mỗi cặp đếm, đỏ khi vượt trần; ảnh chụp đặt lock_timeout và statement_timeout | fixed: cungAnhChup đặt SET LOCAL lock_timeout 30s và statement_timeout 60s (AC-3 kiểm hai giá trị); doiChieuDem đo thời lượng, đỏ ANH CHUP QUA LAU khi từ 60000 ms; E4b in «ảnh chụp <ms> ms» (AC-5, E5) |
| P1 | contract, evals | Không thước nào chứng ca ghi tin thử không ghi lên DB máy thu; thông điệp SKIP lệch giữa Notes và E5 | Rào DB thử sai thì TRMA-AC-1 commit tin vào máy thu, field_assertions không xoá được, E5 chỉ chấm chuỗi SKIP | Bảng URL viết trước cho rào; ghim một bộ thông điệp SKIP thống nhất | fixed: thêm AC-6 và ca TRMA-AC-5 (năm URL viết trước, rào trùng mẫu DB_THU, hai lý do bỏ qua ghim); Notes và E5 nêu đúng hai câu ấy |
| P2 | contract, evals | Đối chứng và chiều đỏ chỉ thử nhánh total, tin thử không có số | Hồi quy làm câu đếm withPhone chạy ngoài ảnh chụp vẫn qua E1, E2 | Tin thử có số; đối chứng lệch cả hai; biến thể đỏ cho withPhone | fixed: tin thử mang seller_phone; đối chứng ghim {total: 1, withPhone: 1}; AC-2 thêm câu đếm có số bỏ một tin, ghim «withPhone lệch đếm độc lập» |
| P2 | evals | Chiều đỏ READ COMMITTED chỉ nằm trong expected, không phải ca tự động | Bằng chứng chỉ có lượt xanh, người ký tưởng đã có lượt phá | cungAnhChup nhận mức cô lập, ca đòi lệch với READ COMMITTED | fixed: cungAnhChup nhận tham số mức cô lập; TRMA-AC-1 có bước READ COMMITTED + ghi chen phải ném «total lệch đếm độc lập» (AC-1) |
