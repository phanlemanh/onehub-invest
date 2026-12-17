# HT64 S4 vòng 1 — E5 hai lần chạy (M5, 2026-12-11)

Nguồn: M5.chấm-1. GS dặn: ca đỏ nghi tranh tài nguyên thì chạy lại riêng một lần khi máy lặng, ghi cả hai kết quả rồi mới ra kết luận. Kết luận của vòng do bộ chấm ghi trong `evidence-report.md`; tệp này không sửa kết luận đó.

Lệnh: `bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc`, tại `505a248214296de7ced06987f069ecf2b0ca6471`.

## Lần 1 — trong lượt chấm: rc=2

- **Thời gian:** khởi 15:12:01Z (lệnh dài của bộ chấm, nhật ký `.acceptance-runs/sync-khong-ket-vi-dai/s4-lenh-dai/r1-l4-1-20261211151033.log`), dừng 15:12:43Z.
- **Dòng lỗi:**
  - `FATAL:  terminating connection due to administrator command`
  - `CONTEXT:  COPY stg_<S06>_ads (tên bảng che theo mã nguồn), line 113156 …`
  - `connection to server was lost`
  - `__EXIT=2`
- **Nguyên nhân (đọc từ nhật ký DB và nhật ký đường nền):** bước đường nền của bộ chấm chạy cùng lệnh trên cây gốc (merge-base `ad0a2338`), khởi 15:12:38Z, nhật ký `.acceptance-runs/sync-khong-ket-vi-dai/s4-baseline/20261211151033/4.log`. Hai lượt cùng dùng tên DB cố định `oneinvest_p2_gc2_tn` (khai ở `case` của script, cả nhánh lẫn main).
  - Lượt đường nền: `dropdb` đầu lượt báo «being accessed by other users».
  - Bẫy thoát của lượt đường nền chạy `dropdb --force` lúc 15:12:43Z, cắt kết nối của lượt nhánh.
  - Nhật ký DB lúc 15:12:43Z: tiến trình 22650 trên DB `oneinvest_p2_gc2_tn`: `FATAL: terminating connection due to administrator command`.
- **Cách đọc:** tranh tài nguyên giữa hai lượt chạy cùng lúc, không phải lỗi của nhánh.

## Lần 2 — chạy lại riêng khi máy lặng: rc=0

- **Lúc khởi:** 16:34:40Z, 110 s. Tải 1′ 1,32; kết nối DB 7/100; không lượt chấm, ghim lại hay lệnh `dien-tich-suy-ra-db.sh` nào khác đang chạy.
- **Dòng kết:**
  - `dien-tich-suy-ra: mọi ô đang phát đạt ngưỡng`
  - Chiều đỏ cố ý (ghi `--khong-chan`): `dien-tich-suy-ra: ô đang phát mà dưới ngưỡng — rent_lt:toa (528 tin)`
  - `dien-tich-suy-ra-db: chiều đỏ đỏ đúng (ghi không chặn → ô dưới ngưỡng bị nêu)`
- DB dùng một lần đã xoá sau lượt (0 DB `oneinvest_p2_%` còn lại).

## Ghi chú cho bên viết mã

- Tên DB cố định trong `dien-tich-suy-ra-db.sh` làm hai lượt cùng chế độ không chạy song song được, kể cả lượt đường nền của bộ chấm. Đây chỉ là quan sát, không phải mục của vòng này.
- Nhật ký lần 2 trên M5: `~/onehub-nhat-ky/ht64-r1-e5-lai/E5.log`.
