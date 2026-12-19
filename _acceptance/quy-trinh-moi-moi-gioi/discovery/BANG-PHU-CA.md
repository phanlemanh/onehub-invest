# NG7 quy-trinh-moi-moi-gioi — bảng phủ ca (discovery, trước Cổng Đáng)

Soạn trước theo phán GS 05/12. Chưa có hợp đồng: bảng này là đầu vào cho S1 khi anh Mạnh gõ «NG7: build».

- Nguồn số: DB máy thu `oneinvest` :5433, đếm ngày 05/12 (giờ VN) sau mốc `2026-12-04T21:13:08Z` (`date -u`).
- Chỉ đọc: mỗi lượt chạy trong `BEGIN READ ONLY`, `statement_timeout` 20 giây; câu lâu nhất 3,5 giây (nhóm theo dự án).
- Luật đếm giống bảng phủ ca NG3 (cùng luật của thiết kế NG1). «Gọi được» là môi giới (≥ 5 tin sống) có mức liên hệ
  `xac_minh` hay `suy_ra`.

## Bảng phủ ca

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Cỡ bảng tiếp cận lúc đầu | môi giới gọi được, cả ba nguồn | 5.739 (S03 342, S06 5.397, S05 0) | NG7 bảng tiếp cận, NG8 |
| | trong đó mức xác minh | 2 | thước «Đã liên hệ tuần này» |
| | sau NG0 | đổi, chưa đo (13.737 người S06 mang số sẽ gộp vào người đăng) | S1 đếm lại sau NG0 |
| Nhóm theo phường (khu chính) | số nhóm có người gọi được | 192 | Ops giao người phụ trách |
| | người mỗi nhóm: trung vị · p90 · lớn nhất | 12 · 88 · 270 | cỡ một lượt giao |
| | tổng người có phường | 5.722 (17 người gọi được không có phường) | nhóm «chưa biết khu» |
| Nhóm theo dự án (dự án chính) | số nhóm | 269 | Ops giao theo dự án |
| | người mỗi nhóm: trung vị · p90 · lớn nhất | 2 · 8 · 265 | phần lớn nhóm dự án rất nhỏ |
| | tổng người có dự án | 1.262 / 5.739 | 4.477 người không thuộc nhóm dự án nào |
| Thị trường (người gọi được) | TP HCM · Hà Nội · Đà Nẵng · Hưng Yên · Hải Phòng · không khu | 4.953 · 325 · 438 · 5 · 0 · 18 | nhóm cấp thị trường |
| Người phụ trách (tài khoản Ops trên máy thu) | admin · ops · viewer · user | 4 · 1 · 1 · 1 | chỉ admin, ops được giao, ghi |
| Nhật ký thao tác | `ops_audit` có sẵn: 8.698 dòng, `env` toàn `local` | 0 dòng tiếp cận hôm nay | AC «mọi thao tác ghi ops_audit» |
| Người «không liên hệ» | trạng thái chưa có cột, chưa có bảng | 0 | NG6, NG8, mọi danh sách xuất |
| Trạng thái tiếp cận | chưa có bảng | 0 | ô «Đã liên hệ tuần này» từ 0 |

Số tài khoản chỉ đếm theo vai, không đọc email (hồ sơ người dùng app là tầng A).

## Điều bảng này cho thấy, viết cho S1

- Bảng tiếp cận lúc đầu khoảng 5,7 nghìn dòng (5.739), tức một dòng cho mỗi môi giới gọi được. Số này sẽ tăng sau NG0.
- Nhóm theo phường đều tay hơn (trung vị 12 người). Nhóm theo dự án lệch: trung vị 2 người, nhưng một nhóm 265 người, và 78 %
  người gọi được không thuộc dự án nào. Giao theo dự án thì cần nhóm phụ «không dự án».
- Máy thu hôm nay chỉ có 1 tài khoản vai `ops` và 4 vai `admin`. Danh sách người phụ trách là danh sách rất ngắn.

## Câu hỏi đề xuất cho Cổng Phạm vi NG7

- Hỏi-1, bảng tiếp cận ghi ở đâu: máy thu (local) hay cloud (Supabase). Đây là câu phải hỏi, em không tự chốt.
  - Ghi ở máy thu thì đội vận hành từ xa không ghi được.
  - Ghi trên cloud thì cần lời riêng về DDL và về lượt ghi dữ liệu.
  - Mục 66 có câu «quy trình mời đặt trong /ops»; ROADMAP ghi «chốt ở Cổng Phạm vi của NG7».
- Hỏi-2, đơn vị giao việc: theo phường, theo dự án, hay theo danh sách lọc của NG3.
  - Khuyến nghị: theo danh sách lọc của NG3, vì một lần lọc đã gồm cả khu lẫn dự án.
- Hỏi-3, «không liên hệ»: ai được đánh dấu, có đảo lại được không, và có lan sang người khác dùng chung số không. Bảng NG2 đếm 15
  số dùng chung giữa 30 người.
- Hỏi-4, các nấc trạng thái tiếp cận cần chốt tên trong `CONTEXT.md` cùng commit.
- Hỏi-5, thước «Đã liên hệ tuần này»: tuần theo giờ VN, bắt đầu thứ Hai, đếm người chứ không đếm cuộc gọi.

