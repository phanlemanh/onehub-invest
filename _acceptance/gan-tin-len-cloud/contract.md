---
schema_version: 1
feature: Tin trên cloud mang dự án, toà, căn đã phân xử ở máy thu (UniversalPropertyId / UniversalPropertySubId), ghép được với danh bạ bằng UPI theo RESO DD 2.1
slug: gan-tin-len-cloud
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01T08:01:29Z
design_doc: docs/superpowers/specs/2026-12-01-gan-tin-len-cloud-design.md
---

# Acceptance Contract: gan-tin-len-cloud

## Context

Ba view gắn tin vào danh bạ (`offer_project`, `offer_building`, `offer_unit`) chỉ có ở máy thu, nên cloud không phân biệt tin đã đối
chiếu với danh bạ và tin chỉ có chữ (audit 30/11 mục 3d). Đếm máy thu 01/12 trên tập tin hiện được: 11.647 tin có dự án, 1.231 tin có
toà, 348 tin có phân khu, 446 tin tới trục, 33 tin tới căn; cloud có 0 cho toà, phân khu, trục, căn. Hàng này đưa lên cloud một bảng
gắn một dòng mỗi tin (UPI, SubId theo RESO DD 2.1) và một bảng toà tối thiểu để ghép bằng UPI. DDL và lượt ghi đầu trên cloud chờ lời
riêng của Mạnh (Hỏi-1).

## Criteria

- AC-1: Given DB máy thu sau migration mới, When đọc view `offer_registry_link`, Then mỗi tin sống có ít nhất một nơi gắn hay một xung
  đột có đúng một dòng; trên **tập đếm chung** (tin sống của `sale_offers` theo bảng-con-của-tin-sống, trừ tin đọc từ ảnh khi GT9 đã
  có — đúng tập lượt sync gửi lên), số tin theo **hai kiểu đếm** — cộng dồn «có ít nhất mức X» và loại trừ theo `muc` — bằng đếm thẳng
  từ ba view gắn trên cùng snapshot; tin xung đột mang cờ `xung_dot` và mức xung đột (theo Hỏi-4, bản nháp theo khuyến nghị).
- AC-2: Given ma trận viết trước trên lược đồ cấy (một tin cho mỗi ô: dự án theo bài, dự án theo mã nguồn S06, phân khu, toà, trục,
  căn, xung đột dự án, xung đột toà, tin trỏ toà đã nghỉ), When đọc `offer_registry_link`, Then `muc` là mức sâu nhất đã chốt,
  `universal_property_id` bằng `buildings.upi` của toà `active`, `universal_property_sub_id` bằng `units.sub_id` khi tới căn và mã trục khi
  tới trục, cột của mức chưa tới là NULL; ca xung đột có cờ `xung_dot` và không có phần gắn của mức xung đột; tin trỏ toà đã nghỉ không
  có UPI (dừng ở mức trên toà). Đóng tham chiếu: mọi UPI của view có dòng ở `registry_buildings`, mọi `project_node_id`,
  `subzone_node_id` có ở `asset_nodes` — đếm mồ côi = 0.
- AC-3: Given danh bạ máy thu, When đọc view `registry_buildings`, Then có đúng một dòng mỗi toà `active` (937 hôm nay) mang khoá,
  UPI, nút vùng theo `v_toa_nut_vung`, `iso_region`, `catalog_tier` và tên toà chọn theo thứ tự nguồn S09 → S08 → S16 → S03 (cùng luật
  `data-api/src/routes/properties.ts`); toà có nhiều tên ra đúng một tên, kể cả hai bí danh cùng một nguồn (chọn bí danh cũ nhất của nguồn thắng); toà không tên có
  `building_name` NULL.
- AC-4: Given `sync-cloud` với cloud giả, When lượt chạy, Then hai bảng mới nằm trong FILL, dòng `offer_registry_link` chỉ gồm tin còn
  sống ở `sale_offers` (bảng con của tin sống); khi sync-cloud có bộ lọc tin đọc từ ảnh (`IMAGE_ONLY_ROWS`, GT9) thì mọi bảng FILL là con của `sale_offers`, gồm `offer_registry_link`, phải có mục lọc (test chốt đỏ khi thiếu, nêu tên bảng); cloud chưa có hai bảng thì lượt bỏ qua đúng hai bảng với một dòng nêu tệp DDL và vẫn
  chép mọi bảng khác.
- AC-5: Given một tên nguồn thật cấy vào `building_name` của một toà ở lược đồ cấy, When lượt sync đọc và che, Then giá trị gửi đi là mã
  `S0x` (bộ che HT26); tắt bước che ở lối thử thì lượt dừng ở pha soát, nêu `registry_buildings.building_name`, không dòng nào rời máy.
- AC-6: Given cloud giả có dòng ở `field_assertions`, `registry_aliases`, `offer_project`, `offer_building` hoặc `offer_unit`, When
  `leakGate` chạy, Then mỗi bảng ấy ra một vi phạm có tên; cloud vắng các bảng ấy hoặc 0 dòng thì không vi phạm.
