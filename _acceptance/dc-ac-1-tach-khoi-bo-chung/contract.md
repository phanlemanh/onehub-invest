---
schema_version: 1
feature: Ca đo thời gian thật của bảng số dòng chảy (DC-AC-1) chạy riêng trên DB lượt riêng, không xếp hàng sau bảy tệp test chạy song song, nên thôi đỏ giả ở bộ app chung
slug: dc-ac-1-tach-khoi-bo-chung
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
design_doc: docs/superpowers/specs/2026-12-05-dc-ac-1-tach-khoi-bo-chung-design.md
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: dc-ac-1-tach-khoi-bo-chung

## Context

Ca «DC-AC-1 thời gian thật» đo ba lần 600 trên DB lượt, trần 45 s theo trung vị. Trong bộ app chung tám tệp chạy song song, lần hai
luôn mất khoảng 200 s: nó xếp hàng chờ khoá tư vấn `s03-moc-ngay` sau các lần làm tươi 600 của bảy tệp khác. Lần ba vượt 45 s khi
máy tải, và ca đỏ giả ở năm lượt ngày 04–05/12, chặn ghim và verdict của HG1, HT10, VH2. Hàng này cho bộ chung bỏ đúng ca ấy và chạy
nó riêng trên DB lượt riêng ở mỗi lượt ghim. Không sửa tệp ca, nên trần và luật trung vị Mạnh duyệt 01/12 giữ nguyên.

## Criteria

- AC-1: Given `app/package.json`, When đọc lệnh `test`, Then lệnh có đúng một `--test-skip-pattern` cho ca DC-AC-1 thời gian thật. Mẫu
  khớp đúng một tên test trên toàn bộ `app/tests/*.test.tsx`, là ca ở dong-chay-cloud.test.tsx; lệnh vẫn đặt `ONEHUB_SUITE_CHUNG=1`.
  Khi mẫu khớp 0 ca (ca đổi tên) hay khớp 2 ca trở lên, ca soát trong `suite-chung-bo-ca.test.tsx` đỏ và nêu số ca khớp.
- AC-2: Given `npm test` của app chạy nguyên văn (cả glob, song song tám) trên DB lượt, When bộ chạy xong, Then trên toàn đầu ra đúng
  một ca bị bỏ qua (skip) theo mẫu, là ca DC-AC-1 thời gian thật. Mọi ca khác của dong-chay-cloud.test.tsx vẫn chạy: số ca chạy của tệp = tổng số ca − 1.
- AC-3: Given `_acceptance/config.yaml`, When đọc, Then có `executors.test.dc1_thoi_gian_that` chạy đúng ca ấy bằng `--test-name-pattern`
  cùng mẫu với package.json, trên DB lượt riêng (`db/db-thu.sh oneinvest_suite_dc1 --chay`). Có `executors.suite.dc1_thoi_gian_that`
  cùng lệnh, nằm trong `suite_keys`, không bọc suite-neu-doi. Ca S4V-AC-6 nhận key thứ chín; key mới miễn vế «bọc suite-neu-doi», lý do ghi ngay trong ca; thiếu key mới hay thừa key lạ trong
  suite_keys đều đỏ, và đối chứng đỏ cho tám key cũ giữ nguyên.
- AC-4: Given executor riêng chạy trên M5, When lượt đầu xong, Then đầu ra có đúng một ca chạy (pass 1, skip 0), in ba lần đo và tải
  máy. Lần hai ≤ 2 × lần một và ≤ 45 s (chứng gốc: không còn ~200 s xếp hàng); trung vị ≤ 45 s. Sai vế lần hai thì probe thoát 1 nêu
  «gốc sai» dù trung vị xanh, và vòng dừng báo GS.
- AC-5: Given nhánh so với `origin/main`, When soát diff, Then không đổi `app/tests/dong-chay-cloud.test.tsx`, `pipeline/sql/600*`,
  `scripts/suite-neu-doi.mjs`; số trần trong tệp ca (45 s, ba lần đo) không đổi.
- AC-6: Given bảng phủ ca, When soát lại lúc chấm, Then mọi eval của mọi hồ sơ nhắc «DC-AC-1» hay «dong-chay-cloud» được liệt kèm
  executor của nó. Eval nào đo ca thời gian thật mà đi qua `npm test` của app thì đỏ nêu tên hồ sơ và mã eval. Hôm nay có 0 eval như vậy:
  eval duy nhất đo ca, `dong-chay-len-cloud` E1, chạy tệp trực tiếp.

## Coverage

Trục (vật «một lượt chạy ca DC-AC-1 thời gian thật»):
- Đường chạy: bộ app chung (npm test) · executor riêng · executor trực tiếp của hồ sơ cũ (dong_chay_cloud) · CI → AC-2, AC-3, AC-6;
  CI ghi Known limit.
- Mẫu bỏ qua: khớp 1 · khớp 0 (đổi tên) · khớp ≥ 2 (trùng tên) → AC-1.
- Làn ghim: suite_keys có key mới · S4V-AC-6 nhận chín key → AC-3.
- Phép đo chứng gốc: lần hai so lần một · trung vị so trần → AC-4.
- Không đụng: tệp ca · 600 · suite-neu-doi.mjs · trần → AC-5.
- Bên trông vào: 8 hồ sơ, 19 eval nhắc ca; 84 hồ sơ trỏ app_ui → AC-6.

## Out of scope

- Khoá tư vấn theo lược đồ trong `pipeline/sql/600_data_flow.sql` (GS ghi nợ hàng riêng).
- Đuôi dài của 600 thật trên máy thu: trung vị 32 s, p95 87 s, 9/674 lượt trên 300 s (GS ghi nợ hàng riêng).
- Sửa `app/tests/dong-chay-cloud.test.tsx` hay trần 45 s, luật trung vị ba lần.
- Sửa `scripts/suite-neu-doi.mjs`, bảng VUNG (PR #677, #672 đang chạm).
- Thêm bước CI chạy ca này: trên DB trống của CI ca chỉ soát hình, mà hình đã có ca «DC-AC-1 bảng tính sẵn» giữ.
- Executor `dong_chay_cloud` của hồ sơ dong-chay-len-cloud không đi qua db-thu.sh, nên ca rơi về DB :5433 chung khi chấm E1 (báo GS).

## Notes

- Known limits (khai ở Cổng Phạm vi): E5 đo chạy riêng trên M5, không đo trong lượt ghim thật cùng app_ui. Lượt ghim đầu sau gộp in
  ba lần đo của suite dc1_thoi_gian_that; GS theo dõi số ấy.

- Ranh giới GS đăng: app/package.json · app/tests/suite-chung-bo-ca.test.tsx · _acceptance/dc-ac-1-tach-khoi-bo-chung/** · thêm
  executor vào _acceptance/config.yaml · scripts/suite-neu-doi.test.mjs (GS duyệt 05/12, đăng bằng `hang vung`; không PR mở nào chạm).
- Chấm trên M5 theo hạng 1 (GS 05/12).
- Hàng cũ `dc-ac-1-thoi-gian-that-chay-rieng` bị thay thế; GS dọn.
