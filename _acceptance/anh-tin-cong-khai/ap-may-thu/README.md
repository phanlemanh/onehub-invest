# Hồ sơ áp máy thu — AC1 anh-tin-cong-khai

Áp sau khi PR gộp, từ checkout chính `~/dev/onehub-invest` (đứng ở `main`), trên Mac mini. Chữ ký Cổng Bằng chứng của Mạnh phủ việc áp
lên DB máy thu khi hồ sơ này có đủ năm thứ dưới đây. DDL cloud (`docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql`) và lượt
đẩy lên thùng Supabase còn cần lời riêng của Mạnh (Hỏi-1). Phạm vi vòng 1: chỉ máy thu (Hỏi-5), lượt đầu chỉ S03 (Hỏi-1).

> Trạng thái: đủ năm thứ cho bước áp migration lên DB máy thu (mục 1–5 dưới). Lượt dựng `--dich supabase` và DDL cloud vẫn chờ lời
> riêng của Mạnh; chữ ký Cổng Bằng chứng không phủ hai việc đó.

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

1. **Sao lưu trước:** ngay trước bước 3, sao lưu ba bảng mà 157 chạm: `ref_lookup` và `ref_field_lookup` (157 thêm dòng), `media` (hai
   bảng mới khoá ngoại tới nó):

   ```bash
   mkdir -p ~/onehub-backups/db && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -Fc \
     -t ref_lookup -t ref_field_lookup -t media > ~/onehub-backups/db/truoc-ac1-157-$(date -u +%Y%m%dT%H%M%SZ).dump
   ```

   Kèm số đếm trước để so khi lùi: `SELECT count(*) FROM ref_lookup WHERE lookup_name = 'media_check_result';` (mong 0) và
   `SELECT to_regclass('media_public'), to_regclass('media_anh_kiem');` (mong hai ô rỗng).
2. **Số chạy thử** (E8, mẫu 200 tin S03, hạt `20261202`, `--ban-chep --dich thu-muc`, DB lượt `oneinvest_suite_act_mau`; nguồn số:
   khối `- eval: E8` của `evidence-report.md`, run_id `macmini-anh-tin-cong-khai-E8-r3`, Mac mini dưới khoá s4 ở `aee5d1b4`, 05/12):

   | Số | Giá trị |
   |---|---|
   | Tỉ lệ công khai | 42/200 = 21.0% (S03 thuê ngắn hạn 26/117 = 22.2%, S03 bán 16/83 = 19.3%) |
   | Loại theo lý do | `loi_model` 158 · `giay_to` 0 · `lo_nguon` 0 · `qua_nho` 0 · `loi_doc` 0 · `khong_tep` 0 · `ngoai_goc` 0 · `tin_nghi` 0 · `het_ba_luot` 0 |
   | Gọi model | 200 lần, 0 lỗi gọi; 158 lời trả sai khuôn (Ngoài-4 ở Cổng Bằng chứng: mở hợp đồng mới) |
   | Cỡ trung bình ảnh thu nhỏ | 15.1 KB |
   | `media_public` | 42 dòng, `object_key` đúng khuôn 42, chuỗi mang host nguồn 0 |
   | DB chung | không đổi |

   Lượt ghim lại ở `2c7ae966` (M5, run_id `repin-20261208T213912Z-89981`, 08/12) chạy lại E8 xanh sau 75.5s; làn không giữ đầu ra của
   lệnh xanh nên số trên là số của lượt 05/12. Lượt dựng thật trên máy thu so tỉ lệ từng ô S03 với bảng này (mục 4); lệch thì dừng,
   báo, không tự sửa cho khớp.
3. **Lệnh áp:**
   - Phụ thuộc trước mọi bước khác: nhánh này thêm `sharp` vào `pipeline/package.json` (và `pipeline/package-lock.json`), còn
     `pipeline/node_modules` của checkout chính chưa có nó. Sau khi kéo `main`, chạy `cd ~/dev/onehub-invest/pipeline && npm ci`, rồi kiểm
     `node -e 'import("sharp").then(()=>console.log("sharp ok"))'` in `sharp ok`. Thiếu bước này thì `pipeline/anh-cong-khai.mjs`,
     `pipeline/scripts/do-anh-cong-khai.mjs` và mọi mã nạp `pipeline/lib/anh-cong-khai.mjs` chết với `Cannot find package 'sharp'`
     (đã gặp ở lượt ghim 08/12 trên M5, lan_id `repin-20261208T133743Z-91877`). Ở `3a88c228` chưa có tác vụ launchd hay
     `scripts/*.sh` nào gọi các lệnh này, nên bộ nạp đêm không vấp; bước này vẫn chạy ngay sau khi gộp để lượt áp và tác vụ sau không vấp.
   - Migration: `psql … < db/migrations/157_media_public.sql`.
   - Ngay sau 157: `psql … < db/migrations/163_media_anh_kiem_bo_khoa_ngoai.sql` (bỏ khoá ngoại sổ kiểm → `media`, để `transform-media`
     xoá được ảnh đã kiểm). 163 thuộc phạm vi đã ký: Ngoài-1 ở Cổng Phạm vi, Mạnh nâng phạm vi 05/12 (sổ `d-20261205T010747Z-76`).
   - Không thuộc lượt áp này: Ngoài-1 ở Cổng Bằng chứng (bước che tên nguồn của sync-cloud sửa `object_key`, sổ `d-20261208T031847Z-81`)
     là hợp đồng mới.
   - Lượt dựng (sau lời Mạnh cho thùng Supabase):
     `DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/anh-cong-khai.mjs --nguon S03 --dich supabase --model haiku`
4. **Lệnh kiểm sau:** `DATABASE_URL=… node pipeline/scripts/do-anh-cong-khai.mjs` — thoát 0, `chuỗi mang host nguồn 0`,
   `object_key đúng khuôn` bằng số dòng; tỉ lệ ô S03 bán so với số chạy thử ở mục 2. Lệch thì dừng, báo, không tự sửa cho khớp.
5. **Cách lùi:** xoá tệp trên thùng theo `object_key` của `media_public` (việc ngoài kho, cần lời Mạnh), rồi
   `psql -1 … < _acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql`.
   Chỉ lùi 163 (giữ 157): `psql -1 … < _acceptance/anh-tin-cong-khai/ap-may-thu/163-lui.sql` — lỗi khi sổ kiểm đã có dòng mồ côi; khi
   ấy lùi trọn bằng 157-lui.sql, không xoá tay dòng kiểm.

`psql …` = `docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -v ON_ERROR_STOP=1`.
