---
schema_version: 1
feature: Giá một đêm của căn thuê ngắn hạn S01 trên máy thu, cổng Invest và data-api là giá một đêm thật — tổng của kỳ chia đúng số đêm mà trang nguồn in
slug: gia-mot-dem-s01
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-22
design_doc: docs/superpowers/specs/2026-12-22-gia-mot-dem-s01-design.md
lo_trinh_ma: HT76
---

# Acceptance Contract: gia-mot-dem-s01

## Context

Trang căn S01 in tổng tiền của 1 hay 2 đêm; transform lấy tổng ấy làm giá một đêm. 734 trên 1.001 căn đang rao có giá bị sai (đo 21/12 trên bản
chép DB máy thu), kéo theo ADR, RevPAR, doanh thu, lợi suất trên cổng Invest và `leaseAmount` của data-api. Vòng này chia tổng cho số đêm ở nhãn,
đặt lại giá từng đêm, và cho bộ nạp nhận bản thu v17 để kịp lượt tuần 27/12.

**Nhãn** = chữ `qualifier` cạnh số tiền, dạng «cho N đêm». **Tổng** = số tiền ở ô giá chính, sau giảm nếu có. **Bản thu cuối** = bản mới nhất của căn trong
`stg_abnb_listings`.

Source input: docs/plan/lo-trinh.json HT76; phiên giám sát giao 22/12 giờ VN

## Criteria

- AC-1: Given bản thu có số tiền ₫ và nhãn N đêm (N = 1, 2, 3, 7), có hay không có giá sau giảm, có hay không có đơn giá in sẵn, When lấy giá, Then giá
  một đêm bằng tổng sau giảm chia N, làm tròn tới đồng; đơn giá in sẵn không được dùng.
- AC-2: Given bản thu có số tiền mà không có nhãn, nhãn không phải số đêm, số tiền không phải ₫, hay trang chỉ có giá ở danh sách căn tương tự, When lấy giá,
  Then giá trống, không lấy số nào khác thay; lượt transform in dòng CẢNH BÁO kèm số căn và nhãn lạ. Căn chưa từng có giá mà thiếu ô giá thì chỉ được
  đếm; căn đang có giá mà lần thu mới làm trống thì phải cảnh báo kèm số căn.
- AC-3: Given snapshot `schemaVersion` 17 có giá ở khối đặt phòng (`payload.pdpBookIt`), kể cả khi khối ấy là `null`, When nạp rồi transform, Then snapshot được nạp, khối lưu nguyên
  vẹn trong stg, giá lấy từ khối đặt phòng trước, vắng thì từ `pdpSections`. Phiên bản 12–16 và 18 vẫn bị từ chối.
- AC-4: Given căn S01 đã có đêm mang tổng cũ, When chạy transform rồi câu đặt lại giá đêm của hồ sơ áp, Then giá mọi đêm của căn bằng `price_listed` mới, và 300, 400, 410 cho ADR,
  RevPAR, doanh thu theo giá mới; chạy lần hai không đổi dòng nào. Từ đó transform chỉ lấp đêm trống: giá căn đổi thì đêm đã có giá giữ nguyên. Đúng với cả
  `transform-airbnb.mjs` lẫn `transform-hcmc-simple.mjs`.
- AC-5: Given bản chép DB máy thu, When chạy trọn lệnh áp, Then căn nào có tổng và nhãn trong bản thu cuối thì có giá bằng tổng chia N, căn nào không thì trống giá, tính
  bằng câu SQL riêng không dùng hàm của transform; các cột khác của căn, số đêm và trạng thái còn trống không đổi; ADR, RevPAR của ba thị trường bằng số chạy thử ở hồ sơ áp.
- AC-6 (cross-layer): Given DB sau khi áp ở AC-5, When gọi đường đọc của trang thị trường, trang căn và data-api `/v1/listings`, Then mỗi nơi trả giá một đêm mới, đơn
  vị vẫn là mỗi đêm; đối chứng trên DB chưa áp trả số cũ.
- AC-7: Given hồ sơ áp có đủ sao lưu, lùi và bước kiểm trên cổng công khai, When chạy trên DB thử sao lưu → áp → kiểm sau → lùi, Then kiểm sau xanh, và sau khi lùi giá căn, giá đêm và ba bảng chỉ số bằng đúng trước khi áp,
  so từng dòng.

## Coverage

- Trục nhãn: 1 đêm 267 · 2 đêm 734 · số đêm khác 0 · không nhãn 0 · nhãn lạ 0 (AC-1, AC-2) [thước CE: đếm trên 1.211 căn đang rao, `do/nen-2112.json`]
- Trục giảm giá × đơn giá in sẵn: 9 hình trong `hinh_gia` của `do/nen-2112.json` (AC-1; ma trận gộp hai hình «một ô giá» và «ô giá sau giảm» với ba quan hệ của đơn giá, mỗi số đêm) [thước CE: cùng lượt đếm]
- Trục chỗ in giá: khối đặt phòng · chi tiết trang · căn tương tự (AC-2, AC-3) [thước CE: hình v17 làn thu chốt 21/12; v17 chưa có bản thu nào trong kho, nên chứng bằng mẫu rút gọn từ một phản hồi thật ngày 21/12]
- Trục nơi mang giá: căn · đêm · chỉ số phường, thị trường · app · data-api (AC-4, AC-5, AC-6) [thước CE: tìm mọi tệp đọc `price_listed`, `nights`, `market_metrics`, `listing_stats`]
- Trục tiền tố bản thu: hanoi · hcmc · vn (AC-5) [thước CE: đếm `snapshot_id` trong stg]

## Out of scope

- Giữ giá cũ khi lần thu sau không có giá (hàng BT26) và làm mới giá đã cũ.
- Phía thu: bộ thu, DATA-CONTRACT, dựng `dist` (phiên thu giữ).
- Lọc giá treo bất thường, như căn 20,1 triệu một đêm ở Hà Nội.
- Nhãn, chữ và bố cục trên cổng Invest không đổi; không thêm ghi chú «số đã sửa».
- Ghi lên DB máy thu và cloud: hồ sơ áp chuẩn bị sẵn, chỉ chạy khi có lời Mạnh; PR không gộp khi chưa có lời ấy.
- Cho đêm sắp tới theo giá mới của căn: giữ luật hiện nay, thuộc BT26.

## Notes

- Lượt thu tuần chạy mã trên `main`: gộp mà chưa áp tay thì 19:30 ngày 27/12 giá trên thẻ căn Hà Nội tự đổi, ADR và TP.HCM thì chưa. Vì vậy không gộp khi
  chưa có lời áp.
- Đồng bộ cloud chạy mỗi 15 phút: áp máy thu xong là số mới tự lên cổng công khai.
- Vế «số mới tới cloud» chỉ kiểm được sau khi áp, bằng bước 5 của hồ sơ áp; phép đo trước áp dừng ở bản chép DB máy thu.
- Gộp sau ZC29. Bộ thu v17 dựng `dist` sau khi hàng này vào `main`.
