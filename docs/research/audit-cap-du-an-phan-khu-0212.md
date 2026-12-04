# Audit cấp dự án, phân khu và khối «Số mốc S03 theo ngày» (02/12/2026)

Phiên chỉ đọc theo lời Mạnh 02/12. Không sửa mã, không ghi DB. Số đo đọc trên DB máy thu `oneinvest` trong giao dịch chỉ đọc
(`default_transaction_read_only=on`, trần 60 giây; câu chậm nhất 15 giây), khoảng 10:30–11:00 giờ VN ngày 02/12. Dòng số mốc
của ngày 02/12 đã được lượt làm tươi sau ảnh chụp ghi lại, nên số dưới đây lệch vài chục tin so với ảnh (VD «Có dự án» 10.402
so với 10.384 trên ảnh).

Bản 2 (02/12, chiều): sửa B5 và B9 theo view phân khu hiệu lực `v_toa_nut_vung`. Bản 1 đọc cột gốc `buildings.region_node_id`
nên báo nhầm 58 toà Ocean Park 1 treo thẳng dưới dự án; qua view chỉ còn 7. Bản 1 cũng gọi năm nút S16 lồng dưới nút cũ là «trùng»,
nhưng đó là nút đã nghỉ sau khi DA46 nối, 0 tin trỏ vào. Thêm §5: sổ quyết định và bộ luật chuẩn hoá cấu trúc danh bạ.

Bản 3 (02/12, tối): thêm §6, kiểm mười luật với RESO DD 2.1 và bảng phủ ca đếm từ DB máy thu, theo lời Mạnh «kiểm tra lại
xem đã đúng với reso dd 2.1 phủ hết các tình huống hiện nay trước khi thành một quyết định chuẩn hoá và đưa thành luật».
Kết quả: không luật nào trái DD 2.1, nhưng bộ luật chưa đủ để thành luật; §6.5 sửa bốn luật và thêm hai luật.

Câu hỏi của Mạnh, nguyên văn: «Hiện nay ở cấp độ dự án đang có 2 cấp độ nhưng tôi thấy gom lại hoặc chưa rõ ràng, ví dụ như Dự
án Vinhomes Ocean Park là dự án lớn Trong dự án lớn có dự án con, nhưng một số lại gọi là phân khu? Vậy trong bảng thống kê đây
nó được hiểu như thế nào? Và có hạng cấp toà đang bằng 0. Một điều nữa là bảng này nó đang đại diện cho dự án nó chưa phản ánh
được cấu trúc mô hình dữ liệu chung cho cả cao tầng và thấp tầng?»

## Trả lời ngắn

**1. «Có dự án» trong bảng hiểu thế nào.** Ô đếm tin S03 đang rao có **đúng một dự án gốc**: nút `asset_nodes` loại `project`
mà bài của tin trỏ tới, đi ngược lên cây tới nút `project` đầu tiên (view `offer_project`, `status = mot_du_an`). Tin gắn phân
khu, cụm hay toà đều được tính, vì nút nào cũng quy về dự án của nó. Hôm nay cây **không có dự án con**: cả 660 nút `project`
đều là gốc (`parent_id` trống). Không có nút «Vinhomes Ocean Park». Ocean Park 1, 2, 3 là ba dự án gốc độc lập. Mọi nút con là
`subzone` («Phân khu»), kể cả cụm S1, S2, R1, cùng ba nút loại `building` dưới Grand Park mà ADR-0016 §3 gọi là phân khu. Luật
đã chốt ở mục 39 Hỏi-2 («khác chủ đầu tư hay mở bán riêng là dự án con có cha, cùng chủ đầu tư là phân khu») và lời 17/11 Q-A
(đúc dự án con từ hậu tố khu OCP1, OCP2) **chưa vào dữ liệu**. Hai hàng làm việc này (DA8, DA38) chưa mở vòng. Chỗ Mạnh thấy
«dự án con» là tên nút do nguồn đặt (Masteri Centre Point, Lumière Boulevard), không phải một cấp trong cây. Ô «Có hạng cấp dự
án» đếm tin có điểm hạng ở cấp dự án gốc. Câu đếm có nhận cả cấp phân khu và toà, nhưng bộ chấm hạng hiện chỉ ghi cấp dự án
hoặc phường.

**2. «Có hạng cấp toà» = 0 vì chưa có bộ chấm cấp toà trên `main`.** `pipeline/sql/422_price_rank_du_an.sql` chỉ ghi
`cap = du_an` hoặc `phuong`. Ô đếm `cap = 'toa'` nên luôn bằng 0. Đây là hàng **CG11 `gia-tot-cap-toa`** (mốc MS3, hạn 09/12),
đang ở nhánh `feat/gia-tot-cap-toa`: bảng mới 147 `offer_price_rank_toa`, bộ chấm `424`, ngưỡng nhóm từ 10 phiếu (căn), toà
dưới 10 thì lùi lên phân khu. Đo trên bản chép ở M5 ngày 02/12: **ô 1 = 5.198 tin, ô 2 = 4.053 (78,0%)**, đích 50%. Đo hôm nay
trên máy thu: 115 toà có tin S03. Nhóm toà đủ 10 phiếu: 26 nhóm bán (1.080 tin), 64 nhóm thuê (1.875 tin). Ô đổi sau khi CG11
qua Cổng Bằng chứng, gộp, áp migration 147 lên DB máy thu và chạy lượt đêm. Lúc đó ô đếm **toà hoặc phân khu**, nên tên ô
«Có hạng cấp toà» sẽ hẹp hơn nghĩa thật (xem đề xuất Đ1).

**3. Đúng, khối hiện chỉ phản ánh cao tầng.** Chuỗi ô dự án → toà → trục → căn là chuỗi căn hộ. Đo trên dữ liệu:

- Bộ ghép toà và trục chỉ chạy cho căn hộ: 0 tin S03 «nhà riêng» (`house`, 371 tin) có dòng toà hay vùng. Thấp tầng dừng ở «Có
  dự án» (308/371) và hạng cấp dự án (236).
- Mô hình đã chốt cho thấp tầng (ADR-0016 §2, §4): nhà phố, biệt thự nguyên căn là **một toà** (UPI không SubId), không có trục.
  Lô, dãy chưa chốt (DA12: «lô là toà nguyên căn hay căn dưới dãy», chờ ADR-0016 Đợt 2).
- Dữ liệu đang làm khác mô hình: S16 nạp **cả một khu thấp tầng thành một «toà»**, mỗi nhà là một căn của toà. Ví dụ toà
  COXANH (Ocean Park 2) có 2.110 nhà, SANHO có 1.650 nhà. Tổng cộng 25 «toà» chứa 10.787 căn loại nhà riêng; riêng 14 «toà» đã
  chứa trên 100 nhà mỗi toà. Qua view phân khu hiệu lực, các «toà» này nằm đúng dưới phân khu cùng tên (Cọ Xanh, San Hô…), nên
  một phân khu thấp tầng hiện là đúng **một** «toà». Ở Ocean Park 1, các phân khu thấp tầng còn có 64 «toà» S09 dạng «Ngọc Trai
  01» (dãy hoặc lô), 0 căn, đứng song song với «toà» S16 NGOCTRAI1 chứa nhà. Một khu vì vậy có hai biểu diễn ở hai độ mịn khác
  nhau, và không biểu diễn nào là «một nhà = một toà».

Phần trả lời câu hỏi tiếp theo của Mạnh («xem các quyết định để chuẩn hoá, tránh thu dữ liệu sai lệch») nằm ở **§5**: sổ quyết
định đã chốt, chỗ nào đã vào mã, chỗ nào chưa, và mười luật chuẩn hoá kèm số vi phạm hôm nay.

Đề xuất bộ ô chung: giữ một thang bảy mức dự án → phân khu → vật thể → trục → căn → hạng dự án → hạng phân khu/toà, thêm bộ chọn
**Căn hộ · Thấp tầng · Tất cả**. Ô «Khớp toà» đổi thành «Khớp toà, nhà» (vật thể ADR-0016), ô «Khớp trục» chỉ hiện cho căn hộ.
Thêm ô «Tới phân khu». Ô hạng cấp toà đổi tên thành «Có hạng cấp phân khu, toà» (mục Đề xuất).

## 1. Khối đếm gì: lần theo mã

Khối là `app/src/components/ops/data-flow/milestone-trend.tsx`. Nó đọc `facts.milestones`, do CTE `moc_hom_nay` của
`pipeline/sql/600_data_flow.sql` ghi mỗi ngày VN vào `dq_check_results` (`check_name = 's03-moc-ngay'`). Mẫu số là
`offers_total`, đếm tin `sale_offers` (view sống) có `source = 'S03'`.

| Ô trên màn | Khoá | Câu đếm (600_data_flow.sql) | Nguồn thật |
|---|---|---|---|
| Có dự án | `project_linked` | `offer_project.status = 'mot_du_an'` | view 105: phát biểu `project_node_id` trên bài, đi `parent_id` tới nút `project` đầu tiên |
| Khớp toà | `building_linked` | `offer_building.status = 'gan' AND muc = 'toa'` | view 117: bộ ghép toà PL20 |
| Khớp trục | `stack_linked` | `offer_unit.status = 'gan' AND muc IN ('truc','can')` | view 131/138: PL36 |
| Gắn căn | `unit_linked` | `offer_unit … muc = 'can'` | như trên |
| Có hạng cấp dự án | `project_ranked` | `offer_price_rank.cap IN ('du_an','phan_khu','toa')` có `hang_pct` | 422: thực tế chỉ có `du_an` |
| Có hạng cấp toà | `building_ranked` | `offer_price_rank.cap = 'toa'` có `hang_pct` | không bước nào ghi `toa`, nên luôn 0 |

Ghi chú về `offer_project`: đệ quy dừng ở nút `project` **đầu tiên** đi từ dưới lên (`WHERE g.node_type <> 'project'`). Khi
DA8/DA38 thêm dự án con có cha, tin gắn dự án con sẽ quy về **dự án con**, không về dự án cha. «Có dự án» vẫn đếm đúng số tin,
nhưng mọi chỗ gom theo `project_node_id` (nhóm so giá cấp dự án ở 422, /ops/deals) sẽ đổi nhóm. Xem Đ3.

