# VT1 gan-tin-len-cloud — tin trên cloud mang dự án, toà, căn đã phân xử, ghép danh bạ bằng UPI

Ngày: 2026-12-01 · Hạng: T3 (đổi đường dữ liệu lên cloud) · Mốc: MS5a (đầu đường găng VT1 → PL37)
Nguồn: hàng VT1 `docs/plan/lo-trinh.json`; audit 30/11 `docs/research/audit-truong-tin-invest-3011.md` mục 3d, phụ lục P5;
ADR-0013, ADR-0016 §4–§5, §9; `docs/plan/pham-vi-audit-truong-tin-3011.md` (lời Mạnh 30/11, không phủ DDL/ghi cloud).

## 1. Vấn đề

Ba view gắn tin vào danh bạ (`offer_project`, `offer_building`, `offer_unit`) chỉ có ở máy thu; `sync-cloud` không chở chúng. Cloud vì
vậy không phân biệt được tin đã đối chiếu với danh bạ và tin chỉ có chữ toà của bài. PL37 («hiện toà, phân khu nguyên văn kèm nhãn
chưa đối chiếu») và VT0, VT2 cần biết điều này trên cloud.

## 2. Bảng phủ ca (đếm DB máy thu 01/12 khoảng 08:50Z, chỉ đọc; tập `VISIBLE` của `offers-public.ts`)

| Nguồn × loại | Tin | Dự án (`mot_du_an`) | Toà (`gan/toa`) | Phân khu (`gan/vung`) | Trục | Căn | Xung đột | Ai đọc phía sau |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| S03 căn hộ | 2.893 | 2.860 | 1.231 | 348 | 446 | 33 | 0 | PL37, VT0, CG7/HG1 (nhóm giá theo toà) |
| S03 nhà đất | 199 | 190 | 0 | 0 | 0 | 0 | 0 | VT0 |
| S06 căn hộ | 25.507 | 8.597 | 0 | 0 | 0 | 0 | 0 | VT0 |
| S06 nhà đất | 42.171 | 0 | 0 | 0 | 0 | 0 | 0 | — (ngoài phạm vi: chưa gắn được) |
| S06 khác | 27.233 | 0 | 0 | 0 | 0 | 0 | 0 | — (ngoài phạm vi: chưa gắn được) |
| **Tổng** | **98.003** | **11.647** | **1.231** | **348** | **446** | **33** | **0** | |

Toàn bảng (không lọc `VISIBLE`): `offer_project` 25.303 dòng (S03 10.188 theo bài, S06 15.115 theo mã nguồn, 0 xung đột),
`offer_building` 5.284 (gắn toà 3.566 · gắn vùng 1.666 · xung đột 52), `offer_unit` 3.566 (toà 2.912 · trục 590 · căn 64);
0 dòng trùng `offer_id` ở cả ba; 115 toà khác nhau được gắn. Danh bạ: 937 toà `active` (cả 937 có bí danh tên; 26 toà có hơn một
tên), 3.471 trục, 111.697 căn; `asset_nodes` 660 dự án, 82 phân khu (đã lên cloud). 0 toà có địa chỉ hay toạ độ.
Thời gian đọc view tại máy thu: `offer_project` ~3 s, `offer_building` ~1 s, `offer_unit` ~11 s.

Tập đếm chung của mọi phép đo hàng này (E1, E8, E9): tin sống theo bảng-con-của-tin-sống của `sync-cloud`, trừ tin S03 đọc từ ảnh
(GT9) — đúng tập đi lên cloud; mỗi lần in hai kiểu đếm (cộng dồn «có ít nhất mức X», loại trừ theo `muc`). Bảng trên là tập
`VISIBLE` (tập màn Invest), để so với audit; con số nghiệm thu đo trên tập đếm chung.

Lệch với số 30/11 của hàng (1.278 toà · 349 phân khu · 33 căn): tập `VISIBLE` trượt theo cửa sổ 30 ngày; S4 và lượt áp đo lại
bằng cùng lệnh, so với số cùng giờ, không so với số 30/11.

## 3. Hình theo RESO DD 2.1 (audit 3d điểm 5)

```
cloud.sale_offers (Property, đã có) ──offer_id──▶ cloud.offer_registry_link (mới, 1 dòng/tin đã gắn)
                                                     universal_property_id ──▶ cloud.registry_buildings (mới, 1 dòng/toà)
                                                     project_node_id / subzone_node_id ──▶ cloud.asset_nodes (đã có)
```

