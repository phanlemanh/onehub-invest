# Hồ sơ áp máy thu — AC1 anh-tin-cong-khai

Áp sau khi PR gộp, từ checkout chính `~/dev/onehub-invest` (đứng ở `main`), trên Mac mini. Chữ ký Cổng Bằng chứng của Mạnh phủ việc áp
lên DB máy thu khi hồ sơ này có đủ năm thứ dưới đây. DDL cloud (`docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql`) và lượt
đẩy lên thùng Supabase còn cần lời riêng của Mạnh (Hỏi-1). Phạm vi vòng 1: chỉ máy thu (Hỏi-5), lượt đầu chỉ S03 (Hỏi-1).

> Trạng thái: khung. Mục 2 (số chạy thử) điền sau E8 (lượt mẫu 200 tin S03 trên bản chép, dưới khoá s4). Chưa có số chạy thử thì chữ ký
> không phủ việc áp.

## Lệnh chạy phải ghi đủ cờ

Đường `main()` của lệnh dựng không có ca chạy trọn (lượt soát 11, sổ quyết định). Mặc định của nó không hợp với lượt thật:
`--nguon` mặc định là `S03,S06`, `--dich` mặc định là `thu-muc`, DB mặc định là DB chung. Vì vậy mọi lượt chạy trên máy thu ghi đủ bốn thứ,
không dựa vào mặc định:

| Cờ / biến | Giá trị lượt đầu | Vì sao |
|---|---|---|
| `DATABASE_URL` | `postgres://oneinvest:oneinvest@localhost:5433/oneinvest` | ghi rõ DB đích |
| `--nguon` | `S03` | Hỏi-1: lượt đầu chỉ S03; thiếu cờ thì xét cả S06 |
| `--dich` | `supabase` (kèm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET_ANH` trong môi trường) | đích `thu-muc` trên DB chung ghi dòng `media_public` trỏ tệp không có trên thùng; lượt supabase sau bỏ qua các tin đó |
| `--model` | `haiku` | một trong ba model được phép; lệnh dựng từ chối model khác ngay đầu lượt |

Không chạy lệnh dựng với `--dich thu-muc` trên DB chung. Lượt thử chạy trên bản chép (`--ban-chep`, DB `oneinvest_suite_act_mau`).
Mỗi lần chỉ một lượt dựng (lệnh dựng chưa giữ khoá tư vấn; hai lượt chồng nhau có thể cho `cong_khai` thắng `giay_to` trên cùng nội dung).

## Năm thứ

1. **Sao lưu trước:** `pg_dump` bảng `media` của DB máy thu ra `~/onehub-backups/db/` (lệnh cụ thể điền cùng mục 2).
2. **Số chạy thử:** điền sau E8 — tỉ lệ công khai, số loại theo lý do, cỡ trung bình, số `giay_to`/`lo_nguon` trên mẫu 200 tin S03.
3. **Lệnh áp:**
   - Phụ thuộc trước mọi bước khác: nhánh này thêm `sharp` vào `pipeline/package.json` (và `pipeline/package-lock.json`), còn
     `pipeline/node_modules` của checkout chính chưa có nó. Sau khi kéo `main`, chạy `cd ~/dev/onehub-invest/pipeline && npm ci`, rồi kiểm
     `node -e 'import("sharp").then(()=>console.log("sharp ok"))'` in `sharp ok`. Thiếu bước này thì `pipeline/anh-cong-khai.mjs`,
     `pipeline/scripts/do-anh-cong-khai.mjs` và mọi mã nạp `pipeline/lib/anh-cong-khai.mjs` chết với `Cannot find package 'sharp'`
     (đã gặp ở lượt ghim 08/12 trên M5, lan_id `repin-20261208T133743Z-91877`). Ở `3a88c228` chưa có tác vụ launchd hay
     `scripts/*.sh` nào gọi các lệnh này, nên bộ nạp đêm không vấp; bước này vẫn chạy ngay sau khi gộp để lượt áp và tác vụ sau không vấp.
   - Migration: `psql … < db/migrations/157_media_public.sql`.
   - Nếu Mạnh nâng phạm vi Ngoài-1: `psql … < db/migrations/163_media_anh_kiem_bo_khoa_ngoai.sql` ngay sau 157 (bỏ khoá ngoại sổ kiểm →
     `media`, để `transform-media` xoá được ảnh đã kiểm).
   - Lượt dựng (sau lời Mạnh cho thùng Supabase):
     `DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/anh-cong-khai.mjs --nguon S03 --dich supabase --model haiku`
4. **Lệnh kiểm sau:** `DATABASE_URL=… node pipeline/scripts/do-anh-cong-khai.mjs` — thoát 0, `chuỗi mang host nguồn 0`,
   `object_key đúng khuôn` bằng số dòng; tỉ lệ ô S03 bán so với số chạy thử ở mục 2. Lệch thì dừng, báo, không tự sửa cho khớp.
5. **Cách lùi:** xoá tệp trên thùng theo `object_key` của `media_public` (việc ngoài kho, cần lời Mạnh), rồi
   `psql -1 … < _acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql`.
   Chỉ lùi 163 (giữ 157): `psql -1 … < _acceptance/anh-tin-cong-khai/ap-may-thu/163-lui.sql` — lỗi khi sổ kiểm đã có dòng mồ côi; khi
   ấy lùi trọn bằng 157-lui.sql, không xoá tay dòng kiểm.

`psql …` = `docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -v ON_ERROR_STOP=1`.
