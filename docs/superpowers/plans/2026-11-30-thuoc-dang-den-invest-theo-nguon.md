# Kế hoạch TT1 — thước «đăng tới Invest» theo nguồn

Hồ sơ `_acceptance/thuoc-dang-den-invest-theo-nguon/` (T2, Cổng Phạm vi Mạnh duyệt 30/11 02:08Z). Thiết kế:
`docs/superpowers/specs/2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md`.

## Việc

| # | Việc | Tệp | Eval | Cần s4 |
|---|---|---|---|---|
| 1 | Câu SELECT có tham số: ba mốc, phân vị, `chờ sync`, `thiếu mốc`, `chưa hiện` | `pipeline/sql/460_thuoc-do-tre.sql` | E1, E3, E5 | — |
| 2 | Lệnh: đọc cờ, nhật ký sync, hằng số VISIBLE từ mã app; giao dịch READ ONLY + `statement_timeout`; bảng hoặc JSON; mã thoát | `scripts/thuoc-dang-den-invest.mjs` | mọi eval | — |
| 3 | Đoạn cắt log thật đã ghim (64 lượt, 30 SYNC FAIL, 2 dòng đời cũ, dòng rác) | `scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt` | E1, E2 | — |
| 4 | Test thuần: bộ đọc log, ma trận phán 24 ca, bốn ca thoát 2 (+ cờ) | `scripts/thuoc-dang-den-invest.test.mjs` | E2, E4, E8 | không |
| 5 | Test DB trên `oneinvest_suite_tt1` (cụm dùng một lần, migration): đáp án tính tay, so tập với VISIBLE của app, chờ sync/thiếu mốc, JSON, chỉ đọc + không lộ | `scripts/thuoc-dang-den-invest.db.test.mjs` | E1, E3, E5, E6, E7 | có |
| 6 | Eval số thật trên DB máy thu: ≥ 5 ngày trọn có số, < 120 s; 26/11 so số nền ± 10% | `scripts/thuoc-dang-den-invest-that.mjs` | E9 | có |

## Thứ tự

1–4 không chạm DB, làm song song với lượt s4 của dãy (xong 30/11). 5–6 chờ lượt s4. Tệp DB test không được chạy trong
suite `scripts` (DB của lượt đó là bản chép, không phải cụm từ migration): tệp tự bỏ qua khi thiếu biến môi trường của
`db-thu.sh --chay-trong`.

## Số chạy thử (DB máy thu, chỉ đọc, 30/11 ~11:00 VN)

Lệnh mặc định chạy 15,5 s. Ngày 26/11: S03 n 111, p50 796′; S06 n 3.452, p50 514′. Khớp đúng số nền ở design §3. Cả hai
nguồn đỏ mọi ngày trọn, lệnh thoát 1.
