# CG19 — Căn giá tốt trên cloud mở trong vài giây (deals-cloud-tai-cham)

Ngày: 2026-12-01 · Hàng lộ trình: CG19 · Hạng: T2 · Hồ sơ: `_acceptance/deals-cloud-tai-cham/`

## Vấn đề

Người vận hành mở `/ops/deals` trên cloud chờ 60–100 giây (đo 20/11). Đo S1 (`do-s1.md`): gần trọn thời gian nằm ở cột khoá
căn `can_key`, tính bằng câu con tương quan cho TỪNG tin:

```sql
coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can_key
```

Máy thu có chỉ mục `property_offers(offer_id)` (migration 027) nên câu con rẻ; lược đồ cloud không có chỉ mục ấy, nên mỗi tin đi
dọc cả khoá chính `(property_id, offer_id)`: 8.404 lần × 3,85 ms ≈ 32 giây ở tab Bán, ≈ 50 giây ở tab Cho thuê. Đọc nhẹ và cây vị
trí chạy song song, mỗi câu một lượt quét như vậy.

## Cách làm (đường 1 của do-s1.md)

Thay câu con tương quan bằng MỘT lượt gom rồi nối, ở mọi chỗ trong `app/src/lib/deals.ts` dùng nó (năm chỗ):

```sql
LEFT JOIN (SELECT offer_id, min(property_id)::text AS pid FROM property_offers GROUP BY offer_id) pk ON pk.offer_id = o.offer_id
... coalesce(pk.pid, o.offer_id) AS can_key
```

- Một hằng dùng chung (`NOI_KHOA_CAN` + `COT_KHOA_CAN`), mỗi chỗ dùng nó thay câu con: `dealsSql` nhánh có bảng hạng,
  `tinNheSql` (cả nhánh hạng thật và nhánh `suyRa` của CG16), hai câu tra một tin trong `trangCuaCan`.
- Nghĩa giữ nguyên từng dòng: khoá căn = `property_id` nhỏ nhất của tin, tin không gắn căn thì chính `offer_id`.
- Không DDL, cloud và máy thu cùng một câu. Không đổi giao diện, không đổi API, không đổi thứ tự hay số căn.

Hai chỗ tra một tin (`trangCuaCan`) chỉ đọc một dòng nên không nặng; đổi cho đồng bộ để chỉ còn một cách tính khoá căn.

## Số đo S1 (đã có trên đĩa)

| Nơi | Câu | Cũ | Mới | Tệp |
|---|---|---|---|---|
| Cloud 20/11 | đọc nhẹ, Bán | ≈ 32,5 s | 0,39 s | `evidence/do-cloud-20261120T2137Z.json`, `thu-gom-truoc-cloud.json` |
| Cloud 20/11 | đọc nhẹ, Cho thuê | ≈ 52,3 s | 0,45 s | như trên |
| Cloud 01/12 | đọc nhẹ, Bán (8.353 dòng) | — | 3,47 s | `evidence/thu-gom-truoc-cloud.json` (ghi đè 01/12) |
| Cloud 01/12 | đọc nhẹ, Cho thuê (12.447 dòng) | — | 1,46 s | như trên |
| Máy thu 01/12 | đọc nhẹ + cây, hai tab | 102–288 ms | 114–293 ms | `evidence/khop-khoa-can-may-thu.json` |

Máy thu 01/12: băm danh sách `(offer_id, can_key, area_id, nut)` của câu cũ và câu mới KHỚP ở cả bốn câu (Bán/Cho thuê × đọc
nhẹ/cây), cùng số dòng, cùng số căn — lệnh `probes/khop-khoa-can.ts`.

## Bảng phủ ca (đếm từ DB máy thu 01/12, tin có nhãn trong `offer_price_rank`)

| Chiều | Giá trị | Số tin | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Loại | Bán · tin có 1 căn | 12.104 | danh sách, cây vị trí, trang một căn (crumb) |
| Loại | Bán · tin không gắn căn | 493 | như trên (khoá = mã tin) |
| Loại | Cho thuê · tin có 1 căn | 17.723 | như trên |
| Loại | Cho thuê · tin không gắn căn | 1.268 | như trên |
| Căn | tin gắn ≥ 2 căn | 0 | ngoài số thật hôm nay — vẫn có ca fixture (luật min) |
| Nhánh | «Giá tốt · suy ra» (CG16) | bảng 121 chưa áp ở máy thu | chỉ fixture; nhánh chỉ chạy ở máy thu, không ở cloud |
| DB | cloud (không chỉ mục 027) | — | thời gian; đo chỉ đọc qua Management API |
| DB | máy thu (có chỉ mục 027) | — | khớp khoá căn cũ–mới; thời gian không xấu đi |

`property_offers` máy thu: 155.831 dòng. Ô «tin gắn ≥ 2 căn» và nhánh suy ra không có dữ liệu thật → đo bằng fixture viết trước
trên DB của riêng lượt.

## Ngoài phạm vi

- Thêm chỉ mục `property_offers(offer_id)` trên cloud: DDL trên Supabase, cần lời riêng của Mạnh — hàng riêng nếu cần.
- Soát toàn bộ chỉ mục phụ mà lược đồ cloud thiếu so với máy thu — việc riêng.
- Đo trang cloud đầu–cuối qua trình duyệt: cần bản đã triển khai lên Vercel (sau gộp) và phiên Ops cloud — là đường đo sau
  triển khai, không nằm trong lượt chấm S4.
- Câu `dealsTheoMaSql` (đọc đầy đủ trang): đã 1–22 ms, không dùng khoá căn.

## Đặc tả UX

Bỏ — việc chỉ đổi câu SQL ở thư viện, màn `/ops/deals` không đổi bố cục, chữ hay trạng thái (sổ quyết định, dòng `descope`).
