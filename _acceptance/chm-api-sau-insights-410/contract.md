---
schema_version: 1
feature: Thước chm_api của hồ sơ chuyển hướng mã thị trường xanh lại trên main — ô insights của ma trận data-api đo 410 cho cả mã ngắn và mã dài, tám ô còn lại giữ chiều đỏ (HT44)
slug: chm-api-sau-insights-410
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: implemented
approved_by:
approved_at: 2026-12-02T04:38:46Z
veto_state: mo
veto_opened_at: 2026-12-02T04:38:46Z
design_doc: docs/superpowers/specs/2026-12-02-chm-api-sau-insights-410-design.md
---

# Acceptance Contract: chm-api-sau-insights-410

## Context

Hàng HT44 (hợp đồng mới từ Cổng Bằng chứng HT20 Ngoài-1). HT20 gỡ `/v1/markets/:id/insights` (410 mọi mã); ô insights của ma trận
9 ô trong `app/tests/chuyen-huong-ma-thi-truong.itest.tsx` còn đòi 200 có dữ liệu nên executor `chm_api` đỏ. Phương án: design.

## Criteria

- AC-1: Given cây sau hàng (main + sửa itest), When chạy `node scripts/chuyen-huong-ma-thi-truong/acceptance.mjs api`, Then thoát 0;
  ca «CHM-AC-8 data-api — ma trận 9 ô (truoc)» và «CHM-AC-7 … (sau)» xanh, `soO = 9`, ô insights in «410 đã gỡ» ở cả hai trạng thái.
- AC-2: Given cùng lệnh, When ở trạng thái «sau» đột biến «bỏ đổi mã» từng tệp route (bước có sẵn của itest), Then tám ô có dữ liệu
  vẫn bắt đột biến (assert.throws «mã dài khác mã ngắn»), ô insights không vào vòng đột biến; và When đổi `insights` trở lại 200
  trong bản chép route (đột biến thử của hàng, chạy trong chính itest ở cả hai trạng thái), Then phép đo ô insights đỏ
  «/v1/markets/:id/insights mã … HTTP 200» và itest in «HT44 chiều đỏ: insights trả 200 ở bản chép → ô insights đỏ».
- AC-3: Given cây sau hàng, When soát tệp đổi so với `merge-base HEAD origin/main`, Then chỉ các tệp sau đổi:
  `app/tests/chuyen-huong-ma-thi-truong.itest.tsx`, `_acceptance/chm-api-sau-insights-410/**`, design doc của hàng, dòng
  `ht44_pham_vi` của `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`; không tệp nào dưới
  `_acceptance/chuyen-huong-ma-thi-truong/` và `scripts/chuyen-huong-ma-thi-truong/` đổi.

## Đối chiếu ngưỡng CHẾT («chiều đỏ bị gỡ để cho xanh»)

- Còn nguyên: tám ô có dữ liệu bắt đột biến «bỏ đổi mã» ở trạng thái sau; ô insights vẫn so thân mã dài với mã ngắn
  (`assert.equal(kD.json, kM.json)`).
- Thay: đột biến «bỏ đổi mã» trên ô insights không còn nghĩa (đường không đọc mã, trả 410 cố định) → thay bằng đột biến «insights trả
  khác 410»: ô so `status === 410` nên mọi mã khác (200, 404, 500) đều đỏ; bản chép trả 200 là ca đại diện chạy trong lượt.
- Không bỏ chiều đỏ nào của tám ô còn lại; ngưỡng CHẾT không xảy ra.

## Coverage

- Bỏ quét hình thái: một tệp test, ba chiều liệt ở design (sổ: `bỏ coverage-scan`).
- Trục A — ô của ma trận, hai trạng thái [AC-1]
- Trục B — đột biến [AC-2]
- Trục C — phạm vi tệp [AC-3]

## Đường đo

- «Executor chm_api xanh trên main sau khi insights trả 410»: AC-1.
- «Ca chiều đỏ còn đỏ đúng chỗ»: AC-2.

## Out of scope

- Dựng lại đường insights; sửa hồ sơ đã ký `chuyen-huong-ma-thi-truong`.

## Notes

- Nhánh `fix/chm-api-sau-insights-410` cắt từ origin/main 90cb43827. Bằng chứng đo trên nhánh; sau gộp, lượt ghim lại của GS chạy
  `chm_api` trên main (ngưỡng «xanh trên main»).