- `offer_registry_link` — một dòng mỗi tin sống có ít nhất một nơi gắn hợp lệ: `offer_id`, `muc` (`du_an` · `phan_khu` · `toa` ·
  `truc` · `can` — mức sâu nhất), `project_node_id`, `project_evidence` (`bai` · `ma_nguon`), `subzone_node_id`,
  `universal_property_id` (UPI toà), `universal_property_sub_id` (`units.sub_id` khi tới căn, mã trục khi tới trục), `stack_key`,
  `unit_floor_location` (tầng), `unit_key`, `xung_dot` (bool) và `xung_dot_muc` (`du_an` · `toa` · `can`) — bản nháp theo khuyến nghị
  Hỏi-4: tin xung đột có một dòng mang cờ, không có phần gắn của mức xung đột; UPI chỉ lấy từ toà `active` nên mọi UPI có dòng ở
  `registry_buildings` (đóng tham chiếu, đo bằng đếm mồ côi).
- `registry_buildings` — một dòng mỗi toà `active`: `building_key`, `universal_property_id`, `region_node_id` (nút dự án hay phân
  khu theo `v_toa_nut_vung`), `building_name` (bí danh `ten` theo thứ tự nguồn S09 → S08 → S16 → S03, cùng luật với
  `data-api/src/routes/properties.ts` `THU_TU_TEN`), `iso_region`, `catalog_tier`. `SubdivisionName`/`ComplexName` không chép: màn ghép
  qua `region_node_id` → `asset_nodes` (đã trên cloud), như PB6 làm ở máy thu.
- Ở máy thu, hai quan hệ là VIEW (migration mới) đọc ba view gắn sẵn có; `sync-cloud` đọc view như đọc `sale_offers` (cũng là view).
  Trên cloud là BẢNG thường, nạp lại trọn mỗi lượt như mọi bảng FILL. Không `field_assertions`, không `registry_aliases`, không view
  gắn nào lên cloud.

## 4. Đường sync

- `FILL` thêm `registry_buildings`, `offer_registry_link` (sau `asset_nodes`, `sale_offers`).
- `CHILD_OF_LIVE.offer_registry_link = ["offer_id", "sale_offers", "offer_id"]`; sau khi GT9 gộp: thêm `IMAGE_ONLY_ROWS.offer_registry_link`
  (tin S03 đọc từ ảnh ở lại máy thu, kéo theo dòng gắn của nó).
- `BANG_TUY_CHON` thêm cả hai, trỏ tệp DDL cloud `docs/ops/cloud-schema-catchup-2026-12-0x-gan-tin.sql`: mã gộp trước khi Mạnh cho áp
  DDL, lượt sync bỏ qua đúng hai bảng với một dòng, các bảng khác chạy như cũ.
- Che + soát: hai bảng đi qua bộ che HT26 và bộ soát mọi bảng FILL như mọi bảng; tên toà là thông tin dự án công khai (mục 38), giá trị
  mang tên nguồn thật bị che thành mã.
- `leakGate` thêm `field_assertions`, `registry_aliases`, `offer_project`, `offer_building`, `offer_unit` vào danh sách phải vắng hoặc
  0 dòng trên cloud.
- DDL cloud: tệp catchup mang `CREATE TABLE IF NOT EXISTS` hai bảng, không khoá ngoại tới bảng tin (cùng lý do `offer_price_rank`),
  `REVOKE ALL … FROM anon, authenticated`. Script sync không gửi DDL.

## 5. Lượt áp (sau khi PR gộp, chỉ khi có lời riêng của Mạnh) — `_acceptance/gan-tin-len-cloud/ap.md`

1. Lệnh áp: migration mới lên DB máy thu (`/new-migration` quy trình), tệp catchup lên cloud qua Management API.
2. Số chạy thử: `sync-cloud --kho` trên máy thu in số dòng hai bảng mới.
3. Sao lưu trước: dump schema `public` cloud (chỉ DDL) và DB máy thu theo quy trình kho.
4. Cách lùi: `DROP TABLE` hai bảng cloud (không bảng nào khác tham chiếu), bỏ hai tên khỏi FILL; DROP VIEW máy thu.
5. Lệnh kiểm sau: P5 hai phía (`pipeline/scripts/do-gan-tin-cloud.mjs`) — số tin có dự án/toà/phân khu/trục/căn trên cloud = máy thu cùng giờ
   (lệch ≤ số tin mới giữa hai lần đọc, như audit lệch 7 tin).

## 6. Không làm ở hàng này

- Đọc trên màn (PL37, VT0, VT2), data-api (API1) — hàng riêng đọc bảng mới.
- Địa chỉ, toạ độ toà; trục, căn danh mục; phát biểu dự án (DA15/DA17) — DN4 và KT1.
- Kế thừa danh bạ → tin ngoài `area_id` (KT1).
- Gắn thêm tin (đổi bộ phân xử) — MS3.

## 7. Đặc tả UX

Bỏ: hàng không có mặt người nhìn (xem sổ quyết định, `bỏ đặc-tả-UX`).
