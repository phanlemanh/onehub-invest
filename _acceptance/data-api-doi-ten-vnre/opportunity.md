---
schema_version: 1
slug: data-api-doi-ten-vnre
feature: Lập trình viên của khách API thấy sản phẩm mang tên VNRE Data API ở mọi chỗ khách đọc — trang /docs, /openapi.json, README, kho công khai — và nhận khoá tiền tố vnre_live_ (khoá thật) hay vnre_test_ (khoá thử), không còn danh tính OneHub
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-13T08:40:10Z # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB36
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB36 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB36
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Lập trình viên của khách API thấy sản phẩm mang tên VNRE Data API ở mọi chỗ khách đọc — trang /docs, /openapi.json, README, kho công khai — và nhận khoá tiền tố vnre_live_ (khoá thật) hay vnre_test_ (khoá thử), không còn danh tính OneHub

Vì sao: Lời Mạnh 13/12 ở phiên giám sát: «đổi tên thành vnre data api không còn danh tính onehub mà là sản phẩm của vnre»; tên hiển thị «VNRE Data API»; tiền tố khoá ohk_ → vnre_ ngay (khoá thật vnre_live_, khoá thử vnre_test_); đổi cả tên kho công khai. Phải xong trước khi cấp khoá thật đầu tiên cho đối tác.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Test quét mọi trang /docs*, /openapi.json và README dựng ra không còn chuỗi «onehub» hay «ohk_» (không phân biệt hoa thường), có chiều đỏ; lệnh cấp khoá và trang Khách API trên Ops in khoá khớp ^vnre_live_[A-Za-z0-9_-]{43}$ hay ^vnre_test_[A-Za-z0-9_-]{43}$, key_prefix 16 ký tự; khoá ohk_ bị từ chối 401; đường đẩy công khai trỏ phanlemanh/vnre-data-api» chưa?
- Kết quả nào là SỐNG: [đề xuất] Test quét mọi trang /docs*, /openapi.json và README dựng ra không còn chuỗi «onehub» hay «ohk_» (không phân biệt hoa thường), có chiều đỏ; lệnh cấp khoá và trang Khách API trên Ops in khoá khớp ^vnre_live_[A-Za-z0-9_-]{43}$ hay ^vnre_test_[A-Za-z0-9_-]{43}$, key_prefix 16 ký tự; khoá ohk_ bị từ chối 401; đường đẩy công khai trỏ phanlemanh/vnre-data-api
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Test quét mọi trang /docs*, /openapi.json và README dựng ra không còn chuỗi «onehub» hay «ohk_» (không phân biệt hoa thường), có chiều đỏ; lệnh cấp khoá và trang Khách API trên Ops in khoá khớp ^vnre_live_[A-Za-z0-9_-]{43}$ hay ^vnre_test_[A-Za-z0-9_-]{43}$, key_prefix 16 ký tự; khoá ohk_ bị từ chối 401; đường đẩy công khai trỏ phanlemanh/vnre-data-api» khi hết timebox
- Timebox: …
