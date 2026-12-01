# HT52 — hai phép đếm của E4b đọc cùng một ảnh chụp

Hàng nền phát sinh, GS giao 30/11 (dãy P4, T2, không mã lộ trình).

## Vấn đề

Ca `E4b đối chiếu DB máy thu` (`app/tests/tin-rao-doi-chieu.test.tsx`) so `total`/`withPhone` của `getPublicOffers` với
một câu đếm độc lập. Câu đếm chạy trên client `c`, `getPublicOffers` chạy trên `pool` của app — hai kết nối, hai thời
điểm, không giao dịch. DB máy thu đang sống: lượt nạp ghi `sale_offers` chen giữa hai câu là lệch một dòng mà mã không
sai. Vết thật: S4 HT48 vòng 2 trên Mac mini, `vn-hcmc rent_lt: total 56861` so với đếm độc lập 56862. Ca đe doạ mọi
lượt S4 có suite `app_ui` trên Mac mini (HT48 vòng 3, HT45 vòng 4, CG16).

## Cách sửa

Hàm `cungAnhChup(c, fn)` mở MỘT giao dịch `REPEATABLE READ READ ONLY` trên `c` và trỏ `pool.query` vào `c` trong lúc
`fn` chạy; trả `pool.query` về gốc và `ROLLBACK` trong `finally`. Hàm `doiChieuDem(c, tt, kind)` chạy câu đếm độc lập
rồi `getPublicOffers` bên trong ảnh chụp ấy, so bằng tuyệt đối (giữ nguyên hai thông điệp «total/withPhone lệch đếm độc
lập»). Ca E4b gọi `doiChieuDem` thay cho hai câu rời.

Vì sao không phải `pg_export_snapshot`: `getPublicOffers` chạy `Promise.all` trên pool, mỗi câu có thể sang một kết nối
khác; mọi kết nối đều phải `SET TRANSACTION SNAPSHOT` — không làm được từ ngoài hàm. Vì sao không gộp thành một câu: câu
của sản phẩm nằm trong `offers-public.ts`, test phải đo đúng đầu ra thật của hàm (AC-4 của hồ sơ gốc).

Lý do cũ của «không mở giao dịch» (c giữ khoá đọc trong lúc chờ `pool.query`, DDL xếp hàng giữa hai bên thì treo) không
còn: trong ảnh chụp chỉ có một kết nối. Giao dịch chỉ ôm một cặp đếm (vài giây), không giữ khoá dài trên `:5433`.

## Bảng phủ ca

| Chiều | Giá trị | Ca | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Ghi chen giữa hai câu | có, commit từ kết nối khác | TRMA-AC-1 (đối chứng: cách cũ lệch đúng 1) | lượt S4 có suite `app_ui` |
| Lệch thật | đúng một dòng | TRMA-AC-2 | người ký Cổng Bằng chứng của mọi hồ sơ chạy E4b |
| Giao dịch | chỉ đọc · ngắn · trả pool khi xong và khi ném | TRMA-AC-3 | các ca khác cùng tệp dùng `pool` |
| Ca E4b dùng hàm đã đo | có / bản phá | TRMA-AC-4 | — |
| Dữ liệu thật | DB máy thu đang sống | `tir_doi_chieu` (E4b, E4B-AC-3/4/7) | hồ sơ tin-rao-tren-invest, e4b-danh-sach-tin-nhanh |

Ca TRMA-AC-1..3 ghi tin thử đã commit nên chỉ chạy trên cụm PostGIS dùng một lần (`db-thu.sh --chay-trong`, executor
`tir_mot_anh`), trên thị trường thử riêng; bộ app chung bỏ qua chúng.
