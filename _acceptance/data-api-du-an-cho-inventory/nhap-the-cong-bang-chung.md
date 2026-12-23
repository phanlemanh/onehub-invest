# Nháp cho thẻ Cổng Bằng chứng: PB41 đường tìm dự án cho Inventory

Soạn 22/12, thêm mục «Sau ba vòng chấm» 23/12. Đây là những điều thẻ phải nói ra vì khác với lúc Mạnh duyệt phạm vi 21/12.

## Phép đo đổi sau khi duyệt

- **E16 thêm 22/12, sau khi duyệt.** Đây là phép đo hạ tầng: chạy lại bộ test dài nhất để biết phần khác không hỏng, và để bộ ấy không bị cắt ở phút 30. Nó không chấm tiêu chí
  nào; mười tiêu chí đã duyệt giữ nguyên lời.
- **E6 đổi một vế.** Một tên dự án trùng mã nguồn thì lượt đồng bộ chỉ bỏ riêng sổ dự án, thay vì dừng cả lượt như đã duyệt.
- **Năm phép đo được chờ lâu hơn.** Trần chờ của E5, E6, E9, E10, E11 nâng từ 30 lên 90 phút vì M5 chạy chung nhiều làn; lệnh và mong đợi giữ nguyên.
- **E12 mở rộng** theo hai lời Mạnh 22/12: thêm ví dụ danh sách dự án, bỏ ghi chú nội bộ ở mọi mô tả trường của `/openapi.json`.
- **Phép so của hồ sơ đã ký.** Bốn chỗ ở phép so DN4 đổi vì API có trường mới. PB30-AC-6 gắn vào bản 0.2.0 thay vì bản đứng đầu. PB4-AC-2 chỉ sửa phần dựng, vốn đỏ sẵn ở main khi thiếu khoá băm.

## Sau ba vòng chấm

- Vòng 1 bị trả lại vì một ca của bộ test chung `pipeline_b`; sửa ở `6e7858ffa`. Vòng 2 đạt mọi phép đo máy, Mạnh trả lại 23/12 để thêm bốn chỗ vào phạm vi. Vòng 3 chấm trên `e65d4daab`: không
  phép đo nào đỏ, E14 được đề xuất đạt, còn chờ người.
- Chạy lại ở vòng 3: E7, E9, E10, E11, E12, E13, E15 và chín lệnh của bộ test chung. Mang sang vì chỗ sửa không chạm tệp của chúng: E1, E2, E3, E4, E5, E8 và E14 từ vòng 2; E6, E16 từ vòng 1.
- **Bốn chỗ Mạnh trả lại đã sửa ở `ac3bd5bba`.** Thẻ vẫn liệt chúng (nay là Ngoài-7, 9, 10, 11, nhãn «tệp đã đổi») vì máy chỉ mang mục cũ sang, không tự gạch. Không ghi chúng thành giới hạn đã biết.
- Bốn mục mới của vòng 3 là Ngoài-1 tới Ngoài-4, đều về phép đo: E12 đọc lộ trình mà không khai tệp ấy; mẫu quét chưa bắt ngày chốt viết kiểu khác «lời dd/mm»; lệnh kiểm sau mới thử với máy
  chủ giả; ca đo ghi chú thứ tự chỉ tìm chữ. Nội dung hiện tại của tài liệu và ghi chú đều đúng.
- **Chú thích và tên ca test ngoài phạm vi.** Mạnh đã bảo «Sửa ghi chú nội bộ»: phần đối tác đọc (`/openapi.json`, trang `/docs`, README) đã sạch. Chú thích trong mã và tên ca test vẫn mang
  hơn 1.800 mã việc, và mã `data-api/` nằm ở kho công khai nên ai mở mã nguồn vẫn thấy.
- Ba ca của `scripts/thuoc-dang-den-invest.db.test.mjs` đỏ sẵn ở main, không do việc này; sửa ở HT86 thước TT1 theo kịp chữ giữ chỗ.

## Giới hạn đã biết

- 48 toà (23.183 căn) của hai dự án chưa được đếm; PB42 làm sau khi PB41 vào main.
- Phường của dự án có thể nhảy qua lại khi hồ sơ mất rồi có lại.
- Tên khác chỉ khác dấu câu vẫn hiện.
- Hơn 20 dự án bị gộp hay hết tin trong một lượt thì cả lượt làm tươi bị giữ, kể cả thay đổi lành; chỉ có một dòng cảnh báo.
- Dữ liệu mẫu để `city` là «Hà Nội», trong khi tài liệu nói `city` là phường, xã.

## Chữ ký phủ gì

Phủ B1 trên máy thu. Không phủ bốn việc ở `xin-loi-cloud.md`.
