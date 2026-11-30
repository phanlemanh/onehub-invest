---
schema_version: 1
feature: /v1/listings của data-api trả ảnh tin từ bảng ánh xạ ảnh kho riêng (URL dựng từ gốc thùng công khai), không bao giờ trả URL trỏ tên miền nguồn; tin chưa có ảnh kho riêng, thiếu bảng hay thiếu gốc thì media null (PB4, dựng trên AC1)
slug: anh-tin-qua-api-kho-rieng
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-anh-tin-qua-api-kho-rieng-design.md
approved_by: Mạnh
approved_at: 2026-11-30
---

# Acceptance Contract: anh-tin-qua-api-kho-rieng

## Context

Hàng PB4 (nạp bù 29/11). Cổng Đáng: Mạnh «Làm cả bốn» 2026-11-29T22:21:25Z. Đo trên `main` 71ba3d83b (design §1): API trả
0 URL ảnh (`media: null` mọi tin); 971.387/971.387 dòng `media` ở máy thu trỏ CDN nguồn; kho riêng chưa có ảnh thu nhỏ,
thùng hay bảng ánh xạ. Phạm vi GS phán 30/11: PB4 chỉ là mặt API, **dựng trên AC1** `anh-tin-cong-khai` (thùng, ảnh thu
nhỏ, migration bảng ánh xạ + sync, soi mẫu S06, lọc giấy tờ, sửa luật 6 / ADR-0007 cho mặt API — Mac mini, có phần cần lời
Mạnh). Bảng ánh xạ `media_public` và biến `MEDIA_PUBLIC_BASE_URL` theo khuôn design §2.1 — **tên cột là đề xuất, chốt cùng
AC1**; PB4 chấm trên bảng dựng giả lập trong DB thử (Hỏi-1). Hàng nền API: không ô nào trên màn Invest đổi.

## Criteria

- AC-1: Given DB thử (`db/db-thu.sh`), app của `data-api/src/app.ts`, `MEDIA_PUBLIC_BASE_URL` hợp lệ, và bảng
  `media_public` test tự dựng theo khuôn design §2.1 có dòng ánh xạ (thứ tự cấy đảo) cho bốn tin — hai tin đầu trang
  `kind=sale`, một tin đầu trang `kind=rent_lt`, một tin đầu trang `kind=rent_st` — When gọi danh sách (`kind=sale`,
  `kind=rent_lt`, `kind=rent_st`) và chi tiết `/v1/listings/:listingKey` của bốn tin, Then bốn tin có `media` là mảng sắp
  theo `order` tăng, mỗi phần tử đúng sáu khoá `mediaKey`, `order`, `mediaUrl`, `mediaCategory`, `imageWidth`,
  `imageHeight`, `mediaUrl` = gốc + `object_key`, `mediaCategory` = `"Photo"`; danh sách và chi tiết ra cùng mảng; các tin
  còn lại trên cùng trang (đối chứng: ≥ 1 tin không ánh xạ) có `media: null`; khoá nối của ba tin bán, thuê dài hạn khớp
  `^S[0-9]{2}$` và bằng `media.originating_system_name` mà bộ ghi hiện có ghi cho cùng tin (khi tin có dòng `media`);
  số tin assert = 4; thông điệp ghim «PB4 ảnh <listingKey> <đường>: …».
- AC-2: Given cùng DB, bảng và gốc, cấy thêm cho cùng bốn tin sáu dòng ánh xạ hỏng viết trước — `object_key` là URL đầy đủ
  lấy từ `media.media_url` thật (đọc lúc chạy) · `//<host nguồn>/x.webp` · `../x.webp` · `a/../../x.webp` · rỗng ·
  `x.webp?u=<URL nguồn>` — When gọi lại danh sách, chi tiết bốn tin và mọi đường GET không tham số đường dẫn khai trong
  `/openapi.json`, Then (a) mỗi dòng hỏng bị bỏ (mảng của mỗi tin chỉ còn đúng các dòng hợp lệ của AC-1); (b) quan hệ: mọi
  phần tử `media[*]` ở mọi thân trả về có host của `mediaUrl` bằng host của gốc, đếm đủ phần tử; (c) bộ quét đếm số lần một
  host nguồn (tập host rút lúc chạy từ `media.media_url` và `listings.photo_urls`, không viết trong test) xuất hiện trong
  thân trả về = 0, với đối chứng dương: cùng bộ quét đếm đúng 3/3 trên ba chuỗi cấy mang host; không đường nào 500; thông
  điệp ghim «PB4 dòng hỏng lọt: …», «PB4 lọt host nguồn: <đường> <khoá>», không in host.