## 2. Số đo

### B1. Mức gắn sâu nhất của tin S03 đang rao (loại trừ lẫn nhau)

| Mức sâu nhất | Tin | Căn hộ | Loại khác (house, unknown) |
|---|---:|---:|---:|
| Căn | 65 | 65 | 0 |
| Trục | 598 | 598 | 0 |
| Toà | 2.985 | 2.985 | 0 |
| Vùng (phân khu, cụm) | 1.702 | 1.702 | 0 |
| Bộ ghép toà xung đột | 53 | 53 | 0 |
| Chỉ tới dự án | 4.999 | 4.300 | 699 |
| Không có dự án | 607 | 277 | 330 |
| **Tổng** | **11.009** | **9.980** | **1.029** |

Sáu dòng đầu cộng lại là 10.402, đúng bằng «Có dự án» của dòng số mốc 02/12. Không tin nào có dòng toà hay vùng mà thiếu dự án
(B10: 0). «Khớp toà» 3.648 = toà + trục + căn (cộng dồn).

```sql
WITH o AS MATERIALIZED (SELECT offer_id, property_type FROM sale_offers WHERE source='S03'),
op AS MATERIALIZED (SELECT offer_id, status FROM offer_project WHERE source='S03'),
ob AS MATERIALIZED (SELECT offer_id, status, muc FROM offer_building),
ou AS MATERIALIZED (SELECT offer_id, status, muc FROM offer_unit WHERE status='gan')
SELECT CASE
  WHEN EXISTS (SELECT 1 FROM ou WHERE ou.offer_id=o.offer_id AND muc='can') THEN '1 can'
  WHEN EXISTS (SELECT 1 FROM ou WHERE ou.offer_id=o.offer_id AND muc='truc') THEN '2 truc'
  WHEN EXISTS (SELECT 1 FROM ob WHERE ob.offer_id=o.offer_id AND status='gan' AND muc='toa') THEN '3 toa'
  WHEN EXISTS (SELECT 1 FROM ob WHERE ob.offer_id=o.offer_id AND status='gan' AND muc='vung') THEN '4 vung'
  WHEN EXISTS (SELECT 1 FROM ob WHERE ob.offer_id=o.offer_id AND status='xung_dot') THEN '4x ob xung_dot'
  WHEN EXISTS (SELECT 1 FROM op WHERE op.offer_id=o.offer_id AND status='mot_du_an') THEN '5 chi du an'
  WHEN EXISTS (SELECT 1 FROM op WHERE op.offer_id=o.offer_id AND status='xung_dot') THEN '6 du an xung dot'
  ELSE '7 khong' END AS muc,
  count(*) n, count(*) FILTER (WHERE property_type='apartment') can_ho,
  count(*) FILTER (WHERE property_type<>'apartment' OR property_type IS NULL) khac
FROM o GROUP BY 1 ORDER BY 1;
```

### B2. Cây danh bạ: có dự án con không

| Tầng cây | Loại nút | Số nút |
|---|---|---:|
| 0 (gốc) | `project` | 660 |
| 1 | `subzone` | 63 |
| 1 | `building` (ba nút Grand Park, ADR-0016 §3 gọi là phân khu) | 3 |
| 2 | `subzone` (cụm, hay phân khu S16 lồng dưới phân khu cũ) | 16 |
| 3 | `subzone` | 3 |

**0/660 nút `project` có cha.** CHECK của `asset_nodes.node_type` chỉ nhận `project`, `subzone`, `building`. Dự án con theo mục
39 là `project` có `parent_id`, nên lược đồ cho phép, nhưng chưa có dòng nào.

```sql
WITH RECURSIVE t AS (SELECT id, node_type, parent_id, 0 AS d FROM asset_nodes WHERE parent_id IS NULL
 UNION ALL SELECT n.id, n.node_type, n.parent_id, t.d+1 FROM asset_nodes n JOIN t ON n.parent_id=t.id)
SELECT d, node_type, count(*) FROM t GROUP BY 1,2 ORDER BY 1,2;
```

### B3. Bài của tin S03 trỏ vào loại nút nào

| Phát biểu trên bài | Loại nút đích | Tầng cây | Tin |
|---|---|---:|---:|
| `project_node_id` | `project` | 0 | 10.402 |
| `subzone_node_id` | `building` (phân khu Grand Park) | 1 | 364 |
| `subzone_node_id` | `subzone` (phân khu) | 1 | 468 |
| `subzone_node_id` | `subzone` (cụm, phân khu lồng) | 2 | 1.178 |

Mọi tin có dự án đều có phát biểu dự án gốc riêng. Phát biểu phân khu là phát biểu thứ hai, đi kèm. Tin dừng ở mức vùng của bộ
ghép toà (1.702) trỏ vào: nút `building` Grand Park 340, phân khu tầng 1 là 198, cụm tầng 2 là 1.164.

```sql
WITH RECURSIVE sau AS (SELECT id, 0 AS d FROM asset_nodes WHERE parent_id IS NULL
  UNION ALL SELECT n.id, s.d+1 FROM asset_nodes n JOIN sau s ON n.parent_id=s.id),
b AS MATERIALIZED (SELECT DISTINCT o.offer_id, 'S03:'||p AS sk FROM sale_offers o, unnest(o.post_ids) p WHERE o.source='S03')
SELECT f.field, n.node_type, s.d, count(DISTINCT b.offer_id)
FROM b JOIN field_assertions f ON f.subject_key=b.sk AND f.field IN ('project_node_id','subzone_node_id') AND f.retracted_at IS NULL
LEFT JOIN asset_nodes n ON n.id = CASE WHEN f.value ~ '^[0-9]+$' THEN f.value::bigint END
LEFT JOIN sau s ON s.id=n.id GROUP BY 1,2,3 ORDER BY 1,2,3;
```

### B4. Tin S03 theo dự án gốc

| Dự án gốc | Tin | Căn hộ | Toà | Vùng | Căn hộ chỉ tới dự án | Loại khác | Toà trong danh bạ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Vinhomes Grand Park | 6.685 | 6.482 | 2.111 | 1.429 | 2.942 | 203 | 90 |
| Vinhomes Ocean Park 1 | 2.985 | 2.619 | 1.537 | 273 | 809 | 366 | 160 |
| Vinhomes Smart City | 526 | 502 | 0 | 0 | 502 | 24 | 39 |
| Ecopark | 108 | 38 | 0 | 0 | 38 | 70 | 0 |
| The Global City | 61 | 38 | 0 | 0 | 38 | 23 | 0 |
| Vinhomes Ocean Park 2 | 20 | 11 | 0 | 0 | 11 | 9 | 14 |
| Vinhomes Ocean Park 3 | 12 | 8 | 0 | 0 | 8 | 4 | 7 |
| Bốn dự án khác | 5 | 5 | 0 | 0 | 5 | 0 | — |

Ocean Park 2 và 3 chỉ có 32 tin cộng lại. Grand Park và Ocean Park 1 chiếm 93% tin có dự án.

### B5. Cây Ocean Park 1, 2, 3 (ba gốc rời, không có cha chung)

Toà đọc theo **phân khu hiệu lực** (view `v_toa_nut_vung`, cùng view mà `/ops/registry`, bộ ghép toà và CG11 đọc). Cột gốc
`buildings.region_node_id` không đổi được (rào chỉ-thêm 082), nên khác view: ở cột gốc 793/937 toà treo thẳng dưới dự án, qua
view còn 644, trong đó 630 là toà S09 chưa có căn. «Nghỉ» là nút đã được DA46 nối về nút cũ (`meta.nghi = true`, giữ làm lịch
sử, 0 tin và 0 phát biểu trỏ vào).

Ocean Park 1 (nút 1):

| Đường trong cây | Toà (có căn) | Tin gắn toà | Tin gắn vùng |
|---|---:|---:|---:|
| Ocean Park 1 (gốc dự án) | 7 (6) | 17 | 0 |
| › The Paris | 5 (5) | 403 | 3 |
| › The London | 3 (3) | 326 | 8 |
| › The Beverly | 4 (4) | 251 | 13 |
| › The Sapphire › S2 (cụm) | 16 (16) | 186 | 135 |
| › The Sapphire › S1 (cụm) | 11 (11) | 106 | 83 |
| › The Zurich | 3 (3) | 110 | 0 |
| › The Pavilion | 4 (4) | 81 | 7 |
| › The Zenpark › R1 (cụm) | 4 (4) | 57 | 24 |
| › TMDV · Parking zone · Technopark | 22 · 4 · 1 | 0 | 0 |
| › Sao Biển · Ngọc Trai · San Hô · Hải Âu · Biển Hồ · Hải Đăng (thấp tầng) | 29 (5) · 21 (2) · 16 (2) · 8 (3) · 1 · 1 | 0 | 0 |
| › Sapphire 2 (tầng 1, S16, không toà) | 0 | 0 | 0 |
| Năm nút nghỉ: The Paris › Paris · The London › London · S1 › The Sapphire 1 · S2 › The Sapphire 2 · R1 › Ruby 1 | 0 | 0 | 0 |

Ocean Park 2 (nút 2): 13 phân khu, phần lớn có đúng một «toà» S16 (thấp tầng cả khu, B9); hai nút «Little HongKong» và cặp
«Ktown» / «The K-town» là các khu S16 khác mã nhưng trùng tên. 0 tin gắn toà. Ocean Park 3 (nút 3): 9 phân khu, hai nút «The
Venice» (hai khu S16 khác mã). 0 tin gắn toà.

Lệch so với quyết định đã chốt:

- **Không có dự án cha Ocean Park.** DA8 ghi rõ «Ocean Park 1, 2, 3 có parent_id trỏ nút Ocean Park» (sửa 09/11, mục 40:
  «nhóm S03 chỉ nói tới mức đại đô thị»). Hàng chưa mở vòng (`_acceptance/ba-nut-grand-park-q2/` chỉ có `opportunity.md`).
