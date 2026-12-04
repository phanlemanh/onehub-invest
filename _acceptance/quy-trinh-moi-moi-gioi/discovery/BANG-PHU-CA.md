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
