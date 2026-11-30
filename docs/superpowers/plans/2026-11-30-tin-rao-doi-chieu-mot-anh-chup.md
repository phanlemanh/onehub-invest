# HT52 — hai phép đếm của E4b cùng một ảnh chụp: kế hoạch

**Spec:** `docs/superpowers/specs/2026-11-30-tin-rao-doi-chieu-mot-anh-chup-design.md` · hợp đồng `_acceptance/tin-rao-doi-chieu-mot-anh-chup/contract.md`

### Task 1: ảnh chụp + E4b qua doiChieuDem (independent: false)
- Files: `app/tests/tin-rao-doi-chieu.test.tsx`
- `cungAnhChup(c, fn, muc?)`: BEGIN <muc> READ ONLY, SET LOCAL lock_timeout 30s / statement_timeout 60s, pool.query → c, finally trả pool + ROLLBACK.
- `doiChieuDem(c, tt, kind, {cauDem, giua, muc})`: đếm + getPublicOffers trong ảnh chụp, assert bằng tuyệt đối, đỏ ANH CHUP QUA LAU từ 60000 ms.
- Ca E4b gọi `doiChieuDem`, in «ảnh chụp <ms> ms». Khối đo thời gian không đổi (E4B-AC-7).
- Verify: `CI=1 node --import tsx --test --test-name-pattern='TRMA-AC-4|E4B-AC-7' tests/tin-rao-doi-chieu.test.tsx` (từ app/). Phục vụ E4, E5.

### Task 2: ca TRMA trên cụm dùng một lần (independent: false)
- Files: `app/tests/tin-rao-doi-chieu.test.tsx`, `_acceptance/config.yaml` (khoá `executors.test.tir_mot_anh`).
- TRMA-AC-1 ghi chen (đối chứng cách cũ lệch {1,1}, chiều đỏ READ COMMITTED), TRMA-AC-2 lệch thật total và withPhone, TRMA-AC-3 giao dịch, TRMA-AC-5 rào DB thử.
- Verify: `bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu.test.tsx'` → 5 pass. Phá thử: BEGIN READ COMMITTED thì TRMA-AC-1 đỏ «total lệch đếm độc lập» (đã chạy). Phục vụ E1, E2, E3, E6.
