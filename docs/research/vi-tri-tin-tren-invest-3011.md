# Vị trí của tin trên Invest: dự án, phân khu, toà, địa chỉ (30/11)

Câu của Mạnh 30/11 khi xem bản bấm được của CG7: tin trên Invest chỉ có phường, thiếu dự án, phân khu, toà, địa chỉ căn,
địa chỉ nhà — và kiểm cho mọi tin, không riêng căn giá tốt. Số đo chỉ đọc: cloud (bảng Invest đọc) 30/11 ~11:00Z và bản chép
DB máy thu trên M5 (28/11). Tập đếm là tin hiện công khai (điều kiện `VISIBLE` của `app/src/lib/offers-public.ts`).

## 1. Framing

Nhà đầu tư hỏi «căn này ở đâu» theo hai thang, tuỳ loại hình (FRAMING §3.4, ADR-0013):

| Loại hình | Thang vị trí | Nấc cuối được hiện |
|---|---|---|
| Căn hộ | Phường → Dự án → Phân khu → Toà → Tầng → Căn | Mã căn chỉ khi khớp danh bạ |
| Nhà riêng, đất, mặt bằng | Phường → Đường → (dự án nếu trong khu đô thị) | Tên đường; **không hiện số nhà** (FRAMING §3.3: môi giới cố ý giấu) |

Mỗi nấc phải nói rõ độ chắc: «theo danh bạ» (đã đối chiếu) khác «theo tin đăng» (chữ của bài, PL37). Không hiện suy đoán như sự thật.

## 2. Phân tích — độ phủ từng nấc

Bản chép máy thu (103.806 tin hiện công khai):

| Nguồn · loại | Tin | Phường | Dự án | Phân khu | Toà (danh bạ) | Toà (chữ tin) | Căn/tầng | Đường |
|---|---|---|---|---|---|---|---|---|
| S03 căn hộ | 2.873 | ~99% | 2.837 (99%) | 346 (12%) | 1.287 (45%) | 1.929 (67%) | 33 | 0 |
| S03 nhà riêng | 190 | ~99% | 183 | 0 | 0 | 48 | 0 | 0 |
| S06 căn hộ | 26.914 | 100% | 9.293 (35%) | 0 | 0 | 2.337 (9%) | 0 | ~98% |
| S06 nhà riêng · đất · mặt bằng · phòng | 73.829 | 100% | 0 | 0 | 0 | 563 | 0 | ~98% |

Cloud (98.718 tin): phường 98.683; dự án chỉ biết qua bảng hạng giá (`offer_price_rank.cap = 'du_an'`) — 10.646 tin; không có
bảng nào cho phân khu, toà, căn. Đường có ở 93.599 tin (gần hết là S06).

Trang Invest hôm nay hiện: thẻ = phường + đường; Trang tin = phường, «Block» và «Tầng» chép nguyên chữ tin, đường. **Không chỗ
nào hiện tên dự án.**

Ba lớp hở, khác nhau về ai sửa:

1. **Có ở máy thu, không lên cloud** — `offer_project` (12.313 tin có dự án), `offer_building` (1.287 toà, 346 phân khu),
   `offer_unit` (33 căn) không nằm trong `pipeline/sync-cloud.mjs`, và cloud chưa có ba bảng này. Đây là lớp chặn lớn nhất:
   kể cả PL37 (hiện toà, phân khu) cũng cần `offer_building` trên cloud mới phân biệt được «theo danh bạ» với «theo tin đăng»,
   nhưng PL37 hiện không khai `sync-cloud` trong vùng.
2. **Có trên cloud, màn không hiện** — tên dự án của 10.646 tin (qua bảng hạng + `asset_nodes`); chữ toà ở 4.736 tin chỉ hiện ở
   Trang tin dưới nhãn «Block» (lệch từ vựng «Toà»).
3. **Chưa có dữ liệu** — S06 căn hộ mới nối dự án 35% (DA7, mốc MS5b); S06 chưa gắn toà; S03 không có đường; tầng, mã căn gần như
   0 (mốc MS3, MS5c). Nhà riêng, đất ngoài khu đô thị không có dự án là đúng bản chất.

Không phải lỗ: số nhà không hiện là luật (FRAMING §3.3); code bỏ chữ số đầu ô đường (`streetOf`).

## 3. Đề xuất

1. **Hàng mới VT1 `vi-tri-tin-len-cloud` (T3, cần lời riêng của Mạnh cho DDL cloud):** đưa `offer_project`, `offer_building`
   (kèm phân khu), `offer_unit` lên cloud qua `sync-cloud`, rồi Trang tin và thẻ hiện khối «Vị trí»: Dự án › Phân khu › Toà ›
   Tầng, mỗi nấc ghi «theo danh bạ». Con số trên màn: tin có tên dự án trên Invest 0 → ~12.300; tin có toà 0 → ~1.290.
   Vùng `pipeline/sync-cloud.mjs` và DDL cloud nằm ngoài vùng M5 → làm ở Mac mini, hoặc M5 viết mã, Mac mini áp.
2. **PL37 dựng trên VT1** (thêm `dung_tren: VT1`): phần «theo tin đăng, chưa đối chiếu» cho toà, phân khu (thêm ~640 tin S03
   có chữ toà mà chưa gắn) cần biết tin nào đã gắn danh bạ.
3. **CG7 gánh ngay phần rẻ:** tên dự án lấy từ bảng hạng đã có trên cloud hiện cho mọi tin có hạng cấp dự án (10.646 tin), không
   riêng căn giá tốt — cùng câu truy vấn CG7 đã viết, không DDL; VT1 thay nguồn sau.
4. **Lỗ dữ liệu theo mốc đã có:** S06 dự án (DA7, MS5b), toà S03 (PL20, MS3), tầng, mã căn (MS5c). Không mở hàng mới.
5. **Chữ «Block» → «Toà»** trên Trang tin cùng hàng PL37 (CONTEXT.md).
