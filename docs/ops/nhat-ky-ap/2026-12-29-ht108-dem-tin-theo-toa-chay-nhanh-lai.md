# 29/12/2026 — áp HT108 đếm tin theo toà chạy nhanh lại lên máy thu

Hồ sơ `_acceptance/dem-tin-theo-toa-nhanh-lai` (lệnh, số chạy thử, cách lùi: `ap.md`). Lời cho phép: chữ ký Cổng Bằng chứng của Mạnh.
Mã `main` `80a754b1d` (PR 902). Khoá `s4` trên Mac mini cấp lúc 07:01:23, nhả ngay sau lượt kiểm 07:02:23. Áp xong, mục 4 và mục 5 **đạt**.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 07:01:50 | xem trước khi áp, chỉ đọc | lượt làm tươi gần nhất cách 10,2 giờ, mất 1.069,3 giây; không lượt làm tươi nào đang chạy; băm tệp migration ở checkout chính trùng `main` |
| 07:02:16 | mục 1, sao lưu câu cũ | `~/onehub-backups/db/truoc-ht108-20261229T000216Z.sql`, 8 dòng, có đủ thân câu cũ và chú thích |
| 07:02:16 | mục 3, áp migration 190 trong một giao dịch | `CREATE VIEW`, `COMMENT`, xong trong cùng giây |
| 07:02:23 | mục 4, đọc câu mới rồi so với câu cũ | 0 toà lệch |
| sau 16:58:58 | mục 5, lượt làm tươi đầu tiên sau khi áp, đọc từ nhật ký đồng bộ | 7,5 giây |

| So | Chạy thử (M5) | Thật |
|---|---|---|
| Toà lệch giữa câu cũ và câu mới | 0 trên 152 | 0 trên 153 |
| Đọc câu mới, ngưỡng 10 giây | 1,6 giây (chậm nhất trong ba lần) | 1,9 giây |
| Lệnh kiểm sau khi áp | 4,6 giây | 5,2 giây |
| Toà khác bảng chiếu, chỉ để biết | 5 | 10 |
| Một lượt làm tươi, trước → sau | 919,7 → 5,6 giây | 1.069,3 → 7,5 giây (giảm 99%) |

- **Mức của mục 5:** giảm ít nhất 80% so với 877–1.078 giây của các lượt cũ. Đạt.
- **Số dòng bốn bảng** của lượt 7,5 giây bằng lượt liền trước: 310.410 căn, 409.299 mã, 954 toà, 153 dòng đếm.
- **Mới có một lượt làm tươi thật** sau khi áp. Lượt chạy khoảng 20 giờ một lần; số giây các lượt sau nằm ở dòng `lam-tuoi-ban-chieu: xong` của nhật ký đồng bộ.
