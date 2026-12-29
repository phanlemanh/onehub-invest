# Quy ước thuộc tính căn của nguồn kho

Áp cho S16, S10, S08, S17 khi ghi thuộc tính của một căn trong danh bạ (hàng DA77, chốt phạm vi 2026-12-22). Mã: `pipeline/lib/thuoc-tinh-can-chuan.mjs`
(quy ước), `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs` (đối chiếu, bù, rút). Trường RESO: `pipeline/mappings.yaml`. Nghĩa trường đích: ADR-0011, DD 2.1.

## 1. Nghĩa cột

Cùng một tên cột mang nghĩa khác nhau ở nhà cao tầng và thấp tầng, nên đọc theo bảng này, không theo tên cột. «—» là không dùng.

<!-- NGHIA-COT: probe tai-lieu.sh so từng ô với hằng NGHIA_COT của thư viện -->
| Nguồn | Trường | Cao tầng | Thấp tầng |
|---|---|---|---|
| S16 | `living_area` | `area_using` | `area_using` |
| S16 | `building_area_total` | `area_building` | — |
| S16 | `lot_size_area` | — | `area_building` |
| S16 | `direction_faces` | `balcony_direction` | `direction` |
| S16 | `property_type` | `property_type` | `property_type` |
| S16 | `bedrooms` | `bedroom` | — |
| S16 | `bathrooms` | `bathroom` | `bathroom` |
| S10 | `living_area` | `lot_size_m2` | `building_area_m2` |
| S10 | `building_area_total` | `building_area_m2` | — |
| S10 | `lot_size_area` | — | `lot_size_m2` |
| S10 | `direction_faces` | — | `direction_faces_raw` |
| S10 | `property_type` | `property_sub_type_raw` | `property_sub_type_raw` |
| S10 | `bedrooms` | — | — |
| S10 | `bathrooms` | — | — |
| S08 | `living_area` | `carpet_area` | `construction_area` |
| S08 | `building_area_total` | `built_up_area` | — |
| S08 | `lot_size_area` | — | `land_area` |
| S08 | `direction_faces` | `base_direction_name` | `base_direction_name` |
| S08 | `property_type` | — | — |
| S08 | `bedrooms` | `number_of_room` | `number_of_room` |
| S08 | `bathrooms` | `number_of_wc` | `number_of_wc` |
| S17 | `living_area` | `thông thuỷ` | — |
| S17 | `building_area_total` | `tim tường` | — |
| S17 | `lot_size_area` | — | — |
| S17 | `direction_faces` | `hướng (đảo 180°, nhãn inferred)` | — |
| S17 | `property_type` | — | — |
| S17 | `bedrooms` | `phòng ngủ` | — |
| S17 | `bathrooms` | `WC` | — |
<!-- /NGHIA-COT -->

- **Phòng ngủ của S16 chỉ dùng ở nhà cao tầng có mã kiểu nhà nêu số phòng** (`house_style` chứa `BEDROOM` hay `STUDIO`; hàng DA84, chốt 2026-12-26). Ở nhà thấp tầng và gian hàng tầng trệt, nguồn
  ghi 1 hay bỏ trống theo cả khu: trong 24.992 nhà thấp tầng của lần thu 18/11 không căn nào có từ hai phòng ngủ, và căn nhỏ nhất mang số 1 đã rộng 169 m² sàn. Số ấy là số giữ chỗ nên ô để trống, và không nguồn nào điền thay: cột `number_of_room` của S08 ở nhà thấp tầng
  chỉ được đọc để đếm số ô bỏ qua, không ghi vào căn. Ví dụ:

<!-- PHONG-NGU-S16: probe tai-lieu.sh của hồ sơ bo-phong-ngu-giu-cho chạy từng dòng qua luật thật -->
| Cao hay thấp | Mã kiểu nhà | Nguồn ghi | Phòng ngủ của căn |
|---|---|---|---|
| cao | `TWO_BEDROOMS` | 2 | 2 |
| cao | `STUDIO` | 1 | 1 |
| cao | `ONE_BEDROOM_1` | 0 | để trống |
| cao | `SHOP` | 1 | để trống |
| cao | trống | 1 | để trống |
| thấp | `ROW_HOUSE` | 1 | để trống |
| thấp | `TWO_BEDROOMS` | 2 | để trống |
| không rõ | `TWO_BEDROOMS` | 2 | để trống |
<!-- /PHONG-NGU-S16 -->