- **Phân khu trùng còn sống: năm ca, đều do S16 đúc.** «Sapphire 2» (tầng 1) song song với cụm S2 của The Sapphire; Grand Park
  «Rainbow» song song «The Rainbow»; Ocean Park 2 «Little HongKong» ×2 và «Ktown» / «The K-town»; Ocean Park 3 «The Venice» ×2.
  Luật 19/11 (DA46) chỉ tự nhận khi khớp trọn 1–1 từ ba toà chung. Các khu này có 0–1 toà nên không vào luật và thành nút mới.
  Năm nút lồng ở bảng trên không phải trùng: DA46 đã nối chúng về nút cũ (nghỉ). Cách nối là cho nút mới nghỉ và treo dưới nút cũ,
  không xoá. Bộ đọc nào duyệt cây mà không lọc `meta.nghi` sẽ thấy chúng như phân khu con.
- **Toà treo thẳng dưới dự án đã có phân khu: 17 toà, 14 toà có căn** (toàn danh bạ, qua view). Ocean Park 1 có 7 toà như vậy
  với 17 tin. Mục tiêu «→ 0» của mô hình 17/11 §1.3a gần đạt.
- **Grand Park**: ba nút loại `building` (Lumiere Boulevard có 10 toà, Lumiere Riverside, The Beverly). Lumière Boulevard còn
  có một nút `project` gốc riêng (nút 310, 0 toà). Masteri Centre Point là gốc riêng (nút 304, 7 toà), không có cha Grand
  Park. Đây đúng là ca DA38 nêu: «hai dự án con Grand Park đang thiếu cha».

```sql
WITH RECURSIVE t AS (SELECT id, parent_id, node_type, name, 0 d, id root, name::text AS duong FROM asset_nodes WHERE id IN (1,2,3)
  UNION ALL SELECT n.id, n.parent_id, n.node_type, n.name, t.d+1, t.root, t.duong||' › '||n.name FROM asset_nodes n JOIN t ON n.parent_id=t.id),
ob AS MATERIALIZED (SELECT b.offer_id, b.muc, b.building_key, b.subzone_node_id FROM offer_building b JOIN sale_offers o USING (offer_id)
                    WHERE b.status='gan' AND o.source='S03'),
v AS MATERIALIZED (SELECT v.*, EXISTS (SELECT 1 FROM units u WHERE u.building_key=v.building_key) co_can FROM v_toa_nut_vung v)
SELECT t.duong, (SELECT meta->>'nghi' FROM asset_nodes x WHERE x.id=t.id) nghi,
  (SELECT count(*) FROM v WHERE v.region_node_id=t.id) toa, (SELECT count(*) FROM v WHERE v.region_node_id=t.id AND co_can) toa_co_can,
  (SELECT count(*) FROM ob JOIN v USING (building_key) WHERE ob.muc='toa' AND v.region_node_id=t.id) tin_toa,
  (SELECT count(*) FROM ob WHERE ob.muc='vung' AND ob.subzone_node_id=t.id) tin_vung
FROM t ORDER BY t.root, t.duong;
```

### B6. Hạng giá của tin S03 (bảng `offer_price_rank`)

| `cap` | Dòng | Có `hang_pct` |
|---|---:|---:|
| `du_an` | 8.695 | 8.695 |
| `phuong` | 110 | 81 |
| trống (loại ra) | 2.204 | 0 |
| `phan_khu`, `toa` | 0 | 0 |

`project_ranked` (8.695) = đúng `cap = 'du_an'`. Hai vế `phan_khu`, `toa` trong câu của 600 hiện không khớp dòng nào. CG11 giữ
nguyên điều đó (lối B): hạng toà, phân khu nằm ở bảng riêng 147, nên `project_ranked` không đổi sau CG11.

```sql
SELECT cap, count(*), count(hang_pct) FROM offer_price_rank r JOIN sale_offers o USING (offer_id) WHERE o.source='S03' GROUP BY 1;
```

### B7. Nhóm toà đủ ngưỡng (ước thô cho ô hạng cấp toà)

Căn hộ S03 gắn toà, có thước (giá/m², hoặc giá tháng × PN cho thuê). Phiếu = căn (`property_offers`) hoặc chính tin. Chưa tách
PN, chưa loại tin phi lý.

| Bán/thuê | Nhóm từ 10 phiếu | Nhóm 5–9 | Nhóm dưới 5 |
|---|---|---|---|
| Bán | 26 nhóm · 1.080 tin | 19 · 132 | 46 · 100 |
| Thuê | 64 nhóm · 1.875 tin | 20 · 133 | 21 · 57 |

115 toà có tin S03. Ngưỡng của 424 (CG11): toà từ 10 phiếu thì chấm `toa`. Dưới 10 thì lùi phân khu nếu phân khu từ 10. Còn lại
ghi dòng không số, lý do `toa-pk-duoi-10`. Số chính thức của CG11 (biên bản `cham-m5-0212.md` trên nhánh, bản chép máy thu):
ô 1 = 5.198, ô 2 = 4.053 (78,0%), không lệch đếm độc lập.

```sql
WITH t AS (SELECT b.building_key, o.kind,
  coalesce((SELECT 'p:'||min(po.property_id) FROM property_offers po WHERE po.offer_id=o.offer_id),'o:'||o.offer_id) phieu
  FROM offer_building b JOIN sale_offers o USING (offer_id)
  WHERE b.status='gan' AND b.muc='toa' AND o.source='S03' AND o.property_type='apartment'
    AND ((o.area_m2>0 AND o.price_perm2>0) OR (o.kind='rent_lt' AND o.bedrooms IS NOT NULL AND o.price_vnd>0))),
g AS (SELECT building_key, kind, count(DISTINCT phieu) n, count(*) tin FROM t GROUP BY 1,2)
SELECT kind, CASE WHEN n>=10 THEN '>=10' WHEN n>=5 THEN '5-9' ELSE '<5' END, count(*), sum(tin) FROM g GROUP BY 1,2 ORDER BY 1,2;
```

### B8. Thấp tầng trong tin S03

| Loại hình (`property_type`) | Tin | Có dự án | Hạng cấp dự án | Hạng cấp phường | Có dòng toà/vùng |
|---|---:|---:|---:|---:|---:|
| `apartment` (căn hộ) | 9.980 | 9.703 | 8.459 | 59 | 5.403 |
| `house` (nhà riêng) | 371 | 308 | 236 | 22 | **0** |
| `unknown` | 658 | 391 | 0 | 0 | 0 |

Loại hình chỉ có năm mã (`mappings.yaml`): `apartment`, `house`, `land`, `room`, `commercial`. Liền kề, biệt thự, shophouse,
nhà phố đều là `house` (RESO `Townhouse`). `reso-khung-phan-loai.md` dòng 154 để tách `Townhouse` / `SingleFamilyResidence`
khi Q7 mở. Tin `house` theo dự án: Grand Park 203, Ocean Park 1 69, Smart City 24, Ecopark 6, Ocean Park 2 3, Ocean Park 3 3.
Chỉ 6 tin `house` có phát biểu phân khu trên bài.

### B9. Thấp tầng trong danh bạ vật thể

Danh bạ có 937 toà, 3.471 trục, 111.695 căn. Xếp toà theo loại căn (`v_unit_thuoc_tinh.property_sub_type`):

| Toà | Toà | Căn | Nhà riêng | Căn hộ | Thương mại | Căn có trục |
|---|---:|---:|---:|---:|---:|---:|
| Chưa có căn | 694 | 0 | 0 | 0 | 0 | 0 |
| Có nhà riêng, không căn hộ | 25 | 15.187 | 10.787 | 0 | 3.550 | 0 |
| Có căn hộ | 114 | 69.850 | 0 | 67.759 | 515 | 64.384 |
| Căn chưa rõ loại | 104 | 26.658 | 0 | 0 | 371 | 19.050 |

25 «toà» thấp tầng đều do S16 đúc. Cột gốc của chúng là dự án; qua view hiệu lực, cả 25 nằm dưới phân khu cùng tên (Cọ Xanh,
San Hô, The Manhattan…). Mỗi «toà» là cả một khu chủ đầu tư công bố; 14 toà chứa trên 100 nhà (cộng 10.159 nhà). Bộ đúc S16
(`pipeline/lib/s16-dung.mjs`) đúc một toà cho mỗi `toa_id` của nguồn có ít nhất một căn, không xét loại hình; ở S16 một khu thấp
tầng mang một `toa_id`, nên khu thành toà.

| Dự án | «Toà» S16 (số căn) |
|---|---|
| Ocean Park 2 | SAOBIEN 2.340 · COXANH 2.146 · SANHO 1.981 · CHALA 1.801 · HAIAU 1.298 · NGOCTRAI 380 |
| Ocean Park 3 | PHOBIEN 1.046 · ANHDUONG 1.018 · VINHTAY 733 |
| Ocean Park 1 | SAOBIEN1–4 · HAIAU1–3 · SANHO1–2 · NGOCTRAI1, NGOCTRAI4 (137–251 căn mỗi toà) |
| Grand Park | PL03, PL05, PL07, PL08, PL09 (18–285 căn) |

Ở Ocean Park 1, các phân khu thấp tầng (Ngọc Trai, San Hô, Sao Biển, Hải Âu, Biển Hồ, Hải Đăng) còn có 64 «toà» do S09 đúc
(`mot_loi_khai`), tên dạng «Ngọc Trai 01», «Sao Biển 02» (dãy hoặc lô), 0 căn. Một khu thấp tầng vì vậy có hai biểu diễn ở hai
độ mịn: các «toà» S09 cỡ dãy, rỗng; và một «toà» S16 cỡ cả khu, chứa mọi nhà. Không biểu diễn nào là «một nhà = một toà».

