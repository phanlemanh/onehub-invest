---
slug: anh-tin-chay-that-qua-api
at: 2026-12-16T03:30:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design + contract | Bước 4 không có rào riêng: sau bước 1 sync tự chép media_public mỗi 15 phút, AC-6 lại đặt Given lời riêng | Lô thử bước 3 ghi DB chung, lượt sync kế đưa dòng lên cloud trước lời bước 4 và trước khi trần được duyệt | Gộp AC-6 vào cổng bước 3 hoặc cờ chặn trong sync | fixed: lô thử 3a chạy --ban-chep --dich thu-muc (không DB chung, không cloud); lời lượt đủ 3b phủ bước 4, thành Hỏi-2 trên thẻ (lối cờ chặn kèm giá); AC-4, AC-5, AC-6 và Coverage sửa theo |
| P0 | contract (sổ) | Dòng d-2 trích câu chỉ tả hậu quả, không quyết một giao dịch; dòng d-4 chưa nêu lối Supabase tại máy chết vì sao | Người duyệt tưởng lựa chọn đã có căn cứ; 13/13 xanh trên môi trường thiếu event trigger của Supabase | Dòng sổ mới mang supersedes; ca kiểm pg_event_trigger trong do-truoc | fixed: d-7 (mot-loi, khe giữa hai lời gọi HTTP) thay d-2; d-8 thay d-4, đọc mã sáu event trigger cloud — không cái nào chạm CREATE TABLE hay GRANT; do-truoc và ap kiểm trigger, trigger lạ thì dừng; test hai chiều trong buoc-1.test.mjs |
| P1 | evals | Vế âm của AC-2 (từ chối thiếu cờ lời, dừng khi bảng đã có) không eval nào đo | Bộ đọc cờ gãy, lệnh ap gửi DDL không lời mà mọi eval vẫn xanh | Ca test với fetch giả: 0 lời gọi khi thiếu cờ, không câu áp khi bảng đã có, đối chứng dương đúng một câu áp sau ảnh chụp | fixed: E13, ca PB40-AC-2 với lời gọi Management API giả; chiều đỏ thấy thật khi thay chặn bảng bằng if (false) |
| P1 | evals | Chi phí ở AC-4, AC-5 chỉ có eval judgment đọc README | Chi phí ghi thấp hơn thật, E9 vẫn PASS, tiền vượt trần | Eval script đọc chi phí từ nguồn sự thật, so trần, có chiều đỏ | fixed: E11 script (viết ở S3 khi bước 3 tới), AC-4, AC-5 đòi chi phí từ sổ lời gọi hay báo cáo Gateway |
| P1 | contract + evals | Trục lộ dữ liệu khai ảnh giấy tờ mà không AC đo; bộ dò host nguồn E5–E7 thiếu đối chứng | Ảnh giấy tờ người mua lọt ra API công khai; bộ dò sai mẫu luôn đếm 0 | Mẫu N ảnh công khai, 0 giấy tờ; cấy host thật vào bản sao → đỏ | fixed: AC-5 thêm tờ ghép 30 ảnh ngẫu nhiên, E12 judgment 0 giấy tờ, 0 lộ nguồn; E6, E7 thêm chiều đỏ cấy host nguồn thật đọc lúc chạy; E5 là lệnh đã có của AC1 — deferred: soát cặp hai chiều của nó khi bước 3 tới |
