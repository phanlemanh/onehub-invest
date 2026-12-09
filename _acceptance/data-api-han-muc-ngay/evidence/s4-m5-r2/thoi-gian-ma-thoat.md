# PB15 vòng 2 — giờ, mã thoát từng lệnh (M5, phiên M5.MSA)

Giờ lấy từ tệp `ket` và dòng `# sha … bắt đầu …` của từng log, không đặt tay. sha d998784e86a5648aab597e870897d5550132506c, worktree
tách riêng, cây sạch, tuần tự. Ngưỡng hạng 2 (tải 1 phút < 9 và 5 phút < 12, đĩa trống ≥ 30 GB). Tải ghi 1 phút/5 phút.

| Lệnh | Bắt đầu (UTC) | Thoát | Giây | Tải lúc bắt đầu | Số ca (đạt · đỏ · bỏ qua) |
|---|---|---|---|---|---|
| pb15 (E1–E5) | 2026-12-04T18:33:38Z | 0 | 10 | 6.74/8.20 | 8 · 0 · 0 |
| data_api (E6b) | 2026-12-04T18:33:48Z | 0 | 1 | 6.62/8.12 | typecheck |
| pb15_pha (E6c) | 2026-12-04T18:33:49Z | 0 | 76 | 6.62/8.12 | 8 ô đạt |
| pb15_all (E6) | 2026-12-04T18:35:05Z | 0 | 829 | 7.67/8.06 | 72 · 0 · 0 |
| suite agent | 2026-12-04T18:51:56Z | 0 | 286 | 6.99/10.97 | 431 · 0 · 1 |
| suite app | 2026-12-04T18:56:42Z | 0 | 22 | 4.99/7.78 | 0 lỗi |
| suite app_ui | 2026-12-04T18:57:04Z | 0 | 586 | 5.45/7.70 | 1338 · 0 · 12 |
| suite pipeline_a | 2026-12-04T19:07:51Z | 0 | 348 | 8.75/11.15 | 445 · 0 · 17 |
| suite pipeline_b | 2026-12-04T19:13:39Z | 0 | 149 | 6.88/8.70 | 909 · 0 · 2 |
| suite pipeline_that | 2026-12-04T19:16:08Z | 0 | 3683 | 8.21/8.73 | 37 · 0 · 0 |
| suite ui_lint_rules | 2026-12-04T20:19:32Z | 0 | 1 | 6.37/10.73 | 165 · 0 · 0 |
| suite portal_static | 2026-12-04T20:19:33Z | 0 | 0 | 6.37/10.73 | ĐẠT |

Suite app_ui chạy trước luật tạm của GS lúc 19:17Z (chỉ CG7 mở app_ui tới khi HG1 xong), nên không vướng luật đó.
Sau lượt không còn DB thử `oneinvest_suite_pb15%` nào (truy vấn cuối của kịch bản trả rỗng). Đĩa colima sau lượt: trống 223 GB.

## Lượt không tính

Không có.
