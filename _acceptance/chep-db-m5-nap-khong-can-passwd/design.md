# HT58 chep-db-m5-nap-khong-can-passwd — thiết kế S1

Hàng nền CI (miễn con số trên màn). Giao bởi GS 05/12 sau khi đọc log lượt soát M5 `58379d0d6-20261205T041802`.

## 1. Hiện trạng

- `scripts/chep-db-sang-m5.mjs:29` `export const NHA = os.userInfo().homedir;` và dòng 30 `CAU_HINH` chạy NGAY lúc nạp mô-đun.
- Container của `scripts/ci-test-local.mjs` chạy `--user uid:gid` (HT53 #619); uid đó không có dòng passwd → `os.userInfo()` ném
  `uv_os_get_passwd ENOENT` → mọi tệp nạp mô-đun (`chep-db-sang-m5.test.mjs`, `-kiem.mjs`, `.itest.mjs`) sập lúc nạp.
- CI GitHub và Mac mini có passwd → xanh. Lỗi có từ #635 (HT32); mọi lượt ci-test-local (M5, Mac mini) đỏ ô `scripts`.
- Đo 05/12 trên Mac mini, cùng sha: `node --test scripts/chep-db-sang-m5.test.mjs` 11/11 qua (có passwd).
- Chỉ một chỗ trong `scripts/`, `pipeline/` gọi `os.userInfo()` lúc nạp: chính dòng 29. `NHA`, `CAU_HINH` không được tệp nào khác nạp.

## 2. Cách làm

1. Bỏ hai hằng `NHA`, `CAU_HINH`. Thêm `nhaTheoPasswd({ userInfo = os.userInfo } = {})`: trả `homedir` theo passwd; ném lỗi có tên
   «không đọc được thư mục nhà theo passwd (…) — không rơi về $HOME» khi `userInfo` ném. Giữ ý dòng chú thích 28: KHÔNG dùng
   `os.homedir()` / `$HOME` ở đường chạy thật.
2. `cauHinhMacDinh()` = `<nhaTheoPasswd()>/.config/onehub/hai-may.env`, gọi lúc dùng.
3. `docCauHinh(tep, { nha } = {})`: `tep` vắng → `cauHinhMacDinh()`; `nha` chỉ tính (lười) khi một giá trị cần mở `~`/`$HOME`.
   Tệp không có → `{}` mà không đụng passwd.
4. Đường chạy thật (`main()` và `-kiem.mjs` gọi `docCauHinh()` không đối số) thiếu passwd → lỗi có tên, thoát khác 0 — không
   lặng lẽ đọc cấu hình ở `$HOME`.
5. Test mới `scripts/chep-db-sang-m5-nap.test.mjs` (thuần, không DB): giả lập thiếu passwd bằng cách thay `os.userInfo`.

## 3. Ranh giới

Chỉ sửa `scripts/chep-db-sang-m5.mjs`, thêm `scripts/chep-db-sang-m5-nap.test.mjs`, khoá `ht58_*` trong `_acceptance/config.yaml`.
Không đụng `scripts/day-ban-chep-*`, `nhan-ban-chep.sh`, `chep-db-sang-m5-kiem.mjs`, khoá, `authorized_keys`. Không migration.

## 4. UX

Không có màn; bỏ đặc tả UX.
