# ON26 — Ops: «Gắn căn» của S03 đọc `offer_unit` (`ops-gan-can-s03-doc-offer-unit`)

Ngày: 2026-11-28 · Dãy U1 · Tầng T2 · Nhánh `feat/ops-gan-can-s03-doc-offer-unit`, cắt từ đầu nhánh ON25
(`feat/ops-hien-dung-chang-s03` @3c11ae174) vì cùng sửa `pipeline/sql/600_data_flow.sql`. Lời giao: giám sát 28/11, sau khi PL36
(`ghep-tin-vao-truc-can`, #571) áp migration 131 + 138 trên máy thu lúc 2026-11-27 19:07Z.

## Vấn đề

`/ops/data-flow` có chặng «Gắn căn» (Sankey mức sâu nhất, cột lưới, đường xu hướng) luôn 0 vì `600_data_flow.sql` viết cứng
`gan_can_link AS (SELECT NULL::text AS offer_id WHERE false)`. Nay PL36 đã dựng view `offer_unit` trên máy thu: mỗi tin S03 đã gắn toà
có một dòng mức sâu nhất. Đo 28/11 (phiên chỉ đọc, dưới 1 giây):

| `offer_unit.muc` | Tin S03 sống |
|---|---|
| `toa` (dừng ở toà) | 2.617 |
| `truc` (tới trục, chưa tới căn) | 493 |
| `can` (tới căn của danh bạ) | 57 |

Tổng 3.167 = đúng số «Khớp toà» của ON25.

## Thiết kế

### Phần 1 — «Gắn căn» đọc `offer_unit` (`600_data_flow.sql`)

- `gan_can_link AS MATERIALIZED (SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc = 'can')`. Nghĩa «Gắn căn» trong
  `CONTEXT.md` (mục **Gắn căn**, FRAMING §3.4) là tin khớp một căn của danh bạ — đúng `muc = 'can'`; tin tới trục chưa tới căn không tính.
- Hệ quả trên màn, không cột mới (đều do `unit_linked`):
  - `sources[S03].unitLinked` all 0 → 57 (7d 0 → 20); Sankey «Gắn căn» S03 có số; `deepest.located` all 9.239 → 9.182.
  - `uniqueIdPending` (tin đủ định danh chưa gắn căn) S03 all 390 → 333.
  - Chuỗi ngày `days[].unitLinked` (biểu đồ chặng) tính lại cả 30 ngày theo `first_seen` — không phải số chốt theo ngày.
- Bộ chạy giữ đường lùi như ON25: `than-600.mjs` thêm `DONG_GAN_CAN` + `canKhiCoView` (DB chưa có `offer_unit` → CTE rỗng + một dòng
  stderr); `chayLamTuoi` gọi cả ba; `app/tests/ops-dong-chay-fixture.ts` tạo bảng `offer_unit` rỗng trong lược đồ tạm; ca DC-AC-1 đi
  qua cả ba hàm.
- «Gom cụm» S03 không đổi: đọc `property_offers`, máy thu chỉ có dòng S06 — chưa có bộ dựng căn cho S03.

### Phần 2 — mức «tới trục» (Hỏi-1)

Chặng Sankey và lưới là thang mức nhận diện đã chốt (Gắn căn › Định vị › Gom cụm › Chưa định vị, hồ sơ `gan-can-dinh-danh-duy-nhat`).
Thêm một bậc «Khớp trục» vào thang là đổi nghĩa sản phẩm đã chốt — câu cho Mạnh. Khuyến nghị: **không thêm bậc**, thêm **hai số mốc S03**
cạnh «Khớp toà» trên biểu đồ số mốc (nơi tiến độ khớp danh bạ đang được theo dõi theo ngày):

- «Khớp trục» (`stack_linked`) = tin có dòng `offer_unit` `muc IN ('truc', 'can')` → 550. Tính cả tin tới căn, cùng luật «mức này hoặc
  sâu hơn» với «Khớp toà» (3.167 gồm cả trục, căn) và «Có hạng cấp dự án» (gồm phân khu, toà). Lời giao nêu 493 là số tin dừng ở trục.
- «Gắn căn» (`unit_linked`) = `muc = 'can'` → 57.
- Dòng `s03-moc-ngay` từ tám khoá (thêm hai); ngày đã ghi không có hai khoá → app đọc thành `null`: điểm đường đứt, `delta` null
  («Chưa có số hôm trước»), không 0, không `NaN` (`milestone-trend-data.ts` hôm nay trừ thẳng `today[key] - d1[key]`).
- App: `MilestoneKey`, `MILESTONES` thêm hai mục; `Milestone` có hai khoá tuỳ chọn. `CONTEXT.md` mục **Số mốc S03**: sáu con số.
- Khối `dataFlow` lên cloud chở `milestones` nguyên văn — không đổi bên đẩy; bản tin cũ không có khoá → `null` như trên.

### Ngoài phạm vi

- Gom cụm S03 (bộ dựng căn S03, việc 7 của điều tra 28/11).
- Thêm bậc «Khớp trục» vào Sankey/lưới (nếu Mạnh chọn ở Hỏi-1 thì mở hàng riêng).
- Ghi lại số mốc ngày cũ; thang bậc B0–B5 và các trang khác ngoài `/ops/data-flow`.

## Đặc tả UX

<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: `/ops/data-flow` → Sankey có nhánh «Gắn căn» của S03; lưới cột «Gắn căn» có số; biểu đồ số mốc thêm hai đường «Khớp trục», «Gắn căn».
- Biên: ngày trước ON26 không có hai khoá → hai đường bắt đầu từ ngày gộp, ô số mốc ghi «Chưa có số hôm trước».
- Lỗi & quay lại: không đổi — vùng đã có trạng thái trống/lỗi.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/data-flow` | Thấy tin đi tới mức nhận diện nào | thanh bên Ops |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-moc-khoa-moi-ngay-dau | data-flow | Hai ô mới có số hôm nay, dòng phụ «Chưa có số hôm trước», đường một điểm | Đọc số |
| ST-moc-khoi-cu | data-flow (cloud) | Bản tin cũ: hai ô mới không có số («—») | Chờ lượt đẩy kế |
| ST-sankey-gan-can | data-flow | Nhánh «Gắn căn» S03 có số | Bấm xem bản ghi |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Không thêm bậc vào Sankey/lưới (theo khuyến nghị Hỏi-1).

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Biểu đồ số mốc (`milestone-trend`) | dùng | Thêm hai mục vào danh sách có sẵn |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: trang Dòng chảy đã là bảng điều khiển; hàng chỉ đổi số và thêm hai ô vào vùng có sẵn.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Mạnh và vai ops |
| Việc chính | Biết bao nhiêu tin S03 đã khớp tới toà, trục, căn của danh bạ |
| Tần suất | mỗi ngày |
| Số bản ghi | vài chục |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Phạm vi tệp

`pipeline/sql/600_data_flow.sql` · `pipeline/lib/than-600.mjs` · `pipeline/refresh-data-flow.mjs` · `pipeline/tests/so-moc-s03.itest.mjs`
· `app/tests/ops-dong-chay-fixture.ts` · `app/tests/dong-chay-cloud.test.tsx` · `app/src/components/ops/data-flow/milestone-trend-data.ts` ·
`app/src/lib/data-flow-queries.ts` · test app của số mốc · `CONTEXT.md` · `_acceptance/ops-gan-can-s03-doc-offer-unit/**`. Không migration,
không ghi cloud, không đụng tệp KEV2 #554.
