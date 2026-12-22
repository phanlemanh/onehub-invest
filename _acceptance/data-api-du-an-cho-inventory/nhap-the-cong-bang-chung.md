# Nháp cho thẻ Cổng Bằng chứng: PB41 đường tìm dự án cho Inventory

Soạn 22/12, thêm mục «Sau hai vòng chấm» 23/12. Đây là những điều thẻ phải nói ra vì khác với lúc Mạnh duyệt phạm vi 21/12.

## Phép đo đổi sau khi duyệt

- **E16 thêm 22/12, sau khi duyệt.** Đây là phép đo hạ tầng: chạy lại bộ test dài nhất để biết phần khác không hỏng, và để bộ ấy không bị cắt ở phút 30. Nó không chấm tiêu chí
  nào; mười tiêu chí đã duyệt giữ nguyên lời.
- **E6 đổi một vế.** Một tên dự án trùng mã nguồn thì lượt đồng bộ chỉ bỏ riêng sổ dự án, thay vì dừng cả lượt như đã duyệt.
- **Năm phép đo được chờ lâu hơn.** Trần chờ của E5, E6, E9, E10, E11 nâng từ 30 lên 90 phút vì M5 chạy chung nhiều làn; lệnh và mong đợi giữ nguyên.
- **E12 mở rộng** theo hai lời Mạnh 22/12: thêm ví dụ danh sách dự án, bỏ ghi chú nội bộ ở mọi mô tả trường của `/openapi.json`.
- **Phép so của hồ sơ đã ký.** Bốn chỗ ở phép so DN4 đổi vì API có trường mới. PB30-AC-6 gắn vào bản 0.2.0 thay vì bản đứng đầu. PB4-AC-2 chỉ sửa phần dựng, vốn đỏ sẵn ở main khi thiếu khoá băm.

## Sau hai vòng chấm

- Vòng 1 bị trả lại vì một ca của bộ test chung `pipeline_b`; sửa ở `6e7858ffa`. Vòng 2: mọi phép đo máy đạt, E14 được đề xuất đạt, còn chờ người.
- Tám phép đo mang từ vòng 1 vì chỗ sửa không chạm tệp của chúng: E6, E7, E9, E11, E12, E13, E15, E16.
- **E12 đạt nhưng chưa đúng lời hứa của nó.** Mong đợi ghi «mọi chữ của `/openapi.json` 0 mã việc», còn mô tả trường `subdivisionName` của tin rao vẫn có «câu nối CG7»
  (`data-api/src/contract/listing.ts:48`). Mẫu quét của ca đo chỉ biết hai tiền tố mã nên không bắt được. Đây là mục Ngoài-7, và nó thuộc lời Mạnh «Sửa luôn» 22/12.
- E16 và bảy phép đo chạy lại không có số so với code cũ.
- Main tới `284b1ff4d` không chạm tệp nào trong `paths` của 16 phép đo; xung đột duy nhất là `_acceptance/so-gioi-han.tsv` (máy sinh).
- Đề nghị sửa trước khi ký: Ngoài-3, Ngoài-5, Ngoài-6, Ngoài-7. Các mục còn lại theo đề xuất của máy.

## Giới hạn đã biết

- 48 toà (23.183 căn) của hai dự án chưa được đếm; PB42 làm sau khi PB41 vào main.
- Phường của dự án có thể nhảy qua lại khi hồ sơ mất rồi có lại.
- Tên khác chỉ khác dấu câu vẫn hiện.
- Hơn 20 dự án bị gộp hay hết tin trong một lượt thì cả lượt làm tươi bị giữ, kể cả thay đổi lành; chỉ có một dòng cảnh báo.
- `updatedSince=2026-02-30` được hiểu là 02/03, không báo lỗi.
- Dữ liệu mẫu để `city` là «Hà Nội», trong khi tài liệu nói `city` là phường, xã.

## Chữ ký phủ gì

Phủ B1 trên máy thu. Không phủ bốn việc ở `xin-loi-cloud.md`.