- **Cao hay thấp tầng**: lấy `height_type` của S16; thiếu thì `project_type` của S08; thiếu nữa thì nhãn loại của S10. Không rõ thì không ghi gì.
- `block_type` của S10 là tham số lọc của trang nguồn, không cho biết cao hay thấp. Lời chú ở migration 089 nói khác; bảng này đúng.
- Hướng: cao tầng là hướng ban công, thấp tầng là hướng cửa. S17 ghi hướng đối diện ban công (đo 98,4% căn Grand Park), nên phải đảo 180° và mang nhãn suy ra.
- Số 0, số âm, ô trống là chưa có. S08 cao tầng thiếu `carpet_area` thì để trống, không lấy `land_area`.

## 2. Nhãn chữ

| Nhãn S10 | `property_type` |
|---|---|
| Liền kề, Song Lập, Đơn Lập, Tứ Lập, Biệt thự, LK-Góc, LK-Xẻ Khe | `house` |
| Shophouse, TMDV | `commercial` |
| Mới CĐT | `apartment`, chỉ ở nhà cao tầng |
| Nhãn khác, trống, hay trái với cao thấp tầng | không ghi, đếm theo lý do |

Hướng nhận dạng tắt (Đ, T, N, B, ĐB, TB, ĐN, TN) và dạng đủ, ra tám mã `direction_faces`. Căn hai hướng ra hai mã. Có một phần không đọc được thì bỏ cả ô.

## 3. Khoá mã căn

Bỏ dấu tiếng Việt, đổi Đ thành D, viết hoa, mỗi cụm ký tự ngoài chữ và số thành một gạch. `XQ-102` và `XQ1-02` là hai khoá khác nhau. Tầng `12A`, `8A` giữ
nguyên chữ. Chỉ ghép trong cùng nút dự án; liên kết `noi` nằm ở `s08_project_links`, `s10_project_links` hoặc `project_links`, phải đọc cả hai nơi. Hai mã S16
cùng khoá, hay một mã ở hai toà, thì không bù. Mã trùng trong một nguồn mà khác số thì bỏ đúng trường khác nhau.

## 4. Ai thắng, và khi nào được bù

1. **S16 luôn thắng**, kể cả khi nguồn khác thu sau: S16 ở lớp `fact`, nguồn khác ở lớp `observed` (`e1_rule`, `rule_id` `ttc-s10`, `ttc-s08`).
2. Nguồn khác chỉ bù vào ô chưa bên nào có số.
3. **Ngưỡng**: mỗi nhóm so (nguồn × dự án × cao hay thấp × trường) phải có ít nhất 30 căn so được với S16 và khớp ít nhất 90%. Diện tích lệch tới 0,5 m² là khớp.
   S10 trùng S08 không thay được S16.
4. Hai nguồn cùng đạt và khớp nhau thì lấy nguồn có tỉ lệ cao hơn, bằng nhau thì S08. Lệch nhau thì không ghi.
5. Chạy lại lệnh là cập nhật: S16 có số, nhóm tụt ngưỡng hay nguồn đổi số thì phát biểu cũ được rút, có lý do (mục 7).
6. **Số bù chỉ ở máy thu.** Bản chiếu danh bạ lên cloud (`registry_units`, `registry_buildings`) bỏ mọi phát biểu có `rule_id` bắt đầu bằng `ttc-` (migration
   181); lệnh ghi từ chối khi chưa có lớp lọc ấy. Nguồn thêm sau dùng cùng tiền tố thì mặc định cũng ở lại máy thu. Đưa số bù lên cloud là việc riêng, cần
   lời của Mạnh.

## 5. Điều kiện mở lại thu S17

Đủ cả bốn mới mở, đo bằng lệnh đối chiếu sau DA78:

1. S17 đã thu qua được quy ước ở Grand Park: mã căn khớp S16 ≥ 99%, thông thuỷ, tim tường và phòng ngủ ≥ 98%, hướng đối diện ban công ≥ 95%.
2. DA78 đã áp trên máy thu: số căn S17 trong bảng nạp bằng số trong snapshot, ô bù hiện ở Grand Park.
3. Có danh sách đếm trước: bao nhiêu trong 19.574 căn Smart City đang trống thuộc phân khu mà S17 có bảng căn.
4. Thu thử đúng một phân khu Smart City trước; căn trùng với S16 đạt cùng ngưỡng ở điều kiện 1, ít nhất 30 căn so được.

