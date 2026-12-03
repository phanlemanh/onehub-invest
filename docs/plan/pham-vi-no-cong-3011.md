# Bản phạm vi — no-cong-3011

Các việc nợ sinh ra ở Cổng Bằng chứng ngày 30/11, giám sát giao cắt lúc ~16:15Z. Gồm:

- những mục ngoài hợp đồng mà Mạnh chọn «mở hợp đồng mới»: DV5 Ngoài-3, CG16 Ngoài-3, HT53 Ngoài-2, HD2 Ngoài-1;
- phép kiểm hồi quy đo quan hệ kỳ vọng, Mạnh giao ở thẻ PL46 (AC-8);
- một ca test chập chờn ở `scripts/`;
- bước triển khai bộ cảnh báo đẩy tới người, nối sau VH1.

Bản này chỉ chứa mã MỚI thành hàng. Hai việc của lời giao đã có hàng phủ nên không nằm ở đây:

- **Vế đo «Yêu cầu: transform ↔ parser ±2%» của PL46:** đã phủ bởi YC0. Hàng ấy đang chờ điều kiện, mở lại khi MS5 đạt.
  Đầu ra Yêu cầu của transform chỉ đo chỉ-đọc được khi có bảng `inquiry_records` mà YC0 dựng.
  Lượt đo trên bản chép ở lượt s4 kế là việc vận hành, ra khỏi kho.
- **Ca PB20-AC-2 chập chờn:** đã phủ bởi PB23 (`data-api/test/listings-tham-so.test.ts`, chập chờn theo đồng hồ).
  Lượt cắt này thêm ghi chú vào PB23: 30/11 ca ấy làm đỏ làn ghim PB12 trên M5.

<!-- <<<PHAM-VI-MA -->
```
dot: no-cong-3011
dang: lan-va
nguon: onehub-invest-tri-thuc:wiki/dot/no-cong-3011.md#db61d77a49d6262ff3d232bfbf05dcb7cbbad6d8

- `HT54` — Phép kiểm «test cũ không đổi kỳ vọng» đỏ khi một ca cũ đổi đầu vào hay kỳ vọng, kể cả khi diff chỉ thêm dòng (PL46 AC-8)
- `DV8` — Dọn một khu vực đang là gốc của nhãn phường không làm resolve_offer_fields và transform dừng vì khoá ngoại (DV5 Ngoài-3)
- `CG22` — Tab «Căn cùng tiêu chí» đếm và liệt kê cùng một tập, kể cả tin «Giá tốt · suy ra» (CG16 Ngoài-3)
- `HT55` — Đổi hồ sơ _acceptance/ mà chưa sinh lại PRODUCT-MAP.md, LO-TRINH.html thì bị báo ngay ở máy, trước khi lên PR (HT53 Ngoài-2)
- `HD18` — Tin ghi thêm ngõ, số nhà hay tên dự án vào street_raw không bị luật «đường khác» kết luận khác căn (HD2 Ngoài-1)
- `HT56` — Các ca «2311-5 A» của scripts/zalo-import-chia-tran-zcode.test.mjs xanh ổn định, không chập chờn
- `HT57` — Chuỗi kết nối giả trong probe kiem-kho.mjs (sync-cloud-che-ten-nguon-moi-cot) ghép lúc chạy, hook git-secrets của M5 không còn chặn đẩy (dòng 458 của sync-cloud-swap-pg.test.mjs đã phủ bởi HT50)
- `VH1b` — Bộ cảnh báo đẩy tới người chạy thật trên máy thu sau khi VH1 gộp: sự cố có tên mở issue trong kho riêng tư
```
<!-- PHAM-VI-MA>>> -->
