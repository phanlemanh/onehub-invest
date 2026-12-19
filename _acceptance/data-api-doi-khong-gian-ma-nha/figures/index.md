# Hình tại điểm quyết định — data-api-doi-khong-gian-ma-nha (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1 dạng không gian tên mới | 3 nhánh rẽ (vnre:upi:1 · vnre:upi:2 · vnre:property) | `hoi-1-khuon.html` |
| Hỏi-2 cách ghi lại dữ liệu chỉ-thêm | 2 nhánh rẽ × 3 nơi lưu | `hoi-2-hai-duong.html` |
| Chuỗi áp sau gộp (sao lưu → chạy thử → áp → sync cloud → kiểm sau, lùi) | 5 bước nối tiếp | `chuoi-ap.html` |
| Hỏi-3 mã cũ: 404 hay 301 ở route (thành câu hỏi sau phản biện) | 2 nhánh rẽ | chưa vẽ — trình bằng bảng hai cột trong thẻ (cờ: hình chưa có) |
| Cloud không DDL (máy quyết) | dưới ngưỡng: 1 bước | — |
| Rào kho vùng lịch sử (máy quyết) | dưới ngưỡng: 1 bước | — |

## Đề bài

### hoi-1-khuon — so sánh ba dạng (loại: bảng so / nhánh)
- Nút gốc: mã hôm nay `urn:onehub:upi:1:VN:VN-HN:bld_01JD…01`.
- Ba nhánh: (A, khuyến nghị) `urn:vnre:upi:1:VN:VN-HN:bld_…` — đổi một đoạn; (B) `urn:vnre:upi:2:…` — phiên bản nói sai vì cấu trúc giống hệt; (C) `urn:vnre:property:1:…` — bỏ chữ upi, đổi thêm mô tả.
- Nhãn chung: phần `VN:VN-HN:bld_…` không đổi ở cả ba; building_key, SubId, mối nối giữ nguyên. AC-1, AC-4.

### hoi-2-hai-duong — hai đường ghi lại (loại: so sánh hai cột)
- Ba nơi lưu: toà `buildings.upi` 938 · phát biểu `field_assertions` 79 132 (77 674 hiệu lực + 1 458 đã rút) · `field_provenance` 5 424.
- Đường A (khuyến nghị): một giao dịch, tắt đúng hai trigger chỉ-thêm → thay tiền tố tại chỗ cả ba nơi → bật lại trigger + CHECK mới → COMMIT. Sau: 0 chuỗi cũ, số dòng không đổi; lùi bằng tệp lùi.
- Đường B: toà vẫn phải đổi tại chỗ (rào toà không có đường rút); phát biểu rút 77 674 rồi ghi lại 77 674 dòng mới. Sau: bảng +77 674 dòng, 79 132 chuỗi cũ ở lại trong dòng đã rút; rào phát biểu nguyên vẹn.
- AC-2, AC-3.

### chuoi-ap — chuỗi áp sau gộp (loại: luồng tuyến tính có nhánh lùi)
- Bước: (1) sao lưu dòng bị đổi + băm → (2) chạy thử + lùi trên bản chép M5, so số (AC-7) → (3) áp migration lên DB máy thu, từ main, ngoài khung chạy đêm → (4) một lượt sync-cloud làm mới `registry_buildings`, `offer_registry_link` [cần lời riêng của Mạnh] → (5) lệnh kiểm sau: 0 chuỗi cũ máy thu + cloud, số dòng bằng trước.
- Nhánh lùi từ (5): tệp lùi trên máy thu → một lượt sync-cloud.
- AC-7, AC-8.
