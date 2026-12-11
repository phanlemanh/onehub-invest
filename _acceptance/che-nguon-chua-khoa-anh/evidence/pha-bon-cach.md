# Itest và bốn cách phá ba ca ACT-AC-1 trước vòng 3 — M5, 2026-12-11

Nguồn: M5.chấm-1 (GS giao). Sha đã chạy: `cd5aeb827fb917837554c727b881f98b92bd849c`.
- Itest chạy trong cây chấm `cham1-ac2`.
- Bốn cách phá chạy trong cây tạm `cham1-ac2-pha`, cùng sha, ở trạng thái detached.
- Mỗi cách phá đúng một chỗ trong một tệp. Trước mỗi cách, ba tệp được trả về sạch bằng `git checkout --`.
- DB lượt dựng từ bản chép DB máy thu.

## 1. Itest chạy riêng

```
bash db/db-thu.sh oneinvest_suite_act --chay node --test --test-concurrency=1 pipeline/scripts/anh-cong-khai.itest.mjs
```

- Giờ chạy: 07:58:39Z → 07:58:53Z, theo nhật ký `cong.txt`. rc=0.
- Kết quả: tests 22, pass 22, fail 0, skipped 0.

## 2. Bốn cách phá

Lệnh chạy sau mỗi cách phá:

```
bash db/db-thu.sh oneinvest_suite_ac2pha --chay node --test --test-concurrency=1 --test-name-pattern='^ACT-AC-1 (163|tệp lùi|áp hai lần)' pipeline/scripts/anh-cong-khai.itest.mjs
```

Giờ xong lấy theo mtime của tệp log từng cách; mỗi cách chạy 7–8 s.

| Cách | Lệnh phá | rc | Xong | «163» | «tệp lùi» | «áp hai lần» | Dòng khẳng định |
|---|---|---|---|---|---|---|---|
| gốc | (không phá) | 0 | 07:59:01Z | ✔ | ✔ | ✔ | — |
| phaA: tệp lùi bỏ xoá ref | `sed -i '' "/^DELETE FROM ref_lookup WHERE lookup_name = 'media_check_result';/d" _acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql` | 1 | 07:59:09Z | ✖ | ✖ | ✖ | «ACT-AC-1: trước khi áp 157, DB còn đối tượng của 157 (bước lùi đầu ca để sót)» |
| phaB: tệp lùi bỏ DROP media_public | `sed -i '' '/^DROP TABLE IF EXISTS media_public;/d' _acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql` | 1 | 07:59:16Z | ✖ | ✖ | ✖ | «ACT-AC-1: trước khi áp 157, DB còn đối tượng của 157 (bước lùi đầu ca để sót)» |
| phaC: 163 bỏ drop khoá | `sed -i '' '/^ALTER TABLE IF EXISTS media_anh_kiem DROP CONSTRAINT/d' db/migrations/163_media_anh_kiem_bo_khoa_ngoai.sql` | 1 | 07:59:24Z | ✖ | ✔ | ✔ | «ACT-AC-1: 163 không bỏ khoá ngoại media_anh_kiem_media_fk (hay bỏ nhầm khoá khác)» |
| phaD: 157 bỏ chèn ref | `perl -0pi -e 's/INSERT INTO ref_lookup \(lookup_name[^;]*;//s' db/migrations/157_media_public.sql` | 1 | 07:59:32Z | ✔ | ✖ | ✔ | «ACT-AC-1: áp 157 không thêm sáu dòng ref_lookup, một dòng ref_field_lookup — …» |

Lỗ của vòng 2 (phaB xanh ở «tệp lùi», xem `do-chieu-do-act-ac1-r2.md`) đã kín ở sha này.

## 3. DB nguồn

`oneinvest_may_thu` được đọc chỉ-đọc (`default_transaction_read_only=on`) trước và sau. Hai dấu bằng nhau: `93203c719e0ec9f88b753a17abf422d6 ref=6 fk=1`.

## Nhật ký trên M5

- `~/onehub-nhat-ky/ac2-truoc-r3/cong.txt`, `itest.log`
- `~/onehub-nhat-ky/ac2-truoc-r3/pha/tong.txt`
- `~/onehub-nhat-ky/ac2-truoc-r3/pha/{goc,phaA_lui_bo_xoa_ref,phaB_lui_bo_drop_media_public,phaC_163_bo_drop_khoa,phaD_157_bo_ref}.log` và `.diffstat`
