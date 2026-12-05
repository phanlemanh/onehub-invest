---
schema_version: 1
feature: Thước chm_api của hồ sơ chuyển hướng mã thị trường xanh lại trên main — ô insights của ma trận data-api đo 410 cho cả mã ngắn và mã dài, tám ô còn lại giữ chiều đỏ (HT44)
slug: chm-api-sau-insights-410
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-04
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
  `app/tests/chuyen-huong-ma-thi-truong.itest.tsx`, `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs`,
  `scripts/chuyen-huong-ma-thi-truong/ma-dai-32.json`, `_acceptance/chm-api-sau-insights-410/**`, design doc của hàng, dòng
  `ht44_pham_vi` của `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`; không tệp nào dưới
  `_acceptance/chuyen-huong-ma-thi-truong/` đổi.
- AC-4: Given DB nguồn không còn mã thị trường dài (064 đã áp), When `chm_api` dựng bản gốc, Then bản gốc mang đúng 32 mã dài của
  `ma-dai-32.json`, 0 mã ngắn tương ứng, 0 dòng theo khoá ngoại trỏ tới 32 thị trường đó, và lượt in «dựng lại trước 064 trên bản
  gốc: 32 mã dài …»; trạng thái «sau» vẫn áp CHÍNH tệp 064 thành công. Danh sách ghim lệch DB (một mã không có mã ngắn tương ứng)
  → lệnh dừng mã 2, gọi tên mã lệch.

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
- Trục D — bản gốc «trước 064» dựng từ danh sách ghim khi DB nguồn đã áp 064 [AC-4]

## Đường đo

- «Executor chm_api xanh trên main sau khi insights trả 410»: AC-1.
- «Ca chiều đỏ còn đỏ đúng chỗ»: AC-2.
- «Chạy được khi DB nguồn đã áp 064»: AC-4.

## Out of scope

- Dựng lại đường insights; sửa cây hồ sơ đã ký `_acceptance/chuyen-huong-ma-thi-truong/`.
- Sửa DB thật: bản gốc là bản chép dùng một lần; DB máy thu và DB của M5 chỉ được đọc.

## Notes

- Nhánh `fix/chm-api-sau-insights-410` cắt từ origin/main 90cb43827. Bằng chứng đo trên nhánh; sau gộp, lượt ghim lại của GS chạy
  `chm_api` trên main (ngưỡng «xanh trên main»).
- Mở lại phạm vi 04/12 (Mạnh): 064 đã áp ở mọi DB (Mac mini 0/34 mã dài, M5 0, bản sao lưu 30/11 0), nên `maDai()` không còn
  nguồn và bản gốc «trước» không còn mã dài. 32 mã ghim suy từ tên thị trường (Tỉnh → `vn-tinh-`, Thành phố → `vn-thanh-pho-`),
  khớp 6 mã thật có sẵn trong kho. Đo 04/12 trên DB máy thu: 3027 phường (`areas.parent_id`) và 9 tin (`sale_offer_records.area_id`)
  treo dưới 32 thị trường; bản gốc gỡ chúng về NULL vì lúc 064 áp thật 32 thị trường mã dài chưa có dòng con (rào 2 của 064).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Trên bản DB thử dùng một lần, ba cột ra đời sau 064 (data_level_change, data_level_unit, group_address_cards.province_area_id) vẫn mang mã ngắn; phép đo nào đọc ba cột đó trên bản thử sẽ thấy lệch.
  - Ngoài-2: Bộ chấm dùng chung với hồ sơ đã ký chuyen-huong-ma-thi-truong nay dựng bản gốc từ 32 mã ghim, khác cách dựng ở lần chấm gốc của hồ sơ ấy.