- AC-7: Given tệp DDL cloud của hàng, When soát, Then tệp chỉ tạo hai bảng `offer_registry_link`, `registry_buildings` với cột khớp
  view máy thu, không khoá ngoại tới bảng tin, có `REVOKE` cho `anon`, `authenticated`, áp lại được (`IF NOT EXISTS`); `ap.md` có đủ năm
  thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.
- AC-8: Given DB máy thu thật, When chạy `sync-cloud --kho` (không mạng cloud), Then số dòng hai bảng mới trong payload bằng số đếm thẳng
  của AC-1 (cùng hàm đếm, cùng tập), AC-3 cùng giờ, đếm mồ côi UPI và nút trên dữ liệu thật = 0, bộ soát tên nguồn 0 vi phạm, và pha đọc thêm của hai bảng ≤ 30 giây.
- AC-9: Given lời riêng của Mạnh cho Hỏi-1 và hai bảng đã áp trên cloud, When lượt sync kế xong, Then lệnh đo hai phía
  (`pipeline/scripts/do-gan-tin-cloud.mjs`, phụ lục P5 mở rộng) cho số tin theo hai kiểu đếm của AC-1 trên cloud bằng máy thu cùng giờ (cùng hàm đếm)
  (lệch ≤ số tin mới giữa hai lần đọc), và cloud có 0 dòng ở năm bảng của AC-6.

## Coverage

Trục (quét theo preset entity-feature, trên vật «một tin × một nơi gắn»):
- Mức gắn: dự án · phân khu · toà · trục · căn · không gắn · xung đột → AC-1, AC-2.
- Đường chứng của dự án: theo bài (S03/S05) · theo mã nguồn (S06) → AC-2.
- Vòng đời: tin sống · tin nghỉ · tin đọc từ ảnh (GT9) · toà nghỉ/gộp → AC-2, AC-4.
- Lớp: máy thu view → payload → cloud bảng → leak gate → kiểm sau áp → AC-1, AC-8, AC-4, AC-6, AC-9.
- Tầng A: tên nguồn trong giá trị · bảng thô lên cloud → AC-5, AC-6.
- Thước CE: 7 mức gắn × 2 đường chứng dự án × 4 trạng thái vòng đời = ô phủ bằng ma trận AC-2 (9 ô cấy) + đếm thật AC-1/AC-8;
  [CE chưa kiểm chứng] tổ hợp «căn + tin đọc từ ảnh» chỉ có sau GT9.

## Đường đo

- Ngưỡng «số tin trên cloud có toà, phân khu, căn khớp máy thu» (opportunity.md) → `pipeline/scripts/do-gan-tin-cloud.mjs` chạy hai phía (AC-9),
  số máy thu từ AC-1/AC-8.
- «cấy tên nguồn thật thì bộ soát đỏ» → AC-5.
- «không field_assertions thô hay view gắn nào lên cloud» → AC-6 (leak gate mỗi lượt) + AC-9 (đo sau áp).

## Out of scope

- Hiện toà, phân khu, dự án trên màn Invest (PL37, VT0, VT2) và trả qua data-api (API1).
- Địa chỉ, toạ độ toà; trục, căn danh mục lên cloud; phát biểu dự án (DN4, DA15, DA17).
- Kế thừa danh bạ → tin ngoài `area_id` (KT1).
- Đổi bộ phân xử gắn tin, gắn thêm tin (MS3).
- Tự áp DDL hay tự ghi lên cloud: chỉ theo `ap.md` sau lời riêng của Mạnh.

## Notes

- Hỏi-1 (Mạnh, khó đảo): cho áp DDL hai bảng và cho lượt sync ghi chúng lên Supabase.
- Hỏi-2 (GS) — ĐÃ CHỐT 01/12: GS đồng ý khuyến nghị, VT1 mang lõi chung (`registry_buildings` tối thiểu), DN4 mở rộng sau. Tie-break tên toà hai bí danh cùng nguồn ở data-api: GS giao làn M5.PB.
- Hỏi-4 (Mạnh): tin xung đột lên cloud thế nào — khuyến nghị chở cờ `xung_dot` + mức xung đột (một dòng, không phần gắn của mức ấy), để PL37
  hiện được «đang xung đột» mà không xin DDL lần hai; lối khác: không chở (AC-1, AC-2 bỏ vế xung đột, tin xung đột như tin chưa gắn).
- Hỏi-3 (Mạnh): Cổng Đáng của VT1 chưa ký (lời 30/11 không phủ chữ ký Cổng Đáng từng hàng) — khuyến nghị build, ký cùng lượt.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-02:
  - Ngoài-1: Tên toà lấy từ danh mục S16 lên cloud qua bảng registry_buildings (tên toà nhà công khai, không phải thông tin cá nhân), dù rào chặn S16 cũ không phủ bảng mang tên khác.
- VT1 gộp trước GT9 (GS 01/12, Mạnh 01/12 17:3xZ «VT1: đồng ý tách khỏi GT9; cho cả (a) và (b).»): bên gộp sau giải xung đột
  `pipeline/sync-cloud.mjs` và thêm `offer_registry_link` vào `IMAGE_ONLY_ROWS`; test chốt giữ việc này.
- Số migration: 148 (GS cấp 01/12; 147 thuộc CG11).