Lệch so với ADR-0016 §2, §4: nhà phố, biệt thự nguyên căn là **một toà** (UPI không SubId), không có trục. Mô hình hiện tại
biến nhà thành căn của một toà cỡ cả khu. Một liền kề vì thế có SubId, và UPI của «toà» COXANH đứng cho 2.110 nhà. Lô, dãy chưa
có mô hình chốt (DA12, chờ ADR-0016 Đợt 2). DA50 (nạp căn thấp tầng S09) đang ở mục chờ theo lời 19/11 «Cao tầng trước, thấp
tầng nhà phố sau».

```sql
WITH c AS (SELECT b.building_key, b.region_node_id, count(u.unit_key) n,
   count(*) FILTER (WHERE t.property_sub_type='house') h, count(*) FILTER (WHERE t.property_sub_type='apartment') a,
   count(*) FILTER (WHERE t.property_sub_type='commercial') cm, count(u.stack_key) co_truc
  FROM buildings b LEFT JOIN units u ON u.building_key=b.building_key AND u.status='active'
  LEFT JOIN v_unit_thuoc_tinh t ON t.unit_key=u.unit_key WHERE b.status='active' GROUP BY 1,2)
SELECT CASE WHEN n=0 THEN '0 chua co can' WHEN h>0 AND a=0 THEN '1 co house, khong can ho'
  WHEN h>0 AND a>0 THEN '2 house + can ho' WHEN a>0 THEN '3 can ho' ELSE '4 chua ro loai' END,
  count(*), sum(n), sum(h), sum(a), sum(cm), sum(co_truc) FROM c GROUP BY 1 ORDER BY 1;
```

## 3. Đối chiếu với quyết định đã chốt

| Quyết định | Nói gì | Dữ liệu hôm nay | Hàng sẽ sửa |
|---|---|---|---|
| Mục 39 Hỏi-1 (08/11) | «Dự án» chỉ là chữ hiển thị, mã `project` giữ nguyên | Khớp | — |
| Mục 39 Hỏi-2 (08/11) | Khác chủ đầu tư hay mở bán riêng là dự án con có cha; cùng chủ đầu tư là phân khu; ba nút Grand Park đổi loại | 0/660 dự án có cha; ba nút `building` vẫn còn | DA8 (chưa mở) |
| Mục 40 (09/11), DA8 | Ocean Park 1, 2, 3 có dự án cha Ocean Park | Không có nút cha | DA8 (chưa mở) |
| 17/11 Q-A (mục 54) | Đúc dự án con từ hậu tố khu S08 (OCP1, OCP2…) | Chưa; Masteri Centre Point và Lumière Boulevard là gốc riêng | DA38 (chưa mở, đứng sau DA8) |
| 17/11 Q-C | S16 đúc nút phân khu từ danh sách khu chủ đầu tư | Có đúc (51 nút); 7 nút trùng đã nối về nút cũ (DA46); 5 ca trùng tên còn sống vì không có toà chung | DA19 sửa cây (chưa mở) |
| CONTEXT «Cụm» (24/11) | Dự án → Phân khu → Cụm → Toà; cụm là `subzone` con của phân khu | Khớp với S1, S2, R1; nút nghỉ của DA46 cũng nằm ở tầng 2–3 nên «tầng 2» không tự nghĩa là cụm | — (bộ đọc lọc `meta.nghi`) |
| ADR-0016 §2, §4 | Nhà phố nguyên căn = toà, không trục; thấp tầng gắn mức toà | Khu S16 = một toà, nhà = căn; tin `house` 0 dòng toà | DA12 (mục chờ), DA50 (mục chờ) |
| Mục 69 câu 3 (30/11) | MS3: ô 1 = căn hộ có toà **hoặc phân khu**; ô 2 = hạng cấp toà **hoặc phân khu** | Ô trên màn tên «Khớp toà», «Có hạng cấp toà»; CG11 đổi câu đếm ô 2 sang toà + phân khu mà không đổi tên ô | CG11 (đang chấm) |

## 4. Đề xuất

Mỗi đề xuất có khuyến nghị điền sẵn và ghi ai quyết. Theo AGENTS.md «Ai quyết gì»: nhãn và cách làm do giám sát quyết. Đổi mô
hình dữ liệu và đích mốc do Mạnh quyết ở cổng.

**Đ1. Đổi tên ô «Có hạng cấp toà» thành «Có hạng cấp phân khu, toà» cùng lúc CG11 gộp.** Câu đếm sau CG11 là toà hoặc phân khu
(đích MS3 (A)). Giữ tên cũ thì ô nói hẹp hơn số nó đếm, và Mạnh sẽ hỏi lại đúng câu hôm nay. Sửa nhãn trong
`milestone-trend-data.ts` và định nghĩa «Số mốc S03» trong `CONTEXT.md`.
Khuyến nghị: làm trong CG11 trước Cổng Bằng chứng. Nếu hồ sơ đã khoá thì làm một hàng T1 nối ngay sau.
**Ai quyết: giám sát** (nhãn hiển thị, đích đã chốt 30/11).

**Đ2. Ô «Có hạng cấp dự án» đếm đúng `cap = 'du_an'`.** Hai vế `phan_khu`, `toa` của câu hiện tại không bao giờ khớp: 422 không
ghi, CG11 ghi bảng riêng. Chú thích trong 600 («số sẽ tụt đúng ngày hạng cấp toà ra đời») đã hết đúng từ khi CG11 chọn lối B.
Số không đổi (8.695), chỉ câu đếm và chú thích khớp nghĩa.
Khuyến nghị: gộp vào CG11 cùng Đ1.
**Ai quyết: giám sát.**

**Đ3. Làm DA8 rồi DA38 trước khi gắn thêm dự án con vào cây. Trước đó, khoá nghĩa ô «Có dự án» là «dự án gốc».** Khi có cha,
`offer_project` dừng ở nút `project` đầu tiên từ dưới lên, tức dự án con. Có hai cách:
(a) «Có dự án» đếm tin có dự án ở bất kỳ cấp nào; nhóm so giá cấp dự án vẫn theo dự án con (Ocean Park 1 so riêng, Grand Park
so riêng với Masteri Centre Point);
(b) đi tới gốc trên cùng.
Khuyến nghị (a): giá Ocean Park 1 và Ocean Park 2 khác loại hình và khác thời điểm bàn giao, không nên chung một nhóm so giá. Tin
chỉ nói «Ocean Park» (không số) gắn dự án cha, chỉ có hạng nếu cha đủ 10 phiếu. Cổng Phạm vi của DA8 cần ghi câu này.
**Ai quyết:** thứ tự DA8, DA38 thuộc **giám sát** (Mạnh đã chốt luật ở mục 39, 40, 54). Chọn (a) hay (b) thuộc **Mạnh** ở Cổng
Phạm vi DA8, vì nó đổi nhóm so giá cấp dự án đang chạy trên 8.695 tin.

**Đ4. Năm ca phân khu trùng tên còn sống đi thẻ từng cặp (DA19 `sua-cay-danh-ba`), không nới luật tự nhận.** Năm ca ở B5 có
0–1 toà, không có bằng chứng tập toà. Hai khu S16 khác mã mà trùng tên (Little HongKong, The Venice) có thể là hai khu thật,
nên không tự gộp theo tên (mô hình §3.1: «0 gộp tự động theo tên»).
Khuyến nghị: năm thẻ cặp cho người duyệt, cắt thành lát nhỏ của DA19, đứng sau CG11.
**Ai quyết: giám sát** (cắt hàng, thứ tự). Người vận hành duyệt từng thẻ. Không cần lời Mạnh vì luật không đổi.

**Đ5. Bộ ô chung cho cao tầng và thấp tầng.** Giữ một thang, thêm chiều loại hình:

| # | Ô (nhãn đề xuất) | Căn hộ | Thấp tầng (nhà riêng) | Hôm nay → thay đổi |
|---|---|---|---|---|
| 1 | Có dự án | dự án (gốc hay con, theo Đ3) | như căn hộ | giữ |
| 2 | **Tới phân khu** (mới) | tin có phân khu, cụm, hay sâu hơn | tin có phân khu | **thêm**; căn hộ hôm nay ≈ 5.350 (vùng + toà + trục + căn); trùng ô 1 của MS3 |
| 3 | **Khớp toà, nhà** (đổi tên «Khớp toà») | toà chung cư | căn nhà nguyên căn = toà (ADR-0016) | **đổi tên**; thấp tầng 0 tới khi có DA12/DA50 |
| 4 | Khớp trục | trục hoặc căn | không áp dụng (ẩn) | giữ, chỉ hiện ở căn hộ |
| 5 | Gắn căn | căn hộ của danh bạ | không áp dụng (thấp tầng dừng ở ô 3) | giữ |
| 6 | Có hạng cấp dự án | `cap = du_an` | như căn hộ | giữ (Đ2) |
| 7 | **Có hạng cấp phân khu, toà** (đổi tên) | toà, lùi phân khu | phân khu (nhóm theo phân khu × loại) | **đổi tên** (Đ1) |

Thêm bộ chọn **Căn hộ · Thấp tầng · Tất cả** trên khối. Mỗi ngày `moc_hom_nay` ghi ba bộ số theo `property_type`, mẫu số riêng
cho từng bộ. Ô không áp dụng in «Không áp dụng», không in 0. Hôm nay thấp tầng S03 chỉ 371 tin (3,4%), nên đổi khối không đổi
số MS3. Cái lợi là màn nói thật rằng thấp tầng dừng ở dự án, thay vì để lẫn vào mẫu số.
Khuyến nghị: thêm ô 2, đổi tên ô 3 và ô 7, cùng bộ chọn, trong một hàng UI và 600 riêng. Hàng này đứng sau CG11 và Đ1, không
chặn MS3.
**Ai quyết:** nhãn, ô mới, bộ chọn do **giám sát** (thêm thuật ngữ vào `CONTEXT.md` cùng commit). Ô thấp tầng có trên thước
mốc hay không thuộc **Mạnh**, vì hôm nay không mốc nào đo thấp tầng.

