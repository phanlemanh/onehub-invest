---
schema_version: 1
slug: khuon-tra-loi-cong-anh
feature: "Câu hỏi và bộ đọc khuôn của cổng ảnh khớp nhau: ảnh sạch trả căn cứ rỗng không còn bị tính sai khuôn, nên tỉ lệ tin có ảnh công khai không bị ép xuống"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-16T08:38:32Z     # ISO UTC — câu «duyệt» ở thẻ Cổng Phạm vi gộp Cổng Đáng
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: AC5
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng AC5 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/ac1-ngoai-0812.md#b1bd275b03c71f523fd1603afcfaa68f35ebe95e` — chưa có trang: mã AC5
Mốc: Phần sau của MS5c — giá tốt theo vị trí và thông số: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Câu hỏi và bộ đọc khuôn của cổng ảnh khớp nhau: ảnh sạch trả căn cứ rỗng không còn bị tính sai khuôn, nên tỉ lệ tin có ảnh công khai không bị ép xuống

Vì sao: Ngoài-4 của AC1 (soát vòng 3, P2, pipeline/lib/anh-cong-khai.mjs:93-97): dungKhuon đòi quote khác rỗng nhưng câu hỏi không dạy ghi gì khi ảnh sạch; giải thích 158/200 lời trả «sai khuôn» ở lượt E8, mẫu 200 tin chỉ 42 tin có ảnh. Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 08/12 (sổ d-20261208T031847Z-84).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: sau khi sửa, trên một lô thử nhỏ thật (mẫu tin S03 như lô 3a, Haiku 5.5 qua Gateway), cổng ảnh còn đẩy bao
  nhiêu tin vào `loi_model`?
- Kết quả nào là SỐNG: `loi_model` dưới 5% số tin đã xét (lô 3a: 82%), tỉ lệ tin có ảnh công khai tăng tương ứng; số dòng `ai_calls`
  `het_token_ra` bằng 0 hay gần 0.
- Kết quả nào là CHẾT: `loi_model` từ 5% trở lên sau sửa — lượt dựng thật 3b của PB40 tiếp tục hoãn, mở vòng sửa tiếp.
- Đo bằng: `node pipeline/scripts/do-anh-cong-khai.mjs --ban-chep` trên lô thử của phiên PB40 (lời của Mạnh), đếm `ai_calls`.
- Timebox: 1 ngày (16–17/12) — PB40 nằm trên đường găng bàn giao API.
