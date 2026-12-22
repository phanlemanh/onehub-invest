---
schema_version: 1
feature: Giá một đêm của căn thuê ngắn hạn S01 trên máy thu, cổng Invest và data-api là giá một đêm thật — tổng của kỳ chia đúng số đêm mà trang nguồn in
slug: gia-mot-dem-s01
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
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
- Sau lượt chấm 1 đã sửa bốn mục đầu của danh sách ngay dưới (rào DB, khối lùi ở cửa sổ mới, chú thích tệp đặt lại giá đêm, lệnh áp nuốt lỗi) bằng `98495fe2f` và
  `401fc1978`; ở báo cáo lượt 2 chúng là Ngoài-3 tới Ngoài-6. Hai dòng cuối danh sách đánh số theo lượt 2.
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu người chạy trỏ nhầm bộ kiểm vào một kho dữ liệu khác hai tên bị chặn, bộ kiểm sẽ ghi thật và đổi giá, xoá bảng chỉ số ở đó. — `pipeline/scripts/s01-gia.itest.mjs`
- Ngoài-2 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành mở cửa sổ mới để lùi hoặc kiểm sau khi áp sẽ gặp lệnh không chạy được, và phải tự tìm lại chỗ để bản sao lưu. — `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
- Ngoài-3 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành đọc ghi chú đầu tệp có thể chạy thêm bước mà hồ sơ áp cấm, làm xuất hiện thêm căn ngoài phạm vi. — `_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql`
- Ngoài-4 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu một bước tính chỉ số lỗi lúc áp, lệnh vẫn báo như thành công và bảng chỉ số trống hoặc dở có thể tự lên cổng công khai. — `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
- Ngoài-5 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu sau này lượt cập nhật giá ngừng in cảnh báo, bộ kiểm vẫn báo đạt và người vận hành không biết căn nào bị mất giá. — `pipeline/scripts/s01-gia.test.mjs`
- Ngoài-6 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Đêm chưa có giá có thể không được điền giá, nhất là ở TP.HCM, mà bộ kiểm không phát hiện. — `pipeline/scripts/s01-gia.itest.mjs`
- Ngoài-9 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bộ kiểm chưa chứng minh được rằng nó sẽ phát hiện khi bản thu mới bị từ chối hoặc giá bị lấy sai chỗ. — `pipeline/scripts/s01-gia.itest.mjs`
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu lúc lùi giá đang có việc khác đọc bảng chỉ số lâu, lệnh lùi sẽ chờ không có hạn và trang Ops cùng cổng trên máy thu có thể treo theo trong lúc đó. — `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
- Ngoài-2 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu sau này chốt giữ việc áp giá theo kiểu được cả hoặc không ghi gì bị hỏng, bộ kiểm vẫn báo đạt và người vận hành có thể áp dở dang mà không biết trước. — `_acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh`
- Lời áp: Mạnh gõ trong câu ký 2026-12-22 «áp lên DB máy thu và cloud: đồng ý»; phủ đúng lệnh ở `ap-may-thu/ap.md`. Lùi cần lời riêng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: lệnh lùi không có hạn chờ khoá; gặp lúc việc khác đang đọc bảng chỉ số thì trang Ops và cổng trên máy thu có thể đứng theo.
  - Ngoài-2: hai chốt chống tệp SQL tự đóng giao dịch trong lệnh áp chưa có ca đỏ; hỏng chốt thì bộ kiểm vẫn báo đạt.
  - Ngoài-3: rào tên DB của bộ kiểm từng chỉ chặn hai tên; đã đổi sang danh sách cho phép ở `98495fe2f`.
  - Ngoài-4: khối lùi và khối kiểm sau từng không chạy được ở cửa sổ mới; đã sửa ở `98495fe2f`.
  - Ngoài-5: chú thích đầu tệp đặt lại giá đêm từng chỉ sai trình tự; đã sửa ở `98495fe2f`.
  - Ngoài-6: lệnh áp từng nuốt lỗi của bước tính chỉ số; đã sửa ở `401fc1978`.
  - Ngoài-7: ca kiểm dòng CẢNH BÁO dùng kết quả dựng tay; transform ngừng in cảnh báo thì bộ kiểm không biết.
  - Ngoài-8: chưa có ca kiểm đêm trống được điền giá, nhất là ở TP.HCM.
  - Ngoài-11: bộ kiểm chưa chứng minh được nó sẽ đỏ khi bản thu v17 bị từ chối hoặc giá lấy sai chỗ.