**Đ6. Mô hình thấp tầng: chốt DA12 trước khi nạp thêm khu S16, S09 thấp tầng.** Hiện 25 «toà» S16 chứa 10.787 nhà, trái ADR-0016
§2, §4.
Khuyến nghị điền sẵn:
- khu chủ đầu tư công bố (Cọ Xanh, San Hô…) là **phân khu**, trùng nút phân khu đã có thì nhận làm bí danh;
- mỗi nhà liền kề, biệt thự, shophouse nguyên căn là **một toà** (UPI không SubId);
- dãy, lô («Ngọc Trai 01») là thuộc tính của toà hoặc bí danh, không thành vật thể riêng tới khi có câu hỏi sản phẩm cần;
- 25 «toà» S16 hiện có thì tách (sự kiện `tach`, ADR-0016 §3); căn cũ thành bí danh của toà mới.
Việc này đổi khoá UPI của khoảng 10.787 nhà và là lần ghi lớn trên DB máy thu.
**Ai quyết: Mạnh** ở Cổng Phạm vi của DA12 (đổi mô hình vật thể, mở ADR-0016 Đợt 2). Thứ tự so với DA50 do giám sát quyết.

## 5. Chuẩn hoá cấu trúc danh bạ: sổ quyết định và bộ luật

Câu hỏi tiếp của Mạnh (02/12): «Phần này đã thảo luận nhiều và xem các quyết định của nó để chuẩn hoá tránh thu dữ liệu sai
lệch?»

### 5.1 Trả lời ngắn

Quyết định về cấu trúc đã đủ cho cao tầng và rải ở chín chỗ (bảng 5.2). Dữ liệu lệch ở ba điểm, và cả ba có cùng một gốc:
**luật có trên giấy nhưng bộ đúc từng nguồn không chặn, và không phép soát nào đỏ khi luật bị phá.**

1. **Dự án con chưa có.** Luật đã chốt ba lần (08/11, 09/11, 17/11), nhưng hai hàng làm (DA8, DA38) chưa mở vòng. Trong lúc chờ,
   bộ nối dự án của S06, S08, S09 vẫn đúc mỗi «dự án» của nguồn thành một gốc riêng. Hôm nay có:
   - BLANCA CITY THẤP TẦNG, CHARMORA CITY_CT, WATERPOINT_CT, Ruby City CT2;
   - «Khu đô thị Lakeview City» cạnh «Lakeview City»;
   - ít nhất 12 cặp gốc mà tên một bên chứa tên bên kia.
2. **Thấp tầng không có mô hình chốt.** ADR-0016 nói «nhà nguyên căn = toà», nhưng DA12 (lô, dãy) còn ở mục chờ, và lời 19/11
   «cao tầng trước, thấp tầng sau» chỉ chặn đường S09. Trong khoảng trống đó:
   - S16 đúc mỗi khu thấp tầng thành một toà (25 toà, 10.787 nhà);
   - S09 đúc mỗi dãy thành một toà rỗng (64 toà ở Ocean Park 1).
   Mỗi nguồn dịch «toà» của mình thẳng sang toà của ta.
3. **Phân khu trùng tên khi không có toà chung.** Luật 19/11 chỉ phủ ca có tập toà chung, nên năm ca còn sống.

Những gì đã có thước thì đang đúng. Bảy nút trùng đã được nối. Nút ứng viên chưa qua thẻ luật nhận 0 tin. 0 tin trỏ nút nghỉ.

Khuyến nghị:
- Gom các quyết định về **một bảng luật cấu trúc** trong `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.1, theo mười luật ở
  5.3.
- Biến mỗi luật thành một kiểm hằng đêm trong `dq_check_results`, cơ chế đã có, hiện trên Ops.
- Cho bộ đúc của từng nguồn dừng trước khi ghi ca luật chưa chốt. Việc gấp nhất là thấp tầng: không đúc thêm toà thấp tầng tới
  khi DA12 chốt.

### 5.2 Sổ quyết định về cấu trúc

| Ngày · nơi ghi | Lời Mạnh | Nội dung | Đã vào mã, dữ liệu? |
|---|---|---|---|
| 27/10 · mục 22, ADR-0016 §2–§4 | «khung đã sửa ba điểm, theo các mặc định» | Hai họ: Vùng (dự án, phân khu) và Vật thể (thửa, toà, trục, căn). Nhà phố nguyên căn = toà, không trục, UPI không SubId. Tin gắn ở mức sâu nhất biết được | Cao tầng: có. Thấp tầng: **không** (khu = toà, nhà = căn) |
| 07/11 · ADR-0016 §3 (sửa) | duyệt Hỏi-1 của DB1 | Ba nút `asset_nodes` loại `building` ở Grand Park là phân khu, ở lại họ Vùng | Nút còn loại `building` (đổi loại ở DA8) |
| 08/11 · mục 39 Hỏi-1 | «Đồng ý với các khuyến nghị» | Nhãn «Dự án», mã `project` giữ | Có |
| 08/11 · mục 39 Hỏi-2 | như trên | Khác CĐT hay mở bán riêng → dự án con có cha; cùng CĐT → phân khu | **Không**: 0/660 dự án có cha (DA8 chưa mở) |
| 09/11 · mục 40, lời DA8 | «Theo khuyến nghị» | Thêm dự án cha Ocean Park cho Ocean Park 1, 2, 3 | **Không** |
| 11/11 · mục 44 Hỏi-1, Hỏi-5 | «Theo khuyến nghị» | Nút ứng viên chỉ nhận tin sau thẻ luật hay người duyệt; khuôn chung bản ghi nguồn có trường «loại hình, cao/thấp tầng» | Ứng viên: có (170 nút S09, 0 tin). Khuôn chung: trường loại hình chưa dùng để chặn |
| 17/11 · mục 54 Q-A | «Theo khuyến nghị cả ba câu» | Đúc dự án con từ hậu tố khu S08 (OCP1, OCP2) qua thẻ luật | **Không** (DA38 chưa mở) |
| 17/11 · mục 54 Q-B | như trên | Dự án có S16: S16 thắng về toà, căn thuộc toà, toà thuộc phân khu | Có (DA37); nhưng S16 thắng cả ở thấp tầng, nơi «toà» S16 là khu |
| 17/11 · mục 54 Q-C | như trên | S16 đúc phân khu từ danh sách khu CĐT | Có (51 nút) |
| 19/11 · mục 56 QĐ1 | «Theo khuyến nghị» | Khu S16 tự nhận phân khu cũ chỉ khi khớp trọn 1–1 từ 3 toà chung; trùng thì giữ nút cũ, tên S16 thành bí danh | Có (DA46: 7 nút nghỉ). Ca không toà chung: chưa có luật, còn 5 |
| 19/11 02:38Z · lời DA42/DA50 | «Cao tầng trước, thấp tầng nhà phố sau» | Nạp thấp tầng S09 sang mục chờ | Chỉ chặn S09 căn; S09 vẫn đúc toà dãy rỗng, S16 vẫn nạp khu thấp tầng |
| 24/11 · CONTEXT «Cụm» | «Mạnh chốt 24/11» | Dự án → Phân khu → Cụm → Toà → Trục → Căn; bài chỉ nêu cụm thì gắn mức cụm | Có (S1, S2, R1) |
| 24/11 · mục 63 QĐ2 | «Chốt cả ba» | Toà, phân khu chưa đối chiếu: hiện như bài viết, không dùng so giá, không gắn nút | PL37 (trong MS5a) |
| 30/11 · mục 69 câu 3 | «Theo khuyến nghị», câu 3 = A | MS3 đếm toà **hoặc** phân khu | CG11 đổi câu đếm; tên ô chưa đổi (Đ1) |
| 30/11 · mục 70 | «Đồng ý» | Căn gắn toà, toà gắn dự án; địa chỉ, toạ độ đi theo danh bạ | VT1 (trong MS5a) |

Ghi chú: quyết định «Trong hệ VGP» (17/11) chỉ là cách chấm bài lạc nhóm, không gộp nút. Nó không thuộc bảng luật cấu trúc.

### 5.3 Mười luật chuẩn hoá đề xuất

> Bảng dưới là bản trước khi kiểm. §6.5 sửa L2, L4, L7, L10 và thêm L11, L12. Khi ghi thành luật, lấy bản đã sửa.

Mỗi luật ghi: căn cứ, bộ đúc nào phải chặn, kiểm hằng đêm đỏ khi nào, số vi phạm hôm nay (DB máy thu, 02/12), và ai quyết.
Luật nào có căn cứ đã chốt thì chỉ cần thi hành, không trình lại Mạnh.

| # | Luật | Căn cứ | Chặn ở | Kiểm đỏ khi | Hôm nay | Ai quyết |
|---|---|---|---|---|---|---|
| L1 | Cây Vùng chỉ có hai loại nút: `project` (dự án, dự án con) và `subzone` (phân khu, cụm). Không nút `building` trong `asset_nodes` | mục 39 Hỏi-2, ADR-0016 §3 | DA8 đổi loại | `count(node_type='building') > 0` | 3 nút; 340 tin vùng trỏ vào | đã chốt, GS xếp DA8 |
| L2 | Phần khác CĐT hay mở bán riêng là dự án con có cha; cùng CĐT là phân khu. Nguồn đặt tên kiểu hậu tố khu, «A (B)», «Khu đô thị A» không thành gốc mới khi đã có gốc tên chứa nó: đi thẻ «dự án con hay bí danh» | mục 39 Hỏi-2, mục 54 Q-A, mục 44 Hỏi-1 | `noi-du-an-s06.mjs`, `noi-du-an-s08-luat.mjs`, bước S09 | gốc mới có tên chứa tên một gốc khác mà không có cha, không có thẻ | 0/660 có cha; ≥ 12 cặp tên lồng | đã chốt, GS xếp DA8 → DA38 |
| L3 | **Loại hình không phải một cấp của cây.** Phần cao tầng, thấp tầng, shophouse của một dự án không thành dự án hay phân khu riêng chỉ vì loại hình; loại hình là thuộc tính của toà, căn. Nguồn tách theo loại hình thì nối về dự án chung làm bí danh | mới; khuôn chung (mục 44) đã có trường loại hình | bộ nối dự án của S08, S09 | tên gốc mới mang hậu tố loại hình (`_CT`, «THẤP TẦNG», «CT2», «Shophouse») | ít nhất 4 gốc rõ (BLANCA CITY THẤP TẦNG, CHARMORA CITY_CT, WATERPOINT_CT, Ruby City CT2) và 3 ứng viên cần xét (hai gốc «Vincom Shophouse…», «Chung cư cao tầng Marina») | **Mạnh** |
| L4 | **Toà là một công trình.** Cao tầng: một toà chung cư. Thấp tầng: một nhà nguyên căn là một toà (UPI không SubId, không trục). Khu, dãy, lô không phải toà; khu là phân khu | ADR-0016 §2, §4 cho nhà; dãy, lô chưa chốt (DA12) | `s16-dung.mjs`, `s09-dung.mjs`: không đúc toà cho bản ghi thấp tầng tới khi DA12 chốt | toà có trên N căn loại nhà riêng (đề xuất N = 1: toà thấp tầng không có căn con) | 25 toà · 10.787 nhà (14 toà trên 100 nhà); 64 toà dãy S09 rỗng | phần nhà = toà: đã chốt. Phần dãy, lô và việc tách 25 toà: **Mạnh** ở Cổng Phạm vi DA12 (Đ6) |
| L5 | Phân khu trùng tên trong cùng dự án: giữ nút cũ, tên mới là bí danh. Có tập toà chung thì máy tự nhận (1–1, từ 3 toà); không có thì **thẻ từng cặp**, không tự gộp theo tên | mục 56 QĐ1; mô hình §3.1 «0 gộp tự động theo tên» | `phan-khu-s16.mjs` | hai phân khu sống, cùng tên chuẩn hoá, cùng dự án, không có thẻ | 5 ca | GS (luật không đổi; Đ4) |
| L6 | Dự án đã có phân khu thì mọi toà nằm dưới một phân khu (đo trên view hiệu lực) | mô hình 17/11 §1.3a | bộ đúc toà của mọi nguồn | toà qua view treo thẳng dưới dự án có phân khu | 17 toà (14 có căn) | đã chốt |
| L7 | Phát biểu của tin trỏ đúng loại nút: `project_node_id` → `project`; `subzone_node_id` → `subzone`; không trỏ nút nghỉ | ADR-0016 §5; mục 56 | bộ đọc tin, bộ ghép toà | phát biểu trỏ sai loại hay trỏ nút nghỉ | 364 tin trỏ phân khu loại `building` (hết khi L1 xong); 0 trỏ nút nghỉ | đã chốt |
| L8 | Nút ứng viên (`mot_loi_khai`, chưa thẻ luật) không nhận tin, không lên Invest | mục 44 Hỏi-1, mục 63 | `offer_project`, bộ ghép | tin định vị vào nút không `rule_id`, không `xac_minh` | 0 tin (170 nút S09) — đạt | đã chốt |
| L9 | Mọi số đếm cấu trúc đọc **một** định nghĩa: toà theo phân khu hiệu lực (`v_toa_nut_vung`), bỏ nút nghỉ, mức gắn cộng dồn, tách theo loại hình | mô hình §1.3a; mục 69 câu 3 | Ops, 600, DA14 | (luật đọc, không có kiểm dữ liệu) | Bản 1 của tài liệu này đọc cột gốc và báo nhầm 58 toà treo dự án; qua view là 7 | GS |
| L10 | Mỗi nguồn danh mục có **bản khai ánh xạ cấp**: nguồn gọi «dự án», «khu», «toà», «dãy», «căn» là cấp nào của ta, theo từng loại hình. Bộ đúc đọc bản khai, không dịch thẳng tên cấp của nguồn | mục 44 Hỏi-5 (khuôn chung), mục 56 QĐ2 (duyệt theo loại căn cứ) | khuôn chung D2 | nguồn có bản ghi mà chưa có bản khai cho loại hình đó | S16: «toà» thấp tầng = khu; S09: «toà» thấp tầng = dãy; S08: «dự án» có khi là phần loại hình. Chưa nguồn nào có bản khai | GS dựng khuôn; ánh xạ thấp tầng: **Mạnh** cùng DA12 |

### 5.4 Giữ luật bằng cơ chế đã có, không thêm cơ chế mới

- **Một chỗ ghi luật**: bảng 5.3 vào `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.1 «Bất biến». Các chỗ khác (CONTEXT,
  ADR-0016, ROADMAP) trỏ về đó, không chép lại.
