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
