# DA77 chuẩn hoá thuộc tính căn nguồn kho — đã áp lên DB máy thu, 24/12/2026

Theo `_acceptance/chuan-hoa-thuoc-tinh-can/ap.md` (hồ sơ đã ký, giữ nguyên). Chạy một lượt trên Mac mini, từ `main` 277de7f6e, dưới khoá máy thu, xen
giữa hai lượt đồng bộ cloud. Không DDL cloud, không khởi động lại dịch vụ.

- **Lời Mạnh:** chữ ký Cổng Bằng chứng 23/12 kèm lời áp hai việc: migration 181 và một lượt `--ghi`.
- **Kết quả:** bù 723 ô S16 trống bằng số của S08, ghi 730 dòng phát biểu, rút 0. Không phải lùi.
- **Không chạy lại `--ghi` trước khi DA80 xong.** Lệnh đọc S08 theo lần thu mới nhất của từng dự án, nên lượt sau có thể rút số đã bù của căn vừa rời
  bảng hàng, dù số vẫn đúng.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 03:36:50 | Lượt đồng bộ cloud đang chạy kết thúc | mã 0 |
| 03:37 | Đếm trước, sao lưu `field_assertions` | 4.536.534 dòng, chưa có dòng `ttc-*`; tệp 127.157.542 byte, `pg_restore -l` đọc được |
| 03:37 | Áp 181 | mã 0; hai view của bản chiếu trùng băm trước và sau |
| 03:37:59 | Đối chiếu, chỉ đọc | bù được 723 ô, chờ căn 7 ô, cần thêm 730, rút 0 |
| 03:38:10–03:38:13 | `--ghi --db-that`, một lần | mã 0, thêm 730 dòng, rút 0 |
| 03:38:27 | Kiểm mục 5 trên DB | đạt, bảng dưới |
| 03:40:41 | Mở trang Danh bạ của Grand Park | đạt |
| 04:08:19 | Lượt đồng bộ cloud đầu tiên sau khi áp | mã 0, 2.265.781 dòng, 32 bảng, 770 giây, bước soát rò rỉ đạt |

| Số | Chạy thử | Thật | Mức cho phép |
|---|---:|---:|---|
| Ô bù, tổng | 723 | 723 | 650–758 |
| Phòng ngủ | 527 | 527 | tới 553 |
| Hướng | 26 | 26 | tới 27 |
| Sàn | 85 | 85 | tới 89 |
| Đất | 85 | 85 | tới 89 |
| Dòng ghi | 730 | 730 | |
| Dòng S16 còn sống | 441.193 | 441.193 | không đổi |
| Số bù lọt vào bản chiếu | 0 | 0 | 0 |

- **Chạy đối chiếu lại sau khi ghi:** cần thêm 0, rút 0.
- **Trang Danh bạ của Grand Park ở máy thu:** căn được kiểm hiện nhãn S08 và S16; dòng đầu trang vẫn ghi ngày thu S16.
- **Lên cloud:** số bù không lên. Lượt 04:08 chưa làm tươi bảng `registry_units` (bản chiếu mới 8,7 giờ, ngưỡng 20 giờ); view nguồn của bảng trùng băm
  với trước khi áp, nên lượt làm tươi kế cũng không mang số bù.
- **Sao lưu:** `~/.oneinvest/sao-luu/da77-truoc-field-assertions.dump` trên máy thu.
- **Lùi:** hai lệnh `--rut` ở mục 4 của `ap.md`.
