---
slug: che-nguon-chua-khoa-anh
at: 2026-12-11T00:35:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design, contract | Chừa theo khuôn chuỗi mà không giới hạn độ dài đoạn trùng; AC-4 bắt buộc cả biến thể từ 6 ký tự (tên nguồn trọn, tên miền viết liền) đi qua bộ chặn; sổ Hỏi-1 thiếu lối «chỉ chừa đoạn ngắn»; cost_if_wrong viết sẵn kết luận «không mang thông tin» | Một bộ ghi khác (lỗi hay nạp tay) ghi khoá ghép từ tên nguồn đệm đủ 22 ký tự: khớp khuôn nên che và chặn đều bỏ qua, tên nguồn tầng A lên cloud trong URL ảnh; Mạnh ký Hỏi-1 tưởng chỉ gặp chuỗi ngẫu nhiên | Dòng sổ chỉ-người mới thay Hỏi-1 với lối ngưỡng độ dài; AC-4 bỏ ô ≥6; AC-6 thêm ô khoá đúng khuôn mang đoạn ≥6 → bộ chặn ném, đối chứng dương đoạn 3–5 ký tự qua | fixed: ngưỡng TRAN_DOAN_CHUA = 5 ký tự (design §2 + mermaid); AC-4 chỉ 3/4/5; AC-6 thêm ô ≥6 ném có tên + đối chứng dương; AC-8 đếm đoạn trùng theo độ dài; sổ d-20261211T003559Z-8 thay d-…-3, ba lối có giá, cost_if_wrong viết lại; còn là Hỏi-1 cho Mạnh (human-gate1) |
| P1 | design, contract, evals | Không chứng minh leakGate để yên giá trị đã chừa; AC-5 chạy khô nên không tới leakGate | Nếu leakGate soát chữ bằng lõi khớp tên nguồn thì lượt thật đỏ sau tráo | Ca gọi leakGate trên bản cloud giả, hoặc ghi rõ leakGate không soát giá trị kèm assert thân hàm | fixed: design §2 ghi leakGate chỉ đếm dòng bảng tầng A/thô, khuôn seller_ref, quyền sync_stage, anon, cột ngoài CLOUD_ALLOW — không soát giá trị ô; AC-7 giữ nguyên thân leakGate so với main |
| P1 | contract, evals | Dữ liệu thử AC-4/5 viết tay theo khuôn bên đọc; không ca nào đi từ bộ ghi thật qua câu đọc thật của sync; trục «từ điển lớn dần» không có đo trên đường thật | Câu đọc thật trả dòng với khoá khác nên phép tra chừa không bao giờ khớp; test viết tay vẫn xanh, lượt thật vẫn lùi | Ca act_db đi trọn vòng: lệnh dựng ghi → thêm tên trùng đoạn khoá vào source_registry → đọc bằng câu đọc thật → che + chặn → so từng byte; chiều đỏ bỏ chừa | fixed: AC-3 và E3 thêm ca «AC2-AC-3 đi trọn vòng: từ điển lớn dần» trên DB lượt (localReadSql + selectList thật), chiều đỏ bản sao bỏ chừa |
| P1 | contract | Tiền đề «bộ ghi duy nhất» mang nhãn CE chưa kiểm chứng; AC-7 chỉ soát diff nhánh | Một chỗ ghi khác vào hai cột với giá trị không ngẫu nhiên được chừa mà không ai soát | Eval quét toàn kho tìm mọi lệnh ghi media_public, chỉ đúng một bộ ghi; cây tạm có bộ ghi thứ hai đỏ | fixed: thêm AC-9 + E9 (quét toàn kho, đối chứng cây tạm); Coverage bỏ nhãn CE chưa kiểm chứng, ghi ngưỡng 5 ký tự là lớp chặn thứ hai |
| P2 | opportunity | Ngưỡng SỐNG/CHẾT còn [đề xuất], Timebox «…» | Hàng trượt nhiều lượt mà không có điểm phán «chết» | Điền timebox, trỏ từng vế ngưỡng sang eval | fixed: Timebox = 3 lượt chấm S4 trên M5 (trần kit), từng vế ngưỡng SỐNG trỏ eval; nhãn [đề xuất] giữ cho người chốt ở cổng |
