# CG19 — đo S1 trước khi sửa (cloud, chỉ đọc)

Luật đo: GS duyệt 2026-11-20T21:35Z (N1-118). Mỗi lời gọi là một giao dịch ngầm `SET LOCAL statement_timeout = '120s'` +
`SET TRANSACTION READ ONLY`, chỉ `SELECT`/`EXPLAIN`; đã thử lệnh ghi bị chặn («cannot execute CREATE TABLE in a read-only
transaction»). Đường gọi: `mgmtExec` của `pipeline/sync-cloud.mjs`, khoá đọc từ tệp cấu hình cloud ở máy, không in. Đo lúc
cloud-sync đã xong lượt (log kết thúc 21:32Z), các câu chạy tuần tự, không song song.

Lệnh đo lặp lại được (từ gốc worktree, cần `app/node_modules`, `pipeline/node_modules`):

```bash
app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/do-cloud.ts --dich cloud --lap 3
```

Câu SQL lấy thẳng từ `app/src/lib/deals.ts` (`dealsNheSql`, `dealsCaySql`, `dealsTheoMaSql`, bản `cloud: true`) với tham số
mặc định của trang: `kind` = sale / rent_lt, ngưỡng `NGUONG_VAO_PCT`, không lọc loại hình, vị trí, dự án; trang 1, cỡ 15.

## Số đo 2026-11-20 21:37Z (cloud, ba lần EXPLAIN ANALYZE mỗi câu)

| Tab | Câu | Thực thi (ms), 3 lần | Dòng |
|---|---|---|---|
| Bán | đọc nhẹ (`dealsNheSql`) | 33.002 · 32.215 · 32.468 | 7.688 căn |
| Bán | cây vị trí (`dealsCaySql`) | 32.725 · 32.723 · 32.426 | 7.693 |
| Bán | đọc đầy đủ trang 1 (`dealsTheoMaSql`) | 22 · 1 · 2 | 15 |
| Cho thuê | đọc nhẹ | 49.826 · 52.815 · 54.359 | 10.051 căn |
| Cho thuê | cây vị trí | 49.111 · 49.508 · 50.515 | 10.103 |
| Cho thuê | đọc đầy đủ trang 1 | 13 · 2 · 2 | 15 |

Trang chạy đọc nhẹ và cây vị trí song song, rồi mới đọc đầy đủ. Nên phần cơ sở dữ liệu tự nó đã khoảng 33 giây ở tab Bán và
50–54 giây ở tab Cho thuê; mỗi `truyVan` còn hỏi lại `coBangHang` hai câu. Số đo này khớp với 60–100 giây người vận hành thấy.

Tệp: `evidence/do-cloud-20261120T2137Z.json`, kế hoạch đầy đủ `evidence/ke-hoach-cloud-<kind>-<câu>.json` (chỉ cấu trúc, mã
tin dạng băm, không có dòng dữ liệu).

## Nguyên nhân

Khoá căn `can_key` tính bằng một câu con tương quan cho từng tin:
`(SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id)`.

- Trên cloud, `property_offers` (≈125 nghìn dòng) chỉ có khoá chính `(property_id, offer_id)`; KHÔNG có
  `property_offers_offer_idx ON property_offers(offer_id)` mà migration 027 tạo ở máy thu.
- Kế hoạch: `Index Only Scan` trên `property_offers_pkey` chạy 8.404 lần (tab Bán, cây vị trí), mỗi lần ≈3,85 ms,
  6,37 triệu khối đọc — tức mỗi tin đi dọc cả khoá chính để tìm `offer_id`. 8.404 × 3,85 ms ≈ 32,4 giây = gần trọn thời gian câu.
- `offer_price_rank`, `sale_offers`, `areas`, `asset_nodes`, `sellers` có đủ chỉ mục cần; đọc đầy đủ trang 1 chỉ 1–22 ms.

## Thử một lần cách viết lại (chỉ đọc, mỗi tab một EXPLAIN ANALYZE)

Thay câu con bằng một lượt gom rồi nối:
`LEFT JOIN (SELECT offer_id, min(property_id)::text AS pid FROM property_offers GROUP BY offer_id) pk ON pk.offer_id = o.offer_id`
và `coalesce(pk.pid, o.offer_id) AS can_key`. Lệnh: `probes/thu-gom-truoc.ts`; tệp `evidence/thu-gom-truoc-cloud.json`.

| Tab | Trước (ms) | Sau (ms) | Dòng trước → sau |
|---|---|---|---|
| Bán | ≈32.500 | 385 | 7.688 → 7.688 |
| Cho thuê | ≈52.300 | 454 | 10.051 → 10.051 |

Số dòng khớp; khớp từng khoá căn (băm danh sách `offer_id, can_key` theo thứ tự) chưa đo — đo ở máy thu, nơi câu cũ chạy nhanh
nhờ có chỉ mục, nên so trọn được mà không phải chạy câu cũ nặng trên cloud.

## Hai đường, chọn ở Cổng Phạm vi

1. **Sửa câu trong vùng của hàng** (`app/src/lib/deals*`): đổi khoá căn sang gom-rồi-nối ở mọi chỗ dùng câu con này
   (hai chỗ nặng trong `deals.ts`: `dealsSql` nhánh có bảng hạng và `tinNheSql`; chỗ thứ ba ở `trangCuaCan` chỉ đọc một tin nên không nặng, đổi cho đồng bộ). Không DDL, cloud và máy thu cùng một câu.
   Khuyến nghị của N1.
2. **Thêm chỉ mục `property_offers(offer_id)` trên cloud**: là DDL trên Supabase, chỉ áp khi có lời riêng của Mạnh. Ghi
   thành một dòng riêng trên thẻ, không nằm trong đường 1.

Việc ngoài vùng ghi để trình: lược đồ cloud thiếu chỉ mục mà migration 027 tạo ở máy thu, nghĩa là đường dựng lược đồ cloud
không mang chỉ mục phụ theo. Có thể còn bảng khác thiếu như vậy; soát toàn bộ là việc riêng.

## Chưa đo

- Máy thu cùng điều kiện: chờ tải máy dưới 4 (21:37Z tải ≈7). Câu cũ ở máy thu có chỉ mục 027 nên dự kiến nhanh; mục đích
  chính là băm khớp khoá căn trước và sau khi viết lại.
- Thời gian tới số trên trang cloud thật (đầu–cuối qua trình duyệt): cần phiên đăng nhập Ops cloud; đo ở S4.
- Ngưỡng ≤5 giây là đề xuất của N1, chốt ở Cổng Phạm vi.

## Đường nền S1 (soát trên M5, 2026-12-01, GS chuyển)

Tại 1a052edd7: app 1300 đạt / 0 đỏ · pipeline 1240 / 0 · agent 421 / 0 · data-api xanh · scripts 1 đỏ
`scripts/chep-db-sang-m5.test.mjs` — lỗi nền của main trên M5 (đỏ ở mọi nhánh trên nền 8d5b77da5), không thuộc vòng này.
