---
schema_version: 1
slug: tai-lieu-data-api-tham-chieu-chinh-sach
feature: Lập trình viên của khách API đọc ở /docs các trang Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi và phiên bản, Điều khoản và chính sách dữ liệu, Trạng thái, và tra được mọi mã lỗi data-api trả
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-12T05:01:05Z    # ISO UTC — giờ tin Mạnh gõ ở phiên U1, nguyên văn «Cổng Đáng gói cổng nhà phát triển PB27–PB31: build» (phủ PB30)
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB30
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB30 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB30
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Lập trình viên của khách API đọc ở /docs các trang Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi và phiên bản, Điều khoản và chính sách dữ liệu, Trạng thái, và tra được mọi mã lỗi data-api trả

Vì sao: ROADMAP §3 mục 76: đợt 1 chín trang; năm trang tham chiếu và chính sách tách khỏi PB29 để giữ cỡ. Trang Lớp dữ liệu và hạn mức dẫn khách tới /v1/me (PB28).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mỗi mã lỗi data-api có trong mã (UNAUTHORIZED, LAYER_NOT_GRANTED, RATE_LIMITED, AUTH_NOT_CONFIGURED, ROUTE_LAYER_NOT_DECLARED, HIDDEN_SOURCES_NOT_CONFIGURED…) có đúng một mục trên trang Mã lỗi — test quét mã đỏ khi thêm mã lỗi mà trang thiếu; trang Lớp dữ liệu và hạn mức nói đúng bốn lớp của DATA_LAYERS và trỏ /v1/me; Nhật ký thay đổi có phiên bản bằng API_VERSION; Điều khoản nêu khối liên hệ người bán L3 và điều cấm dùng số hàng loạt, không nêu tên nguồn thật; trang Trạng thái đọc /health của bản chạy» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mỗi mã lỗi data-api có trong mã (UNAUTHORIZED, LAYER_NOT_GRANTED, RATE_LIMITED, AUTH_NOT_CONFIGURED, ROUTE_LAYER_NOT_DECLARED, HIDDEN_SOURCES_NOT_CONFIGURED…) có đúng một mục trên trang Mã lỗi — test quét mã đỏ khi thêm mã lỗi mà trang thiếu; trang Lớp dữ liệu và hạn mức nói đúng bốn lớp của DATA_LAYERS và trỏ /v1/me; Nhật ký thay đổi có phiên bản bằng API_VERSION; Điều khoản nêu khối liên hệ người bán L3 và điều cấm dùng số hàng loạt, không nêu tên nguồn thật; trang Trạng thái đọc /health của bản chạy
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mỗi mã lỗi data-api có trong mã (UNAUTHORIZED, LAYER_NOT_GRANTED, RATE_LIMITED, AUTH_NOT_CONFIGURED, ROUTE_LAYER_NOT_DECLARED, HIDDEN_SOURCES_NOT_CONFIGURED…) có đúng một mục trên trang Mã lỗi — test quét mã đỏ khi thêm mã lỗi mà trang thiếu; trang Lớp dữ liệu và hạn mức nói đúng bốn lớp của DATA_LAYERS và trỏ /v1/me; Nhật ký thay đổi có phiên bản bằng API_VERSION; Điều khoản nêu khối liên hệ người bán L3 và điều cấm dùng số hàng loạt, không nêu tên nguồn thật; trang Trạng thái đọc /health của bản chạy» khi hết timebox
- Timebox: …
