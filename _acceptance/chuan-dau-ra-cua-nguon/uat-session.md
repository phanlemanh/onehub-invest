---
schema_version: 1
slug: chuan-dau-ra-cua-nguon
feature: "Lệnh kiểm chuẩn đầu ra in cho từng nguồn đang thu bốn ô đạt hay không: đúng khuôn theo hợp đồng thu, tươi trong hạn, đủ so với vũ trụ đã khai, trong nhịp và trần đã duyệt; ngưỡng đọc từ sổ nguồn"
owner: phanlemanh
stage: held
verdict: iterate
decided_by: Mạnh
decided_at: 2026-12-26T01:16:14Z
---

# Phiên nghiệm thu: BT21 lệnh kiểm chuẩn đầu ra từng nguồn

Cờ vàng 1: chưa lái-thử. Hồ sơ không có `stranger-drive.md`, nên điều kiện «sản phẩm thật đã chạy» đọc từ lượt chạy thật trên máy thu lúc 2026-12-25T21:13:10Z, không từ nhật ký vấp.

Cờ vàng 2: chấm kín không còn kín hoàn toàn. Tin mời chốt ngưỡng đã trình Mạnh số tổng: 7/7 nguồn được phán, 5/7 đạt cả bốn chuẩn, S02 và S09 lệch.

## Ngưỡng đã khai tại Cổng Đáng (CHÉP NGUYÊN VĂN — cấm sửa sau khi thấy số)

- Câu hỏi phép đo trả lời: đã đạt «Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu» chưa?
- Kết quả nào là SỐNG: Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu
- Kết quả nào là CHẾT: chưa đạt «Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu» khi hết timebox
- Timebox: hết ngày 27/12/2026 (giờ VN)

## Người dự

| Tên | Vai | Đại diện cho ai |
|---|---|---|
| Mạnh | Chủ sản phẩm, người ký | Người vận hành đọc kết quả thu |

## Chấm kín (thu TRƯỚC mọi thảo luận chung)

| Người | Điểm/nhận xét kín | Sẽ gửi cho khách nào, khi nào |
|---|---|---|
| Mạnh | Không cho điểm số. Nhận xét (2026-12-26T01:13:14.742Z, nguyên văn): «Tôi nhìn trên ops và có biểu đồ mới dùng được. Mục đích là tôi phải có cảm nhận số đó đúng hay sai diễn biến theo thời gian, nếu chỉ nhìn vào báo cáo này tôi không thể biết đúng hay sai. Đơn giản Đọc số thì nhìn theo số.» | Không trả lời |

## Thảo luận sau khi đã chấm

Không có thảo luận chung: phiên chỉ có một người dự. Trước nhận xét trên, Mạnh hỏi «Ý là tôi nhìn trên local ops?»; bảng BT21 chỉ in ra terminal, chưa có trên Ops.

## Số đo thật đặt cạnh ngưỡng

Đo trên máy thu lúc 2026-12-25T21:13:10Z, chỉ đọc: `scripts/chuan-dau-ra/chuan-dau-ra.mjs`, mã thoát 1 vì có nguồn lệch (đúng thiết kế).

| Thước | Ngưỡng đã khai | Số đo được | SỐNG/CHẾT |
|---|---|---|---|
| Nguồn đang thu có đủ bốn ô | mọi nguồn đang thu, từ 0 | 7/7 | SỐNG |
| Cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn | đủ từng chuẩn | E1–E9 mã 0 ở lượt ghim 26/12; lượt thật cũng nêu đúng ô lệch của S02 (tươi) và S09 (đúng khuôn) | SỐNG |
| Đầu ra chỉ mang mã S0x | 0 tên thật | bảng của lượt đo chỉ có mã S0x | SỐNG |
| Người vận hành nhìn vào mà biết số đúng hay sai | Không khai ở Cổng Đáng | Không có thước; nhận xét của Mạnh: «không thể biết đúng hay sai» | CHƯA ĐO |

## Quyết định Cổng Giá trị

- **verdict = iterate.** Mạnh gõ «BT21 quyết: lặp thêm». Mọi ngưỡng đã khai đều SỐNG, nhưng ngưỡng chỉ đo lệnh phán được hay không, không đo việc người vận hành dùng được: một con số ở một thời điểm không cho
  biết nó bình thường hay bất thường.
- Bước kế: lệnh BT21 giữ nguyên trên `main`. Mở vòng kế bằng `/feature-loop:feature-loop <mô tả>`, hồ sơ mới: kết quả bốn ô và số của từng nguồn lưu theo ngày, vẽ biểu đồ theo thời gian trên Ops kèm mức phải có,
  để người vận hành thấy số diễn biến ra sao và tự phán đúng hay sai. Hàng ấy chờ giám sát xếp vào lộ trình.
