# BT22 thước vòng phút — số đo thật trên DB máy thu

- Lệnh: `node scripts/thuoc-vong-phut/thuoc-vong-phut.mjs --json` (chỉ đọc, giao dịch READ ONLY), chạy trên Mac mini lúc 2026-12-16T14:30:15Z (giờ lấy từ `date -u` ngay trước lệnh), mất 2,3 giây, ngoài khoá s4 theo lời giám sát.
- Mã sha đầu nhánh lúc đo: `32899914e6b80bb2d1accd7bed76c83b5236e297`.
- Mã thoát 1 là phán của chính thước (có ngày trọn vượt đích), không phải lỗi lệnh.
- Đơn vị: phút. Mỗi ô ghi p50 / p90. Đích đầu cuối theo ngày: p50 ≤ 10′, p90 ≤ 30′. Ngân sách chặng (3′ · 3′ · 2′ · 2′) chỉ để đối chiếu.
- Kiểm tổng: mọi ngày lệch giữa tổng bốn chặng và đầu cuối = 0.

| Ngày (giờ VN) | n | Thu | Nạp và thành tin | Model đọc | Lên cloud | Cả vòng | Xong · chưa đọc · chờ cloud · chưa thành tin | Phán |
|---|---|---|---|---|---|---|---|---|
| 2026-12-09 | 299 | 0,5 / 0,9 | 10,7 / 16,7 | 960,1 / 1290,2 | 22,2 / 30,5 | 994,9 / 1321,5 | 297 · 2 · 0 · 0 | đỏ |
| 2026-12-10 | 379 | 0,5 / 0,9 | 11 / 22,1 | 870,4 / 1277,4 | 24,2 / 27,5 | 904,8 / 1312,4 | 375 · 4 · 0 · 0 | đỏ |
| 2026-12-11 | 359 | 0,6 / 1 | 11,4 / 16,7 | 990 / 1336,4 | 32,9 / 32,9 | 1039,6 / 1377,5 | 356 · 3 · 0 · 0 | đỏ |
| 2026-12-12 | 246 | 0,6 / 1 | 11 / 17 | 973,9 / 1342 | 37,2 / 37,2 | 1025,5 / 1390,6 | 240 · 6 · 0 · 0 | đỏ |
| 2026-12-13 | 153 | 0,6 / 1 | 10,7 / 16,5 | 929,8 / 1305,2 | 30 / 30,1 | 969,7 / 1348,4 | 153 · 0 · 0 · 0 | đỏ |
| 2026-12-14 | 329 | 0,6 / 0,9 | 10,4 / 17,1 | 913 / 1288,6 | 45,1 / 45,1 | 966,2 / 1348,6 | 323 · 6 · 0 · 0 | đỏ |
| 2026-12-15 | 325 | 0,5 / 0,9 | 10,4 / 16,6 | 989,3 / 1319,1 | 25,6 / 25,6 | 1032 / 1357,9 | 314 · 11 · 0 · 0 | đỏ |
| 2026-12-16 | 263 | 0,5 / 0,9 | 10,2 / 16,7 | > 26′ (chưa tới) / > 26′ (chưa tới) | > 26′ (chưa tới) / > 26′ (chưa tới) | > 35′ (chưa tới) / > 35′ (chưa tới) | 0 · 263 · 0 · 0 | dở ngày |

## Đọc số

- Bảy ngày trọn (09/12–15/12) đều đỏ. Cả vòng p50 khoảng 905–1040′ (15–17 giờ), p90 khoảng 1310–1390′ (22–23 giờ).
- Chặng model đọc chiếm gần trọn vòng: p50 khoảng 870–990′. Ba chặng còn lại cộng lại p50 khoảng 33–56′, trong đó lên cloud p50 22–45′, nạp và thành tin p50 khoảng 10–11′, thu dưới 1′.
- Ngày 16/12 là dở ngày: 263 tin đều chưa qua bước model đọc lúc đo nên ô ghi «> X′ (chưa tới)».
