---
schema_version: 1
feature: Lượt thu đuôi S06 nhiều vùng dừng giữa chừng sau khi đã nạp ít nhất một vùng vẫn chạy transform lượt nhỏ trước khi thoát, giữ nguyên mã thoát cũ
slug: thu-duoi-s06-transform-khi-dung-som
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-06
---

# Acceptance Contract: thu-duoi-s06-transform-khi-dung-som

## Context

Hàng ZC30 của lộ trình (GS cắt 05/12), từ Ngoài-1 của hồ sơ `s03-liet-ke-snapshot-mot-lenh`: Mạnh chọn mở hợp đồng mới ở
Cổng Bằng chứng 05/12. PR #696 thêm bước `transform-chotot --phan-moi` ở cuối `scripts/thu-duoi-s06.sh`, nhưng bốn lối thoát
GIỮA vòng vùng (quá hạn chờ bộ thu 7, nguồn chặn lần hai 3, bộ thu lỗi giữ mã, tra stg lỗi 1) thoát thẳng, nên tin của vùng
đã nạp phải chờ lượt đầy đủ. Mặc định một vùng (hanoi) không bị — chỉ cấu hình nhiều vùng.

Mã của làn ZV (vòng claudedp-0512-14, commit a2c69fa96, nhặt lên main efa86e070 thành 7d561a777): hàm `thoat_som <mã>` —
`DA_NAP=1` khi `import-chotot` thành công ít nhất một vùng → gọi transform rồi thoát với mã cũ (transform hỏng không đè mã);
chưa nạp vùng nào → thoát thẳng như cũ. Hồ sơ này không sửa mã làn ZV.

## Criteria

- AC-1: Given tệp test wrapper (shim node, không DB, không mạng), When chạy, Then 43 ca qua, 0 đỏ, có đủ năm ca ZC30: vùng đầu
  nạp xong và vùng sau bộ thu lỗi mã 5 → transform đúng một lần, kèm `--phan-moi`, sau dòng nạp, thoát 5; cả hai vùng lỗi →
  không transform, thoát 5; nạp lỗi không tính là đã nạp → không transform, thoát 5; vùng sau tra stg lỗi → transform một
  lần, thoát 1; ca phá trong tệp.
- AC-2: Given wrapper TRƯỚC ZC30 (main efa86e070) và ba bản phá trên bản chép (bỏ dấu đã nạp · thoat_som thoát 0 · transform
  không điều kiện), When chạy bốn ca hành vi ZC30 trên từng bản, Then mỗi bản đỏ ĐÚNG các ca của nó và không ca nào khác;
  bản thật xanh 5/5.
- AC-3: Given diff từ main efa86e070 tới HEAD, When soát, Then tệp đổi ngoài `_acceptance/` và tệp sinh chỉ là
  `scripts/thu-duoi-s06.sh` và tệp test của nó; trong vòng vùng không còn `exit` trần (mọi lối thoát đi qua `thoat_som`);
  trap TERM/INT không gọi transform.

## Coverage

- Lối thoát giữa vòng × đã nạp/chưa nạp: bộ thu lỗi (mã 5, đại diện nhánh «RC khác 0») × đã nạp · chưa nạp · nạp lỗi;
  tra stg lỗi (1) × đã nạp. Quá hạn chờ (7) và chặn lần hai (3) đi cùng hàm `thoat_som`: AC-3 chứng không còn exit trần,
  không có ca hành vi riêng cho hai lối này — ngoài phạm vi ca, vì cùng một dòng gọi hàm đã đo ở hai lối kia.
- Mã thoát: giữ mã cũ khi transform chạy (AC-1, AC-2 bản «thoát 0»).
- Tín hiệu TERM/INT: không transform (AC-3) — wrapper bị launchd dừng thì không mở thêm việc.
- Chạy thật trên máy thu: ngoài phạm vi — cấu hình hiện tại một vùng, lối mới không chạy tới; sau triển khai đọc dòng
  «lượt nhỏ S06» trong `pipeline/logs/thu-duoi-s06.log` khi có lượt thoát sớm.

## Out of scope

- Bước triển khai: gộp main là đủ (launchd đọc wrapper từ checkout chính ở mỗi nhịp), không plist, không env, không khởi động lại.
- Ngưỡng PL38 cho lượt nhỏ (tờ áp `s06-duoi-toi-invest-trong-nhip`) không đổi.

## Notes

- Mọi phép đo chạy shim node trên thư mục tạm, không DB, không mạng; chạy được trên M5 lẫn Mac mini, không cần khoá s4.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-2: Đầu dò phạm vi E3 không báo đỏ nếu nhánh lỡ sửa hồ sơ nghiệm thu của hàng khác dưới `_acceptance/`.
  - Treo-4 (AC-3): vế «bị TERM/INT thì không gọi transform» chỉ được soát bằng chữ trên dòng trap, chưa đo bằng tín hiệu thật; hàm `dung_thu` mà trap gọi hiện không gọi transform.
