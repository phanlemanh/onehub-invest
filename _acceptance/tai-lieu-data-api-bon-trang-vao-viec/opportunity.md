---
schema_version: 1
slug: tai-lieu-data-api-bon-trang-vao-viec
feature: Lập trình viên của khách API mở /docs của data-api, đọc Tổng quan, Bắt đầu nhanh, Xác thực và Tra cứu API, rồi gọi được lời gọi đầu tiên bằng khoá của mình
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-12T05:01:05Z    # ISO UTC — giờ tin Mạnh gõ ở phiên U1, nguyên văn «Cổng Đáng gói cổng nhà phát triển PB27–PB31: build»
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB29
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB29 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB29
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Lập trình viên của khách API mở /docs của data-api, đọc Tổng quan, Bắt đầu nhanh, Xác thực và Tra cứu API, rồi gọi được lời gọi đầu tiên bằng khoá của mình

Vì sao: ROADMAP §3 mục 76 câu 1: mặt thứ ba (luật 9) là tài liệu tĩnh ở vnre.io/docs, chung project Vercel của data-api, không đụng app Invest. Bốn trang này đủ cho một đối tác tự tích hợp — đích của mốc MSA «một đối tác tích hợp xong».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Bản chạy cục bộ của data-api phục vụ /docs (tệp tĩnh, không gọi DB, không đăng nhập) với bốn trang và điều hướng chung; trang Tra cứu API dựng từ /openapi.json của chính bản chạy (Scalar hoặc Redoc, chốt ở Cổng Phạm vi) và liệt đủ số đường của tệp ấy; làm theo Bắt đầu nhanh trên DB mẫu (seed.sql) với một khoá thử cục bộ ra 200; quét chữ trang: 0 tên nguồn thật, 0 trường cấm ra API; /docs không qua middleware khoá; các đường /v1 không đổi hành vi» chưa?
- Kết quả nào là SỐNG: [đề xuất] Bản chạy cục bộ của data-api phục vụ /docs (tệp tĩnh, không gọi DB, không đăng nhập) với bốn trang và điều hướng chung; trang Tra cứu API dựng từ /openapi.json của chính bản chạy (Scalar hoặc Redoc, chốt ở Cổng Phạm vi) và liệt đủ số đường của tệp ấy; làm theo Bắt đầu nhanh trên DB mẫu (seed.sql) với một khoá thử cục bộ ra 200; quét chữ trang: 0 tên nguồn thật, 0 trường cấm ra API; /docs không qua middleware khoá; các đường /v1 không đổi hành vi
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Bản chạy cục bộ của data-api phục vụ /docs (tệp tĩnh, không gọi DB, không đăng nhập) với bốn trang và điều hướng chung; trang Tra cứu API dựng từ /openapi.json của chính bản chạy (Scalar hoặc Redoc, chốt ở Cổng Phạm vi) và liệt đủ số đường của tệp ấy; làm theo Bắt đầu nhanh trên DB mẫu (seed.sql) với một khoá thử cục bộ ra 200; quét chữ trang: 0 tên nguồn thật, 0 trường cấm ra API; /docs không qua middleware khoá; các đường /v1 không đổi hành vi» khi hết timebox
- Timebox: tới 14/12/2026 (lịch gốc gộp PB29 do GS giao 12/12).
