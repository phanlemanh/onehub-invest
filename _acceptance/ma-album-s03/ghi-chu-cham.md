# Ghi chú cho lượt chấm GT0

## Ca bị bỏ qua ở vòng 2 (M5, 2cf43a59f) — đính chính 03/12

- M5.chấm-2 đính chính (GS chuyển): 33 ca bỏ qua, trong đó 13 ca có lý do khác — 8 ca chạy riêng bằng lệnh khác, 5 ca thiếu DB thử.
- U2 đếm lại danh sách trong m5-gt0-v2-workflow.md: 32 ca, gồm 20 ca thiếu dữ liệu thật của máy thu, 7 ca «chạy riêng qua executor»,
  5 ca cần DATABASE_URL trỏ DB thử.
- Hai cách đếm lệch một ca (33 so với 32; 8 so với 7). Chưa rõ ca thứ 33 là ca nào, không đoán.
- Ca bị bỏ qua không phải ca đạt. Báo cáo và thẻ phải ghi số ca bỏ qua theo từng lý do.

## Script A và B trên Mac mini, 03/12

- Script A chạy một lần lúc 12:54:49Z tới 12:55:13Z, ở 38fd98f98, băm e2d052bd…: ĐỎ ở E1 (mã 1, 17 giây, bước build). E10 chưa chạy.
  Dừng ngay, nhả khoá, không chạy lại. Vùng được chụp ở ~/dev/openclaw không đổi trước và sau.
- Script B chưa chạy; lịch đêm 04/12 đã huỷ.
- Lời Mạnh «Cho cả A và B» (08:16Z) đã dùng hết cho lượt A này và không phủ bản script mới. Chạy lại A hay chạy B cần lời mới.
- Trước khi chạy A, U2 không kiểm có job thu S03 hay cloud-sync đang chạy không; tin GS dặn việc này tới sau khi A đã chạy.
- Lỗi: thư mục tạm ở /tmp là lối tắt tới /private/tmp, bộ build so đường gói với đường thật của tệp. Kho giả tái hiện đúng thông báo lỗi
  («Inventory companion leaves its plugin package») với bản cũ và xanh với bản mới. Bản mới CHƯA chạy trên OpenClaw thật.
- Nhật ký E1 của lượt đỏ chỉ giữ ba dòng cuối nên không chứng được vitest đã chạy bao nhiêu ca. Bản mới in số ca và đỏ khi không đọc được.
- Câu trước đây «npx không tải gói» không được chứng minh: nhật ký lượt đỏ có thông báo bản mới của npm. Bản mới không gọi npm hay npx; trên
  kho giả, npm, npx, pnpm, curl không bị gọi lần nào, và mọi lối npm trỏ vào cổng chết.

## AC-9, E9 và kết quả A sau lời Mạnh «GT0 theo khuyên» (GS chuyển 04/12)

- Báo cáo bằng chứng phải ghi ở Known limits: «chưa chứng gateway thử qua hết startup phases».
- Các lượt E9 trước bản này không dùng làm bằng chứng cho AC-9.
- Kết quả script A ở ba6ccc95a (E1, E10) giữ được: lệnh đo, .patch, hai tài liệu E10 đọc và chữ E1, E10 trong evals không đổi.
