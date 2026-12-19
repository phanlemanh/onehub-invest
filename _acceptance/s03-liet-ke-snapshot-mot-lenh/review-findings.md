# Review findings — s03-liet-ke-snapshot-mot-lenh, vòng 1 (S4-r1)

Soát mã bởi một tác tử chỉ đọc, ngữ cảnh mới, trên M5 (làn tay theo phán của GS 05/12). Diff 73d009f85..bdcba51a6, sáu tệp
`scripts/`. Mọi phép thử chạy trên bản chép trong thư mục tạm, không DB, không ghi vào kho.

## Trong hợp đồng

Không có lỗi hành vi nào ở AC-1..AC-3. Đã kiểm:

- Khối liệt kê cũ (73d009f85) và mới của hai script trên cây mẫu mở rộng (giây, mili-giây, -1, -2, -10, Z, mốc lạ, mốc
  thiếu số, dir ẩn có/không đuôi .partial, tên có khoảng trắng, hai vùng, nguồn khác, snapshot ở độ sâu 1), ở `LC_ALL=C`,
  `en_US.UTF-8`, `vi_VN.UTF-8`: ba bản exit 0, cùng băm danh sách và cảnh báo; khối awk của hai script giống hệt.
- Cây rỗng: cũ và mới cùng một dòng rỗng và một dòng cảnh báo rỗng.
- awk lỗi (TS_RE hỏng): script thoát 3 kèm dòng `❌ lỗi liệt kê snapshot (awk)`.
- `TS=${SNAP##*__}` trùng `basename|sed` vì `find -name '*__zalo-agent__*'` buộc tên cuối có `__`, kể cả khi đường cha có `__`.
- Phá theo AC-3: xoá khối transform thì đúng ba ca 0412-5 đỏ; dời lên trước vòng thu thì đúng ca «ở CUỐI» đỏ.
- Mã thoát RC ở bước transform chỉ có thể là 0 hoặc 1 (mã khác 0 của bộ thu thoát sớm); bốn ô đúng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi hoặc không làm AC sai — người quyết, máy không sửa.

- **Transform bị bỏ khi vòng thu nhiều vùng dừng giữa chừng sau khi đã nạp một vùng**
  Người dùng thấy gì: Khi cấu hình thu nhiều vùng (vd hanoi và hcmc) mà vùng sau lỗi, tin của vùng trước đã nạp không lên canonical trong nhịp đó mà chờ tới lượt nạp ngày; không mất tin. Cấu hình mặc định một vùng không bị.
  Căn cứ: `scripts/thu-duoi-s06.sh:216,222` (cùng kiểu ở `:196` thoát 7, `:300` thoát 1) `exit "$RC"` ngay trong vòng nên không tới dòng transform; tác tử soát tái hiện bằng shim `SHIM_COLLECT_VUNG_LOI=hcmc`, `SHIM_COLLECT_RC=5` → status 5, log không có dòng transform. AC-3 không nói về lối thoát sớm; mã thuộc làn ZV.
  file: `scripts/thu-duoi-s06.sh`
  severity: low
  Đề xuất: new-contract

- **Ca test dir ẩn mới không bắt được khi mất nhánh lọc dir ẩn**
  Người dùng thấy gì: Không ai thấy gì hôm nay; nếu sau này ai xoá dòng lọc dir ẩn ở hai script, bộ test vẫn xanh nên lỗi lọt qua.
  Căn cứ: Hai dir mẫu ở `scripts/nap-ts-order.test.mjs:151-175` đều mang đuôi `.partial` nên đã bị TS_RE loại; xoá dòng `if (b ~ /^\./) next` ở `zalo-import-daily.sh:285` và `apify-facebook-daily.sh:122` rồi chạy hai tệp test ra pass 19, fail 0. Bịt bằng một dir ẩn có mốc hợp lệ không đuôi (cũ và mới đều loại nó).
  file: `scripts/nap-ts-order.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích đầu tệp thu-duoi-s06.sh đã cũ**
  Người dùng thấy gì: Người đọc mã thấy dòng «Transform KHÔNG chạy ở đây» trong khi script nay gọi transform ở cuối; chỉ là tài liệu, không đổi hành vi.
  Căn cứ: `scripts/thu-duoi-s06.sh:5-6` mâu thuẫn với khối gọi `transform-chotot.mjs --phan-moi` trước `exit "$RC"`.
  file: `scripts/thu-duoi-s06.sh`
  severity: low
  Đề xuất: known-limits
