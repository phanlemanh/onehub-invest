# Nháp cho thẻ Cổng Bằng chứng: PB41 đường tìm dự án cho Inventory

Soạn 22/12, trước lượt chấm. Đây là những điều thẻ phải nói ra vì khác với lúc Mạnh duyệt phạm vi 21/12. Không có số chấm nào ở đây.

## Phép đo đổi sau khi duyệt

- **E16 thêm 22/12, sau khi duyệt.** Đây là phép đo hạ tầng: chạy lại bộ test dài nhất để biết phần khác không hỏng, và để bộ ấy không bị cắt ở phút 30. Nó không chấm tiêu chí
  nào; mười tiêu chí đã duyệt giữ nguyên lời.
- **E6 đổi một vế.** Một tên dự án trùng mã nguồn thì lượt đồng bộ chỉ bỏ riêng sổ dự án, thay vì dừng cả lượt như đã duyệt.
- **E12 mở rộng** theo hai lời Mạnh 22/12: thêm ví dụ danh sách dự án, bỏ ghi chú nội bộ ở mọi mô tả trường của `/openapi.json`.
- **Phép so của hồ sơ đã ký.** Bốn chỗ ở phép so DN4 đổi vì API có trường mới. PB30-AC-6 gắn vào bản 0.2.0 thay vì bản đứng đầu. PB4-AC-2 chỉ sửa phần dựng, vốn đỏ sẵn ở main khi thiếu khoá băm.

## Giới hạn đã biết

- 48 toà (23.183 căn) của hai dự án chưa được đếm; PB42 làm sau khi PB41 vào main.
- Phường của dự án có thể nhảy qua lại khi hồ sơ mất rồi có lại.
- Tên khác chỉ khác dấu câu vẫn hiện.
- Hơn 20 dự án bị gộp hay hết tin trong một lượt thì cả lượt làm tươi bị giữ, kể cả thay đổi lành; chỉ có một dòng cảnh báo.
- `updatedSince=2026-02-30` được hiểu là 02/03, không báo lỗi.
- Dữ liệu mẫu để `city` là «Hà Nội», trong khi tài liệu nói `city` là phường, xã.

## Chữ ký phủ gì

Phủ B1 trên máy thu. Không phủ bốn việc ở `xin-loi-cloud.md`.
