# Ghi chú cho lượt chấm S4 — nhip-song-tach-slo (VH2)

Chỗ chạy từng eval (GS chọn 04/12; xem `## Notes` của contract):

| Eval | Lệnh | Chạy ở | Vì sao |
|---|---|---|---|
| E1, E2, E3, E8 | `node --test … scripts/nhip-song.test.mjs` | M5 (hay bất kỳ máy nào) | không DB |
| E6 | `probes/app.sh VH2-AC-6` | M5 | DB thử của riêng lượt (`db/db-thu.sh --chay` đặt `DATABASE_URL`) |
| E4, E5, E7 | `probes/db.sh VH2-AC-4/5/7` | Mac mini, khi N1 giữ s4 | DB thử trên M5 chưa áp migration 140 (`slo_hours`); áp lên DB M5 cần lời riêng của Mạnh |
| E9 | `probes/may-thu.sh` | Mac mini, khi N1 giữ s4 | đọc thư mục bản thu thật của máy thu; nơi khác thoát 2 |

- Không eval nào dự kiến quá 25 phút, nên không khai `long_running`.
- E4, E5, E7, E9 do N1 chạy trong cùng lượt s4, ghi đầu ra thô và mã thoát vào `evidence/`, rồi lượt chấm M5 ghép vào báo cáo.
- Bảng lỗi cấy: `BANG-LOI-CAY.md`, sinh bằng `probes/cay-loi.mjs --thuan`; ở 31d41bcb7 cả 12 lỗi cấy không DB bị bắt. Bốn dòng cần DB (E4a, E4b, E4c, E5) chạy bằng `probes/cay-loi.mjs` không cờ, cùng lượt s4 trên Mac mini.
- Không chạy song song với VH8: hai hàng cùng sửa `pipeline/push-ops-facts.mjs`.

## Kết quả đã chạy (04/12)

- **E6** — chấm-1 chạy trên M5 ở 31d41bcb7: xanh 4/4. Từ đó tới b11498c41 tệp eval đo (`app/src/lib/ops-facts.ts`, `app/tests/nhip-song-facts.test.ts`)
  không đổi; `pipeline/scripts/capture-ops-facts.mjs` chỉ thêm `req.setEncoding("utf8")` ở máy chủ giả.
- **E4, E5, E7, E9 + bảng lỗi cấy đủ bảng** — N1 chạy trên Mac mini khi giữ s4, ở b11498c41, giờ lấy từ `date -u` của lượt chạy
  (`evidence/mac-mini-s4/thoi-gian-ma-thoat.md`): E4, E5, E7, E9 mã 0 (13:43:11Z–13:44:41Z); `probes/cay-loi.mjs` mã 0
  (13:44:41Z–13:47:08Z), 16/16 lỗi cấy BẮT, 6 đối chứng xanh (`BANG-LOI-CAY.md`).
- Lượt 1 ở 025e58ff7 (`evidence/mac-mini-s4/lan-1-025e58ff7/`) đỏ hai chỗ, đã sửa ở b11498c41:
  - E5 đỏ: máy chủ giả nối `Buffer` theo mảnh làm vỡ chữ UTF-8 → thêm `req.setEncoding("utf8")` (mã thật không đổi).
  - E4a, E4c lọt: bài AC-4 chưa kiểm mã thoát khi không hàng SLO nào xấu và chưa kiểm chữ của dòng nhịp → thêm ca mã thoát và
    `assert.match` trên chữ dòng.
- Lượt chấm S4 trên M5 còn: E1, E2, E3, E8 (không DB) và ghép bằng chứng Mac mini vào báo cáo.

## Vòng 2 (sau chấm vòng 1 của chấm-1, 04/12)

- Sửa: ON22-AC-9 nhận khối `liveness`; AC-4 thêm ca chiều xanh trên dữ liệu thật (sổ nguồn lọc về S03, mốc 34 giờ và 80 giờ); hai mục
  ngoài hợp đồng ở `scripts/nhip-song.test.mjs`; E10 mới trỏ suite `pipeline_that`, `long_running: 90`.
- Chạy trên M5: E1, E2, E3, E8 (bộ không DB đã chạy xanh 10/10 trên Mac mini sau sửa), E6, E10, suite app (có ON22-AC-9).
- Phải chạy lại dưới s4 trên Mac mini: **E4** (`scripts/nhip-song-db.test.mjs` đổi, thêm ca AC-4). E5, E7, E9 không đổi tệp đo — giữ
  bằng chứng `evidence/mac-mini-s4/` ở b11498c41.
- Bảng lỗi cấy `--thuan` chạy lại sau sửa: mọi lỗi không DB bị bắt.
