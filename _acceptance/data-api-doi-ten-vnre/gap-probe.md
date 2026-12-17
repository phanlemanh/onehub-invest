---
slug: data-api-doi-ten-vnre
at: 2026-12-13T08:00:18Z
verdict: findings
p0: 1
p1: 4
p2: 3
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, `tools/sync-public.sh` | «Chỗ khách đọc» bỏ sót lịch sử git: subtree push đẩy bản cũ của mọi tệp và lời commit nội bộ sang kho công khai | Khách mở History của `vnre-data-api` vẫn đọc «OneHub», `ohk_`, mã việc, tên người ký | Đo kho công khai 13/12: 77 commit, 77 dòng patch khớp `onehub hoặc ohk_`, 343 chỗ khớp `Mạnh, Gate, signoff, PB<số>` trong lời commit | fixed: Hỏi-3 (ghi đè lịch sử, kho_dao) + AC-10 + E14 |
| P1 | AC-3, AC-5, E3, E4, E6 | Test bắt buộc mang chuỗi họ cũ; danh sách miễn không chứa nổi | Miễn cả tệp test hay miễn `ohk_` thì `ohk_` mọc chỗ khác vẫn lọt | Luật: chuỗi họ cũ trong test ghép lúc chạy; cấm miễn theo tệp và cấm miễn `ohk_`; chiều đỏ tệp test có `ohk_` viết liền | fixed: AC-3, E3 |
| P1 | AC-3, AC-9, E11 | Độ dài khoá (47 → 53) và tiền tố lưu (12 → 16) trong chữ không có phép đo | README giữ «47 characters» mà E3, E11 vẫn xanh | So mọi số độ dài khoá với `taoKhoa().length`; E11 đòi 16 ký tự; chiều đỏ «47 characters» | fixed: AC-1, AC-3, AC-9, E1, E3, E11 |
| P1 | `data-api/test/docs.test.ts:269`, AC-1 | Rào PB29 chống lộ khoá trên trang khớp `ohk_` chép tay | Đổi regex thành mẫu không khớp họ mới thì rào rỗng | Rào dựng từ `KHUON_KHOA`; chiều đỏ cấy `vnre_live_`+43 và `vnre_test_`+43 | fixed: AC-1, E1 |
| P1 | Hỏi-2, evals | «0 khoá ohk_ đang dùng» chỉ nằm ở Notes, không eval | Cloud có một khoá ohk_ mới cấp, bản triển khai làm nó 401 không ai đếm | Đếm khoá còn hiệu lực họ `ohk_` trên DB máy thu và cloud bằng 0 trước khi gộp | fixed: AC-5 + E13 |
| P2 | AC-3, E3 | Không nói miễn ở mức chuỗi hay cả dòng | Bỏ cả dòng có `urn:onehub:upi:` thì «OneHub» cùng dòng lọt | Cắt chuỗi miễn rồi quét lại; chiều đỏ dòng có cả hai | fixed: AC-3, E3 |
| P2 | AC-4, E4, E5 | E4 chỉ gọi hàm, không chạy `khoa:tao`; E5 không tách hai loại khoá | Lệnh cấp hay nhánh khoá thử vẫn đi đường cũ | `khoa:tao` chạy thật trên DB thử; mỗi loại khoá một ca | fixed: AC-4, E5, E6 |
| P2 | AC-6, E7 | Probe coi mọi đổi chuỗi là «chữ» | Sửa nhầm chuỗi đường route hay mã lỗi vẫn xanh | Chỉ nhận đổi chuỗi khi bản cũ khớp `onehub hoặc ohk_`; chiều đỏ chuỗi route | fixed: AC-6, E7 |
