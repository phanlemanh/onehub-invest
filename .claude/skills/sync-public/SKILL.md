---
name: sync-public
description: Đẩy data-api và app (đã sanitise) từ monorepo private ra 2 repo public vnre-data-api và onehub-invest-app.
disable-model-invocation: true
---

# /sync-public — chỉ chạy khi user gọi

Thao tác này **công bố ra repo public**. Script luôn đẩy **main vừa fetch từ origin** (PB39): cây data-api, phiên
bản API, app và overlay đều đọc từ sha main ấy, không từ nhánh đang đứng hay tệp chưa commit. Đứng nhánh khác thì
script in cảnh báo kèm sha main rồi vẫn chỉ đẩy main; fetch lỗi thì dừng, không đẩy gì. Trước khi chạy:

1. `git fetch origin main` rồi ghi lại `git rev-parse origin/main` — đó là sha sẽ đẩy (script in lại ở dòng
   `nguồn: origin/main @ <sha>`; hai số phải khớp).
2. Quét rò rỉ trong phần sắp public, trên đúng main sẽ đẩy:
   ```bash
   git grep -n -I -E "0[35789][0-9]{8}|SUPABASE_SERVICE|sk-[A-Za-z0-9]{20}|password\s*=" origin/main -- data-api app
   ```
   Có kết quả đáng ngờ → dừng, báo user.
3. Kiểm overlay còn khớp: file nào trong `app/` của main chứa query thật/quản trị Zalo phải có stub
   tương ứng ở `tools/public-overlay/app/` của main.
4. Tóm cho user: sha main sẽ đẩy, file overlay sẽ thay. Chờ user xác nhận.
5. `bash tools/sync-public.sh` (permission `ask` sẽ hỏi lần nữa). Báo link 2 repo
   (`phanlemanh/vnre-data-api`, `phanlemanh/onehub-invest-app`) và SHA đã đẩy.

Chạy thử không đẩy: `bash tools/sync-public.sh --chay-kho` (fetch origin main, dựng commit ảnh chụp data-api lên
ref cục bộ `refs/sync-public/chay-kho`, không chạm kho công khai).

`--lan-dau` là đẩy ép, ghi đè lịch sử kho công khai: chỉ chạy khi có lời riêng của Mạnh cho đúng lượt ấy, kèm
`DONG_Y_DAY_EP=1`.

Test của đường đẩy (kho git giả, không mạng): `node --test scripts/sync-public-nguon-main.test.mjs`.