- **Kiểm hằng đêm**: L1, L2, L3, L4, L5, L6, L7, L8 thành các dòng `dq_check_results` (`check_name` dạng `danh-ba-cau-truc-Lx`),
  chạy cùng `pipeline/sql/450_dq_checks.sql`, hiện trên Ops. Số vi phạm ở 5.3 là mốc ngày đầu. Kiểm chỉ báo, không tự sửa
  (luật 7).
- **Chặn ở bộ đúc**: bộ đúc của S16 và S09 trả «bỏ qua, chờ DA12» cho bản ghi thấp tầng, đếm số bỏ, không đúc toà. Bộ nối dự án
  của S06, S08, S09 ra thẻ thay vì đúc gốc mới khi gặp ca của L2, L3.

### 5.5 Thứ tự khuyến nghị

1. **Ngay**: giám sát xem lượt đêm `buocVatTheDem` (giữ tươi khu đã có toà) có đang thêm căn nhà riêng vào 25 «toà» S16 không.
   Nếu có, tạm dừng phần thấp tầng của lượt. Không xoá gì; việc tách là của DA12. **Ai quyết: GS.**
2. **Cổng Phạm vi gộp một lần với Mạnh**: L3 (loại hình không là cấp cây), L4 phần dãy, lô và tách 25 toà (DA12, Đ6), L10 ánh xạ
   thấp tầng. Ba câu cùng một chủ đề, trình một lần, khuyến nghị điền sẵn như 5.3 và Đ6. **Ai quyết: Mạnh.**
3. **DA8 rồi DA38** (L1, L2, Ocean Park cha), kèm câu (a)/(b) của Đ3. **Ai xếp: GS; câu (a)/(b): Mạnh.**
4. **Kiểm hằng đêm** L1–L8 (một hàng T2, pipeline + Ops). Đặt trước DA8 để DA8 có thước đo «trước, sau». **Ai quyết: GS.**
5. **DA19 lát năm cặp phân khu** (L5, Đ4). **Ai quyết: GS.**

Không mục nào ở trên chặn MS3: CG11 chấm trên căn hộ đã gắn toà hay phân khu, và các lệch ở đây nằm ở thấp tầng và cấp dự án.

## 6. Kiểm với RESO DD 2.1 và bảng phủ ca, trước khi thành luật

### 6.1 Kết luận

- **Đúng với DD 2.1:** không luật nào trong mười luật trái DD. DD 2.1 không có cây vùng, nên phần lớn luật cấu trúc là luật
  của ta. DD chỉ ràng ở hai chỗ: hai tên phẳng đứng trên toà, và nghĩa của UPI với SubId.
- **Chưa phủ hết, chưa nên thành luật nguyên bản 5.3.** Bảng phủ ca cho thấy sáu chỗ hở (6.5). Chỗ lớn nhất: bản 5.3 coi thấp
  tầng là phần nhỏ vì chỉ nhìn 371 tin S03. Ở nguồn kho thì ngược lại: S10 có khoảng 111 nghìn dòng thấp tầng, S16 có 30.221
  căn thấp tầng, S08 có 9.353. Ở tin rao, 114.497 trong 170.205 tin sống là nhà, đất, phòng, mặt bằng nằm ngoài cây dự án.
- **Việc cần trước khi ghi luật:** Mạnh chốt bốn câu ở 6.6. Phần còn lại đã đủ căn cứ.

### 6.2 DD 2.1 nói gì

Cách tra: tệp máy đọc chính thức `dd-2.1.json` (bản local `research-local/reso/`, `generatedOn 2026-10-07`, băm khớp
`SHA256SUMS`), đúng cách ADR-0013 và `reso-khung-phan-loai.md` đã dùng. Tra ngày 02/12. Định nghĩa dưới đây là diễn giải,
không chép nguyên văn (tệp theo EULA của RESO, không phân phối lại).

