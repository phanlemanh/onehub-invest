# Số nền ba bộ agent, app, app_ui — HT87 trần chung tiền model

Đo trước khi có mã sản phẩm. Lệnh: `rang/nen-ba-bo.sh` (gọi thẳng, không qua `suite-neu-doi`), khe M5-1, 01:04–01:32 ngày 24/12/2026 giờ VN.
Commit đo `7c8377702c8a97caf0640ba2db69ae2345a33b7a` = `main` `8faba5ded42a3e12c638acef8ce65d7fc039e524` cộng hồ sơ, tài liệu, trang lộ trình của HT87; không tệp nào của agent, app, db, pipeline, scripts khác `main`.

| Bộ | Mã thoát | Ca | Đạt | Đỏ | Bỏ qua | Giây |
|---|---|---|---|---|---|---|
| agent | 0 | 498 | 497 | 0 | 1 | 420 |
| app (tsc + lint) | 0 | — | — | 0 lỗi | — (7 cảnh báo lint) | 15 |
| app_ui, pha chính | 0 | 1656 | 1630 | 0 | 26 | 1198 (cả hai pha) |
| app_ui, pha tuần tự | 0 | 4 | 4 | 0 | 0 | — |

Ca đỏ: không có.

## Ca bỏ qua

- DGS-AC-10 tóm tắt chấm Haiku thật trên 23 thẻ test khớp mã hiện tại và đạt ngưỡng — chạy qua executor dgs_so_that
- CGT-DC đối chiếu DB máy thu chỉ đọc — chạy riêng qua executor can_gia_tot_doi_chieu
- CG19-AC-2 danh sách, số tin của căn và crumb trang một căn giống hệt bản trước và kỳ vọng viết trước — chạy riêng qua executor cg19_ac2
- CG19-AC-2 phá thử: bỏ nhánh «tin chưa gắn căn» thì ca đỏ, nêu mã tin và khoá nhận — chạy riêng qua executor cg19_ac2
- HVN-AC-9 số phủ bộ lọc thật: soPhuDacDiem bằng câu đếm độc lập ở mọi tổ hợp kind × loại hình — chỉ chạy dưới lệnh đo E9 (thiếu HVN_DB)
- HVN-SO-2 hai câu đếm số căn đọc property_offers đúng một lượt trên lược đồ giống cloud — chạy riêng qua executor hvn_so_can
- HVN-SO-2 chiều đỏ: chép lại câu con cũ vào tập tin thì cả bốn câu bị gọi tên — chạy riêng qua executor hvn_so_can
- GC3-AC-3 tin thêm = đếm độc lập; bảng vắng → bằng trước từng offer_id; chiều đỏ bỏ điều kiện m² — chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)
- GC3-AC-4 tin thêm không có nhãn inquiry/not_listing/unknown; chỉ S03 bán/thuê; đối chứng dương từng nhãn — chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)
- GC3-AC-5 lọc m² và sắp giá/m²: tin có m² bằng trước; tin dải ngoài lọc, đứng cuối khi sắp — chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)
- GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi — chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)
- GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03 — chỉ chạy qua executor gc3_app (db-thu oneinvest_suite_gc3a --chay)
- DTD-2 DB có dải: đếm mặc định khớp đường công khai; câu đếm bỏ dải đỏ đúng bằng số tin chỉ có dải — chạy riêng qua executor app_ui pha tuần tự
- DTD-3 trong ảnh chụp của thước đường đọc chạy trên client thước; ngoài ảnh chụp tắt JIT trên client riêng; bản phá gỡ rào đỏ — chạy riêng qua executor app_ui pha tuần tự
- E8 quyết thẻ gom: ba trạng thái chỉ đổi thẻ và audit, không bảng dữ liệu nào đổi — chỉ chạy trên cụm oneinvest_suite_gt4_app (--chay-trong)
- SD-AC-6 chip Căn giá tốt có số tin người bán — chạy ở pha tuần tự của npm test
- TRMA-AC-1 ghi chen giữa hai phép đếm: cùng ảnh chụp thì không lệch; cách đọc cũ lệch đúng 1 — chạy riêng qua executor tir_mot_anh
- TRMA-AC-2 lệch thật một dòng vẫn đỏ, thông điệp ghim — chạy riêng qua executor tir_mot_anh
- TRMA-AC-3 giao dịch chỉ đọc và ngắn: ghi bị từ chối; xong hay ném đều trả pool và ra khỏi giao dịch — chạy riêng qua executor tir_mot_anh
- E4B-AC-4 cùng kết quả như bản trước vòng ở 20 tổ hợp viết trước; bản phá đếm trong trang đỏ LECH CAU CU — chạy riêng qua executor tir_doi_chieu
- E4B-AC-3 biên: mỗi sort bản mới dưới 700 ms, đo xen kẽ với bản trước vòng — chạy riêng qua executor tir_doi_chieu
- E4B-AC-7 khối đo thời gian của E4b giống hệt bản trước vòng; bản phá đổi trần đỏ TRAN BI NOI — chạy riêng qua executor tir_doi_chieu
- TCT-AC-2-doc mỗi trường đọc về đúng, chỉ đọc cột được lên cloud — cần DATABASE_URL trỏ DB thử oneinvest_<việc>
- TCT-AC-5 truy vấn: mọi ca không hiện đều null, khớp getOfferPhone — cần DATABASE_URL trỏ DB thử oneinvest_<việc>
- TCT-AC-7 tin cùng tiêu chí đúng ma trận — cần DATABASE_URL trỏ DB thử oneinvest_<việc>
- TCT-AC-3 sáu trạng thái ô liên hệ giống trên thẻ — cần DATABASE_URL trỏ DB thử oneinvest_<việc>
- TCT-AC-3, TCT-AC-4, TCT-AC-5 qua phản hồi HTTP thật — cần DATABASE_URL trỏ DB thử oneinvest_<việc>