## 6. Giới hạn

- Độ khớp đo hai nguồn nói giống nhau, không đo số thật ngoài đời.
- Màn hiện danh sách nguồn của cả căn, chưa ghi nguồn cho từng ô.

## 7. Nhiều lần thu, và mức mỗi lượt ghi

Chốt phạm vi 2026-12-24 (hàng DA80). Mỗi lần thu chỉ có một phần số mã, nên không đọc «lần thu mới nhất» của cả nguồn hay cả dự án.

**Mỗi mã căn lấy lần thu mới nhất có mã đó**, riêng từng nguồn, khoá mã theo mục 3. Chọn lần thu trước, rồi mới gộp dòng trùng mã trong cùng lần thu ấy. Lần thu không có giờ thu đứng sau mọi lần có giờ.

Căn rời bảng hàng khác với nguồn sửa số:

| Điều thấy ở nguồn | Hiểu là | Lệnh làm gì | Lý do in ra |
|---|---|---|---|
| Mã không còn ở lần thu mới nhất của dự án (S10: của dự án và loại khối) | căn rời bảng hàng | giữ số đã bù, đếm theo ngày thấy lần cuối | `GIỮ VÌ CĂN ĐÃ RỜI BẢNG HÀNG` |
| Mã còn, số khác lần trước | nguồn sửa số | rút số cũ, ghi số mới | `gia-tri-nguon-doi` |
| Mã còn, ô thành trống | nguồn bỏ số | rút số cũ | `nguon-bo-trong` |
| S16 đã có số | số gốc thắng | rút số bù | `s16-da-co-so` |
| Nhóm so tụt dưới 90% hay dưới 30 căn | nguồn hết đáng tin ở nhóm ấy | rút cả nhóm | `nhom-khong-dat` |
| S16 chỉ ghi số giữ chỗ ở ô phòng ngủ (mục 1) | không ai biết số phòng ngủ | rút số cũ của S16 và số bù, để trống | `so-giu-cho` |

Dòng rút ngoài bảng mang `khong-con-can-cu`, in kèm nguyên nhân: `trung-khac-so` (mã trùng khác số trong cùng lần thu), `chu-la` (chữ không đọc được), `mo-ho` (mã S16 trùng khoá hay ở hai toà), `mat-lien-ket` (mã hay dự án
nguồn không còn nối), `cao-thap-doi` (nhà đổi giữa cao tầng và thấp tầng, hoặc không còn rõ), `hai-nguon-lech` (S08 và S10 cùng đạt mà cho hai số khác nhau). Thấy một dòng như vậy thì báo giám sát trước khi ghi.

**Mức mỗi lượt ghi**, đếm theo ô chứ không theo dòng: hơn 100 ô mới, hoặc ô đổi cộng ô mất hơn 100, thì lệnh không ghi dòng nào và thoát 3. Lượt lớn có chủ ý thì khai `--du-kien-moi`, `--du-kien-doi`, `--du-kien-mat`; loại đã
khai chỉ được lệch 1% hay 5 ô, lấy số lớn hơn, cả thiếu lẫn thừa. Loại không khai vẫn theo mức 100. Số khai lấy từ `ap.md` của hồ sơ đã ký, không chép từ lượt chạy thử ngay trước đó.

**S10 sau khi DA79 nối dự án**: ô loại nhà từ nhãn Shophouse, TMDV ở nhà thấp tầng không được ghi, lệnh đếm là «giữ, chờ DA12»; số loại nhà cũ chỉ ở lại khi nguồn vẫn ghi đúng nhãn ấy, nhãn đổi thì rút với `gia-tri-nguon-doi`. Làm vậy vì shophouse có đất riêng là nhà phố và mã đổi sau DA12 (ROADMAP §3 mục 81). Các ô khác của S10 vẫn
ghi được. Căn mà S16 khai là shophouse thấp tầng (DA81 để trống) thì không nguồn nào điền thay loại nhà, dù nguồn ấy ghi nhãn khác. Luật này thay lời cấm `--ghi` cho S10 trong `ap.md` của DA77. Dự án S10 đầu tiên được nối thì đo lại cách đọc theo từng mã trước khi ghi.