| # | Tra gì | Kết quả trong DD 2.1 | Hệ quả cho bộ luật |
|---|---|---|---|
| F1 | Resource nào mang cấu trúc | 43 resource. `Building` mới ở 2.1 (262 field). **Không có** resource cho dự án, phân khu, căn, thửa, trục | Cây vùng, căn, trục, thửa là cấu trúc local; ra DD chỉ là field. Khớp ADR-0016 và mục 70 |
| F2 | Tầng tên đứng trên toà | Đúng **hai** tên phẳng: `SubdivisionName` (có ở `Property` và `Building`, nghĩa rộng: khu dân cư, cộng đồng, tổ hợp, lô của chủ đầu tư) và `ComplexName` + `ComplexId` (chỉ ở `Building`: tổ hợp mà toà thuộc về). Không có field cha–con, không có field giai đoạn | Cây của ta có tới bốn tầng (dự án cha, dự án con, phân khu, cụm). Phải có luật gập bốn tầng về hai tên. Bản 5.3 **thiếu** luật này → L11 |
| F3 | Tin nối toà bằng gì | `Property` không có `BuildingKey`, không có `ComplexName`. Chỗ gặp nhau duy nhất là `UniversalPropertyId` (có ở cả hai) và tên | Khớp mục 70. Tin gắn tới phân khu mà chưa tới toà không có field DD: `subzone_node_id` là extension, đã khai trong `mappings.yaml` |
| F4 | UPI | `UniversalPropertyId` được định nghĩa cho Mỹ và Canada. 2.1 thêm `UniversalParcelId` (chỉ ở `Property`) cho phạm vi quốc tế, dạng URN, kèm `CountrySubdivision` | Kho chưa nhắc `UniversalParcelId` ở đâu (tìm ra 0 chỗ). Sơ đồ `urn:onehub:upi` vẫn dùng được vì là của ta, nhưng ADR-0013 nên ghi đã tra field mới và vì sao giữ `UniversalPropertyId` (field duy nhất có ở cả tin lẫn toà) |
| F5 | SubId dùng cho gì | `UniversalPropertySubId` dành cho phần con hay phần chia của một bất động sản; bất động sản trọn vẹn thì dùng UPI | Nhà thấp tầng trên lô riêng là bất động sản trọn vẹn: **UPI, không SubId**. Khớp ADR-0016 §4 và L4. 25 «toà» S16 đang cho nhà mang SubId là trái cả DD lẫn ADR |
| F6 | Loại hình nằm ở đâu | Là field: `PropertyType` (10), `PropertySubType` (31), `StructureType` (17, chỉ ở `Property`); `Building` có `PropertySubtype` và `BuildingType` (danh sách mở) | Loại hình là thuộc tính, không phải cấp. Khớp L3 |
| F7 | «Cao tầng», «thấp tầng» | `PropertySubcategory` có `HighRise`, `MidRise`, `LowRise`, nhưng cả ba đều tả **toà nhiều căn** theo số tầng (1–3, 4–7, từ 8). Nhà liền kề, biệt thự của ta không phải `LowRise`. Cách DD phân biệt là `CommonInterest`: `Condominium` (sở hữu căn và phần chung) so với `PlannedDevelopment` (sở hữu lô riêng gồm đất và nhà, dùng chung tiện ích) | **Bẫy:** không ánh xạ «thấp tầng» của nguồn sang `LowRise`. Bản 5.3 chưa nêu field DD nào cho thấp tầng → sửa L4 |
| F8 | Liền kề, song lập, đơn lập | `PropertySubType`: `Townhouse`, `SingleFamilyResidence`, `Duplex`. `PropertyAttachedYN`. `CommonWalls`: `EndUnit`, `OneCommonWall`, `TwoOrMoreCommonWalls`, `NoCommonWalls` | Đủ field chuẩn để tách các kiểu nhà; không cần extension. Kho chưa dùng field nào trong số này |
| F9 | Dãy, lô | `TaxBlock`, `TaxLot`, `ParcelNumber`, `LotSizeArea`, `LotSizeDimensions`, `FrontageLength` đều là **field** của `Property` và `Building`. Không có resource cho dãy hay lô | Dãy, lô là thuộc tính của nhà, không phải một cấp vật thể. Khớp khuyến nghị Đ6. `TaxBlock`, `TaxLot` là mô tả pháp lý theo bản đồ phân lô; dùng cho mã lô quy hoạch của chủ đầu tư hay khai extension thì chốt ở DA12 |
| F10 | Shophouse chân đế | `Building.CommercialUnitsYN`, `NumberOfCommercialUnitsTotal`; `NumberOfUnitsTotal` đếm căn ở trong toà | Căn thương mại trong toà là căn của toà. Khớp ADR-0016 |
| F11 | Một bản ghi `Building` có được đứng cho cả tổ hợp không | `Building.BuildingName` và `NumberOfBuildingsTotal` cho phép một bản ghi nói về tổ hợp nhiều toà | DD **không cấm** «khu = một bản ghi Building». Cái sai của 25 «toà» S16 nằm ở F5 (nhà mang SubId) và ở ADR-0016 (toà là công trình), không nằm ở định nghĩa `Building` |
| F12 | Chỗ đỗ xe | `PropertySubType` có `DeededParking` | Từ vựng `property_type` của ta chưa có; khu «Parking zone» đang là phân khu có 4 toà. Để sau |

Ghi chú: trong tệp, mọi field của `Building` và 91 field của `Property` chưa mang trạng thái `Active`; 651 field còn lại của
`Property` thì có. Luật dựa vào `Building` nên ghi rõ bản DD đã tra, và tra lại khi RESO ra 2.2.

### 6.3 Bảng phủ ca

Ngữ cảnh: danh bạ dự án và vật thể của onehub-invest. Chân sản phẩm: `CONTEXT.md`, ADR-0016, DB máy thu [SUY-TỪ-REPO]. Chân
ngành: [NGÀNH: RESO DD 2.1]. Số trong ô đếm trên DB máy thu ngày 02/12, chỉ đọc; không dùng fixture.

Bốn trục, mỗi trục một chiều độc lập:

- **Trục A, vật thể được bán hay thuê** [thước: loại căn ở S16 (15 giá trị), S08, S10; `property_type` của tin; lookup
  `PropertySubType` của DD]: A1 căn hộ trong toà · A2 căn thương mại trong toà · A3 nhà thấp tầng trong dự án · A4 nhà riêng
  ngoài dự án · A5 đất · A6 phòng, nhà trọ · A7 mặt bằng, chỗ đỗ xe.
- **Trục B, hình cây vùng nơi vật thể nằm** [thước: hình thật của `asset_nodes`]: b0 không thuộc dự án · b1 dự án không phân
  khu · b2 dự án có phân khu · b3 có phân khu và cụm · b4 dự án con trong dự án cha.
- **Trục C, ai khai cấu trúc** [thước: `registry_aliases.source`, bảng `stg_*`]: danh mục chủ đầu tư (S16) · danh mục bên thứ
  ba (S07, S08, S09, S10) · tin có mã dự án (S06) · tin chữ tự do (S03, S05). Trục này cắt ngang, xem 6.4.
- **Trục D, mức sâu nhất biết được** [thước: B1]: xã · dự án · phân khu · toà hay nhà · trục · căn. Đã đo ở B1.

Hình cây hôm nay: 655 dự án b1 (157 có toà, đều là toà S09 chưa có căn), 3 dự án b2 (Ocean Park 2, 3, Smart City), 2 dự án b3
(Ocean Park 1, Grand Park), 0 dự án b4. Dự án vắt hai xã: 1. Dự án chưa có xã: 170 (nút ứng viên S09).

| # | Ô (A × B) | Đếm hôm nay | Luật phủ | Xếp |
|---|---|---|---|---|
| 1 | Căn hộ, dự án có phân khu hoặc cụm (A1 × b2, b3) | 5 dự án, 310 toà (kể cả 25 «toà» thấp tầng của ô 2); 293 toà dưới phân khu, trong đó 31 dưới cụm; 5.354 tin S03 có toà hay vùng | L1, L5, L6, L7, L11 | **Lõi** — đang chạy, giữ đúng |
| 2 | Nhà thấp tầng trong dự án (A3 × b1, b2, b3) | Nguồn: S16 30.221 căn (90 «toà», trung bình 336 nhà mỗi «toà»); S10 khoảng 111 nghìn dòng, 1.308 dãy; S08 9.353 căn ở 72 dự án, 162 dãy; S09 221 khu. Danh bạ: 25 «toà», 15.187 căn không trục. Tin: S03 375, có dự án 309 | L3, L4, L10 | **Lõi** — dữ liệu đang sai mô hình, luật chưa chốt |
| 3 | Dự án con trong dự án cha (A1, A3 × b4) | 0 nút. Ca đã biết: Ocean Park 1, 2, 3 (hai tỉnh: VN-HN và VN-66); Masteri Centre Point, Lumière Boulevard trong Grand Park | L2, L11 | **Lõi** — đã chốt ba lần, chưa làm |
| 4 | Căn hộ, dự án không phân khu (A1 × b1) | 655 dự án; 13.596 tin S06 định vị vào 470 nút qua thẻ luật | L8 | Sau — đang đúng |
| 5 | Căn hộ chưa có nút dự án (A1 × b0) | 29.281 tin S06, 277 tin S03 | L8, DA18 | Sau — chung cư lẻ là dự án một toà, không cần luật mới |
| 6 | Căn thương mại trong toà (A2) | 36 toà có cả căn hộ lẫn thương mại (515 căn); S16 529 căn; S08 126 | ADR-0016, F10 | Sau — đang đúng; cần L4 tách khỏi shophouse thấp tầng |
| 7 | Dự án thuần thấp tầng (A3 × b1) | S08: 72 dự án `low_rise`; S07: 60 dự án loại biệt thự, liền kề | L3, L4 | Sau — cùng luật với ô 2 |
| 8 | Đất nền trong dự án (A5 × b1, b2) | S08: 154 lô «đất nền». Chưa có bảng thửa | ADR-0016 (thửa), F9 | Sau — chờ ADR-0016 Đợt 2 |
| 9 | Khu thương mại, chỗ đỗ xe trong dự án (A7 × b2) | Phân khu TMDV 22 toà, Parking zone 4 toà, Technopark 1; 7 toà chỉ có căn thương mại | L3, F12 | Sau |
| 10 | Nhà riêng ngoài dự án (A4 × b0) | 64.239 tin S06 (0 tin có dự án); 58.925 cụm trong `properties` | mục 22 (vật thể tạm mỗi tin) | **Ngoài bộ luật** — L12 |
| 11 | Đất ngoài dự án (A5 × b0) | 12.240 tin S06; 11.766 cụm | mục 22 | Ngoài bộ luật — L12 |
| 12 | Phòng, nhà trọ (A6 × b0) | 23.836 tin S06 | ADR-0016 (nhà trọ là một toà) | Ngoài bộ luật — L12 |
| 13 | Mặt bằng ngoài dự án (A7 × b0) | 14.182 tin S06 | — | Ngoài bộ luật — L12 |
| 14 | Dự án không phải nhà ở | S07: 16 khu công nghiệp, 25 cao ốc văn phòng. Chưa nối | — | Không làm tới khi có câu hỏi sản phẩm |
| 15 | Tin thuê ngắn hạn | 1.093 dòng `listings`, chỉ gắn xã | — | Không làm trong bộ luật này |
| 16 | Tin chưa rõ loại hình | 669 tin S03, 398 có dự án | L7 | Sau — không gắn vật thể tới khi rõ loại |

Lõi là 3 trong 16 ô. Ô 10 tới 13 chiếm 114.497 tin sống; bộ luật này không nói gì về chúng và phải ghi rõ điều đó (L12).

### 6.4 Mỗi nguồn gọi các cấp thế nào (thước cho L10)

