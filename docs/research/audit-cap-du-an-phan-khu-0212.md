# Audit cấp dự án, phân khu và khối «Số mốc S03 theo ngày» (02/12/2026)

Phiên chỉ đọc theo lời Mạnh 02/12. Không sửa mã, không ghi DB. Số đo đọc trên DB máy thu `oneinvest` trong giao dịch chỉ đọc
(`default_transaction_read_only=on`, trần 60 giây; câu chậm nhất 15 giây), khoảng 10:30–11:00 giờ VN ngày 02/12. Dòng số mốc
của ngày 02/12 đã được lượt làm tươi sau ảnh chụp ghi lại, nên số dưới đây lệch vài chục tin so với ảnh (VD «Có dự án» 10.402
so với 10.384 trên ảnh).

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
- Dữ liệu đang làm khác mô hình: S16 nạp **cả một khu thấp tầng thành một «toà»** treo thẳng dưới dự án, mỗi nhà là một căn của
  toà. Ví dụ toà COXANH (Ocean Park 2) có 2.110 nhà, SANHO 1.650 nhà. Tổng cộng 25 «toà» chứa 10.787 căn loại nhà riêng. Nút
  phân khu cùng tên (Ocean Park 2 › Cọ Xanh) vẫn có 0 toà. Ở Ocean Park 1, phân khu Ngọc Trai, San Hô, Sao Biển còn có 57 «toà»
  dạng «Ngọc Trai 01» với 0 căn, song song với toà S16 NGOCTRAI1… dưới gốc dự án.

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

Ocean Park 1 (nút 1). Toà và tin là số treo **trực tiếp** ở nút.

| Đường trong cây | Toà | Tin gắn toà | Tin gắn vùng |
|---|---:|---:|---:|
| Ocean Park 1 (gốc dự án) | 58 | 940 | 0 |
| › The Sapphire › S1 (cụm) | 11 | 106 | 83 |
| › The Sapphire › S2 (cụm) | 15 | 181 | 135 |
| › The Zenpark › R1 (cụm) | 4 | 57 | 24 |
| › The Zurich | 3 | 110 | 0 |
| › The Pavilion | 4 | 81 | 7 |
| › The Paris | 1 | 62 | 3 |
| › The Beverly | 0 | 0 | 13 |
| › The London | 0 | 0 | 8 |
| › Ngọc Trai / San Hô / Sao Biển / Hải Âu / Biển Hồ / Hải Đăng | 19 / 14 / 24 / 5 / 1 / 1 | 0 | 0 |
| › The Sapphire, The Zenpark (chỉ có cụm con) | 0 | 0 | 0 |
| › TMDV, Parking zone, Technopark, Sapphire 2 | 0 | 0 | 0 |
| › The Paris › Paris · › The London › London | 0 | 0 | 0 |
| › S1 › The Sapphire 1 · › S2 › The Sapphire 2 · › R1 › Ruby 1 | 0 | 0 | 0 |

Ocean Park 2 (nút 2): 13 phân khu tầng 1, gồm hai nút «Little HongKong» trùng tên và cặp «Ktown» / «The K-town». 14 toà treo ở
gốc, 0 tin. Ocean Park 3 (nút 3): 9 phân khu, gồm hai nút «The Venice». 7 toà ở gốc, 0 tin.

Lệch so với quyết định đã chốt:

- **Không có dự án cha Ocean Park.** DA8 ghi rõ «Ocean Park 1, 2, 3 có parent_id trỏ nút Ocean Park» (sửa 09/11, mục 40:
  «nhóm S03 chỉ nói tới mức đại đô thị»). Hàng chưa mở vòng (`_acceptance/ba-nut-grand-park-q2/` chỉ có `opportunity.md`).
- **Phân khu trùng lặp do hai nguồn đúc.** Nút S16 (`slug …-pk-…`) lồng dưới nút cũ cùng tên: The Paris › Paris, The London ›
  London, S1 › The Sapphire 1, S2 › The Sapphire 2, R1 › Ruby 1. Có nút treo song song cùng tên: Sapphire 2 (tầng 1) và
  The Sapphire 2 (tầng 3). Ocean Park 2 có Little HongKong ×2, Ktown / The K-town. Ocean Park 3 có The Venice ×2. Luật 19/11
  (DA46) chỉ cho tự nhận khi khớp trọn 1–1 từ ba toà chung. Các khu này không có toà chung nên thành nút mới.
- **58 toà Ocean Park 1 treo thẳng dưới gốc dự án** (940 tin), không qua phân khu. Với các toà này, cấp phân khu của CG11 không
  có chỗ lùi.
