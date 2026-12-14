---
schema_version: 1
feature: Trang Dòng chảy dữ liệu và số mốc S03 tính nhanh trở lại, vì view offer_unit chỉ gom một lần; mọi con số giữ nguyên
slug: offer-unit-gom-mot-lan
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-04
design_doc: docs/superpowers/specs/2026-12-03-offer-unit-gom-mot-lan-design.md
---

# Acceptance Contract: offer-unit-gom-mot-lan

## Context

Từ ON26, câu 600 tính số chậm gấp gần ba lần vì view `offer_unit` chạy lại bước gom 3.698 lần và bị đọc hai lần. Hồ sơ SM1 đỏ vì phần
số mốc chậm thêm 9 giây, vượt ngưỡng đã ký (2 giây, 20%). Hàng này chỉ thêm chữ `MATERIALIZED` vào view. GS chọn lối A 03/12; phương
án và bảng phủ ca ở design doc.

## Criteria

Cách đo chung cho AC-1 (b), AC-2, AC-3, AC-4: bản chép DB máy thu tên `oneinvest_suite_*`, đã `ANALYZE`, đã áp 138 và 148, đã nạp
`flow_s03_branch` và bật cờ nhánh; thiếu một điều kiện thì phép đo dừng mã 2 và nêu tên. Đổi giữa hai bản bằng `CREATE OR REPLACE VIEW
public.offer_unit` trong chính phiên đo; ngay trước mỗi lượt in và kiểm `pg_get_viewdef` có hay không có `MATERIALIZED` ở `gom`.

### AC-1 — View trả đúng như trước
Given (a) DB trống có tin giả phủ mọi ô của bảng phủ ca (toà, trục, căn, xung đột toà khác, hai trục; căn từ mã trong phát biểu, tra
theo tầng, nhiều căn) và (b) bản chép DB máy thu,
When so `offer_unit` của 138 và của 160 bằng `EXCEPT ALL` hai chiều,
Then cả hai chiều 0 dòng ở (a) và (b); (b) có trên 1.000 dòng và (a) có ít nhất một dòng cho mỗi ô; đối chứng bỏ một dòng khỏi bản 138
thì chiều ngược ra đúng 1 dòng.

### AC-2 — Câu 600 ra cùng số
Given bản chép DB máy thu và một mốc ngày ghim cố định (`oneinvest.flow_now`), cờ nhánh nạp một lần,
When chạy 600 với view 138 rồi với view 160 trong hai giao dịch `ROLLBACK`,
Then `facts` của cả ba cửa sổ (`7d`, `30d`, `all`) và `detail` của dòng `s03-moc-ngay` bằng nhau (bỏ `computed_at`, `checked_at`);
`unit_linked`, `stack_linked` và `days[].unitLinked` của S03 đều trên 0. Đối chứng: hạ đúng một tin mức căn xuống mức trục trong view
thì `unit_linked` của `detail` giảm đúng 1 và `facts` lệch đúng ở các khoá của gắn căn.

### AC-3 — Nhanh lên, gom chạy một lần
Given bản chép, một lượt làm nóng không tính, rồi năm vòng, thứ tự bản 138 và 160 đảo qua từng vòng,
When chạy 600 đủ và 600 nền (600 của cây này bỏ khoá advisory, các CTE `moc_*` và khoá `milestones`, đúng ba khuôn của
`so-so-tren-man-theo-ngay/probes/do-may-thu.mjs`) với từng bản view, và `EXPLAIN (ANALYZE)` hai câu `gan_can_link`, `truc_link`,
Then trung vị 600 đủ với 160 ≤ 70% trung vị 600 đủ với 138; trung vị (600 đủ − 600 nền), đều với 160, ≤ 2 giây và ≤ 20% của 600 nền;
nút Aggregate dưới CTE `gom` có `loops=1` ở cả hai câu với 160; với bản 138, mỗi CTE chậm hơn bản mới ít nhất 5 lần. Vòng có tải máy trước lượt trên 8 (một phút) bị bỏ
và chạy lại; không đủ năm vòng hợp lệ thì phép đo dừng mã 2. Báo cáo ghi số thô và tải từng vòng.

