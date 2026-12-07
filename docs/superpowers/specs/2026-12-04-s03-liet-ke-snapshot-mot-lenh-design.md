# s03-liet-ke-snapshot-mot-lenh — thiết kế

Hồ sơ: `_acceptance/s03-liet-ke-snapshot-mot-lenh/`. Mã: hai commit làn ZV trên `zcode/zv-sua-liet-ke-snapshot` (vòng
claudedp-0412-6 và claudedp-0412-5); nhánh hồ sơ `test/s03-liet-ke-snapshot-mot-lenh` đứng trên đầu nhánh đó.

## Vấn đề

1. Nhịp nạp S03 15 phút TIMEOUT ba lượt ngày 04/12. Vòng liệt kê snapshot gọi basename, sed, echo, grep cho từng thư mục; với
   41.951 thư mục, vòng này ăn khoảng 5 phút trước khi nạp được snapshot nào.
2. Bước (c) của tờ áp PL38: tin đuôi thu S06 phải lên canonical trong cùng nhịp thu, không chờ lượt 05:30 và 14:00.

## Cách sửa (làn ZV)

- 0412-6: khối liệt kê thành `awk` lọc (bỏ dir ẩn, cảnh báo mốc lạ ra stderr như cũ) → `sort` → `awk` cắt mốc; awk lỗi thì thoát
  3. Khối giống hệt nhau ở `zalo-import-daily.sh` và `apify-facebook-daily.sh` (test nap-argmax chấm).
- 0412-5: `thu-duoi-s06.sh` gọi `transform-chotot.mjs --phan-moi` trước `exit "$RC"`; hỏng thì RC 0 thành 1, RC khác 0 giữ.

## Phép đo

`probes/do.mjs`, không DB, không mạng, không ghi vào cây kho, chỉ in số dòng và băm:

- `--mau`: khối CŨ (trích nguyên văn từ blob 73d009f85) và hai khối MỚI chạy trên cây mẫu bảy dạng tên; danh sách và cảnh báo
  phải trùng từng dòng.
- `--that`: cùng phép so trên cây snapshot thật của máy thu; bản mới ≤ 5 giây.
- `--cay-s06`: xoá khối gọi bước (c) trong bản chép; đúng ba ca 0412-5 phải đỏ.

Ba tệp test của kho (52 ca) chạy kèm.

## Vì sao một hồ sơ cho hai commit

Cả hai cùng nhánh ZV, cùng vùng `scripts/`, cùng tầng T2, cùng đường triển khai (kéo main vào checkout chính, không nạp lại
plist). GS phán 04/12: một hồ sơ, không sửa mã làn ZV.
