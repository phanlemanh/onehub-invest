# DA77 chuẩn hoá thuộc tính căn nguồn kho — thiết kế

Hồ sơ: `_acceptance/chuan-hoa-thuoc-tinh-can/`. Bảng phủ ca (số đo): `bang-phu-ca.md` cùng thư mục. Dựng tiếp trên DA40
(`_acceptance/thuoc-tinh-can-s16/design.md`). Lời định hướng của Mạnh 22/12: «Gom lại tạm chưa mở S17 lại mà làm chuẩn hoá dữ liệu
trước khi thu lại».

## 1. Vấn đề

S16, S10, S08, S17 đều ghi diện tích, hướng, loại nhà của cùng một căn, nhưng cùng một tên cột lại mang nghĩa khác nhau. Ô «xây dựng» của S10
là sàn sử dụng ở nhà thấp tầng và là tim tường ở căn hộ. Chưa có quy ước chung thì không so được, không bù được chỗ S16 thiếu, và thu thêm S17
chỉ thêm dữ liệu chưa dùng được.

## 2. Quy ước chung

1. **Nghĩa theo nhà cao tầng hay thấp tầng, không theo tên cột.** Bảng ánh xạ ở bảng phủ ca §1. Cao hay thấp lấy theo S16, thiếu thì S08
   (`project_type`), thiếu nữa thì loại sản phẩm S10. Không đọc `block_type`.
2. **Trường và nguồn đo.** Không thêm trường: `living_area`, `building_area_total`, `lot_size_area`, `direction_faces`, `property_type`,
   `bedrooms`, `bathrooms` đã có (113). `evidence` mang `nguon`, `truong_nguon` (tên cột nguồn), `living_area_source` khi là diện tích sàn
   (AreaSource của DD 2.1: `Builder` cho nguồn chủ đầu tư).
3. **Hướng.** Cao tầng là hướng ban công, thấp tầng là hướng cửa, như DA40. S17 ghi hướng đối diện ban công ở 98,4% căn Grand Park, nên khi
   dùng phải đảo 180° và mang nhãn suy ra (`inferred`); phần này làm ở DA78.
4. **Loại nhà.** Nhãn S10: Liền kề, Song Lập, Đơn Lập, Tứ Lập, Biệt thự, LK-Góc, LK-Xẻ Khe → `house`; Shophouse, TMDV → `commercial`; «Mới
   CĐT» chỉ cho biết cao tầng → `apartment`; nhãn khác, trống → không ghi.
5. **Khoá mã căn.** Bỏ dấu tiếng Việt, Đ → D, viết hoa, mỗi cụm ký tự ngoài chữ và số thành một gạch. Không suy tầng 12A, 8A thành số. Chỉ ghép
   trong cùng nút dự án (liên kết trạng thái `noi` ở `s08_project_links`, `s10_project_links` hoặc `project_links`; hai bảng bù nhau nên đọc cả hai; bảng nối S16).
6. **S16 luôn thắng.** Nguồn khác ghi lớp `observed`, phương pháp `e1_rule`; S16 giữ `fact`. View `v_unit_thuoc_tinh` xếp theo lớp trước rồi
   mới tới giờ thu, nên S10 thu sau S16 vẫn không đè.

## 3. Chỉ tin nhóm đã đo

Mỗi lượt chạy tính lại độ khớp của từng nhóm so (nguồn × dự án × cao/thấp × trường). Nhóm đạt ngưỡng ở Hỏi-1 mới được dùng để bù; nhóm dưới
ngưỡng hay thiếu mẫu chỉ đếm. Đạt là so thẳng với S16, ít nhất 30 căn; diện tích lệch tới 0,5 m² là khớp. S10 trùng S08 không tính là đạt: khi hai
nguồn trùng nhau, sàn chỉ đúng theo S16 ở 86% căn (bảng phủ ca §4). Lý do: cùng nguồn S10, hướng khớp 98% ở Global Gate nhưng 44% ở Royal Island, nên không có một con số tin cậy chung cho cả nguồn.

Số bù chỉ ghi vào ô S16 trống. Mỗi ô một phát biểu: hai nguồn cùng đạt và khớp nhau (cùng dung sai) thì lấy nguồn có
tỉ lệ khớp cao hơn ở nhóm đó, bằng nhau thì S08; hai nguồn cùng đạt mà lệch nhau thì không ghi.

## 4. Thành phần

```
stg_s16_can_chi_tiet ─┐
stg_s10_stock ────────┼─► pipeline/lib/thuoc-tinh-can-chuan.mjs   (thuần: khoá, luật theo nguồn, gộp mã trùng, chấm nhóm so)
stg_s08_inventory ────┘        └─► pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs
                                     mặc định: đối chiếu, in bảng nhóm so + số bù được + số chờ căn, không ghi
                                     --ghi:    phát biểu Unit lớp observed, rule_id ttc-s10 | ttc-s08
                                     --rut:    rút mọi phát biểu của một nguồn (cách lùi)
                                   ─► field_assertions ─► v_unit_thuoc_tinh ─► /ops/registry/[nodeId]
```