### AC-4 — Nơi khác đọc view không đổi
Given bản chép DB máy thu,
When so view `offer_registry_link` (148) và các cột, kiểu, quyền của `offer_unit` trước và sau khi áp 160,
Then `offer_registry_link` bằng nhau hai chiều và khác rỗng (đối chứng: hạ một tin mức căn trong view thì phải lệch); tên, kiểu, thứ tự cột và quyền của `offer_unit` giữ nguyên.

### AC-5 — Áp được, chạy lại được, lùi được
Given DB có 138, DB chỉ có 131, và DB chưa có `offer_unit`,
When áp 160 hai lần, áp 160 ở hai DB còn lại, rồi áp lại khối view của 138,
Then lần hai không đổi gì; DB chỉ có 131 (view không có `can_pb`) và DB thiếu view đều dừng với thông điệp «160: cần áp 138 trước»; sau khi lùi, view trùng hệt 138;
so văn bản 160 với 138 chỉ khác chữ `MATERIALIZED` và phần chú thích, chốt đầu tệp. Bộ test ghép trục, căn (`pipeline/tests/ghep-tin-truc-can-131.itest.mjs`) xanh khi áp thêm 160 sau 138.

### AC-6 — Lời áp máy thu đủ năm thứ
Given `_acceptance/offer-unit-gom-mot-lan/ap-may-thu.md`,
When người vận hành đọc,
Then có lệnh áp, số chạy thử, sao lưu (bản định nghĩa view cũ), cách lùi (áp lại khối view 138), lệnh kiểm sau gồm
`EXPLAIN` gom `loops=1` và thời gian bước làm tươi trong `cloud-sync.log` trước và sau; mức đạt (`loops=1` và bước làm tươi không chậm hơn trước), mức phải lùi (số mốc S03
của hôm nay khác trước áp, hoặc bước làm tươi lỗi), và khung giờ áp tránh lúc cloud-sync chạy.

## Coverage

- Loại tin gắn: toà · trục · căn · xung đột toà khác · hai trục — AC-1.
- Nguồn căn: mã trong phát biểu · tra theo tầng · nhiều căn — AC-1.
- Nơi đọc view: 600 (hai câu) — AC-2; view 148 — AC-4; `pipeline/lib/ghep-tin-truc-can-ghi.mjs` và bộ test 131 — AC-5; hai script đo
  (`do-gan-tin-cloud.mjs`, `ghep-tin-truc-can-*`) chỉ đọc, cùng kết quả theo AC-1. Cloud: view không lên cloud.
- Trạng thái DB: trống · bản chép máy thu · chỉ có 131 · thiếu view · áp lại · lùi — AC-1, AC-3, AC-5.

## Out of scope

- Sửa câu 600 (lối B), đổi ngưỡng 45 giây, 2 giây, 20%, sửa bước còn lặp 3.698 lần nếu AC-3 vẫn đạt.
- Đổi hay đồng bộ dữ liệu; mọi thứ trên cloud.
- Ghim lại ba hồ sơ của PR #664: làm sau khi hàng này áp xong.

## Đường đo

- «Phép tính nhanh trở lại»: AC-3, đo trên bản chép máy thu ở M5.
- «Con số giữ nguyên»: AC-1, AC-2, AC-4.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: chú thích đầu evals.yaml ghi sai nơi chạy E6 (cụm dùng một lần, thật ra là bản chép máy thu); chỉ người đọc hồ sơ bị nhầm.
  - Ngoài-2: lệnh E2–E6 chỉ chạy lại được trên máy có bản chép oneinvest_suite_oug0412 (M5).
  - Ngoài-3: db.sh không cắt tham số khỏi địa chỉ DB, nên địa chỉ có tham số có thể làm phép đo chạy nhầm DB trống.
  - Ngoài-4: db.sh view trên bản chép oneinvest_suite_* luôn dừng mã 2 vì db-view.mjs đòi DB trống.
  - Ngoài-5: db.sh ap có thể báo đạt khi bộ test ghép 131 bỏ qua mọi ca trên DB không có dữ liệu toà, trục.
  - Ngoài-7: phép so quyền offer_unit giữ nguyên chưa có ca đối chứng quyền bị đổi thật.
