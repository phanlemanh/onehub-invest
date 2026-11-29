# Kế hoạch thi công ZC27 — thu-duoi-s06-wrapper-mot-phien

Hồ sơ: `_acceptance/thu-duoi-s06-wrapper-mot-phien/` (T2). Chỉ chạy sau khi Mạnh duyệt Cổng Phạm vi. Kit 2.37.0 tường minh.

| # | Việc | Tệp | Kiểm từng bước | Phục vụ | independent |
|---|---|---|---|---|---|
| 1 | Bước 6: nối `--mot-lan --thoi-gian 5`; chạy bộ thu nền + đợi có hạn `HAN_THU_GIAY`; quá hạn TERM→KILL đúng pid con, dòng log, thoát 7; trap dọn con | `scripts/thu-duoi-s06.sh` | `bash -n`; `node --test scripts/thu-duoi-s06.test.mjs` (4 ca ZC27 + 27 ca cũ) | AC-1–AC-3 | false |
| 2 | Bước khoá: tuổi khoá ≥ `CU_TREO_PHUT` → dòng log, thoát 8; bảng mã thoát thêm 7, 8 | `scripts/thu-duoi-s06.sh` | như #1 | AC-4 | false |
| 3 | Probe chiều đỏ, hợp đồng cờ, phạm vi, áp; phép đo ZC18/ZC26/HT46 | — | `DOT-BIEN-ZC27 OK`, `HOP-DONG-CO OK`, `PHAM-VI OK`, `AP OK` | AC-6–AC-9 | false |

S4: chấm trên M5 (GS phán), `soat-m5` năm job trước.
