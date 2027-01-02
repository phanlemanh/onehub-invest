---
schema_version: 1
slug: bieu-do-chuan-dau-ra-theo-ngay
feature: "Người vận hành mở Ops và thấy mỗi nguồn đang thu một đường số thu theo ngày, kèm mức phải có và ngày nào lệch chuẩn nào, để tự biết số đúng hay sai"
owner: phanlemanh
stage: held
verdict: release
decided_by: Mạnh
decided_at: 2027-01-02T02:04:46Z
---

# Phiên nghiệm thu: BT34 biểu đồ số thu theo ngày

Cờ vàng 1: chưa lái-thử. Hồ sơ không có `stranger-drive.md`, nên điều kiện «sản phẩm thật đã chạy» đọc từ lượt đo trên Ops máy chủ lúc 2026-12-30T14:22:36Z, không từ nhật ký vấp.

Cờ vàng 2: chấm kín không còn kín hoàn toàn. Trước phiên, Mạnh đã nhận ảnh chụp trang Thu thập, số tổng (7/7 nguồn, 406 điểm, lệch 0) và bốn điều máy đọc được từ hình.

## Ngưỡng đã khai tại Cổng Đáng (CHÉP NGUYÊN VĂN — cấm sửa sau khi thấy số)

- Câu hỏi phép đo trả lời: đã đạt «Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi» chưa?
- Kết quả nào là SỐNG: Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi
- Kết quả nào là CHẾT: chưa đạt «Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi» khi hết timebox
- Timebox: 10/01/2027

## Người dự

| Tên | Vai | Đại diện cho ai |
|---|---|---|
| Mạnh | Chủ sản phẩm, người ký | Người vận hành đọc số thu theo ngày |

## Chấm kín (thu TRƯỚC mọi thảo luận chung)

| Người | Điểm/nhận xét kín | Sẽ dùng hình này khi nào |
|---|---|---|
| Mạnh | Không cho điểm số. Nhận xét (2027-01-02T02:04:46.743Z, nguyên văn): «tự biết số đúng hay sai» | «xem số thu mỗi sáng» |

## Thảo luận sau khi đã chấm

Không có thảo luận chung: phiên chỉ có một người dự. Câu trả lời đi theo dòng máy soạn sẵn kèm khuyến nghị; Mạnh chọn nó thay cho dòng «còn phải đoán ở ___; quyết: lặp thêm» được trình cùng lúc.

## Số đo thật đặt cạnh ngưỡng

Đo trên Ops máy chủ lúc 2026-12-30T14:22:36Z, chỉ đọc hai trang rồi so với dòng đã lưu ở máy thu, khung 60 ngày từ 01/11 tới 30/12.

| Thước | Ngưỡng đã khai | Số đo được | SỐNG/CHẾT |
|---|---|---|---|
| Nguồn đang thu có hình theo ngày kèm mức | mọi nguồn đang thu, từ 0 | 7/7 có hình số thu và hình mức; S03, S08, S09, S10 không có trần số mục nên ghi «không có trần» | SỐNG |
| Mỗi điểm trùng dòng đã lưu của ngày ấy | mọi điểm | Ops máy chủ: 278 điểm trùng, lệch 0. Ops máy thu (E10, 17:08 cùng ngày, đếm cả ngày không có bản): 406 điểm, lệch 0 | SỐNG |
| Ngày không có số hiện là trống, không vẽ thành 0 | 0 ngày vẽ sai | 156 ngày không có bản thu đều để trống; số 0 chỉ hiện ở ngày có lượt chạy mà ra 0 mục | SỐNG |
| Ngày lệch có dấu và tên chuẩn | mọi ngày lệch | S01 lệch «đủ» hai ngày 29/12, 30/12: đủ hai dấu, có tên chuẩn ở đầu hình | SỐNG |
| Mạnh nhìn bản mẫu ở Cổng Phạm vi | có | Mạnh duyệt phạm vi 26/12 trên bản mẫu | SỐNG |
| Người vận hành nhìn hình mà tự biết số đúng hay sai | Không khai thành ngưỡng ở Cổng Đáng; là câu giao của hàng | Không có thước máy; nhận xét của Mạnh: «tự biết số đúng hay sai» | Đạt theo lời người dự |

Giới hạn khi đọc số: dấu bốn chuẩn và hình mức mới có hai ngày, vì chỉ được đo từ 29/12.

## Quyết định Cổng Giá trị

- **verdict = release.** Mạnh gõ: «BT34 nhìn hình: tự biết số đúng hay sai; sẽ dùng khi: xem số thu mỗi sáng; quyết: giao rộng». Mọi ngưỡng đã khai đều SỐNG, và câu giao của hàng có lời người dự xác nhận.
- Bước kế: khối đã chạy trên Ops máy thu và Ops máy chủ từ khi PR #914 và #919 vào `main`, nên không có bước phát hành nào thêm.
