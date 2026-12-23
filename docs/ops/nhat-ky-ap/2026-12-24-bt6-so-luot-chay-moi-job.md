# BT6 sổ lượt chạy mọi job — đã áp lên DB máy thu, 24/12/2026

Theo `_acceptance/so-luot-chay-moi-job/ap-may-thu.md` (hồ sơ đã ký, giữ nguyên). Chạy một lượt trên Mac mini, từ `main` 277de7f6e, dưới khoá máy thu.
Không có gì lên cloud, không lịch nào bị cài, gỡ hay khởi động lại.

- **Lời Mạnh:** chữ ký Cổng Bằng chứng 23/12 kèm lời áp hai việc: migration 182 và lần nạp đầu của năm lịch mới.
- **Kết quả:** sổ từ 365 lên 30.921 dòng bước, sáu lịch tra được từng lượt. Không phải lùi.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 03:05:51 | Kéo `main` về checkout chính | 277de7f6e |
| 03:06:31 | Sao lưu hai bảng và view, chép tệp lùi ra ngoài kho | 73.631 byte, đủ 365 dòng, có dấu «dump complete» |
| 03:06:51 | Áp 182, chạy thử, nạp lần đầu | mã 0, xong lúc 03:07:09; riêng bước nạp 8,4 giây (trần 60) |
| 03:07:23 | Nạp lại, `--kiem`, đếm lượt, `--phu` | nạp lại 0,4 giây (trần 5), thêm 0 dòng; bảy mục đều 100% |
| 03:18:50 | Lượt nạp tự động đầu tiên trên lược đồ mới | mã 0, 0 giây; đủ bảy mục, chỉ cloud-sync có dòng mới (2) |

Số lượt thật, trong ngoặc là số chạy thử 23/12. Tờ áp cho phép ba cột đầu bằng hoặc lớn hơn; không cột nào nhỏ hơn.

| Mục | Dòng | ok | failed | incomplete | open |
|---|---|---|---|---|---|
| s06-ngay | 365 (360) | 73 (72) | 0 (0) | 0 (0) | 0 (0) |
| cloud-sync | 17.561 (17.244) | 1.393 (1.366) | 204 (203) | 1 (1) | 1 (0) |
| s03-nap-15phut | 12.219 (11.962) | 2.051 (2.009) | 27 (26) | 2 (2) | 0 (1) |
| s03-nap-dem | 280 (272) | 32 (31) | 2 (2) | 2 (2) | 0 (0) |
| s03-nap-dem/doc-gop | 69 (67) | 32 (31) | 2 (2) | 1 (1) | 0 (0) |
| nap-s05 | 332 (329) | 62 (62) | 1 (1) | 83 (80) | 0 (0) |
| so-luot-chay | 95 (33) | 95 (33) | 0 (0) | 0 (0) | 0 (0) |

- **Lệch tờ áp, biết trước:** `--phu` in «sổ phủ 6 trên 24 lịch · chưa đo 17 · chạy liên tục 1», gọi tên một lịch vắng (`s16-thuoc-tinh`) và thoát 1. Tờ
  áp ghi 25 lịch, chưa đo 18, thoát 0. Lịch ấy được gỡ khỏi máy lúc 00:13 cùng ngày; bỏ nó khỏi danh sách trong mã là việc sửa riêng.
- **Sao lưu:** `~/onehub-backups/db/truoc-bt6-20261223T200631Z.sql` và `lui-182.sql` cùng thư mục, trên máy thu.
- **Khoảng kéo `main` tới áp xong** dài 78 giây, không lượt nạp 15 phút nào rơi vào.
- **Còn lại:** bản chép log dùng để chấm vẫn ở Mac mini và M5. Xoá bản ở M5 cần lời riêng của Mạnh.
