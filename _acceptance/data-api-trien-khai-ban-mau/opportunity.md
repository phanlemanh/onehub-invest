---
schema_version: 1
slug: data-api-trien-khai-ban-mau
feature: Lập trình viên của khách API gọi bản mẫu của VNRE Data API ở một địa chỉ riêng (ví dụ sandbox.vnre.io) bằng khoá thử vnre_test_ và nhận dữ liệu mẫu, chạy trên một project Vercel riêng với DB Postgres riêng dựng từ data-api/db/schema.sql và data-api/seed.sql, DATA_API_ENVIRONMENT=test, không chạm dữ liệu thật
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-14T07:47:21Z # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB38
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB38 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB38
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Lập trình viên của khách API gọi bản mẫu của VNRE Data API ở một địa chỉ riêng (ví dụ sandbox.vnre.io) bằng khoá thử vnre_test_ và nhận dữ liệu mẫu, chạy trên một project Vercel riêng với DB Postgres riêng dựng từ data-api/db/schema.sql và data-api/seed.sql, DATA_API_ENVIRONMENT=test, không chạm dữ liệu thật

Vì sao: Hỏi-1 của PB31: Mạnh gõ ở phiên P3 lúc 09:55Z 13/12 «Hỏi-1: (a) project Vercel riêng + DB Postgres riêng cho bản mẫu» (GS chuyển nguyên văn, đã soát). Mục 76 câu (3): đối tác nhận khoá trên dữ liệu mẫu trước. Đứng trên PB36 để bản mẫu mang tên VNRE từ đầu.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Địa chỉ bản mẫu trả /health ok và /v1/* trả dữ liệu mẫu với khoá vnre_test_; khoá vnre_live_ bị từ chối ở bản mẫu; DB bản mẫu chỉ có bảng và dòng từ schema.sql + seed.sql, không có đường nào tới DB máy thu hay Supabase dữ liệu thật; trang /docs của bản mẫu mang tên VNRE» chưa?
- Kết quả nào là SỐNG: [đề xuất] Địa chỉ bản mẫu trả /health ok và /v1/* trả dữ liệu mẫu với khoá vnre_test_; khoá vnre_live_ bị từ chối ở bản mẫu; DB bản mẫu chỉ có bảng và dòng từ schema.sql + seed.sql, không có đường nào tới DB máy thu hay Supabase dữ liệu thật; trang /docs của bản mẫu mang tên VNRE
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Địa chỉ bản mẫu trả /health ok và /v1/* trả dữ liệu mẫu với khoá vnre_test_; khoá vnre_live_ bị từ chối ở bản mẫu; DB bản mẫu chỉ có bảng và dòng từ schema.sql + seed.sql, không có đường nào tới DB máy thu hay Supabase dữ liệu thật; trang /docs của bản mẫu mang tên VNRE» khi hết timebox
- Timebox: …
