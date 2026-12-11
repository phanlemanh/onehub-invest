---
slug: lop-bai-dang-chung
at: 2026-12-05T12:30:00Z
verdict: findings
p0: 3
p1: 2
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Ngưỡng «tỉ lệ Ghép sai báo được trước và sau» bị gộp một nhóm và luật dưới 30 thẻ gặp nền 17 thẻ, máy tự hạ ngưỡng không ghi sổ | Tới S4 E11 in «chưa đủ mẫu» gộp chung, xanh, vế sống của ngưỡng không đạt mà không ai được hỏi | AC-9 in riêng hai nhóm trước/sau với n; đưa câu giữ ngưỡng lên thẻ | fixed: AC-9 và E11 tách nhóm trước (lát không luat) và sau (lan-dang@1); human-gate1: Hỏi-2 trên thẻ |
| P0 | evals | Seed E9 tự ghi cột ghep đúng khuôn app đọc (fixture viết tay), E8 cùng nguy cơ; AC-4..AC-9 thiếu nhãn cross-layer | ghepChoMau ghi sai khoá cach, seed vẫn đúng khuôn nên E8 E9 xanh mà thẻ thật không hiện nhãn album | Seed đi qua bộ nạp GT0 và label-ghep; E8 lấy đầu ra thật của ghepChoMau; gắn cross-layer | fixed: E9 seed đi đường thật, không tự ghi ghep; E8 fixture từ ghepChoMau; AC-4..AC-9 mang (cross-layer) |
| P0 | evals | E8 «HTML không có post_id» thiếu đối chứng dương; E9 thiếu hai trạng thái suy ra và không chữ có album | Component in post_id vào data-* mà test tìm chuỗi khác nên vẫn xanh; thẻ không chữ có album sai nhãn không ai thấy | E8 ghim post_id có trong props rồi assert vắng trong HTML; E9 thêm hai ảnh | fixed: E8 ghim post_id đầu vào kể cả data-* và title, có ca đột biến; E9 thêm bước 3 và 4 |
| P1 | contract | AC-8 không nói nơi gắn nhãn so cột đóng băng hay ghép tính lại; transform không nói có so bảng media thật | Sau khi có album, lát cũ lệch lớp mãi và AC-8 thoát 1 vĩnh viễn, hoặc xanh mà màn vẫn hiện ghép cũ | So trên đầu ra đã ghi; lát không luat in riêng, không tính lệch | fixed: AC-8 và E10 so bảng media, chonTapDoc, ghep của lát lan-dang@1; lát không luat in riêng; ca lát cũ có album vẫn thoát 0 |
| P1 | evals | E6 không đọc silver_labels.probabilities.anh[] sau khi tác tử ghi | Tác tử bỏ cach khi ghi, E6 vẫn xanh | Ca đường ghi với model giả, assert cach trong silver_labels | fixed: AC-5 và E6 thêm ca đường ghi tác tử vlm-anh-s03 với model giả, đối chứng ≥ 1 suy-ra |