- **Grand Park**: ba nút loại `building` (Lumiere Boulevard có 10 toà, Lumiere Riverside, The Beverly). Lumière Boulevard còn
  có một nút `project` gốc riêng (nút 310, 0 toà). Masteri Centre Point là gốc riêng (nút 304, 7 toà), không có cha Grand
  Park. Đây đúng là ca DA38 nêu: «hai dự án con Grand Park đang thiếu cha».

```sql
WITH RECURSIVE t AS (SELECT id, parent_id, node_type, name, 0 d, id root, name::text AS duong FROM asset_nodes WHERE id IN (1,2,3)
  UNION ALL SELECT n.id, n.parent_id, n.node_type, n.name, t.d+1, t.root, t.duong||' › '||n.name FROM asset_nodes n JOIN t ON n.parent_id=t.id),
ob AS MATERIALIZED (SELECT b.offer_id, b.muc, b.building_key, b.subzone_node_id FROM offer_building b JOIN sale_offers o USING (offer_id)
                    WHERE b.status='gan' AND o.source='S03')
SELECT t.root, t.d, t.node_type, t.duong,
  (SELECT count(*) FROM buildings b WHERE b.region_node_id=t.id AND b.status='active') toa,
  (SELECT count(*) FROM ob JOIN buildings b ON b.building_key=ob.building_key WHERE ob.muc='toa' AND b.region_node_id=t.id) tin_toa,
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

25 «toà» thấp tầng đều do S16 đúc và **đều treo thẳng dưới gốc dự án**. Mỗi toà là cả một khu chủ đầu tư công bố:

| Dự án | «Toà» S16 (số căn) |
|---|---|
| Ocean Park 2 | SAOBIEN 2.340 · COXANH 2.146 · SANHO 1.981 · CHALA 1.801 · HAIAU 1.298 · NGOCTRAI 380 |
| Ocean Park 3 | PHOBIEN 1.046 · ANHDUONG 1.018 · VINHTAY 733 |
| Ocean Park 1 | SAOBIEN1–4 · HAIAU1–3 · SANHO1–2 · NGOCTRAI1, NGOCTRAI4 (137–251 căn mỗi toà) |
| Grand Park | PL03, PL05, PL07, PL08, PL09 (18–285 căn) |

Cùng lúc đó, nút phân khu cùng tên (Ocean Park 2 › Cọ Xanh, San Hô…) có 0 toà. Phân khu Ocean Park 1 Ngọc Trai, San Hô, Sao
Biển có 57 «toà» dạng «Ngọc Trai 01», «Sao Biển 02» (dãy hoặc lô), 0 căn. Một khu thấp tầng vì vậy có hai biểu diễn rời nhau:
nút phân khu kèm các «toà» rỗng, và một «toà» S16 ở gốc dự án chứa toàn bộ nhà.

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
| 17/11 Q-C | S16 đúc nút phân khu từ danh sách khu chủ đầu tư | Có đúc (`…-pk-…`) nhưng lồng dưới hay song song với nút cũ cùng tên | DA19 sửa cây (chưa mở); DA46 chỉ phủ ca có toà chung |
| CONTEXT «Cụm» (24/11) | Dự án → Phân khu → Cụm → Toà; cụm là `subzone` con của phân khu | Khớp với S1, S2, R1; nhưng phân khu S16 cũng lồng ở tầng 2–3 nên «tầng 2» không có nghĩa là cụm | DA19 |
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

**Đ4. Dọn phân khu trùng (Ocean Park 1, 2, 3) bằng DA19 `sua-cay-danh-ba`.** Chín ca trùng hay lồng cùng tên nêu ở B5. Thêm
luật: phân khu S16 cùng tên đã chuẩn hoá với phân khu cũ, trong cùng dự án, khi không có toà chung, thì thành bí danh, không
thành nút con.
Khuyến nghị: cắt một lát nhỏ của DA19 cho Ocean Park 1, 2, 3 và Grand Park, đứng trước lát phân khu của CG11 nếu kịp. Nếu không
kịp thì nối ngay sau. Ô hạng phân khu đếm đúng nút chỉ khi nút không trùng.
**Ai quyết: giám sát** (cắt hàng, thứ tự). Luật bí danh cho phân khu thuộc **Mạnh** ở Cổng Phạm vi, vì nó mở rộng luật tự nhận
19/11 (DA46).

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

## 5. Ngoài phạm vi

- Thấp tầng của S06: không đo. Khối chỉ đếm S03.
- Đúng sai của từng phát biểu dự án trên bài: không chấm. Bài nói «Ocean Park» không số được gán Ocean Park 1 hay nút khác là
  câu của bộ đọc, cần mẫu soát riêng.
- Số trên cloud: không đọc. Mọi số ở đây từ DB máy thu.
