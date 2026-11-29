# PB22 — trang tin và tin so sánh đếm «nhiều tên» chỉ cho người bán của dòng trả về (design, sự cố)

Hồ sơ: `_acceptance/trang-tin-nhieu-ten-quet-toan-bang/` · GS giao 28/11 18:50Z, ưu tiên hơn PB10.

## 1. Sự cố

GS đo 18:44Z trên bản chạy thật: `/listing/<offer_id>` trả 200 sau **43,3 s** (danh sách `/api/v1/listings` 2,4 s). Cloud có 5–10 câu
`WITH nhieu_ten AS (SELECT seller_ref FROM sale_offers …)` chạy 197–260 s chồng nhau; tải kéo bước swap của sync-cloud qua trần, cloud
đứng từ 16:38Z.

Gốc (`app/src/lib/offers-public.ts` ＠8061db367): `getPublicOffer` và `getOfferComps` dùng `NHIEU_TEN = WITH nhieuTen()` không thu
hẹp → mỗi lượt xem trang tin gom nhóm `GROUP BY seller_ref HAVING count(DISTINCT seller_name)` trên TRỌN `sale_offers` hai lần.
`getPublicOffers` (danh sách) đã thu hẹp bằng `nhieuTen(" AND seller_ref IN (SELECT seller_ref FROM khoa)")` từ hồ sơ
`e4b-danh-sach-tin-nhanh`. `sale_offers` là view trên `sale_offer_records`; không có chỉ mục nào trên `seller_ref`.

Câu chậm trên cloud đến từ đúng hai hàm này: cả kho chỉ có MỘT nơi sinh `nhieu_ten` (hằng mẫu `nhieuTen` của tệp, gọi ba chỗ —
`grep` `app/src`, `data-api/src`, `agent/src`, `pipeline` ngày 28/11); câu cloud mở đầu `WITH nhieu_ten AS`, còn câu của danh sách mở
đầu `WITH khoa AS MATERIALIZED` (đã thu hẹp).

## 2. Số đo trước (bản chép máy thu 28/11 08:58Z trên M5, `oneinvest`, chỉ đọc, `docker exec`)

Tin `offer_b6df0ed1d02fdedd` (bán, căn hộ, có 6 tin so sánh):

| Câu | Thời gian | Dòng vào bước gom nhóm | Bộ nhớ sắp xếp |
|---|---|---|---|
| trang tin (`getPublicOffer`) | 157,5 ms | 159.322 (Seq Scan trọn `sale_offer_records`) | ~12,9 MB |
| tin so sánh (`getOfferComps`) | 181,0 ms | 159.322 | ~12,9 MB |
| `nhieu_ten` thu hẹp về một người bán (thử) | 43,1 ms | chỉ dòng của người bán đó | 26 kB |

M5 đặt `work_mem` = 16 MB nên sắp xếp 12,9 MB nằm trong bộ nhớ; với mức mặc định của Postgres (4 MB) nó tràn ra đĩa — cộng với
nhiều câu chồng nhau, đó là khuôn của 197–260 s trên cloud. Thu hẹp bỏ hẳn bước gom nhóm toàn bảng; quét tuần tự để lọc vẫn còn
(không chỉ mục `seller_ref`).

## 3. Phương án

1. `getPublicOffer`: `nhieu_ten` thu hẹp `AND seller_ref IN (SELECT seller_ref FROM sale_offers WHERE offer_id = $1)` — đúng người bán
   của tin. Kết quả `many_names` của tài khoản ấy không đổi: vẫn đếm tên trên MỌI tin của tài khoản (chú thích của `nhieuTen` đã
   cam kết điều này).
2. `getOfferComps`: cùng khuôn với danh sách — `khoa AS MATERIALIZED` lấy trước các tin so sánh (cùng điều kiện, cùng thứ tự, cùng
   `LIMIT`), `nhieu_ten` thu hẹp về `seller_ref IN (SELECT seller_ref FROM khoa)`, rồi nối lại lấy cột.
3. Bỏ hằng `NHIEU_TEN` (không còn chỗ dùng) để không ai gọi lại dạng toàn bảng.
4. `statement_timeout` cho pool của app (`app/src/lib/db.ts`): **ngoài phạm vi**. `db.ts` không thuộc `t3_paths`, nhưng pool dùng
   chung cho 26 tệp của `app/src` (9 tệp ở Ops); thời lượng các truy vấn Ops trên cloud chưa đo, đặt trần chung có thể giết truy vấn
   hợp lệ của trang khác — trái điều kiện GS đặt («không đổi hành vi trang nào khác»). Đề xuất hàng sau, kèm phép đo thời lượng truy
   vấn Ops trên cloud.
5. Chỉ mục `seller_ref` (biến quét tuần tự thành tra chỉ mục): **ngoài phạm vi** — DDL lên cloud cần lời riêng của Mạnh và số
   migration do Mac mini giữ; đề xuất hàng sau.

## 4. Bảng phủ ca

Số đếm trên bản chép 28/11: 37.129 tài khoản có `seller_ref`; **22 nhiều tên** theo ngưỡng của mã (`OFFER_MANY_NAMES` = 3 tên khác
nhau; bản S1 ghi 278 — là số ở ngưỡng 2, đã sửa ở S3), còn lại dưới ngưỡng; 78 tin không có `seller_ref` (rỗng/NULL);
6 tin tên «unknown». Tin đang hiện công khai (qua `getPublicOffer`): một tên, nhiều tên, tên «unknown» đều có (≥ 3 tin mỗi loại, đều có
tin so sánh); không `seller_ref`: **0/78 tin hiện** (không tin nào qua điều kiện hiện — giá, diện tích, độ tươi) → ô này cấy một tin
đủ điều kiện hiện trên DB thử.

| Loại người bán | Trang tin | Tin so sánh | Ai đọc đầu ra |
|---|---|---|---|
| một tên | tin thật | tin thật | người xem trang tin (tên người bán hiện) |
| nhiều tên (≥ 2 tên khác nhau) | tin thật | tin thật | người xem (tên ẩn, nhãn nhiều tên) |
| `seller_ref` rỗng/NULL | tin cấy | tin cấy | người xem (không có tài khoản để đếm) |
| tên «unknown» | tin thật | tin thật | người xem (tên không tính vào đếm) |

## 5. Không làm

robots.txt hay chặn bot (quyết định sản phẩm của Mạnh — GS hỏi riêng) · precompute `many_names` ở pipeline · mọi thay đổi cloud
(chỉ mục, cấu hình) · `statement_timeout` (mục 3.4).

## 6. Số đo sau (S3, cùng bản chép, probe `do-truy-van.mjs`)

| Câu · lượt | Dòng vào gom nhóm | Thời gian | Kiểu sắp xếp |
|---|---|---|---|
| trang tin · work_mem 16 MB | 114 (trước 159.322) | 39,6 ms (trước 156,7) | quicksort (trước quicksort) |
| trang tin · work_mem 4 MB | 114 (trước 159.322) | 56,1 ms (trước 155,7) | quicksort (trước **external merge**) |
| tin so sánh · 16 MB | 396 (trước 159.322) | 64,4 ms (trước 175,2) | quicksort |
| tin so sánh · 4 MB | 396 (trước 159.322) | 41,7 ms (trước 180,7) | quicksort (trước **external merge**) |

Ở 4 MB (mặc định Postgres) bản cũ sắp xếp tràn ra đĩa — khớp giả thuyết sự cố trên cloud; bản mới sắp trong bộ nhớ.
