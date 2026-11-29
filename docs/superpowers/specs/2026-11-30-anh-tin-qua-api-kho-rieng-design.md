# PB4 `anh-tin-qua-api-kho-rieng` — thiết kế (30/11, M5)

Hàng PB4 (đợt nạp bù 29/11, T2, nền API). Cổng Đáng: Mạnh «Làm cả bốn» 2026-11-29T22:21:25Z (qua phiên GS). Phạm vi GS phán
30/11: PB4 CHỈ là mặt API; năm việc nền thuộc hàng AC1 `anh-tin-cong-khai` ở Mac mini. PB4 **dựng trên AC1**.

## 1. Hôm nay (main 71ba3d83b, bản chép M5 dữ liệu tới 28/11)

Chi tiết: `docs/research/pb4-anh-tin-qua-api-doi-chieu-3011.md`.

- `/v1/listings` và `/v1/listings/:listingKey` trả `media: null` cho mọi tin (`data-api/src/routes/listings.ts:100`). 0 URL
  ảnh đi qua API.
- Bảng `media` ở máy thu: 971.387 dòng, 100% `media_url` trỏ CDN nguồn (S06 941.792 · S03 29.500 · S05 95). S01:
  971/989 tin có `listings.photo_urls` trỏ CDN nguồn. Bảng `media` không lên cloud.
- Kho riêng: chưa có ảnh thu nhỏ, thùng công khai hay bảng ánh xạ. AC1 dựng phần đó.

## 2. Phương án

### 2.1 Bảng ánh xạ — khuôn ĐỀ XUẤT, chốt cùng AC1

AC1 sinh ảnh thu nhỏ, đặt tên ngẫu nhiên, đẩy lên thùng công khai, và ghi mỗi ảnh công khai một dòng:

| Cột (đề xuất, chốt cùng AC1) | Kiểu | Nghĩa |
|---|---|---|
| `media_key` | text, khoá chính | khoá mờ của ảnh công khai — KHÔNG băm từ URL nguồn |
| `originating_system_name` | text | mã nguồn `S0x` của tin |
| `resource_record_key` | text | `offer_id` (tin bán, thuê dài hạn — như `media.resource_record_key`); `listings.id` (S01) |
| `media_order` | int | thứ tự ảnh trong tin |
| `object_key` | text | tên tệp trong thùng công khai (tên ngẫu nhiên, không đường dẫn) |
| `image_width`, `image_height` | int, có thể null | cỡ ảnh thu nhỏ |

Tên bảng đề xuất: `media_public`. Gốc thùng công khai đọc từ biến môi trường `MEDIA_PUBLIC_BASE_URL` của data-api.

PB4 viết và chấm trên bảng này **dựng giả lập trong DB thử** (test tự tạo, tự dọn); lược đồ mẫu `data-api/db/schema.sql`
và `db/migrations/` không đổi (migration thật là của AC1, số do Mac mini giữ). Đây là câu Hỏi-1 ở Cổng Phạm vi.

Tin thuê ngắn hạn S01 cũng đọc từ bảng ánh xạ (khoá `listings.id`): đây là Hỏi-2. PB2 để null vì URL nguồn có thể mang
số phòng nguồn; URL kho riêng không mang định danh nguồn, nhưng mở ảnh S01 ra API là lời hứa với khách mà Mạnh chưa chọn.

### 2.2 data-api

- Một mô-đun nhỏ `data-api/src/lib/anh-kho-rieng.ts`:
  - `goc()` đọc `MEDIA_PUBLIC_BASE_URL`; chỉ nhận URL `https:` không query, không fragment, kết thúc `/`; sai → `null`.
  - `coBangAnh()` kiểm `to_regclass('media_public')` (cùng lối `coBangHang` của bảng hạng giá).
  - `khoaHopLe(k)`: `object_key` chỉ nhận mẫu viết trước `^[A-Za-z0-9_-]{8,128}(\.(webp|jpg|jpeg|png))?$` — không `/`,
    `:`, `?`, `#`, `%`, `..`. Dòng sai mẫu bị bỏ.
  - `dungUrl(goc, k)`: `new URL(k, goc)`; host khác host của gốc → bỏ (lớp thứ hai).
- `dungTrang` (dùng chung danh sách và chi tiết) gọi thêm `soAnh(rows)`: một truy vấn theo cặp
  (`originating_system_name`, `resource_record_key`) của trang — tin bán, thuê dài hạn theo (`o.source`, `o.offer_id`),
  tin ngắn hạn theo (`'S01'`, `l.id`). Thiếu gốc hoặc thiếu bảng → bỏ qua truy vấn, mọi tin `media: null`.
- `phanTu` nhận mảng ảnh: có ≥ 1 ảnh hợp lệ → mảng sắp theo `media_order`; không có → `null` (không phải `[]`) — đúng lời
  GS phán ghi ở ô cơ hội: «tin chưa có ảnh kho riêng thì `media: null`». `why` của khoá nêu nghĩa null: không có ảnh kho
  riêng, hoặc kho riêng chưa bật.
