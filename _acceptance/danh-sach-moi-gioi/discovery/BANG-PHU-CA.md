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

## Đếm lại sau NG0, theo bảng NG1 (18/12)

- Lệnh: `probes/dem-phu-ca.mjs` ở sha `5a5fb83444c101f652910a37ce466258e315153a`, chạy trên M5 lúc `2026-12-18T05:05Z` (giờ M5
  báo), qua `db/db-thu.sh` trên DB lượt; DB lượt tự xoá sau lượt, mã thoát 0.
- Dữ liệu: bản chép DB máy thu lúc `2026-12-13T07:27:50Z`; lượt nạp cuối 2026-12-13 14:14 giờ VN. Bản chép sau lúc NG0 vào
  main (`b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c`, 2026-12-06 00:53 giờ VN).
- NG1 chạy trên chính DB lượt ấy (`as_of` 2026-12-13, 6,2 giây), nên mọi số dưới đây theo đúng định nghĩa NG1: môi giới là
  `n_offers_active + n_offers_unknown >= 5`; mức liên hệ là `contact_level`.
- Bảng liên hệ đếm mọi dòng NG1, gồm cả người 0 tin. Người 0 tin đếm riêng ở dòng dưới.
- Bản thô 73 dòng nằm ở M5, ngoài kho.

| Chiều lọc | Giá trị | S03 | S05 | S06 | Đổi so với 05/12 |
|---|---|---|---|---|---|
| Liên hệ × môi giới | môi giới · số xác minh | 5 | 0 | **6.397** | S06 từ 0 lên 6.397: NG0 gộp người đăng với người mang số |
| | môi giới · số suy ra | 369 | 0 | 5 | S06 từ 5.397 xuống 5 (chuyển sang xác minh) |
| | môi giới · chưa có số | 58 | 0 | 652 | |
| | người thường · số xác minh | 832 | 21 | 9.488 | |
| | người thường · số suy ra | 523 | 16 | 8 | |
| | người thường · chưa có số | 285 | 0 | 28.074 | |
| Người 0 tin | có dòng NG1, 0 tin | 827 | 13 | 2 | S06 từ 13.737 xuống 2 (NG0 gộp) |
| | không có dòng NG1 | 0 | 0 | 0 | |
| Hoạt động | môi giới có tin mới 30 ngày / môi giới | 416 / 432 | 0 / 0 | 5.997 / 7.054 | |
| Khu chính của môi giới | phường: môi giới · gọi được | 414 · 360 | — | 7.021 · 6.389 | |
| | thị trường (mã cấp thị trường): môi giới · gọi được | 2 · 1 | — | — | |
| | không khu: môi giới · gọi được | 16 · 13 | — | 33 · 13 | |
| Phường, dự án | phường có môi giới gọi được | 12 | 0 | 206 | S06 từ 189 lên 206 |
| | dự án có môi giới gọi được | 6 | 0 | 279 | S06 từ 267 lên 279 |
| Cỡ lọc | phường nhiều tin sống nhất (`vn-hcmc-long-binh`) | 9.815 tin sống · 1.214 người · 485 môi giới (ba nguồn) | | | từ 8.026 tin, 1.086 người |
| Nhiều phường | người có tin sống ở nhiều phường | 11.858 (ba nguồn) | | | từ 10.733 (chỉ S06) |
| | người có tin sống mà không phường nào («chưa biết khu») | 1.301 (ba nguồn) | | | định nghĩa của AC-3 |

«Gọi được» là môi giới có số xác minh hoặc số suy ra.

### Điều đổi so với bảng 05/12

- Ô «Sẵn sàng gọi · số xác minh» sau NG0 là **6.402** (S03 5, S06 6.397). Ô «Sẵn sàng gọi · số suy ra» là **374** (S03 369,
  S06 5).
- Lực chính đổi từ mức suy ra sang mức xác minh. Lý do: NG0 gộp người đăng tin S06 với người mang số, nên số trên tin thành bí danh
  `sdt` sống của chính người ấy.
- Người 0 tin S06 gần như hết (2 người). Lọc «ẩn người 0 tin» chủ yếu còn tác dụng với S03 (827 người) và S05 (13 người).
- S05 vẫn không có môi giới: Hỏi-4 giữ nguyên.
- Chưa đếm lại ở lượt này: trung vị, p90 môi giới mỗi phường và số phường 0 môi giới. Các số đó vẫn theo bảng 05/12. Thời gian câu
  lọc phường đo ở E14 trên M5, không đo ở lượt đếm.

## Mốc gốc theo NG1, trước NG0 (18/12)

- Lệnh: `probes/dem-phu-ca.mjs` ở sha `5a5fb83444c101f652910a37ce466258e315153a`, chạy trên M5. DB tạm `oneinvest_suite_ng3moc` khôi
  phục từ bản dump DB máy thu tạo `2026-12-05 03:23 UTC`; mã thoát 0; DB tạm đã xoá.
- Dữ liệu trong bản dump chỉ tới lượt nạp 28/11 15:44 giờ VN, trước lúc NG0 vào main. NG1 chạy trên chính DB tạm (`as_of`
  2026-11-28, 3,5 giây).
- Bản dump ít dòng hơn bản chép 09/12 từ 13 tới 18% ở bốn bảng lõi, khớp với khoảng 11 ngày nạp thêm.
- Giới hạn: migration 001 không áp lại được lên schema về sau, và bản dump không có sổ migration. M5 chỉ kiểm đủ chín bảng lệnh đếm
  cần, rồi lệnh tự áp thêm 151.

| Chiều lọc | Giá trị | S03 | S05 | S06 |
|---|---|---|---|---|
| Liên hệ × môi giới | môi giới · số xác minh | 5 | 0 | **0** |
| | môi giới · số suy ra | 284 | 0 | 4.738 |
| | môi giới · chưa có số | 59 | 0 | 1.301 |
| | người thường · số xác minh | 658 | 21 | 13.223 |
| | người thường · số suy ra | 422 | 16 | 8.494 |
| | người thường · chưa có số | 244 | 0 | 21.614 |
| Người 0 tin | có dòng NG1, 0 tin | 653 | 13 | 13.223 |
| Hoạt động | môi giới có tin mới 30 ngày / môi giới | 344 / 348 | 0 / 0 | 5.733 / 6.039 |
| Khu chính của môi giới | phường: môi giới · gọi được | 334 · 279 | — | 6.012 · 4.738 |
| | mã cấp thị trường · không khu | 2 · 12 | — | 0 · 27 |
| Phường, dự án | có môi giới gọi được | 10 phường · 6 dự án | 0 | 176 phường · 247 dự án |
| Cỡ lọc | phường nhiều tin sống nhất (`vn-hcmc-long-binh`) | 7.229 tin sống · 1.000 người · 386 môi giới (ba nguồn) | | |
| Nhiều phường, chưa biết khu | 9.841 · 1.068 (ba nguồn) | | | |

- Mốc gốc ô «Sẵn sàng gọi · số xác minh» theo NG1 là **5** (cả năm ở S03), sau NG0 là **6.402**. Số 2 của bảng 05/12 đếm bằng câu
  thay thế nên không dùng làm mốc.
- 13.223 người S06 «số xác minh» đều có 0 tin: đó là người mang số chưa gộp với người đăng. Sau NG0 còn 2 người như vậy. Việc này
  khớp với lời giải thích ở bảng 05/12.
