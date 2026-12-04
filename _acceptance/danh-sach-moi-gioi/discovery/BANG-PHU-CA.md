# NG3 danh-sach-moi-gioi — bảng phủ ca (discovery, trước Cổng Đáng)

Soạn trước theo phán GS 05/12. Chưa có hợp đồng: bảng này là đầu vào cho S1 khi anh Mạnh gõ «NG3: build».

- Nguồn số: DB máy thu `oneinvest` :5433, đếm ngày 05/12 (giờ VN) sau mốc `2026-12-04T21:13:08Z` (`date -u`).
- Chỉ đọc: mỗi lượt chạy trong `BEGIN READ ONLY`, `statement_timeout` 20 giây; câu lâu nhất 2,0 giây (câu dự án, vì đọc
  `offer_project`).
- Luật đếm chép từ thiết kế NG1, vì bảng NG1 chưa có trên máy thu:
  - người cuối `parties.status='active'`; tin nối qua `source || ':' || originating_system_key = subject_key`;
  - tin sống là `offer_status='active'`; môi giới là người có từ 5 tin sống trở lên;
  - mức liên hệ: `xac_minh` khi có bí danh `sdt` sống; `suy_ra` khi chỉ tin mang số; còn lại `khong`;
  - khu chính là phường xuất hiện nhiều nhất trong tin của người; thị trường là cha của phường đó;
  - dự án chính đọc từ `offer_project.status='mot_du_an'`;
  - tuần hoạt động là số tuần (giờ VN) có tin mới trong 13 tuần tới 04/12.
- Số dưới đây chỉ tính người có ít nhất một tin. 14.477 người 0 tin (S03 727, S05 13, S06 13.737) không có trong bảng: NG3 ẩn
  được họ.

## Bảng phủ ca

| Chiều lọc | Giá trị | S03 | S05 | S06 | Ai đọc phía sau |
|---|---|---|---|---|---|
| Loại liên hệ × môi giới | môi giới · xác minh | 2 | 0 | **0** | ô «Sẵn sàng gọi» mức xác minh, NG7 |
| | môi giới · suy ra | 340 | 0 | 5.397 | ô «Sẵn sàng gọi» mức suy ra, NG7 |
| | môi giới · không liên hệ | 68 | 0 | 1.070 | NG3 ẩn khỏi danh sách gọi |
| | người thường · xác minh | 7 | 8 | 0 | NG3 |
| | người thường · suy ra | 444 | 16 | 8.350 | NG3 |
| | người thường · không | 265 | 0 | 25.155 | NG3 |
| Hoạt động | có tin mới 30 ngày (môi giới) | 400 / 410 | 0 | 5.960 / 6.467 | lọc «đang hoạt động», điểm NG1 |
| | tuần hoạt động 1–3 · 4–9 · 10–13 | 833 · 293 · 0 | 24 · 0 · 0 | 35.747 · 4.211 · 13 | lọc hoạt động |
| | S05 không có tin mới 30 ngày | — | 24 / 24 | — | ô rỗng có lời |
| Thị trường (khu chính) | TP Hồ Chí Minh: người · môi giới · gọi được | 608 · 276 · 233 | — | 30.709 · 5.640 · 4.720 | lọc thị trường |
| | TP Hà Nội | 331 · 108 · 91 | 11 · 0 · 0 | 4.513 · 278 · 234 | |
| | TP Đà Nẵng | 1 · 0 · 0 | — | 3.547 · 519 · 438 | |
| | Tỉnh Hưng Yên | 63 · 8 · 5 | — | — | |
| | TP Hải Phòng | — | — | 143 · 1 · 0 | ô gọi được rỗng |
| | không khu | 123 · 18 · 13 | 13 · 0 · 0 | 1.060 · 29 · 5 | lọc khu bỏ qua, cần lời «chưa biết» |
| Phường (khu chính) | phường có người · có môi giới · có môi giới gọi được | 20 · 12 · 12 | 8 · 0 · 0 | 317 · 216 · 189 | lọc phường |
| | môi giới mỗi phường (cả ba nguồn): trung vị · p90 · lớn nhất | 3 · 66 · 323 | | | trang danh sách theo phường |
| | phường có người mà 0 môi giới | 104 / 323 | | | ô rỗng có lời |
| Dự án (dự án chính) | người có dự án · môi giới có dự án | 888 · 385 | 0 · 0 | 4.068 · 1.099 | lọc dự án |
| | dự án có người · có môi giới · có môi giới gọi được | 8 · 7 · 6 | 0 | 326 · 281 · 267 | lọc dự án |
| Trọng số khu, dự án của đợt mời | — | — | — | — | NG3 nhân lúc lọc (mục 66 câu 2) |

Ghi chú về khu: 119 tin S03 mang mã cấp thị trường chứ không phải phường. Người có khu chính là mã đó rơi vào hàng «không khu»
(S03 123 người, so với 115 người không có phường nào ở bảng NG2).

## Điều bảng này cho thấy, viết cho S1

- Ô «Sẵn sàng gọi» mức xác minh hôm nay là 2 (cả hai ở S03). S06 có 13.737 người mang số, nhưng không ai trong số đó có tin, nên
  không ai là môi giới. Ô này chỉ đổi sau khi NG0 gộp người đăng với người mang số. S1 phải đếm lại sau khi NG0 vào main.
- Mức suy ra là lực chính: 5.737 môi giới (S03 340, S06 5.397).
- 10.733 người S06 có tin ở nhiều phường. Vì vậy chọn lọc theo khu chính hay theo mọi phường có tin sẽ cho ra danh sách khác nhau.
- Nhãn UI cho hai mức liên hệ (`xac_minh`, `suy_ra`) chưa có trong `CONTEXT.md`; thêm cùng commit với nhãn.

## Câu hỏi đề xuất cho Cổng Phạm vi NG3

- Hỏi-1, lọc khu: theo khu chính (một người, một phường) hay theo mọi phường người đó có tin.
  - Khuyến nghị: mọi phường có tin.
  - Lý do: đúng câu «khu là bộ lọc» của mục 66; khu chính để xếp hạng.
- Hỏi-2, lọc dự án: cùng câu hỏi như Hỏi-1, cho dự án.
- Hỏi-3, «đang hoạt động»: tính theo có tin mới trong 30 ngày, hay theo từ 4 tuần hoạt động trở lên.
  - Khuyến nghị: tin mới 30 ngày.
  - Lý do: khớp thành phần điểm của NG1.
- Hỏi-4, S05 không có môi giới và không có tin mới 30 ngày. Danh sách S05 hiện rỗng có lời, hay bỏ S05 khỏi bộ lọc nguồn.
- Hỏi-5, thước của hàng («Sẵn sàng gọi» từ 2 lên số đo sau NG0): lấy hai mức xác minh và suy ra riêng, đo sau NG0. Hôm nay mức
  suy ra đã là 5.737.

## Chưa đếm, để S1

- Trọng số khu, dự án của đợt mời: tính lúc lọc, không có số nền.
- Cách xếp theo điểm tiềm năng: đọc `potential_score` của NG1 khi có trên máy thu.