- AC-3: Given cùng DB, When gọi danh sách và chi tiết bốn tin của AC-1 ở bốn ô môi trường viết trước — (a) không có bảng
  `media_public` (như cloud hôm nay); (b) có bảng với dòng của AC-1, không đặt `MEDIA_PUBLIC_BASE_URL`; (c) có bảng với dòng
  của AC-1, gốc là `http://…`; (d) có bảng với dòng của AC-1, gốc có query `https://…/?x=1` — Then cả bốn ô: 200, mọi tin
  `media: null`, không ô nào 500; đối chứng mỗi ô (b), (c), (d): cùng bảng cùng dòng với gốc hợp lệ ra mảng ở bốn tin; số
  ô assert = 4; thông điệp ghim «PB4 ô môi trường <ô>: …».
- AC-4: Given cây sau hàng, When đọc `data-api/src/contract/listing.ts` và gọi `/openapi.json`, Then khoá `media` của
  `LISTING_KEYS` có `type: "array"` và `why` nêu bảng ánh xạ kho riêng và nghĩa của null (tin không có ảnh kho riêng, hoặc
  kho riêng chưa bật); hằng `MEDIA_KEYS` đúng sáu khoá của AC-1 theo thứ tự; schema `Listing.media` trong `/openapi.json`
  là mảng (hoặc null) có `items` là object với `required` = `MEDIA_KEYS`; tập khoá phần tử ảnh trả về ở AC-1 bằng
  `MEDIA_KEYS`.
- AC-5: Given bản chép `data-api/` ở thư mục tạm (không ghi cây nguồn), When chạy tệp test của hàng ở tám ô — (goc) không
  đổi; (bo-khoa) bỏ kiểm mẫu `object_key`; (url-nguon) dựng `mediaUrl` từ `media.media_url` thay vì từ bảng ánh xạ;
  (mang-rong) trả `[]` thay `null` cho tin không ánh xạ; (bo-bang) bỏ kiểm có bảng `media_public`; (bo-goc) bỏ kiểm
  `MEDIA_PUBLIC_BASE_URL` (gốc thiếu thì dùng chuỗi rỗng); (bo-https) bỏ kiểm gốc phải `https:`; (bo-query) bỏ kiểm gốc
  không có query — Then goc xanh; bo-khoa: PB4-AC-2 đỏ «PB4 dòng hỏng lọt»; url-nguon: PB4-AC-2 đỏ «PB4 lọt host nguồn»;
  mang-rong: PB4-AC-1 đỏ ở tin không ánh xạ; bo-bang: PB4-AC-3 đỏ ở ô (a); bo-goc: PB4-AC-3 đỏ ở ô (b); bo-https: PB4-AC-3
  đỏ ở ô (c); bo-query: PB4-AC-3 đỏ ở ô (d); cuối lượt `git status --porcelain` của cây nguồn không đổi.
