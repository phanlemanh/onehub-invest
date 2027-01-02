# Hình tại điểm quyết định: GT22 tin S03 ngừng rao

Ngưỡng N5: từ ba bước nối tiếp hoặc từ hai nhánh rẽ thì cần hình.

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1: ẩn luôn khỏi danh sách tin Invest và API, hay chỉ bỏ khỏi Căn giá tốt | 2 nhánh rẽ, 5 nơi hiện | `hoi-1-tin-hien-o-dau` |
| Giữ ngưỡng 21 ngày, chỉ áp cho S03, và trừ thời gian kênh đứt khỏi ngày im | 4 bước nối tiếp, 2 nhánh rẽ | `vong-doi-tin-s03` |
| Bỏ tin lúc chấm hạng bằng một lý do mới, không đưa trạng thái chào lên cloud | dưới ngưỡng: 2 bước, 1 nhánh | không |
| Giữ dải diện tích theo dự án như cũ | dưới ngưỡng: 0 bước, 1 nhánh | không |
| Không đổi trung vị giá và tỉ suất ở trang khu vực | dưới ngưỡng: 0 bước, 1 nhánh | không |
| Không đổi ô «Tin đang rao» ở hồ sơ người bán | dưới ngưỡng: 0 bước, 1 nhánh | không |
| Áp 085 và 192 trong một giao dịch, lùi bằng bỏ ngưỡng rồi chạy lại | dưới ngưỡng: 2 bước, 1 nhánh | không |
| Bỏ đặc tả UX, bỏ design-pass | dưới ngưỡng: 0 bước, 1 nhánh | không |

Kê từ sổ quyết định chờ duyệt. Phần Coverage không có dòng `[GIẢ ĐỊNH]`; phản biện không có mục nào để người xử.

## Đề bài `hoi-1-tin-hien-o-dau`

- Loại: bảng so hai lối, mỗi lối một cột; hàng là nơi hiện tin.
- Hàng: Căn giá tốt (Ops, Invest) · trung vị giá dùng để chấm hạng · danh sách tin Invest · API tin rao · Ops. Lối «Ẩn luôn» (khuyên): mất khỏi bốn nơi đầu. Lối «Chỉ bỏ khỏi Căn giá tốt»: còn ở danh sách tin Invest và API, nhưng mất tên dự án trên danh sách. Ops vẫn mở được tin ở cả hai lối, kèm lý do.
- Số cạnh ô, đo lúc 13:27 ngày 30/12, phần S03: danh sách tin Invest thuê 3.073 → 2.413, bán 3.093 → 2.388; API 23.847 → 11.186; Căn giá tốt ở Ops thuê 1.801 → 992, bán 725 → 378.
- Liên quan: AC-4, AC-5, AC-6, AC-7.

## Đề bài `vong-doi-tin-s03`

- Loại: máy trạng thái hai trạng thái «Đang rao», «Ngừng rao».
- Đang rao → Ngừng rao khi im quá 21 ngày; ngày im không tính lúc cả kênh S03 đứt (hai bài liền nhau cách nhau từ 6 giờ). Ví dụ: im 25 ngày, kênh đứt 5 ngày thì vẫn đang rao; im 27 ngày, kênh đứt 5 ngày thì ngừng rao.
- Ngừng rao → Đang rao khi người bán đăng lại, không ai phải bấm. Tin không bị xoá.
- Số: 23.847 tin đang rao, 12.661 thành ngừng rao, còn 11.186; 103 trên 6.522 lần im (1,6%) có đăng lại sau đó.
- Liên quan: AC-1, AC-2, AC-3, AC-8.

## Cổng 1.5, duyệt kế hoạch: `thu-tu-thi-cong`

- Đếm: 7 bước nối tiếp, 2 chỗ chờ người. Loại: chuỗi việc theo thứ tự, chỗ chờ người tô cam.
- Kho máy thu chỉ đổi ở bước cuối, sau chữ ký Cổng Bằng chứng. Nguồn: `docs/superpowers/plans/2027-01-02-tin-s03-ngung-rao.md`.
