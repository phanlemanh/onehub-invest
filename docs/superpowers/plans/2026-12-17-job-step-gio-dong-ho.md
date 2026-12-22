# Kế hoạch thi công — ZC29 giờ đồng hồ trong JOB STEP (job-step-gio-dong-ho)

Hồ sơ: `_acceptance/job-step-gio-dong-ho/` · thiết kế: `docs/superpowers/specs/2026-12-17-job-step-gio-dong-ho-design.md`.

Mã đã có trên nhánh trước Cổng Phạm vi. ZV viết bộ ghi ở `a7cdacbb`; LL sửa tích hợp và dựng hồ sơ ở `0be2f586c`. Kế hoạch này ghi lại các bước đã làm, đối chiếu với từng tiêu chí, để lượt chấm S4 có căn cứ. Không còn bước viết mã nào.

| Bước | Tệp | Tiêu chí | Trạng thái |
|---|---|---|---|
| 1. Bộ ghi duy nhất in thêm `luc <ISO UTC>` cuối dòng JOB STEP | `scripts/lib/job-step.sh` | AC-1, AC-6 | xong (ZV) |
| 2. Hai bộ test dòng ghim nhận đuôi `luc` tuỳ chọn | `scripts/job-step-thoi-luong.test.mjs`, `scripts/zalo-import-chia-tran-zcode.test.mjs` | AC-2, AC-5 | xong (ZV) |
| 3. Bộ đo lượt đêm nhận dòng có `luc` | `_acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.sh` dòng 19–20 | AC-3 | xong (LL, sửa tích hợp) |
| 4. Bộ test mới: bộ ghi thật, log lẫn dòng cũ và mới, lưới quét neo cuối dòng, phạm vi diff | `scripts/job-step-gio-doc.test.mjs` | AC-1, AC-3, AC-4, AC-6 | xong (LL) |
| 5. Kê bộ test mới vào sổ PL34-AC-4 (17 → 18) | `scripts/zalo-import-job.test.mjs` | AC-5 | xong (LL) |
| 6. Khoá lệnh `jsg_doc`, `do_luot_dem` | `_acceptance/config.yaml` | mọi eval | xong (LL) |

Mọi eval đều là `test` thuần, không chạm DB; lệnh dài nhất là `ht13_chia_tran` (khoảng 3 phút trên Mac mini), nên không eval nào cần `long_running`.

Sau Cổng Bằng chứng: ô E5 của `job-step-ghi-thoi-luong` nhận `status: not-run` và `superseded_by: job-step-gio-dong-ho#AC-1`; ghim lại `job-step-ghi-thoi-luong` và `s03-tran-thoi-gian-luot-nap`.
