# 28/12/2026 — áp BT35 thêm bước cuối, giữ lượt cũ lên máy thu

Hồ sơ `_acceptance/them-buoc-cuoi-khong-hong-luot-cu` (lệnh, số chạy thử, cách lùi: `ap-may-thu.md`). Lời cho phép: chữ ký Cổng Bằng chứng của Mạnh ngày 28/12.
Mã `main` `202c3978d` (PR 903). Khoá `s4` trên Mac mini cấp lúc 20:37:19, nhả lúc 20:38:39. Áp xong, mục 5 **đạt**.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 20:38:00 | mục 1, sao lưu và chụp số lượt; checkout chính còn ở `3abce6b91` | mã 0; `~/onehub-backups/db/truoc-bt35-20261228T133800Z.sql` 8.629.337 byte, đọc lại tệp đếm 39.489 dòng bước, bằng số trong DB; ảnh chụp 5.711 lượt |
| 20:38:12 | mục 2, kéo `main` ở checkout chính | **phiên giám sát kéo**, không phải phiên áp: phiên áp bị giới hạn trong worktree của nó nên không chạy git ở checkout chính |
| 20:38:26 | mục 2, nạp bằng bản mới; trước đó so mã ở checkout chính với nhánh đã ký, không khác | mã 0; thêm 30 dòng bước của các lượt vừa chạy |
| 20:38:27 | mục 5, nạp lại, `--kiem`, so với ảnh chụp | nạp lại thêm 0 dòng; `--kiem` 100% ở 14/15 mục, không dòng nào chờ nạp hay không đọc được; «so 5711 lượt: lệch 0 · đang chạy thành xong 0 · dấu kết không có căn cứ 0» |

| So | Chạy thử | Thật |
|---|---|---|
| Lượt đổi trạng thái | 0 trên 3.925 (M5), 0 trên 5.377 (tệp nhật ký máy thu) | 0 trên 5.711 |
| Dấu kết không có căn cứ | không đo | 0 |

| Lịch | Trước: ok / failed / incomplete / open | Sau: ok / failed / incomplete / open |
|---|---|---|
| cloud-sync | 1.598 / 212 / 1 / 0 | 1.599 / 212 / 1 / 0 |
| collector | 1 / 0 / 0 / 0 | 1 / 0 / 0 / 0 |
| nap-s05 | 63 / 1 / 91 / 0 | 63 / 1 / 91 / 0 |
| s02-ngay | 4 / 0 / 0 / 0 | 4 / 0 / 0 / 0 |
| s03-nap-15phut | 2.347 / 27 / 2 / 0 | 2.348 / 27 / 2 / 0 |
| s03-nap-dem, gồm đọc gộp | 72 / 4 / 3 / 0 | 72 / 4 / 3 / 0 |
| s06-ngay | 83 / 0 / 0 / 0 | 83 / 0 / 0 / 0 |
| s08-danh-muc | 1 / 0 / 0 / 0 | 1 / 0 / 0 / 0 |
| s10-bang-hang | 1 / 0 / 0 / 0 | 1 / 0 / 0 / 0 |
| smoke | 4 / 0 / 0 / 0 | 4 / 0 / 0 / 0 |
| so-luot-chay | 547 / 0 / 0 / 0 | 548 / 0 / 0 / 0 |
| thu-duoi-s06 | 646 / 0 / 0 / 0 | 648 / 0 / 0 / 0 |
| thu-so-s06 | 2 / 1 / 0 / 0 | 2 / 1 / 0 / 0 |

- **Năm lượt `ok` thêm là lượt mới vào sổ** ở lần nạp này, không phải lượt cũ đổi trạng thái.
- **`--kiem` thoát 1 đúng như hồ sơ đã ghi**, vì `s09-danh-ba` chưa có dòng nào để so. `s10-bang-hang` hồ sơ ghi là chưa có dòng, nay đã có và đạt 100%.
- **Chưa thấy trên dữ liệu thật:** luật mới chỉ tác động khi một lịch được thêm bước cuối. Lần đầu dự kiến là PL22; lúc ấy mới xem được lượt cũ giữ «Xong» trên máy thu.
