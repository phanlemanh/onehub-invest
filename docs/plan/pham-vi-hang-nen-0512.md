# Bản phạm vi — hàng nền 05/12 (hang-nen-0512)

Giám sát đợt giao dãy P4 ngày 05/12 bốn hàng nền nhắm nhịp gộp và lưới CI; không hàng nào đổi ô trên màn. Hai hàng (HT58, HT59) đã
làm trước khi có hàng trên lộ trình — lượt cắt chỉ ghi chúng lên. HT60 theo phán của giám sát: lối đích nằm ở kit (đề nghị gửi kit, ngoài
kho), phần của kho là một khối lệnh tay ba dòng trong tài liệu, giao luôn trong PR cắt lượt này (T1). HT61 theo phán: job riêng chạy bộ
test data-api, song song, không lọc đường dẫn. AC1 đã có hàng (`anh-tin-cong-khai`), không cắt lại. Không có việc vận hành nào trong đợt.

<!-- <<<PHAM-VI-MA -->
```
dot: hang-nen-0512
dang: lan-va
nguon: onehub-invest-tri-thuc:wiki/dot/hang-nen-0512.md#75ab9da44c12e57e61667e2af8af223b1f8d45a0

- `HT58` — nạp mô-đun chép DB sang M5 không cần dòng passwd; ô `scripts` của lượt soát M5 hết đỏ vì container uid không có passwd (đã gộp #684)
- `HT59` — trang tin máy thu đọc nơi gắn của một tin từ bảng `offer_registry_link` tính sẵn thay view tính trọn (14,9 s một lời gọi, đo 04/12)
- `HT60` — hai tệp sinh `PRODUCT-MAP.md`, `LO-TRINH.html` không còn làm PR xung đột: đề nghị kit cho bước gộp + khối lệnh tay trong tài liệu
- `HT61` — CI chạy bộ test data-api (11 tệp, 49 ca) trên mỗi PR, job riêng song song, DB dựng từ migration
```
<!-- PHAM-VI-MA>>> -->
