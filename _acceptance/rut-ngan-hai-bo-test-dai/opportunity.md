---
schema_version: 1
slug: rut-ngan-hai-bo-test-dai
feature: "Hai bộ test dài thôi đọc lại cả kho bài S03 nhiều lần: ba lượt con của KDM-AC-3 dùng chung một lượt nền, test-posts chỉ đọc tập bài cần cho ca"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-24T03:00:48Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT83
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT83 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7`
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Hai bộ test dài thôi đọc lại cả kho bài S03 nhiều lần: ba lượt con của KDM-AC-3 dùng chung một lượt nền, test-posts chỉ đọc tập bài cần cho ca

Vì sao: HT78 chỉ nới trần, chưa chữa gốc: giờ chạy tăng theo số bài. Kho bài S03 từ 124 nghìn (lượt 11/11) lên 474 nghìn (18/12) và 520 nghìn (22/12), khoảng 10 nghìn bài mỗi ngày; lượt con KDM trung bình 1.369 giây ở lượt xanh 21/12, chạm trần 1.800 giây 3 trong 4 lần từ 18/12. Ước chừng bốn tuần nữa (khoảng 19/01) KDM lại tới 80% trần mới 2.700 giây; ước tính theo tỉ lệ thuận, chưa đo đường tăng. Gánh luôn trần 45 phút bọc tệp KDM ở E3 của do-san-sl1-kdm và phần cắt giao dịch khi ca test-posts hết trần. GS cấp mã 22/12, chưa mở việc; hàng nền, miễn số trên màn.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên M5, cùng một bản chép DB, đo trước và sau: KDM-AC-3 dưới một nửa giờ cũ, mỗi ca nặng của test-posts dưới một nửa giờ cũ; mỗi điều ca đang kiểm vẫn còn và chiều đỏ cũ vẫn đỏ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên M5, cùng một bản chép DB, đo trước và sau: KDM-AC-3 dưới một nửa giờ cũ, mỗi ca nặng của test-posts dưới một nửa giờ cũ; mỗi điều ca đang kiểm vẫn còn và chiều đỏ cũ vẫn đỏ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên M5, cùng một bản chép DB, đo trước và sau: KDM-AC-3 dưới một nửa giờ cũ, mỗi ca nặng của test-posts dưới một nửa giờ cũ; mỗi điều ca đang kiểm vẫn còn và chiều đỏ cũ vẫn đỏ» khi hết timebox
- Timebox: [đề xuất] hai ngày kể từ khi duyệt phạm vi, gồm một lượt đo khoảng sáu giờ trên một khe M5; hết hạn mà chưa đạt thì giám sát xét dừng hay cắt
