---
slug: do-mot-can-nha
at: 2026-12-20T17:05:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

# Gap-probe — do-mot-can-nha

Tác tử tươi, chỉ đọc design, contract, evals, decisions, claims (advisory), opportunity. Một lượt, không probe lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-4 ghi ngưỡng nghi tách (1 m², 3%) là một-lối, nhưng lối chết chỉ loại vế khác người đăng; 2 m², 5% vẫn sống; định nghĩa tách nhầm Mạnh đọc mỗi sáng là lựa chọn chỉ người có [khuon-tra-loi-cong-anh#F2] | Cổng 1 ký AC-5 tưởng tách nhầm là hai môi giới khác nhau; số cặp gồm cả tin một người đăng lại, ngưỡng đóng cứng mà không ai chọn | Hỏi có bảng lối đo trên DB máy thu, tách số theo người đăng | human-gate1: dòng sổ chi-nguoi mới supersedes d-4 (Hỏi-1, bảng 1 m²/3% 7.772 cặp vs 2 m²/5% 11.537 cặp, cả hai chứa cặp ví dụ); AC-5 và E7 thêm ba phần cung_nguoi, khac_nguoi, chua_ro_nguoi |
| P1 | contract | Câu SQL Đường đo đếm cả ngày skip chua-soat, không đo liên tiếp | Bảy ngày không ai soát vẫn đếm 7, Cổng UAT đọc thành SỐNG | Chỉ đếm ngày có tỉ lệ tuần khác null, chuỗi ngày liên tiếp dài nhất | fixed: Đường đo trỏ rang/duong-do.sql (bỏ skip, chuỗi ngay − row_number, điều kiện thẻ soát mỗi tuần); AC-10 và E13 chứng câu đo trên 9 ngày có ngày chua-soat |
| P1 | evals | Không khứ hồi AC-2 sang AC-3: E4 viết tay nhãn theo khuôn bên đọc chờ | Màn lưu nhãn khuôn khác, mọi mức mãi chua-soat, E2–E4 vẫn xanh | Gọi hàm lưu của màn, đọc eval_labels, chạy --write, n khác 0 | fixed: thêm AC-12 và E15 khứ hồi thẻ → hàm lưu nhãn của app → do-hang-ngay → loader, chiều đỏ NHAN KHONG TOI DO2, LOADER LECH KHOA |
| P1 | evals | Eval UI dùng đầu vào viết tay; không ui-check /ops/review; AC-4 thiếu cross-layer | Loader đọc khoá khác pipeline ghi, hay /ops/review không chọn GomCard cho gom:do2-; E5–E11 vẫn xanh | dung-thu chạy pipeline thật; ui-check /ops/review; tag cross-layer | fixed: E11 dựng nguồn rồi chạy do-hang-ngay --write thật; thêm E16 ui-check /ops/review bấm Cùng căn rồi k/n = 1/1; AC-4 gắn (cross-layer); khoá loader chứng ở E15 |
| P2 | evals | E9 không phủ do2-gop-nham, do2-tre-ngung-rao trong ma trận lát | Độ trễ S06 thiếu ô chua-gan hay tổng lệch, E9 vẫn xanh | Ma trận bốn check_name × nhóm số × chiều lát | fixed: E9 thành ma trận toàn phần viết trước, chiều đỏ riêng cho tre-ngung-rao |
