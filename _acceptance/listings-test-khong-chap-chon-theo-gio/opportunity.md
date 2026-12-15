---
schema_version: 1
slug: listings-test-khong-chap-chon-theo-gio
feature: Ca test «minBelowMedianPct=-5 khong-bed» của /v1/listings xanh ở mọi giờ chạy, không chập chờn theo đồng hồ
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-14T22:05:32Z # ISO UTC
prototype:
  base_commit:
  disposition:
lo_trinh_ma: PB23
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB23 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`). Hàng nền T2: ca PB20-AC-2 trong
`data-api/test/listings-tham-so.test.ts` đỏ hay xanh tuỳ giờ chạy, làm CI data-api và làn ghim đỏ ngẫu nhiên.

## Cổng Đáng

Mạnh gõ ở phiên giám sát lúc 2026-12-14T22:05:32Z, nguyên văn «PB23 làm», trả lời câu GS hỏi (sổ đợt `h-20261214T150151Z-557`).
Hàng nền: miễn ngưỡng UAT; xong khi phép đo «24 mốc giờ giả đều xanh» của hàng đạt.
