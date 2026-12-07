# VH1b vòng 3 — giờ, mã thoát từng lệnh (M5, phiên M5.MSA)

Giờ lấy từ tệp `ket` và dòng `# sha … bắt đầu …` của từng log, không đặt tay. M5, worktree tách riêng, cây sạch, sha 482fb85c031408eca7b4484751d9248aad1b2520.
Chạy TUẦN TỰ; mỗi lệnh chờ ngưỡng hạng 1 của GS (tải 1 phút < 12 và tải 5 phút < 14, đĩa máy ảo ≥ 30 GB). Tải ghi dạng 1 phút/5 phút.

| Lệnh | Eval | Bắt đầu (UTC) | Thoát | Giây | Tải lúc bắt đầu | Số ca (đạt · đỏ · bỏ qua) |
|---|---|---|---|---|---|---|
| vh1b_ve | E1 | 2026-12-04T17:34:57Z | 0 | 0 | 4.95/12.29 | 3 · 0 · 0 |
| vh1b_cai_go | E2 | 2026-12-04T17:34:57Z | 0 | 1 | 4.95/12.29 | 19 · 0 · 0 |
| vh1b_boc | E3 | 2026-12-04T17:34:58Z | 0 | 0 | 4.95/12.29 | 5 · 0 · 0 |
| vh1b_xu_ly | E4 | 2026-12-04T17:34:59Z | 0 | 1 | 4.95/12.29 | 40 · 0 · 0 |
| vh1b_workflow | E5 | 2026-12-04T17:35:00Z | 0 | 0 | 4.95/12.29 | 6 · 0 · 0 |
| vh1b_dien_tap | E6 | 2026-12-04T17:35:00Z | 0 | 3 | 4.95/12.29 | 2 · 0 · 0; in `StartInterval=300 phut=34` |
| probe cay-loi.mjs (bảng vế) | — | 2026-12-04T17:35:03Z | 0 | 120 | 5.04/12.18 | «cay-loi: 129 vế, 0 hỏng» |
| entrypoint-symlink (lỗi vòng 1) | — | 2026-12-04T17:37:03Z | 0 | 3 | 6.97/10.41 | 4 · 0 · 0 |
| suite agent | — | 2026-12-04T17:37:06Z | 0 | 281 | 6.97/10.41 | 431 · 0 · 1 |
| suite app | — | 2026-12-04T17:41:47Z | 0 | 18 | 11.40/9.56 | tsc + lint, 0 lỗi |
| suite app_ui (lượt lại, tính) | — | 2026-12-04T18:18:12Z | 0 | 575 | 8.69/8.91 | 1407 · 0 · 14; DC-AC-1 trung vị 33.9 s ≤ 45; SL1-AC-8 69.8 s ≤ 120 |
| suite pipeline_a | — | 2026-12-04T18:10:16Z | 0 | 320 | 8.38/12.13 | 474 · 0 · 21 |
| suite pipeline_b | — | 2026-12-04T18:15:36Z | 0 | 142 | 6.10/8.43 | 960 · 0 · 2 |
| suite pipeline_that | — | 2026-12-04T18:17:58Z | 0 | 1 | 9.17/9.01 | bộ lọc bỏ qua — không tệp đổi trong vùng; không tính là xanh |
| suite ui_lint_rules | — | 2026-12-04T18:17:59Z | 0 | 0 | 9.17/9.01 | xem log |
| suite portal_static | — | 2026-12-04T18:17:59Z | 0 | 0 | 9.17/9.01 | xem log |
| E7 (judgment, đọc ngữ cảnh sạch) | E7 | không ghi được (sau 16:20Z, trước 17:32Z) | — | — | — | PASS (`E7-cham-doc.md`) |

## Lượt không tính

| Lượt | Kết cục | Vì sao không tính |
|---|---|---|
| suite app_ui 17:44:07Z (tải lúc mở 10.99/10.54) | thoát 1 sau 963 s: chỉ DC-AC-1 đỏ (trung vị 80.1 s > 45; ba lần đo 41.0, 380.7, 80.1) và SL1-AC-8 hết hạn 120 s | Hạ tầng theo luật GS: tải lên khoảng 21 giữa lượt do việc của phiên khác; chạy lại một lần theo hạng 1 lúc 18:18:12Z, xanh (bảng trên). |
| E7 lượt đọc đầu | UNCERTAIN | Ba tệp mã nguồn giao người chấm bị trích sai (rỗng) — lỗi bước trích; trích lại, cùng tác tử phán lại PASS. |