- (Đổi sau vòng chấm 1: có migration 181, chỉ lọc số bù khỏi hai view của bản chiếu lên cloud, không đổi bảng.) Không migration: bảng phát biểu, trường, trigger và view của 113 đã đủ. `rule_id` riêng mỗi nguồn vì chỉ mục phát biểu sống không chứa nguồn.
- Lượt sau: chèn dòng mới, rút dòng không còn đúng (S16 đã có số, nhóm tụt dưới ngưỡng, giá trị nguồn đổi). Không chạm dòng của S16.
- S10 đọc snapshot mới nhất của từng dự án đã nối; S08 đọc snapshot mới nhất của từng dự án.
- Dự án có mã S16 mà chưa có căn: lệnh đếm «chờ căn» theo trường. Khi DA12 xong và dự án được nối, chạy lại đúng lệnh này là bù.
- `app/src/lib/ops/thuoc-tinh-can.ts`: đầu trang ghi «S16 · thu <ngày>» từ mốc lớn nhất của view. Khi có phát biểu S10 mới hơn, dòng này sẽ
  mang ngày của S10 dưới tên S16. Sửa câu đếm để mốc này chỉ lấy căn thuần S16. Không đổi chữ hay bố cục.

## 5. Cắt phạm vi và thứ tự

| Việc | Hàng | Con số | Chờ gì |
|---|---|---|---|
| Quy ước, lệnh đối chiếu, bù từ S10 và S08 vào căn đang có | **DA77** (hàng này) | 723 ô trên DB (đều từ S08) | không |
| Nạp căn S17 đã thu, bù Grand Park, thêm S17 vào lệnh đối chiếu | **DA78** (mới) | 22.219 ô | DA77; migration và mục S17 trong DATA-CONTRACT |
| Nối dự án S10 và chín dự án S16 còn lại, chạy lại lệnh DA77 | **DA79** (chân trời) | 2.453 ô ở nhóm đạt; thêm 8.385 ô nếu nhận S10 trùng S08 | LC1 → DA12 |
| Thu lại S17 cho Smart City | làn thu | 19.574 căn trống | điều kiện §6 |

- **DA58**: phần căn của nó chuyển sang DA78, DA58 giữ phần thửa đất (giám sát đồng ý 22/12, đã sửa hàng DA58).
- **CH7** (thư viện chuẩn hoá chung): khoá mã căn ở đây chỉ một nơi dùng, chưa đủ điều kiện mở CH7.
- **DA71** (tầng từ mã S16): độc lập; vòng này không ghi tầng.
- **ZC11** (dòng S10 thiếu mã dự án): không chặn, vì chỉ đọc dòng thuộc dự án đã nối.
- **LC6** (dãy S10, lô S08 vào nhà-toà): sau DA12, không phải điều kiện của DA77.

## 6. Điều kiện mở lại thu S17

Đủ cả bốn mới mở, đo bằng lệnh đối chiếu sau DA78:

1. S17 đã thu qua được quy ước ở Grand Park: mã căn khớp S16 ≥ 99%, thông thuỷ, tim tường và phòng ngủ ≥ 98%, hướng đối diện ban công ≥ 95%.
   Đo tay hôm nay: 99,7% · 99,0% · 99,8% · 99,97% · 98,4%.
2. DA78 đã áp trên máy thu: số căn S17 trong bảng nạp bằng số trong snapshot, và ô bù đã hiện ở Grand Park.
3. Có danh sách đếm trước: bao nhiêu trong 19.574 căn Smart City đang trống thuộc phân khu mà S17 có bảng căn.
4. Thu thử đúng một phân khu Smart City trước. Căn trùng với 2.546 căn S16 đã có số phải đạt cùng ngưỡng ở mục 1, ít nhất 30 căn so được. Đạt mới
   thu phần còn lại.

## 7. Lối đã loại

- **Bảng thuộc tính riêng theo nguồn × mã căn**: cho thấy số ở cả chín dự án chưa nối, nhưng thêm bảng song song với phát biểu (trái ADR-0016 §3)
  chỉ để giữ tạm tới DA12. Loại.
- **Bù mọi ô, gắn nhãn chưa kiểm**: hôm nay thêm 792 ô trong danh bạ, sau DA79 thêm 38.976 ô (nhóm dưới 90% và nhóm thiếu mẫu), nhưng gồm cả hướng Royal Island lệch S16 quá nửa.
  Để Mạnh chọn ở Hỏi-1.
- **Gom S17 vào cùng hàng**: cần migration và hợp đồng dữ liệu, thành hàng T3 trên 13 tiêu chí. Tách DA78.

## 8. Giới hạn đã biết

- Số ở bảng phủ ca tính từ tệp đã thu, chưa phải từ DB máy thu. Lượt chạy thử đếm lại; số ghi thật có thể nhỏ hơn vì vài mã S16 chưa có căn
  (18/11: OP3 có 4.599 căn trên 6.053 mã). Việc đầu tiên sau khi duyệt là đếm lại trên DB máy thu, chỉ đọc,
  in riêng hai số: ô bù được (mã S16 đã có căn) và mã S16 chưa có căn trong danh bạ; ô bù được dưới 900 thì dừng, báo Mạnh trước khi viết tiếp.
  **Đã đếm 22/12 16:05 giờ VN:** 723 ô (bảng phủ ca §6). Mạnh: «Làm tiếp, sàn 650».
- S16 cũng có thể sai: độ khớp đo hai nguồn nói giống nhau, không đo số thật ngoài đời.
- Màn hiện danh sách nguồn của cả căn, chưa ghi nguồn cho từng ô.
