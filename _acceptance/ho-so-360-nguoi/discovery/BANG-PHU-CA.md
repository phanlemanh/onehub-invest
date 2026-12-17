# NG2 ho-so-360-nguoi — bảng phủ ca (discovery, trước Cổng Đáng)

Soạn trước theo phán GS 05/12. Chưa có hợp đồng: bảng này là đầu vào cho S1 khi anh Mạnh gõ «NG2: build».

- Nguồn số: DB máy thu `oneinvest` :5433. Chỉ đọc: mỗi lượt chạy trong `BEGIN READ ONLY`, `statement_timeout` 20 giây; câu lâu
  nhất 717 ms. Lúc đếm `2026-12-04T21:13:08Z` (giờ lấy từ `date -u`).
- Người cuối là `parties.status = 'active'`. Vai sống là `party_roles.role = 'nguoi_dang' AND retracted_at IS NULL`.
- Tin nối theo luật của NG1: `sale_offer_records.source || ':' || originating_system_key = party_roles.subject_key`.
- Bảng tổng hợp NG1 (`party_activity_stats`, `party_activity_weeks`) chưa có trên máy thu. Mọi số dưới đây đếm thẳng từ bảng gốc.
  Khi viết mã, trang phải đọc số của NG1 (luật 10), không tính lại.

## Bảng phủ ca

| Vùng trên hồ sơ | Chiều × giá trị | S03 | S05 | S06 | Ai đọc phía sau |
|---|---|---|---|---|---|
| Toàn bộ | người cuối | 1.853 | 37 | 53.709 | NG3, NG7 |
| | môi giới (≥ 5 tin sống) | 410 | 0 | 6.467 | NG3, NG7 |
| | 0 tin | 727 | 13 | 13.737 | NG3 ẩn người 0 tin |
| | người đã gộp (`merged`, mở khoá cũ) | 6 | 0 | 0 | NG2 chuyển hướng hay báo |
| 1 Thẻ đầu | có tên | 1.303 | 32 | 39.971 | Ops gọi |
| | có SĐT số gốc | 734 | 21 | 13.737 | Ops gọi, NG3 «Sẵn sàng gọi» |
| | môi giới có SĐT gắn đúng mình | 2 | 0 | 0 | thước mốc MSB (NG0 nâng) |
| | có tài khoản nguồn | 1.117 | 16 | 39.972 | — |
| | chỉ SĐT băm đời trước | 0 | 0 | 0 | ngoài phạm vi (0 dòng) |
| | không bí danh nào | 1 | 0 | 0 | NG2 ghi «chưa biết» |
| | Zalo | — | — | — | ngoài phạm vi (NG4) |
| 2 Hàng số | bảng NG1 có · vắng | vắng | vắng | vắng | NG2 ghi «chưa có số tổng hợp» khi vắng |
| 4 Danh sách tin | vai sống | 12.831 | 58 | 168.636 | NG2 |
| | vai nối được tin | 12.831 (100 %) | 58 | 168.636 (100 %) | NG2 |
| | tin sống · nghỉ | 10.994 · 1.837 | 30 · 28 | 168.636 · 0 | NG2 lọc trạng thái |
| | người > 200 tin (trần `TIN_TOI_DA`) | 5 | 0 | 3 | NG2 ghi «xem thêm» |
| | vai đã rút | 6 | 0 | 0 | NG2 bằng chứng |
| 3 Vùng hoạt động | tin có phường | 12.212 | 26 | 165.590 | bản đồ, bảng phường |
| | tin có toạ độ | 0 | 0 | 168.570 | S03, S05 chỉ vẽ được theo vùng phường |
| | người có tin · 0 phường · 1 phường · nhiều phường | 1.126 · 115 · 946 · 65 | 24 · 13 · 10 · 1 | 39.972 · 1.060 · 28.179 · 10.733 | NG2 ghi «chưa biết» khi 0 phường |
| | phường đang dùng · có hình | 339 · 335 (cả ba nguồn) | | | 4 phường không vẽ được |
| | dự án | theo NG1: 4.787 người có dự án, 447 hoà | | | NG2 bảng dự án, NG3 lọc |
| 6 Chân dung | tin bán · thuê dài hạn | 5.217 · 7.273 | 48 · 10 | 69.346 · 99.290 | NG2 |
| | loại nhà chưa biết (trên vai) | 1.274 | 28 | 0 | NG2 ghi «chưa biết» |
| | tin thiếu giá (trên vai) | 26 | 2 | 0 | khoảng giá NG1 bỏ qua |
| 5 Lịch sử | tin thấy sớm nhất → muộn nhất | 19/10 → 04/12 | 21/10 | 03/09 → 04/12 | 13 tuần của NG1; S03 chưa đủ 13 tuần |
| 7 Bằng chứng | `source_field` · `fact` | 12.331 | 22 | 168.636 | NG2 nhãn bằng chứng |
| | `parser` · `observed` | 68 | 8 | 0 | NG2 |
| 8 Người liên quan | SĐT số gốc dùng chung giữa người cuối | 15 số, 30 người (cả ba nguồn) | | | NG2 «có thể cùng người» |
| | khoá tin nhiều người | theo NG1: 77 khoá | | | NG2 |

Ngày «thấy sớm nhất, muộn nhất» đọc từ `first_seen`, `last_seen` theo giờ Việt Nam (DB trả mốc 17:00Z ngày hôm trước).

## Điều bảng này cho thấy, viết cho S1

