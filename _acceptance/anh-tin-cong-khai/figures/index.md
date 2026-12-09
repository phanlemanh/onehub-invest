# Hình tại điểm quyết định — anh-tin-cong-khai (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Đường một ảnh: chọn → thu nhỏ → cổng ảnh → đẩy thùng → ánh xạ → cloud | 6 bước nối tiếp | `duong-anh.html` / `.png` |
| Hỏi-1 thùng + DDL cloud (có / thùng ngoài) | 2 nhánh rẽ | gộp vào hình (nhánh đẩy thùng) |
| Hỏi-2 tải ảnh S06 (giao ZCode / chỉ S03) | 2 nhánh rẽ | gộp vào hình (đầu vào) |
| Hỏi-3 ảnh lộ dấu nguồn (loại / che) | 2 nhánh rẽ | gộp vào hình (cổng ảnh) |
| Hỏi-4 mặt API (có / chỉ Invest) | 2 nhánh rẽ | gộp vào hình (đích) |
| Hỏi-5 sổ kiểm lên cloud (chỉ máy thu / lên cloud) | 2 nhánh rẽ | gộp vào hình (sổ kiểm) |

## Đề bài hình `duong-anh`

- Loại: luồng dữ liệu trái → phải, một ảnh đi qua.
- Nút: «Ảnh tin trong kho thô (S03 có tệp · S06 chưa có — Hỏi-2)» → «Chọn ảnh: nhỏ nhất có tệp, tối đa 3 ảnh/tin» → «Ảnh thu nhỏ WebP 480 px, xoá siêu dữ liệu, tên ngẫu nhiên» → «Cổng ảnh (model chỉ loại): giấy tờ? lộ dấu nguồn? (Hỏi-3: loại / che)» → nhánh loại «sổ kiểm ở máy thu (Hỏi-5)» + quay lại «ảnh kế» · nhánh qua → «Đẩy thùng công khai (Hỏi-1)» → «media_public: khoá ngẫu nhiên, không URL nguồn» → «Cloud → PB4 API (Hỏi-4) · vòng 2 thẻ Invest».
- AC: AC-2 chọn · AC-3 thu nhỏ · AC-4 cổng · AC-5 đẩy + xét lại · AC-6 cloud · AC-7/AC-8 đo.