- Phần tử ảnh — sáu khoá, tra DD 2.1 resource `Media` (`docs/architecture/reso-khung-phan-loai.md:92`):
  `mediaKey` (MediaKey) · `order` (Order) · `mediaUrl` (MediaURL) · `mediaCategory` = `"Photo"` (MediaCategory) ·
  `imageWidth` (ImageWidth) · `imageHeight` (ImageHeight). S3 đối chiếu lại tên trường với DD 2.1 trước khi viết; lệch thì
  là KẸT (đổi lời AC đã duyệt). `MediaType` không trả: webp chỉ có trong DD 2.2 bản nháp (`docs/research/reso-standards.md:42`).
- `contract/listing.ts`: khoá `media` đổi `why`; thêm hằng `MEDIA_KEYS`; `schemaListing()` khai `media` là mảng phần tử
  sáu khoá → `/openapi.json` tự theo.

### 2.3 Vì sao không lối khác

- **Proxy ảnh qua data-api** (data-api lấy hộ từ CDN nguồn rồi trả byte): cần URL nguồn trên cloud — bảng `media` bị cấm
  lên cloud (`pipeline/sync-cloud.mjs:743`) — và không phải «kho riêng». Chết.
- **Trả `[]` cho tin «có bảng, không dòng»**: phạm vi GS phán (ô cơ hội) ghi «tin chưa có ảnh kho riêng thì `media:
  null`»; giữ một nghĩa null cho cả «không ảnh» lẫn «chưa bật».
- **Lọc ảnh nào được công khai ở data-api** (chỉ ảnh đầu, tối đa N): tập ảnh công khai là việc của AC1 (soi dấu nguồn, lọc
  giấy tờ). Lọc thêm ở API thì hai nơi giữ hai luật. data-api trả đúng những dòng bảng ánh xạ có.

## 3. Bảng phủ ca

Số trong ô đếm từ DB bản chép M5 lúc S0. Cột cuối: ai đọc đầu ra này phía sau.

| Chiều | Giá trị | Số ở DB | AC | Ai đọc phía sau |
|---|---|---|---|---|
| loại tin | sale · rent_lt · rent_st (S01) | sale_offers: sale 67.350, rent_lt 92.058 (100% `source` dạng `S0x`) · media 155.448 tin · S01 971 tin | AC-1 | khách API, PB13–PB16 |
| đường | danh sách · chi tiết | — | AC-1, AC-2 | khách API |
| có ánh xạ | có ≥ 1 dòng · không dòng | bảng ánh xạ chưa có (0) | AC-1 | khách API |
| dòng ánh xạ hỏng | URL đầy đủ trỏ host nguồn · `//host/…` · `../…` · `a/../../x` · rỗng · có query | — | AC-2 | lưới chặn |
| khoá nối | `o.source` = `media.originating_system_name` | 971.387/971.387 dòng `media` khớp | AC-1 | AC1 (bên ghi) |
| môi trường | thiếu bảng (cloud hôm nay) · thiếu gốc · gốc http · gốc có query · đủ (đối chứng) | cloud: thiếu bảng | AC-3 | vận hành cloud |
| hợp đồng khoá | `LISTING_KEYS.media` · `MEDIA_KEYS` · `/openapi.json` | 1 khoá, 0 khoá con | AC-4 | khách API đọc OpenAPI |
| chiều đỏ | bỏ kiểm khoá · đọc URL nguồn · trả `[]` · bỏ kiểm bảng · bỏ kiểm gốc · bỏ kiểm https · bỏ kiểm query | — | AC-5 | người chấm |
| không lan | test data-api · PB8 · typecheck · ranh giới · lược đồ mẫu | — | AC-6 | GS gộp |

Ngoài phạm vi, vì sao: thùng, ảnh thu nhỏ, migration, sync, soi S06, lọc giấy tờ, luật 6 — thuộc AC1 (GS phán 30/11);
`/v1/properties*`, `/v1/markets*`, `/v1/price-stats` — không có ảnh tin; cổng Invest — làn khác.

## 4. Phụ thuộc và bật trên cloud

- PB4 dựng trên AC1. Code PB4 trơ trên cloud tới khi có bảng ánh xạ + biến `MEDIA_PUBLIC_BASE_URL` (AC-3): gộp PB4 trước
  AC1 không làm lộ gì và không đổi hành vi hôm nay.
- Bật thật (tạo bảng trên cloud, đặt biến) chỉ sau khi AC1 ký và luật 6 / ADR-0007 sửa cho mặt API — lời riêng của Mạnh.
- AC1 chốt tên cột khác bảng đề xuất → một lượt sửa nhỏ của PB4 (một truy vấn + test), không đổi AC.
- PB20 (`listings-kiem-tham-so-o-bien`, đã ký) cũng sửa `listings.ts`; S3 của PB4 đứng trên `main` đã có PB20.

## 5. Không chạm UI

Không có mặt người nhìn: bỏ đặc tả UX và design-pass (sổ S1).