## Chưa đếm, để S1

- Số cuộc gọi đội làm được mỗi ngày: chưa có số, cần anh Mạnh hoặc đội vận hành cho.
- Cỡ bảng sau NG0.

## Đếm lại sau NG0 (19/12, trước Cổng Phạm vi)

- Mốc đếm `2026-12-19T13:12:20Z` (`date -u`), sau lúc NG0 vào main (`b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c`, 2026-12-06
  00:53 giờ VN) và sau NG1, NG2, NG3 (main `c0a0d90de`).
- DB máy thu `oneinvest` :5433, mỗi lượt trong `BEGIN READ ONLY`, `statement_timeout` 20 giây, mọi câu dưới một giây. Bảng NG1
  `party_activity_stats` có `as_of` 2026-12-19, 50.474 dòng.
- Định nghĩa theo NG1, như bảng NG3 đếm lại 18/12: môi giới là `n_offers_active + n_offers_unknown >= 5`, người còn
  `status = 'active'`; «gọi được» là `contact_level` `xac_minh` hay `suy_ra`.

| Chiều | Giá trị | Số | Đổi so với 05/12 |
|---|---|---|---|
| Cỡ bảng tiếp cận | môi giới gọi được, ba nguồn | **7.272** (S03 411 · S06 6.861 · S05 0) | từ 5.739 |
| | mức xác minh · mức suy ra | 6.858 (S03 5 · S06 6.853) · 414 (S03 406 · S06 8) | xác minh từ 2 lên 6.858 (NG0) |
| Nhóm theo phường | số nhóm · trung vị · p90 · lớn nhất | 212 · 13 · 103 · 324 | từ 192 · 12 · 88 · 270 |
| Khu chính | phường · mã cấp thị trường · không khu | 7.239 · 2 · 31 | |
| Nhóm theo dự án | số nhóm · trung vị · p90 · lớn nhất | 351 · 2 · 8 · 315 | từ 269 · 2 · 8 · 265 |
| | người có dự án chính | 1.646 / 7.272 (5.626 không dự án) | |
| Người phụ trách | admin · ops · viewer · user | 4 · 1 · 1 · 1 | không đổi |
| `ops_audit` | dòng · `env` · dòng `outreach.*` | 11.086 · toàn `local` · 0 | từ 8.698 |
| Bảng tiếp cận | `party_outreach` | chưa có | không đổi |

### Lệch 17 / 18 của bảng 05/12

- Bảng 05/12 đếm «không phường» qua khu chính của câu thay thế (17) và «không thị trường» qua thị trường của tin (18) — hai câu
  khác nhau, nên tập «không thị trường» không nằm trong tập «không phường». Bảng NG3 18/12 đã ghi câu thay thế ấy không dùng làm
  mốc.
- Đếm theo một cột của NG1 (`main_area_id`) thì hai tập lồng đúng: 31 người không khu chính (cũng là không thị trường) cộng 2
  người khu chính ở mã cấp thị trường thành **33 người không phường**. 31 ⊂ 33.
- NG7 dùng định nghĩa này cho nhóm «không phường» khi giao theo lọc.

### Số dùng chung (cho Hỏi-3)

«Số của người» là hợp của bí danh `sdt` còn sống (`registry_aliases`, mức xác minh của NG1) và phát biểu `sdt` chưa rút
(`party_contacts`, mức suy ra: 836 `so_tren_tin`, 155 `so_trong_bai`, đều `observed`). Chỉ người `active`.

| Đếm | Số |
|---|---|
| Số dùng chung giữa ≥ 2 người | **787** số, mỗi số đúng 2 người (1.574 người), cả 787 đều S03 |
| Dùng chung chỉ qua bí danh, hay chỉ qua phát biểu | 0 · 0 |
| Phía bí danh (số xác minh của người ấy) | 787 người, 0 môi giới |
| Phía phát biểu (số suy ra trên bài) | 755 người, trong đó **297 môi giới gọi được** (mức suy ra) |
| Cặp hai môi giới gọi được cùng một số | **0** |
| S06 | 0 số dùng chung (NG0 đã gộp người đăng với người mang số) |

- Mỗi số dùng chung nối một môi giới S03 mang số trên bài với một người S03 khác giữ đúng số đó làm bí danh — cùng kiểu cặp mà
  NG0 đã gộp ở S06, chưa gộp ở S03.
- Hệ quả cho cờ lan theo số (khuyến nghị Hỏi-3): hôm nay cờ trên một môi giới loại thêm đúng 1 người không phải môi giới (ẩn nút
  gọi trên hồ sơ người ấy), và **loại thêm 0 người** khỏi bảng kéo thả, tập giao và ô «Sẵn sàng gọi». Cờ trên người giữ bí danh
  thì môi giới mang số ấy trên bài bị loại khỏi danh sách: lan qua số suy ra là đường duy nhất chặn được việc gọi lại người đã từ
  chối ở 297 môi giới này.
- Số 15 số / 30 người của bảng NG2 thay bằng bảng này.