| Nguồn | Cao tầng | Thấp tầng | Trường tách cao, thấp ở nguồn |
|---|---|---|---|
| S16 | dự án → khu → toà → căn (119 toà, 70.946 căn) | dự án → khu → «toà» → căn (90 «toà», 30.221 căn). «Toà» ở đây là **tiểu khu** | `height_type`; `property_type` có 4 loại cao tầng và 11 loại thấp tầng |
| S08 | dự án → phân khu → căn; tên toà lẫn trong tên phân khu (93 dự án, 15.205 căn) | dự án → phân khu → **dãy** (`row_code`) → căn (72 dự án, 162 dãy, 9.353 căn) | `project_type` |
| S09 | dự án → toà → tầng → căn (221 toà, 928 tầng) | dự án → khu thấp tầng (221) → căn | `kind` của dòng |
| S10 | — | dự án → phân khu → **dãy** (`block_raw`, 1.308 dãy) → căn | loại ghi trên dòng: liền kề, song lập, đơn lập, tứ lập, shophouse, TMDV |
| S07 | dự án, 10 loại (401 dự án); danh sách dự án con trống ở cả 401 | cùng cấp dự án | `project_type_slug` |
| S06 | mã dự án chỉ có ở tin căn hộ (15.357 tin) | 0 tin nhà có mã dự án | loại tin |
| S03, S05 | chữ tự do: dự án, phân khu, cụm, toà, trục, căn | chữ tự do; 6 trong 375 tin nhà nêu phân khu | — |

Bốn nguồn kho dùng chữ «toà», «khu», «dãy» cho bốn độ mịn khác nhau ở thấp tầng. Đây là gốc của lệch ở ô 2. Cả bốn nguồn đều
tự khai cao tầng hay thấp tầng trên từng dòng, nên bộ nạp có sẵn khoá để chặn. Chỗ ghi ánh xạ đã có: mục `sources.<S0x>` của
`pipeline/mappings.yaml` (S08, S16 đã khai field, chưa khai cấp).

Loại căn thấp tầng ở S16 và ứng viên field DD (chốt ở DA12, chưa phải luật):

| Loại ở nguồn | Căn S16 | Vật thể đề xuất | Ứng viên DD |
|---|---:|---|---|
| Liền kề (`ROW_HOUSE`) | 14.527 | mỗi nhà một toà | `Townhouse`; `CommonWalls` hai vách, căn góc `EndUnit` |
| Song lập, tứ lập | 4.855 | mỗi nhà một toà | `SingleFamilyResidence` hay `Townhouse`; `CommonWalls` một hoặc nhiều vách |
| Đơn lập | 2.455 | mỗi nhà một toà | `SingleFamilyResidence`; `NoCommonWalls` |
| Shophouse thấp tầng (5 loại) | 7.005 | mỗi nhà một toà | `StructureType` `MixedUse` |
| Thương mại dịch vụ thấp tầng | 765 | mỗi công trình một toà | `Retail` hoặc `Office` |
| Shophouse chân đế (`HIGH_RISE`) | 529 | căn trong toà | `Retail`; `Building.CommercialUnitsYN` |
| Chưa khai loại | 2.043 | giữ ở lớp nạp, không đúc | — |

### 6.5 Từng luật sau kiểm

| Luật | DD 2.1 | Phủ ca | Sau kiểm |
|---|---|---|---|
| L1 hai loại nút | Không trái (F1) | ô 1 | **Giữ** |
| L2 dự án con có cha | Không trái; DD không có cha–con (F2) | ô 3 | **Sửa:** thêm «dự án cha được vắt nhiều tỉnh; tỉnh, xã và UPI chỉ suy từ dự án con trở xuống». Ocean Park 1 ở VN-HN, Ocean Park 2 và 3 ở VN-66, mà bộ dựng hiện dừng khi một khu ra hai tỉnh |
| L3 loại hình không là cấp | Khớp (F6, F7) | ô 2, 7, 9 | **Giữ**, thêm bẫy `LowRise` |
| L4 toà là một công trình | Khớp (F5, F9, F10) | ô 2, 6, 7 | **Sửa ba điểm:** (1) khoá chặn là trường cao, thấp của nguồn (6.4), không phải loại căn sau ánh xạ, vì shophouse thấp tầng đang được xếp «thương mại»; (2) phạm vi đúng là 25 «toà», **15.187 căn** (10.787 nhà, 3.550 shophouse và thương mại thấp tầng, 850 chưa rõ), không phải 10.787; (3) shophouse chân đế là căn trong toà, shophouse thấp tầng là toà |
| L5 phân khu trùng tên | Không trái; `ComplexId` là khoá nút | ô 1 | **Giữ** |
| L6 toà dưới phân khu | Không trái | ô 1 | **Giữ** |
| L7 phát biểu trỏ đúng nút | Khớp (F3) | ô 1, 16 | **Sửa:** thêm kiểm «phân khu của bài phải thuộc dự án của tin». Hôm nay 7 trong 1.964 tin lệch |
| L8 nút ứng viên không nhận tin | Không liên quan | ô 4, 5 | **Giữ** |
| L9 một định nghĩa đếm | Không liên quan | mọi ô | **Giữ** |
| L10 bản khai ánh xạ cấp | Khớp tinh thần `Lookup`, `RelatedLookup` của DD | trục C | **Sửa:** không lập cơ chế mới; thêm khối «cấp» vào `sources.<S0x>` của `mappings.yaml`, theo bảng 6.4 |
| **L11 (mới)** gập cây về hai tên của DD | F2 | ô 1, 3 | `SubdivisionName` = dự án gần toà nhất (dự án con nếu có). `ComplexName`, `ComplexId` = phân khu hay cụm gần toà nhất. Dự án cha và phân khu đứng trên cụm là extension, khai đủ sáu điều kiện ADR-0011 khi có chỗ xuất. Sửa ADR-0013 §2 |
| **L12 (mới)** phạm vi | F1 | ô 10–13 | Bộ luật chỉ phủ vật thể **trong dự án**. Nhà, đất, phòng, mặt bằng ngoài dự án (114.497 tin) vẫn theo mục 22: một vật thể tạm mỗi tin, gộp theo bằng chứng, chờ ADR-0016 Đợt 2. Khi Đợt 2 mở thì L4 áp nguyên: mỗi nhà một toà |

Sửa một nhận định của bản 2: tôi viết thấp tầng «không chặn gì» vì chỉ có 371 tin S03. Với số ở ô 2 thì thấp tầng là phần
lớn của nguồn kho. Mỗi lượt nạp S16, S09, S10 thấp tầng trước khi L4 chốt sẽ thêm toà sai độ mịn, và tách về sau đắt hơn chặn
ngay. Thứ tự ở 5.5 vì vậy đổi: câu thấp tầng (6.6 câu 2) lên trước DA8.

### 6.6 Bốn câu cần Mạnh chốt trước khi ghi thành luật

Mỗi câu có khuyến nghị điền sẵn. Chốt xong, giám sát ghi ROADMAP §3, sửa ADR-0013 §2 và ADR-0016, đưa bảng luật vào
`mo-hinh-danh-ba-du-an.md` §3.1, rồi cắt hàng.

1. **Loại hình không phải một cấp của cây (L3).** Nguồn tách phần cao tầng, thấp tầng, shophouse thành «dự án» riêng thì nối
   về một dự án; tên nguồn thành bí danh. Khuyến nghị: **đồng ý**.
2. **Mô hình thấp tầng (L4, DA12).** Khu chủ đầu tư công bố là phân khu. Mỗi nhà là một toà, UPI không SubId. Dãy, lô là thuộc
   tính của nhà. Shophouse chân đế là căn trong toà. Bộ nạp dừng đúc toà cho dòng thấp tầng cho tới khi 25 «toà» hiện có được
   tách. Khuyến nghị: **đồng ý**, mở DA12 ngay sau MS3; việc tách 15.187 căn đi hồ sơ áp riêng có sao lưu.
3. **Gập cây về hai tên của DD (L11).** Như dòng L11 ở 6.5. Khuyến nghị: **đồng ý**; đây là sửa ADR-0013 §2, không đổi dữ liệu.
4. **Dự án con: tin và nhóm so giá theo dự án con hay dự án cha (L2, Đ3).** Khuyến nghị: **theo dự án con**. Tin chỉ nói
   «Ocean Park» thì gắn dự án cha và chỉ có hạng khi cha đủ 10 phiếu.

Không cần Mạnh chốt: L1, L5, L6, L7, L8, L9, L10, L12 và phần sửa L2 về tỉnh. Các luật này đã có căn cứ hoặc chỉ là cách đọc.

### 6.7 Đã chốt

**Mạnh chốt 02/12 lúc 04:26Z, nguyên văn «Theo khuyến nghị»**, cho cả bốn câu ở 6.6. Đã ghi:

- ROADMAP §3 mục 71 (lời, căn cứ, bốn câu, phần không phủ, hàng đề xuất);
- bảng luật L1–L12 bản đã sửa: `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2, là nơi ghi duy nhất;
- ADR-0013 §2 (gập cây về hai tên của DD), §3 (ghi chú tra `UniversalParcelId`), §9 (cấp vùng ngoài DD);
- ADR-0016 §2 (thấp tầng), §3 (loại hình, dự án cha), câu 12 của «Luật cho mọi việc sau»;
- `CONTEXT.md` (Dự án, Phân khu, Tòa nhà) và `AGENTS.md` luật 3.

Lời này **không phủ**: việc tách 25 «toà» trên DB máy thu (Cổng Bằng chứng của DA12), field cho dãy và lô (Cổng Phạm vi của
DA12), tách `house` thành hai loại (Q7), và mọi ghi trên cloud. Cắt hàng và xếp thứ tự là việc của giám sát.

## 7. Ngoài phạm vi

- Thấp tầng của S06: không đo. Khối chỉ đếm S03.
- Đúng sai của từng phát biểu dự án trên bài: không chấm. Bài nói «Ocean Park» không số được gán Ocean Park 1 hay nút khác là
  câu của bộ đọc, cần mẫu soát riêng.
- Số trên cloud: không đọc. Mọi số ở đây từ DB máy thu.
