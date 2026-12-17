# Hình tại điểm quyết định — so-thuc-the

| Điểm | Đếm | Hình |
|---|---|---|
| d-…-2 sổ YAML mỏng trong pipeline/so-thuc-the | 1 lựa chọn, 0 nhánh — dưới ngưỡng | — |
| d-…-3 chỉ kiểm, không sinh | 1 lựa chọn — dưới ngưỡng | — |
| d-…-4 cụm dùng một lần thay DB chung | 2 lối, 1 chết — dưới ngưỡng | — |
| d-…-5 thêm khối «Tổ chức» vào CONTEXT.md | 2 lối — dưới ngưỡng | — |
| d-…-6 tổ chức giữ bằng phát biểu | 3 lối, 2 chết — dưới ngưỡng | — |
| d-…-7 trục, thửa, cụm ra sau | 1 lựa chọn — dưới ngưỡng | — |
| d-…-8 quan hệ khoá ngoại kiểm tới đích, loại khác chỉ kiểm cột | 3 nhánh theo kiểu quan hệ — cần hình | luồng lệnh kiểm (mermaid trong design doc, mục «Luồng lệnh kiểm») |
| d-…-9 gom Cổng Đáng với Cổng Phạm vi | 1 lựa chọn — dưới ngưỡng | — |

Đề bài hình «luồng lệnh kiểm»: loại hình luồng; nút đọc sổ → kiểm tĩnh (CONTEXT.md, docs/adr, mappings.yaml) → nối DB (vắng → mã 2,
trừ --chi-tinh) → kiểm bảng/cột/khoá/lọc → kiểm quan hệ theo kiểu (khoá ngoại: tới đích · mảng: kiểu cột · khoá văn bản, mã nguồn,
phát biểu: cột hay trường có mặt) → mã 0 hay 1; AC-3, AC-4, AC-5, AC-6.

Bộ khuôn vẽ không dùng ở vòng này: hình ở dạng mermaid trong design doc.
