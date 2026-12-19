# VH1b — giờ, mã thoát từng lệnh (M5, phiên M5.MSA)

Giờ lấy từ dòng `# sha … bắt đầu …` của từng log và tệp `ket` của lượt, không đặt tay. Chạy trên M5 ở worktree tách riêng,
cây sạch, sha 19c188b25560e4655306f6160eee7d066f5090f9. Lệnh chạy TUẦN TỰ, mỗi lệnh chờ tải 1 phút < 10 và đĩa máy ảo
≥ 30 GB trước khi mở (luật M5 của GS từ 14:13Z).

## Vòng 2 (tính)

| Lệnh | Eval | Bắt đầu (UTC) | Thoát | Giây | Tải lúc bắt đầu | Số ca (đạt · đỏ · bỏ qua) |
|---|---|---|---|---|---|---|
| vh1b_ve | E1 | 2026-12-04T14:21:20Z | 0 | 0 | 9.03 | 2 · 0 · 0 |
| vh1b_cai_go | E2 | 2026-12-04T14:21:20Z | 0 | 1 | 8.95 | 8 · 0 · 0 |
| vh1b_boc | E3 | 2026-12-04T14:21:21Z | 0 | 0 | 8.95 | 5 · 0 · 0 |
| vh1b_xu_ly | E4 | 2026-12-04T14:21:22Z | 0 | 0 | 8.95 | 21 · 0 · 0 |
| vh1b_workflow | E5 | 2026-12-04T14:21:22Z | 0 | 0 | 8.95 | 5 · 0 · 0 |
| vh1b_dien_tap | E6 | 2026-12-04T14:21:23Z | 0 | 2 | 8.95 | 2 · 0 · 0 |
| entrypoint-symlink (lỗi vòng 1) | — | 2026-12-04T14:21:25Z | 0 | 3 | 8.95 | 4 · 0 · 0 |
| suite pipeline_a | — | 2026-12-04T14:21:28Z | 0 | 404 | 8.79 | 474 · 0 · 21 |
| suite pipeline_b | — | 2026-12-04T14:29:13Z | 0 | 164 | 7.10 | 960 · 0 · 2 |
| suite agent | — | 2026-12-04T14:42:01Z | 0 | 304 | 9.16 | 431 · 0 · 1 |
| suite app_ui | — | 2026-12-04T14:53:16Z | 0 | 682 | 9.88 | 1407 · 0 · 14; DC-AC-1 trung vị 40.8 s ≤ 45 |
| E7 (judgment, đọc ngữ cảnh sạch) | E7 | không ghi được (giữa 13:56Z và 14:11Z) | — | — | — | PASS (`E7-cham-doc.md`); đầu vào `ho-so-ap.md`, `docs/ops/canh-bao-day.md` không đổi từ 7e321e296 |

## Lượt không tính

| Lượt | sha | Kết cục | Vì sao không tính |
|---|---|---|---|
| 13:25–13:28Z | 7e321e296 | suite đỏ «cụm thử không sẵn sàng» | Hạ tầng: đĩa máy ảo Docker M5 đầy, Postgres sập 13:21:15Z. |
| 13:39Z cặp | 7e321e296 | app_ui huỷ (thoát 143, `danh-ba-nguoi-doi-chieu.test.tsx` treo 700 s); pipeline cặp ngắt | Hạ tầng: tải cao rồi Colima tắt 13:53Z nâng đĩa (GS báo). |
| 13:56Z bốn suite cùng lúc (vòng 1, `vong1/`) | 7e321e296 | pipeline_a thoát 1, app_ui thoát 1 | pipeline_a: lỗi thật → REJECT vòng 1 (entrypoint-symlink AC-3, ba lối vào thiếu realpathSync), sửa ở 19c188b25. app_ui DC-AC-1 trung vị 51.9 s > 45 do tải 25–41 (bốn suite cùng lúc — lỗi cách chạy, GS chỉnh: tuần tự) → hạ tầng. |
| 14:31:57Z agent | 19c188b25 | dừng tay | MSA ngắt để chen ghim lại ms6 theo lệnh GS; chạy lại 14:42:01Z (bảng trên). |
