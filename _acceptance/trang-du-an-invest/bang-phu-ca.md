# Bảng phủ ca — DA13 trang-du-an-invest

Đếm từ DB máy thu `oneinvest` :5433, chỉ đọc (`default_transaction_read_only=on`), 2026-12-04 19:40Z, cây `73d009f85`.
Câu đếm: `probes/dem-phu-ca.sql` (chép nguyên câu đã chạy). Chỉ có số đếm, không có tên người bán, chữ bài hay tên nguồn.

## Tiêu chí lên Invest (ROADMAP §3 mục 39, siết bởi mục 44 Hỏi-1)

Ba vế, đủ cả ba: (a) có nguồn danh mục đã qua thẻ luật hoặc đã người duyệt cặp nối · (b) có xã/phường · (c) có tin đang rao
hoặc quỹ căn chủ đầu tư.

Cách đọc từng vế trên dữ liệu hôm nay:
- (a) dòng nối `status = 'noi'` trong `project_links` mang `rule_id` của một thẻ luật chưa đảo (`dao_at IS NULL`), hoặc dòng
  `can_cu = 'noi-tay'`, hoặc dòng `noi` của `s08_project_links` (bảng nối riêng của S08, duyệt tay). Dòng `can_cu = 'ung-vien'`
  (170 nút ứng viên S09 chưa qua thẻ) không tính.
- (b) `asset_nodes.area_ids` có một khu `region_type = 'submarket'` (phường/xã).
- (c) tin: `offer_project.status = 'mot_du_an'` (local) và `offer_registry_link.project_node_id` (đã lên cloud); quỹ căn: dòng
  `stg_s08_inventory` qua nối S08, `v_s09_db_quy_can` qua nối S09, `s10_quy_can_du_an`.

## Ô đếm theo biến thể tiêu chí

| Biến thể | Dự án | Có tin | Tổng tin | Có quỹ căn | Có giá CĐT | Có toà | Có chủ đầu tư | Có pháp lý | Có quy mô | Có tiến độ | Ai đọc đầu ra này phía sau |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Tất cả nút `project` | 660 | 338 | 26.290 | 160 | 154 | 162 | 155 | 133 | 103 | 40 | — |
| **Chặt**: (a) chỉ nguồn danh mục S08/S09/S10 | **101** | 19 | 12.145 | 91 | 91 | 15 | 90 | 78 | 62 | 24 | trang dự án Invest; đếm AC |
| **Rộng**: (a) tính cả thẻ luật S06 | **417** | 335 | 25.750 | 91 | 91 | 15 | 90 | 78 | 62 | 24 | trang dự án Invest; đếm AC |
| Rộng + nút `xac_minh` | 418 | 336 | 25.857 | 91 | 91 | 15 | 90 | 78 | 62 | 24 | — (lệch 1 so với Rộng) |
| Loại: qua (a) nhưng không có xã | 55 | 2 | 433 | 46 | 46 | 2 | 54 | 44 | 33 | 13 | trả 404; DV/DA1 sửa xã |
| Loại: qua (a), có xã, không tin không quỹ | 12 | 0 | 0 | 0 | 0 | 0 | 11 | 11 | 8 | 3 | trả 404 |
| Loại: chưa qua (a) | 176 | 1 | 107 | 23 | 17 | 145 | 0 | 0 | 0 | 0 | trả 404 (gồm 170 nút ứng viên S09) |

Cột «Có chủ đầu tư» ở bảng trên đếm cả giá trị «KHÁC» (90); bỏ «KHÁC» còn 58 (`probes/dem-phu-ca.sql` sửa một dòng, chạy lại 04/12).
Trong 101 dự án Chặt: quỹ căn S08 90 · S09 3 · S10 0; giá CĐT S16 3; 9 nút `xac_minh`; tin local 12.145 = tin đã lên cloud 12.145.

## Ô đếm theo trường hiển thị (trên tập Rộng, 417)

| Trường | Nguồn hôm nay | Có | Đã lên cloud? | Ghi |
|---|---|---|---|---|
| Tên, slug, cây phân khu | `asset_nodes` | 417 | có | |
| Phường, tỉnh | `asset_nodes.area_ids` → `areas` | 417 | có | |
| Toà | `buildings` qua `v_toa_nut_vung` | 15 | `registry_buildings` có | 15/417 |
| Tin đang rao | `offer_registry_link.project_node_id` | 335 | có | khớp local từng dự án |
| Chủ đầu tư | `stg_s08_project.investor` | 58 | **không** | chỉ qua nối S08; 90 có chữ, nhưng 32 ghi «KHÁC» (không phải tên) — tính là chưa có |
| Pháp lý | `stg_s08_project.ownership_type_raw` | 78 | **không** | chữ nguồn: «Sở hữu lâu dài», «50 năm»… |
| Quy mô | `stg_s08_project.total_area_raw` | 62 | **không** | chữ nguồn |
| Tiến độ (cho huy hiệu) | `stg_s08_project.progress_raw` | 24 | **không** | «Đang thi công», «Đã bàn giao»… |
| Huy hiệu «Đang mở bán» | quỹ căn có căn `notSold` | ≤ 91 | **không** | suy, xem thiết kế §3 |
| Giá chủ đầu tư | S08 `apartment_price`, S09 `gia_ban_min/max`, S16 `v_s16_gia_cdt` | 91 | **không** | S16 chỉ 3 dự án |
| Quỹ căn | S08 `state` (notSold 92.097 / sold 30.348 dòng mọi snapshot), S09 `trang_thai_ban` | 91 | **không** | bảng thô không được lên cloud (pii-spl.md) |
| S07 (trạng thái, pháp lý, chủ đầu tư) | `stg_s07_project` 411 dự án | **0 nối** | không | chưa có dòng S07 nào trong `project_links` |

## Kết luận đọc từ bảng

1. Cloud hôm nay chỉ đủ cho tên, phường, toà và tin. Chủ đầu tư, pháp lý, quy mô, giá CĐT và quỹ căn chỉ có ở bảng thô trên máy
   thu; cả bảng nối (`project_links`) cũng không lên cloud, nên cloud không tự tính được vế (a).
2. Muốn trang có đủ chín trường của câu giao thì phải có một bảng hồ sơ dự án công khai dựng sẵn ở máy thu (luật 10), chỉ gồm
   dự án đạt tiêu chí và giá trị đã gom (khoảng giá, số căn theo trạng thái), rồi đồng bộ lên cloud. Việc này cần một migration,
   sửa `sync-cloud` và DDL trên cloud (lời Mạnh).
3. Biến thể tiêu chí quyết số trang: Chặt 101 trang (19 có tin), Rộng 417 trang (335 có tin). Ở cả hai, 58 dự án có chủ đầu tư thật,
   nên phần lớn trang của biến thể Rộng chỉ có tên, phường và tin.
4. Không có nguồn nào cho «Sắp mở bán» hôm nay; huy hiệu này chưa hiện được ở DA13.

## Ô bỏ

- Dự án con (`parent_id`): 0 nút có cha — ngoài phạm vi, vì không có dữ liệu để thử; thiết kế vẫn hiện cây phân khu.
- S10 quỹ căn: 0 nút có — giữ trong câu gom để khi có thì hiện, không có ca thử dữ liệu thật.
- Tin S02, S08: không bao giờ là tin hiển thị (AGENTS.md luật 6) — không đếm.
