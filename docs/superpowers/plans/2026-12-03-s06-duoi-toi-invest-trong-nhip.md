# PL38 lượt nhỏ S06 — kế hoạch thi công

**Goal:** `node pipeline/transform-chotot.mjs --phan-moi` ghi tin S06 chưa có bản ghi, kết quả bằng lượt đầy đủ.
**Spec:** `docs/superpowers/specs/2026-12-03-s06-duoi-toi-invest-trong-nhip-design.md` · hợp đồng `_acceptance/s06-duoi-toi-invest-trong-nhip/contract.md`

## Global Constraints
- Không cờ → câu SQL, thứ tự, kết quả trả về y như main (AC-9). Không migration, không plist, không sửa `scripts/thu-duoi-s06.sh`.
- Chọn tin: giá > 0, m² > 0, `ad_type` s/u, chưa có `sale_offer_records` S06 cùng `originating_system_key`; cũ trước; tối đa 2.000.
- Một giao dịch; `lock_timeout` 10 s; `statement_timeout` 60 s; trần tên nguồn 50 giữ nguyên. Khoá nằm ở `main()`.
- Test đụng DB không chạy trên Mac mini; chạy trên cụm dùng một lần ở M5.

## Review Focus
- Tin mất giữa lúc chọn và lúc ghi → bỏ qua, không lỗi. · Tài khoản rỗng `''`. · `list_time` trống → xếp theo `captured_at`.
- Hai lượt nhỏ chạy cùng lúc → một lượt nhường. · Lượt đầy đủ chết giữa chừng → khoá tự nhả.

## Task 1 — Ba hàm nhận tập tin (independent: không)
Files: `pipeline/lib/sdt-trong-chuoi.mjs`, `pipeline/gan-sdt-s06.mjs`, `pipeline/transform-chotot.mjs`. Evals: E9.
- `rutDuongCoSo(client, { subjects = null } = {})`: có `subjects` thì thêm `AND subject_key = ANY($2)`.
- `ganSdtS06(client, { sql, listIds = null })`: có `listIds` thì dùng `sqlGanPhamVi(SQL_GAN)` — thay đúng `FROM stg_chotot_ads s) x`
  bằng bản có `WHERE s.list_id = ANY($2::bigint[]) OR nullif(btrim(s.payload ->> 'account_id'), '') IN (…)`; không thấy mốc thì ném.
- `docPhatBieuTenNguonS06(client, entries, { subjects = null })` và `runTransformChotot(client, { listIds = null } = {})`.

## Task 2 — Chọn tin, khoá, giao dịch, cờ
Files: `pipeline/transform-chotot.mjs`. Evals: E1, E4, E5, E6, E7.
- `KHOA_S06 = 33806`; `chonTinMoi(client, { tran = 2000 })` → `bigint[]`; `chayLuotNho(client)` → `{ ket: "nhuong"|"trong"|"xong", tin }`.
- Lượt nhỏ: `pg_try_advisory_lock`; không được → in «nhường lượt đầy đủ», thoát 0. Lượt đầy đủ: `pg_advisory_lock`.

## Task 3 — Bài kiểm
Files: `pipeline/tests/transform-chotot-{phan-moi,khoa,day-du}.itest.mjs`. Evals E1–E7, E9. Chiều đỏ chạy trên bản sao đột biến cạnh tệp.

## Task 4 — Dữ liệu thật và lệnh đo
Files: `pipeline/scripts/pl38-that.sh`, `so-luot-nho-s06.mjs`, `do-s06-cho-thanh-tin.mjs`, `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs`.
Evals E8, E10, E11. Tệp test mới vào `pipeline/test-nua.json`, `scripts/suite-neu-doi.mjs` nếu bộ canh đòi.

## Task 5 — `ap.md` (năm mục) và ROADMAP §2
Cờ ghi lời áp: kéo main, rồi LL giao một dòng gọi; cách lùi: bỏ dòng gọi.