- Danh sách tin nối được 100 % vai sống ở cả ba nguồn, nên danh sách tin bấm được không cần ca «tin không nối được».
- S03 và S05 không có toạ độ tin, nên bản đồ vùng hoạt động phải tô theo phường. Riêng S06 vẽ được điểm.
- Khoảng 2,7 % người S06 có tin mà 0 phường (1.060 / 39.972), S03 khoảng 10 %. Vùng hoạt động cần lời «chưa biết» thật.
- Hầu hết người 0 tin của S06 (13.737) chính là những người chỉ mang số. Sau khi NG0 gộp, số này đổi. S1 phải đếm lại sau khi NG0
  vào main, trước Cổng Phạm vi.
- S05 không có môi giới nào (0 người ≥ 5 tin). Tiêu chí «mở một môi giới bất kỳ của S03, S05, S06» cần sửa lời ở Cổng Phạm vi:
  với S05, chọn người có tin.
- 6 người S03 đã gộp. Khoá cũ của họ cần một lối: chuyển sang người cuối, hoặc báo đã gộp.

## Chưa đếm, để S1

- Dự án theo người: đọc từ bảng NG1 khi có. Hôm nay dùng số của hợp đồng NG1 (đếm 01/12).
- Trang đích khi bấm một tin: `/listing/[id]` (Invest, chỉ tin hiển thị được) hay `/ops/deals/[offerId]` (Ops). S1 chọn và ghi
  lý do.

## Đếm lại sau NG0 (trước Cổng Phạm vi)

- Lúc đếm `2026-12-17T22:18:46Z` (giờ DB, `now()`), chỉ đọc, mỗi lượt `BEGIN READ ONLY`, `statement_timeout` 20 giây.
- NG0 vào main ở `b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c` (PR 706) lúc `2026-12-05T17:53:15Z`. Mốc đếm muộn hơn: được trình.
- Bảng NG1 đã có trên máy thu: `party_activity_stats` đủ dòng cho mọi người cuối (2.191 · 37 · 47.167), `as_of` 18/12, một lượt;
  `party_activity_weeks` 87.467 dòng cho 48.497 người.
- Chuỗi gộp: 0 chuỗi nhiều bậc; 0 vai sống nằm trên khoá đã gộp; khoá đã gộp giữ bí danh `sdt` (17.692), `ten` (2),
  `tai_khoan_nguon` (1).

| Vùng | Chiều × giá trị | S03 | S05 | S06 | Đổi so với 04/12 |
|---|---|---|---|---|---|
| Toàn bộ | người cuối | 2.191 | 37 | 47.167 | S06 giảm vì NG0 gộp người mang số |
| | đã gộp | 6 | 0 | 17.687 | S06 mới |
| | môi giới (NG1 active + unknown ≥ 5) | 459 | 0 | 7.370 | |
| | 0 tin | 883 | 13 | 2 | S06 từ 13.737 xuống 2 |
| | trên 200 tin | 11 | 0 | 9 | |
| 1 Thẻ đầu (bí danh trên người và mọi khoá gộp vào người) | có tên | 1.485 | 32 | 47.164 | |
| | có SĐT | 893 | 21 | 17.689 | chỉ đọc bí danh của chính người: S06 còn 2 |
| | môi giới có SĐT | 5 | 0 | 6.752 | thước mốc MSB |
| | có tài khoản nguồn | 1.299 | 16 | 47.165 | |
| | không bí danh nào | 1 | 0 | 0 | |
| | NG1 `contact_level` xac_minh · suy_ra · khong | 893 · 952 · 346 | 21 · 16 · 0 | 17.689 · 21 · 29.457 | |
| 4 Danh sách tin | vai sống · đã rút | 16.937 · 6 | 30 · 0 | 208.714 · 0 | |
| | vai nối được tin | 100 % | 100 % | 100 % | |
| | tin sống · nghỉ | 15.508 · 1.861 | 30 · 28 | 208.714 · 0 | |
| 3 Vùng hoạt động | tin có phường | 16.446 | 26 | 205.056 | |
| | tin có toạ độ | 0 | 0 | 208.633 | |
| | người có tin sống · 0 · 1 · nhiều phường | 1.184 · 125 · 996 · 63 | 24 · 13 · 10 · 1 | 47.165 · 1.253 · 33.488 · 12.424 | |
| | người nhiều vai nhất · câu phân rã | | | 12.504 vai · 108–113 ms | từ 9.161 vai, 133 ms |
| 6 Chân dung | tin bán · thuê dài hạn | 7.521 · 9.848 | 48 · 10 | 82.799 · 125.915 | |
| | loại nhà chưa biết · thiếu giá (trên vai) | 2.866 · 31 | 57 · 2 | 0 · 0 | |
| 7 Bằng chứng | `source_field` · `fact` | 16.869 | 22 | 208.714 | |
| | `parser` · `observed` | 68 | 8 | 0 | |
| S05 riêng | người có tin sống · nhiều nhất · từ 3 tin | 24 · 3 tin · 2 người | | | không đổi |

Điều số mới đổi cho thiết kế: sau NG0, số của người S06 nằm ở bí danh của khoá người mang số đã gộp vào họ, không ở chính
người. Thẻ liên hệ chỉ đọc bí danh của chính người thì 17.687 người S06 (6.752 môi giới) hiện «chưa biết» ở ô số, trong khi
hàng số NG1 ghi họ `xac_minh`. Thẻ liên hệ và bảng bí danh phải đọc theo chuỗi gộp như NG1 (`430_party_activity_stats.sql`).
