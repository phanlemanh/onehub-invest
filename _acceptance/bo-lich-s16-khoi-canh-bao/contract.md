---
schema_version: 1
feature: Bộ cảnh báo không còn theo dõi lịch thu thuộc tính S16 đã gỡ khỏi máy thu, và vẫn nhắc nếu lịch ấy chạy lại
slug: bo-lich-s16-khoi-canh-bao
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-27
design_doc: docs/superpowers/specs/2026-12-26-bo-lich-s16-khoi-canh-bao-design.md
lo_trinh_ma: HT93
---

# Acceptance Contract: bo-lich-s16-khoi-canh-bao

## Context

Hàng HT93. Lịch `s16-thuoc-tinh` đã gỡ khỏi máy thu ngày 24/12, nhưng bảng job của bộ cảnh báo vẫn liệt nó. Cứ 5 phút nhật ký thêm một dòng báo sai, và lượt
khô của bộ cảnh báo trên máy thu đỏ.

Hàng này bỏ lịch ấy khỏi ba chỗ: bảng job, test, sổ tay vận hành. Không bật hay tắt lịch thu nào.

Hai hồ sơ đã ký nhắc tới lịch này, nên cần Mạnh duyệt: `don-bao-dong-gia` (AC-3, mã 40) và `theo-doi-job-db-tu-len` (đọc đủ 20 job).

Source input: `docs/plan/lo-trinh.json` hàng HT93, lời giao của phiên giám sát 26/12. Hàng nền, miễn số trên màn.

## Criteria

- **AC-1** (bảng job) Then bảng job của bộ cảnh báo có 19 job, không có `s16-thuoc-tinh`; 19 job còn lại giữ nguyên tên, ngưỡng, mã không tính và thứ tự so với trước.
- **AC-2** (máy thu hôm nay) Given máy thu không có lịch S16, When chạy lượt khô của bộ cảnh báo, Then không dòng nào nhắc S16, cả 19 job đọc được, không gửi gì. Máy thu
  đang có lịch S16, hay một trong 19 job kia vắng, thì ghi «không đo được» kèm tên lịch, không ghi đạt hay trượt.
- **AC-3** (bật lại thì không câm) Given lịch S16 chạy lại mà bảng chưa có dòng của nó, Then mỗi lượt nhật ký ghi một dòng gọi tên lịch và «chưa theo dõi». Given đã thêm
  dòng theo mục «Bật lại một lịch đã bỏ» của `docs/ops/canh-bao-day.md`, Then lượt thoát mã 1 báo đỏ job ấy, và mã 40 không báo.
- **AC-4** (chỉ sửa đúng chỗ) Then tệp đổi ngoài hồ sơ của hàng, tài liệu thiết kế và hai trang máy sinh (`PRODUCT-MAP.md`, `LO-TRINH.html`) chỉ gồm
  `scripts/lib/canh-bao/job.mjs`, `scripts/canh-bao-job.test.mjs`, `scripts/canh-bao-bo-lich-s16.test.mjs` và `docs/ops/canh-bao-day.md`; `job.mjs` bỏ đúng 2 dòng, thêm 0
  dòng; hồ sơ `don-bao-dong-gia` và `theo-doi-job-db-tu-len` không đổi tệp nào.

## Out of scope

- Bật lại hay gỡ thêm lịch thu S16; mã thu của S16 trong `collector/`.
- Khai của S16 ở hợp đồng thu và ở sổ lượt chạy trên Ops: thuộc hàng khác.
- Nới ngưỡng hay trần của bất kỳ job nào, kể cả `scripts/dead-man.test.mjs`.

## Coverage

- Trục trạng thái lịch S16: vắng · chạy lại chưa có dòng · chạy lại đã có dòng [thước CE: mục «Bảng phủ» của design doc] — AC-2, AC-3.
- Trục job: S16 · 19 job còn lại [thước CE: bảng viết tay trong `scripts/canh-bao-job.test.mjs`] — AC-1, AC-2.
- Trục phạm vi tệp: bốn tệp được sửa · mọi tệp khác [thước CE: danh sách tệp viết trước trong AC-4] — AC-4.

## Notes

- Chữ của hai hồ sơ đã ký giữ nguyên trong hồ sơ của chúng, là chữ của thời điểm ký. Phép đo của `theo-doi-job-db-tu-len` đếm cứng 25 dòng của hai bảng, nên sẽ đỏ nếu ai
  ghim lại hồ sơ ấy; hàng này không sửa nó.
- Dòng «chưa theo dõi» chỉ nằm trong nhật ký, không mở issue. Ai bật lại lịch phải tự thêm dòng.
- Mọi phép đo ở đây không đụng DB. AC-2 chạy trên Mac mini vì cần đọc lịch thật của máy thu.
- Ngoài-1 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Lần sau ai thêm job hay đổi ngưỡng cảnh báo cho đúng quy trình thì kiểm tra tự động vẫn báo đỏ, dưới tên của việc gỡ lịch S16, và thay đổi đó bị kẹt cho tới khi sửa thêm một chỗ không được hướng dẫn. — `scripts/canh-bao-bo-lich-s16.test.mjs`
- Ngoài-2 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Nếu bật lại lịch S16 theo đúng sổ tay thì cảnh báo vẫn làm việc, nhưng không còn phép kiểm nào bảo đảm rằng lượt kết thúc theo kiểu được bỏ qua sẽ không gây báo động giả. — `docs/ops/canh-bao-day.md`
- Ngoài-3 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Nếu sau này lệnh kiểm ghi trong sổ tay bị viết sai, kiểm tra tự động không phát hiện, và người bật lại lịch có thể bỏ sót lượt chạy hỏng đầu tiên. — `scripts/canh-bao-bo-lich-s16.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Khi chạy phép kiểm phạm vi ở chỗ khác với nhánh của việc này, nó vẫn báo đạt dù có thể đã có tệp ngoài phạm vi bị sửa, khiến người duyệt yên tâm nhầm. — `_acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.mjs`
- Ngoài-5 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Phép kiểm trên máy thu có thể không thấy một dòng cảnh báo còn nhắc lịch S16 đã gỡ, và báo đạt trong khi nhật ký vẫn còn dòng thừa. — `_acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh`