- AC-6: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `data-api/src/routes/listings.ts`,
  `data-api/src/contract/listing.ts`, `data-api/src/lib/anh-kho-rieng.ts`, `data-api/test/anh-kho-rieng.test.ts`,
  `data-api/.env.example`, `_acceptance/anh-tin-qua-api-kho-rieng/**`, khoá `executors.*.dapi_pb4*` của
  `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc, `docs/research/pb4-anh-tin-qua-api-doi-chieu-3011.md`;
  `data-api/db/schema.sql` và `db/migrations/` không đổi; (b) `npm run typecheck` của data-api thoát 0; (c) mọi test
  data-api xanh, gồm các ca `media: null` của PB2 và HT19; (d) probe PB8 (mọi đường khai trong `/openapi.json` trên DB dựng
  từ lược đồ mẫu, không có bảng `media_public`) vẫn 0 đường trả 500.

## Coverage

- Bỏ quét hình thái: không gian là loại tin × đường × dòng ánh xạ × môi trường, liệt trọn ở bảng phủ ca design §3 (sổ:
  `bỏ coverage-scan`).
- Trục A — đọc ánh xạ: hai tin bán + một tin thuê dài hạn + một tin ngắn hạn · danh sách + chi tiết · có / không dòng · khoá nối [AC-1]
- Trục B — lưới chặn: sáu dòng hỏng viết trước · quan hệ host mediaUrl = host gốc · quét host mọi đường không tham số [AC-2]
- Trục C — đóng khi thiếu: bốn ô môi trường, mỗi ô có đối chứng [AC-3]
- Trục D — hợp đồng khoá: `LISTING_KEYS` · `MEDIA_KEYS` · OpenAPI [AC-4]
- Trục E — chiều đỏ: bảy ô phá + gốc [AC-5]
- Trục F — không lan: test data-api, PB8, typecheck, ranh giới, lược đồ mẫu [AC-6]

## Đường đo

- Ngưỡng sống của ô cơ hội «Không URL ảnh nào trong trả về của API trỏ tên miền nguồn» — số từ bộ quét host của test hàng
  (`data-api/test/anh-kho-rieng.test.ts`, tập host rút lúc chạy từ `media.media_url` + `listings.photo_urls`), chạy trên
  danh sách, chi tiết và mọi đường GET không tham số; AC-2 bảo đảm (= 0, có đối chứng dương), AC-5 ô url-nguon chứng
  thước đỏ được. Trên cloud thật số này chỉ có nghĩa sau khi AC1 bật bảng ánh xạ.

## Out of scope

- Mọi việc của AC1 `anh-tin-cong-khai`: sinh ảnh thu nhỏ, thùng công khai và chính sách truy cập trên Supabase, migration
  bảng ánh xạ thật và đẩy lên cloud qua `sync-cloud`, soi mẫu S06 có dấu tên nguồn, lọc ảnh giấy tờ, sửa AGENTS luật 6 và
  ADR-0007 cho mặt API, chọn ảnh nào được công khai.
- Bật trên cloud (tạo bảng, đặt `MEDIA_PUBLIC_BASE_URL`) — sau AC1 và lời riêng của Mạnh.
- `MediaType` (webp chỉ có trong DD 2.2 bản nháp); ảnh trên cổng Invest; `/v1/properties*`, `/v1/markets*`,
  `/v1/price-stats`.
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- PB4 dựng trên AC1 `anh-tin-cong-khai` (Mac mini). Tên bảng, tên cột của bảng ánh xạ là đề xuất, chốt cùng AC1; AC1 chốt
  khác thì PB4 sửa một truy vấn + test, không đổi AC.
- Câu chờ người ở Cổng Phạm vi:
  - Hỏi-1 (viết và chấm trên bảng ánh xạ giả lập trước khi AC1 xong) — lối khác «chờ AC1»: PB4 đứng tới khi AC1 có bảng
    thật; AC không đổi, chỉ đổi DB chấm.
  - Hỏi-2 (tin thuê ngắn hạn S01 cũng trả ảnh kho riêng) — lối khác «tin ngắn hạn luôn `media: null`»: AC-1 bỏ tin
    `kind=rent_st` (còn ba tin), AC-3 thêm một ô: có dòng ánh xạ cho tin ngắn hạn mà `media` vẫn null; truy vấn bỏ nhánh S01.
- Nhánh `fix/anh-tin-qua-api-kho-rieng` do GS đẩy trên origin ＠71ba3d83b (30/11). S3 đứng trên `main` đã có PB20 (cùng sửa
  `listings.ts`).
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: đường ảnh mới chưa chặn ảnh tin S03; khi kho ảnh riêng bật, ảnh tin nhóm cộng đồng có thể ra API công khai nếu khâu chọn ảnh của AC1 không loại chúng — hôm nay API trả 0 ảnh.
  - Ngoài-2: README công khai của data-api vẫn ghi trường ảnh «luôn rỗng», chưa tả danh sách ảnh.
  - Ngoài-3: cùng gốc với Ngoài-1 — tin S03 cũng nhận dòng ảnh từ bảng ánh xạ, trái luật HT19 ghi trong chính tệp route.
  - Ngoài-4: dòng ánh xạ hỏng bị bỏ lặng, không ghi lại số dòng bị bỏ.
  - Ngoài-5: cùng chuyện Ngoài-2 (README).
  - Ngoài-6: bảng ánh xạ giả lập chưa chứng minh khớp phần ghi ảnh thật của AC1; lệch tên cột thì ảnh không hiện tới khi PB4 sửa một truy vấn.
