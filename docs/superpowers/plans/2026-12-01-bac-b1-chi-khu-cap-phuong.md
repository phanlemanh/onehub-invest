# Kế hoạch thi công — DA14b bac-b1-chi-khu-cap-phuong

Thiết kế: `docs/superpowers/specs/2026-12-01-bac-b1-chi-khu-cap-phuong-design.md`. Hợp đồng đã duyệt 01/12 (Hỏi-1 lối A: giữ thang
`thang-0811`). Mọi thước DB chạy trên cụm dùng một lần (`db/db-thu.sh … --chay-trong`); thước máy thu (E6) chạy ở S4 dưới khoá s4.

## Task 1 — Migration 146 và tệp lùi (independent: false)

- Files: `db/migrations/146_bac_b1_chi_khu_cap_phuong.sql`, `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/146-lui.sql`.
- Làm: `CREATE OR REPLACE FUNCTION offer_core_complete(...)` cùng chữ ký, `STABLE`, vế phường `EXISTS (SELECT 1 FROM areas WHERE id =
  p_area_id AND region_type = 'submarket')`; `ALTER FUNCTION offer_data_level(text, text, numeric, numeric, text, boolean) STABLE`.
  Tệp lùi: thân 056 nguyên văn + `ALTER … IMMUTABLE`. Đầu tệp: mục đích, nguồn, «KHÔNG sync cloud», idempotent.
- Verify: `bash db/check-idempotent.sh db/migrations/146_bac_b1_chi_khu_cap_phuong.sql` (hoặc áp hai lần trên cụm dùng một lần).
- Phục vụ: E1, E2, E5.

## Task 2 — CORE_SQL của DO1 (independent: false, sau Task 1)

- Files: `pipeline/do-hang-ngay.mjs`.
- Làm: cờ `area_id` trong `CORE_SQL` thành `EXISTS (SELECT 1 FROM areas w WHERE w.id = o.area_id AND w.region_type = 'submarket')`;
  thêm đột biến `core-luat-cu` cho thước E4. Ghi chú đầu tệp 610 một dòng về luật phường thật (không đổi câu).
- Verify: `node --check pipeline/do-hang-ngay.mjs`; `node --test pipeline/scripts/do-hang-ngay.test.mjs`.
- Phục vụ: E4.

## Task 3 — Thước DB (independent: false, sau Task 1–2)

- Files: `pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs`, `_acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh`.
- Làm: các ca `DA14B-AC-1` (ma trận sáu vế phường + đối chứng thân 056), `DA14B-AC-2` (bốn tin qua ba hàm + diff không đổi
  056/087/105/129 + đột biến nạp lại 056), `DA14B-AC-3` (610), `DA14B-AC-4` (donViHienTai + đột biến), `DA14B-AC-5` (áp hai lần,
  pg_depend/pg_index/pg_attribute/pg_matviews/pg_views = 0, provolatile, tệp lùi), `DA14B-AC-8` (năm tệp, sao-luu.sh, kiem-sau.sql).
- Verify: `bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-<n>` từng mã.
- Phục vụ: E1–E5, E9.

## Task 4 — Hồ sơ áp và probe máy thu (independent: false, sau Task 1)

- Files: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/{README.md,sao-luu.sh,kiem-sau.sql,so-chay-thu.md}`,
  `_acceptance/bac-b1-chi-khu-cap-phuong/probes/{may-thu.mjs,ba-ben.sh,ba-ben.mjs}`.
- Làm: README năm bước theo khuôn DV7, nêu trước 56 dòng DO1 ngày áp (lối A). `may-thu.mjs --chay-thu`: một giao dịch ROLLBACK trên
  DB máy thu, `lock_timeout` 5s, `statement_timeout` 10 phút, bảng region_type × đủ bốn vế, ba lần đo xen kẽ 056/146 của 610,
  `data_level_units()`, câu đơn vị DO1, áp tệp lùi, băm định nghĩa trước/sau; ghi `so-chay-thu.md`. `ba-ben`: trên bản chép
  (`db-thu.sh --chay`) đã áp 146, so `offer_core_complete` · đoạn COMPLETE của 600 · `levelOf` trên phiếu tin.
- Verify: `node --check` các tệp; `bash -n` các tệp `.sh`. Chạy thật ở S4 dưới khoá s4.
- Phục vụ: E6, E7, E8, E9.

## Task 5 — Sổ và bản đồ (independent: false, cuối)

- Files: `_acceptance/bac-b1-chi-khu-cap-phuong/decisions.jsonl`, `PRODUCT-MAP.md`, `LO-TRINH.html`, `pipeline/CLAUDE.md` (một dòng
  bảng migration nếu có).
- Làm: dòng sổ S2/S3 khi đổi hướng; vẽ lại bản đồ; contract `implemented`.
- Phục vụ: —

## Thứ tự

Task 1 → Task 2 → Task 3 → Task 4 → Task 5 (tuần tự: cùng một migration và cùng tệp `do-hang-ngay.mjs`).

## Tóm tắt cho người duyệt

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Tin chỉ biết tỉnh không còn được tính đủ trường lõi ở mọi chỗ tính bậc | `db/migrations/146_*` | AC-1 (luật phường mới), AC-2 (mọi chỗ tính bậc) |
| Có cách trả nguyên luật cũ nếu áp xong thấy sai | `ap-may-thu/146-lui.sql` | AC-5 (áp và lùi) |
| Số đo hằng ngày dùng cùng luật phường khi ghi trường lõi | `pipeline/do-hang-ngay.mjs` | AC-4 (số đo hằng ngày) |
| Ảnh chụp bậc hằng ngày không còn đơn vị chỉ biết tỉnh ở bậc Tin, Định vị | `pipeline/sql/610_data_level.sql` (chỉ ghi chú) | AC-3 (ảnh chụp bậc) |
| Có số chạy thử trên dữ liệu thật trước khi áp, kèm thời gian và cách lùi đã thử | `probes/may-thu.mjs`, `ap-may-thu/so-chay-thu.md` | AC-6 (chạy thử máy thu) |
| Thang bậc, Dòng chảy dữ liệu và phiếu tin cùng một luật trên từng tin | `probes/ba-ben.*` | AC-7 (ba chỗ một luật) |
| Người áp có hồ sơ đủ năm bước, biết trước ngày áp số đo ghi 56 đơn vị tụt | `ap-may-thu/README.md` | AC-8 (hồ sơ áp) |
