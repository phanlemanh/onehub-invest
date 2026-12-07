---
slug: data-api-kiem-khoa-khach-tu-db
at: 2026-12-02T03:54:56Z
verdict: findings
p0: 1
p1: 3
p2: 1
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design, contract | Dòng sổ bỏ coverage-scan có căn cứ một-lối sai: chiều môi trường, lối mang khoá, đệm không lấy từ hai bảng nêu; chiều môi trường lệch giữa design (5×3×2), Coverage (4×2×3×2) và AC-6 (64 ô), thiếu giá trị db. [thuoc-dang-den-invest-theo-nguon#F2] | Người duyệt đối chiếu 48 ô với 65 ô, không biết bảng nào là bảng viết trước; giá trị db vắng khỏi bảng phủ ca | Dòng sổ mới supersedes; design §3 tách bốn chiều; Coverage trục E 4×2×4×2; ba nơi cùng 64 | fixed: design §3 tách NODE_ENV 4, VERCEL 2, DATA_API_AUTH 4 (vắng, db, off, lạ), DATA_API_KEYS 2; Coverage trục E = 64; AC-6 64 ô; dòng sổ descope mới supersedes dòng cũ với lý do bốn tập đóng |
| P1 | contract, evals | Thiếu ô phá cho expires_at và hiệu lực thoả thuận; ô so-chuoi ghim mã sai và không gọi bằng giá trị DATA_API_KEYS | Bỏ điều kiện expires_at hay valid_to vẫn để E9 xanh; so-chuoi ra 401 khác thông điệp ghim | Thêm bo-het-han, bo-hieu-luc; AC-6 gọi bằng giá trị biến làm Bearer; ghim cùng mã ở contract và E9 | fixed: AC-9 và E9 thêm bo-het-han, bo-hieu-luc; so-chuoi định nghĩa lại (nhánh so chạy trước kiểm cấu hình) và ghim «… KEYS=có Bearer 200» ở cả hai; AC-6 và E6 thêm lời gọi mang giá trị DATA_API_KEYS làm Bearer |
| P1 | contract, evals | Assert «0 truy vấn khi 403» không có đối chứng dương cho bộ đếm; AC-2 kê năm khoá mà ma trận 6 × 16 | Bộ đếm luôn 0 thì chặn-sau-handler vẫn xanh; dựng 5 khoá ra 80 ô | Đối chứng dương ở ô được trao lớp; ô phá chặn-sau-handler; kê đủ 6 bộ lớp | fixed: AC-2 kê sáu bộ lớp và đòi bộ đếm > 0 ở mọi ô được trao lớp; AC-9 thêm ô chan-sau (next() trước rồi đổi thành 403) → «PB14 handler chạy khi 403» |
| P1 | evals | Ngữ cảnh apiKey của AC-8 chỉ đo bằng grep tên ca | Ca skip hay so sai trường vẫn xanh | Eval cmd pb14 đòi ca chạy, năm trường bằng dòng DB, đối chứng đổi quota | fixed: thêm E8e (cmd pb14) với handler dò sau middleware thật, đối chứng đổi daily_call_quota sau hạn đệm; bỏ phần grep khỏi E8d |
| P2 | contract, evals | AC-5(a) đổi tên api_keys trên DB dùng chung với tệp test khác, không khai cô lập | Test song song nhận 503 chập chờn; assert ném trước bước đổi lại làm hỏng cụm | Database riêng hoặc concurrency=1; đổi lại trong finally | fixed: cả pb14 và pb14_all chạy --test-concurrency=1 trên cụm dùng một lần; đổi lại tên bảng trong finally; ô khởi động AC-6 dùng một database rỗng riêng (design §3 ghi) |
