---
schema_version: 1
feature: Trang Dòng chảy dữ liệu và số mốc S03 tính nhanh trở lại, vì view offer_unit chỉ gom một lần; mọi con số giữ nguyên
slug: offer-unit-gom-mot-lan
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-03-offer-unit-gom-mot-lan-design.md
---

# Acceptance Contract: offer-unit-gom-mot-lan

## Context

Từ ON26, câu 600 tính số chậm gấp gần ba lần vì view `offer_unit` chạy lại bước gom 3.698 lần và bị đọc hai lần. Hồ sơ SM1 đỏ vì phần
số mốc chậm thêm 9 giây, vượt ngưỡng đã ký (2 giây, 20%). Hàng này chỉ thêm chữ `MATERIALIZED` vào view. GS chọn lối A 03/12; phương
án và bảng phủ ca ở design doc.

## Criteria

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
đối chứng: cùng phép so với view bị sửa một điều kiện thì lệch.

### AC-3 — Nhanh lên, gom chạy một lần
Given bản chép DB máy thu đã `ANALYZE`, trên cùng phiên, ba vòng xen kẽ,
When chạy 600 với view 138 và view 160, và `EXPLAIN (ANALYZE)` của `offer_unit` view 160,
Then trung vị với 160 ≤ 70% trung vị với 138; phần số mốc của 160 chậm thêm ≤ 2 giây và ≤ 20%; nút gom của view 160 có `loops=1`
còn của 138 có `loops` trên 1.000.

### AC-4 — Nơi khác đọc view không đổi
Given bản chép DB máy thu,
When so view `offer_registry_link` (148) và các cột, kiểu, quyền của `offer_unit` trước và sau khi áp 160,
Then `offer_registry_link` bằng nhau hai chiều; tên, kiểu, thứ tự cột và quyền của `offer_unit` giữ nguyên.

### AC-5 — Áp được, chạy lại được, lùi được
Given DB có 138 và DB chưa có `offer_unit`,
When áp 160 hai lần, áp 160 ở DB chưa có view, rồi áp lại khối view của 138,
Then lần hai không đổi gì; DB thiếu view thì dừng với thông điệp nêu 160 cần 138 áp trước; sau khi lùi, view trùng hệt 138;
so văn bản 160 với 138 chỉ khác chữ `MATERIALIZED` và phần chú thích, chốt đầu tệp.

### AC-6 — Lời áp máy thu đủ năm thứ
Given `_acceptance/offer-unit-gom-mot-lan/ap-may-thu.md`,
When người vận hành đọc,
Then có lệnh áp, số chạy thử, sao lưu (bản định nghĩa view cũ), cách lùi (áp lại khối view 138), lệnh kiểm sau gồm
`EXPLAIN` gom `loops=1` và thời gian bước làm tươi trong `cloud-sync.log` trước và sau.

## Coverage

- Loại tin gắn: toà · trục · căn · xung đột toà khác · hai trục — AC-1.
- Nguồn căn: mã trong phát biểu · tra theo tầng · nhiều căn — AC-1.
- Đường đọc: 600 · view 148 — AC-2, AC-4. Cloud: view không lên cloud.
- Trạng thái DB: trống · bản chép máy thu · thiếu 138 · áp lại · lùi — AC-1, AC-3, AC-5.

## Out of scope

- Sửa câu 600 (lối B), đổi ngưỡng 45 giây, 2 giây, 20%, sửa bước còn lặp 3.698 lần nếu AC-3 vẫn đạt.
- Đổi hay đồng bộ dữ liệu; mọi thứ trên cloud.
- Ghim lại ba hồ sơ của PR #664: làm sau khi hàng này áp xong.

## Đường đo

- «Phép tính nhanh trở lại»: AC-3, đo trên bản chép máy thu ở M5.
- «Con số giữ nguyên»: AC-1, AC-2, AC-4.

## Notes
