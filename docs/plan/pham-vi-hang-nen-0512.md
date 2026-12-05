# Bản phạm vi — hàng nền 05/12 (hang-nen-0512)

Giám sát đợt giao dãy P4 ngày 05/12 bốn hàng nền nhắm nhịp gộp và lưới CI; không hàng nào đổi ô trên màn. Hai hàng (HT58, HT59) đã
làm trước khi có hàng trên lộ trình — lượt cắt chỉ ghi chúng lên. HT60 theo phán của giám sát: lối đích nằm ở kit (đề nghị gửi kit, ngoài
kho), phần của kho là một khối lệnh tay ba dòng trong tài liệu, giao luôn trong PR cắt lượt này (T1). HT61 theo phán: job riêng chạy bộ
test data-api, song song, không lọc đường dẫn. HT62 sinh từ đường nền của HT61 (giám sát phán lối A): bảy ca đỏ sẵn trên main vì DB của
CI không có dữ liệu được bỏ qua đúng tên ở HT61, gỡ ở HT62. AC1 đã có hàng (`anh-tin-cong-khai`), không cắt lại. Không có việc vận hành nào trong đợt.

<!-- <<<PHAM-VI-MA -->
```
dot: hang-nen-0512
dang: lan-va
nguon: onehub-invest-tri-thuc:wiki/dot/hang-nen-0512.md#09e738ba55b18a80498ffc9bf408e2753339593a, onehub-invest-tri-thuc:wiki/dot/ht61-loi-a-0512.md#da376f1e224bf78ad5dc246027457fb3ef3ec8ac

- `HT58` — nạp mô-đun chép DB sang M5 không cần dòng passwd; ô `scripts` của lượt soát M5 hết đỏ vì container uid không có passwd (đã gộp #684)
- `HT59` — trang tin máy thu đọc nơi gắn của một tin từ bảng `offer_registry_link` tính sẵn thay view tính trọn (14,9 s một lời gọi, đo 04/12)
- `HT60` — hai tệp sinh `PRODUCT-MAP.md`, `LO-TRINH.html` không còn làm PR xung đột: đề nghị kit cho bước gộp + khối lệnh tay trong tài liệu
- `HT61` — CI chạy bộ test data-api (11 tệp, 65 ca) trên mỗi PR trong job data-api sẵn có, DB dựng từ migration; 58/65 ca chạy, bảy ca cần dữ liệu thật bỏ qua đúng tên
- `HT62` — bảy ca test data-api (PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2) tự cấy dữ liệu, chạy xanh trên DB của CI dựng trống từ migration, rời danh sách bỏ qua
```
<!-- PHAM-VI-MA>>> -->
