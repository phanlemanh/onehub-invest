# PB4 `anh-tin-qua-api-kho-rieng` — đối chiếu S0 trên main 71ba3d83b (30/11, M5)

Câu giao: «Ảnh tin đi qua API từ kho riêng, không trỏ thẳng đường CDN của nguồn». Bắt khi: «Không URL ảnh nào trong
trả về của API trỏ tên miền nguồn». Đếm trên DB bản chép của M5 (dữ liệu tới 28/11); không ghi tên miền nguồn ở đây.

## Hôm nay data-api trả gì

- `/v1/listings` trả `media: null` cho mọi tin (`data-api/src/routes/listings.ts:100`, khoá `media` ở
  `data-api/src/contract/listing.ts:43`, lý do ghi sẵn «PB4»). Không route nào khác của data-api trả URL ảnh.
- Nên vế «không URL nào trỏ tên miền nguồn» hôm nay đúng hiển nhiên: không có ảnh nào đi qua API.

## Ảnh đang nằm ở đâu

| Nguồn | Chỗ | Dòng | Tin | Tệp đã lưu ở máy thu | Số host nguồn trong URL |
|---|---|---|---|---|---|
| S06 | bảng `media` | 941.792 | 149.383 | 0 | 1 |
| S03 | bảng `media` | 29.500 | 6.044 | 19.306 | 50 |
| S05 | bảng `media` | 95 | 21 | 0 | 22 |
| S01 | `listings.photo_urls` | — | 971/989 | 0 | URL CDN nguồn |

- Mọi dòng `media` có `media_url` trỏ thẳng host nguồn. Bảng `media` không lên cloud
  (`pipeline/sync-cloud.mjs:743` soát lọt; test cấm `media` vào FILL), nên data-api trên cloud không có ảnh nào ngoài URL
  nguồn.
- **Kho riêng chưa có**: không ảnh thu nhỏ, không thùng Supabase Storage, không bảng ánh xạ ảnh → khoá trong kho riêng.

## Luật và quyết định đã có

- ROADMAP §3 mục 46 QĐ4: ảnh thu nhỏ trên cloud đặt ở Supabase Storage. Có hai thùng: thùng kín cho Ops, thùng công khai
  cho ảnh bìa Invest. Tạo thùng và chính sách truy cập là thay đổi cloud thật, xin Mạnh lúc làm hàng.
- Hàng AC1 `anh-tin-cong-khai` (T3, chưa mở hồ sơ), Mạnh duyệt 02/11:
  - ảnh đầu dạng webp rộng 480px, tên tệp ngẫu nhiên, cloud không giữ URL nguồn;
  - xem mẫu S06 có dấu tên nguồn không, lọc ảnh giấy tờ;
  - sửa ADR-0007 và AGENTS luật 6.
- AGENTS luật 6 hôm nay vẫn chỉ cho ảnh thu nhỏ lên cloud cho vai `ops`, chỉ hiện ở `/ops/**`. Lời 02/11 mở cho cổng
  Invest. Mặt API chưa có lời: đây là câu cho Mạnh.

## Phụ thuộc ngoài vùng M5 (KẸT)

1. Lớp dẫn xuất ảnh:
   - sinh ảnh thu nhỏ từ ảnh đã thu (S03 có tệp; S06, S05, S01 phải tải về trước — làn thu);
   - đặt tên ngẫu nhiên, đẩy lên thùng công khai.
   Đây là việc của pipeline và cloud.
2. Tạo thùng công khai và chính sách truy cập trên Supabase: cần lời riêng của Mạnh (thay đổi cloud).
3. Bảng ánh xạ: tin + thứ tự ảnh → khoá trong kho riêng. Cần migration (số do Mac mini giữ), rồi đẩy bảng lên cloud qua
   `sync-cloud`.
4. Soát nội dung trước khi công khai: xem mẫu S06 có dấu tên nguồn không, và lọc ảnh giấy tờ (trùng điều kiện của AC1).
5. Sửa AGENTS luật 6 và ADR-0007 cho mặt API: cần lời Mạnh.

## Phần M5 làm được khi nền xong

- data-api đọc bảng ánh xạ và dựng `media` theo RESO Media:
  - `MediaKey` mờ;
  - `Order`;
  - `MediaURL` = gốc kho riêng + khoá.
- Lưới chặn: URL nào có host ngoài danh sách cho phép (chỉ host kho riêng) thì bị bỏ.
- Test quét mọi route trên DB mẫu có cấy URL nguồn: 0 URL lọt.
- Thiếu bảng ánh xạ thì `media` vẫn null như hôm nay.

## Đề xuất cắt hàng (để GS quyết)

- **Lối A (khuyên):** một hàng nền chung «kho ảnh công khai», hoặc mở AC1 với phần kho ảnh dùng chung cho cả Invest lẫn
  API. Hàng đó chịu phụ thuộc 1–5. PB4 đứng sau nó, chỉ còn phần M5 ở trên.
- **Lối B:** M5 làm trước lưới chặn «0 URL host nguồn trong mọi trả về data-api» như một hàng nền riêng. Lưới này rẻ,
  nhưng hôm nay nó xanh hiển nhiên vì `media` null.
