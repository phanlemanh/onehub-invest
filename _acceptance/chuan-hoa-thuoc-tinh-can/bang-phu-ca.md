# Bảng phủ ca — DA77 chuẩn hoá thuộc tính căn nguồn kho (đếm 22/12/2026)

Nguồn số: tệp đã thu trên máy thu, không gọi mạng, không đọc DB: thuộc tính căn S16 và danh sách mã thiếu (24/11), S10 bản 21/12
(119.476 dòng), S08 bản 19/12 (21.821 dòng), S17 đã thu (20.361 mã căn chi tiết ở Grand Park). Không fixture viết tay. Dự án ghi bằng
tên ngắn. Số trong danh bạ (căn có khoá `unt_…`) lấy từ bảng phủ của DA40 (18/11) và phải đếm lại trên DB ở lượt chạy thử (AC-8).

Ba chữ dùng trong bảng:

- **Nhóm so** = nguồn × dự án × cao/thấp tầng × trường. **Ô** = một thuộc tính của một căn.
- **Đạt** = nhóm so có ít nhất 30 căn so được **với S16** và ít nhất 90% khớp. S10 trùng S08 không tính là đạt (§4).
- **Khớp** = diện tích lệch không quá 0,5 m²; hướng, loại nhà, phòng ngủ trùng hẳn.

## 1. Thuộc tính × nguồn × cao/thấp tầng — cột nguồn là gì, khớp bao nhiêu

| Trường chuẩn (RESO DD 2.1) | Nhà | S16 (gốc) | S10 | S08 | S17 (chỉ Grand Park) | Ai đọc phía sau |
|---|---|---|---|---|---|---|
| `living_area` (LivingArea) | cao tầng | `area_using` | ô «đất»; so S16: 0 căn, so S08 ở một dự án: 368/377 | `payload.carpet_area` 1.279/1.413 = 90,5% | thông thuỷ 20.100/20.310 = 99,0% | lưới căn `/ops/registry/[nodeId]`; giá/m² chủ đầu tư (`v_s16_gia_cdt`, chỉ S16); đối chiếu dải diện tích suy ra (GC2) |
| `living_area` | thấp tầng | `area_using` (sàn sử dụng) | ô «xây dựng» 5.004/7.001 = 71,5% | `construction_area` 797/969 = 82,2% | không có | như trên |
| `building_area_total` (BuildingAreaTotal) | cao tầng | `area_building` (tim tường) | ô «xây dựng»; so S08 ở dự án ấy: 369/377 | `payload.built_up_area` 1.266/1.284 = 98,6% | tim tường 20.269/20.310 = 99,8% | lưới căn |
| `lot_size_area` (LotSizeArea) | thấp tầng | `area_building` (đất) | ô «đất» 15.129/16.105 = 93,9% | `land_area` 967/973 = 99,4% | không có | lưới căn |
| `direction_faces` | cao tầng | hướng ban công | trống | 73/74 | hướng ghi ở S17 đối diện ban công S16 ở 17.645/17.931 = 98,4% | lưới căn |
| `direction_faces` | thấp tầng | hướng cửa | 10.411/14.000 = 74,4% (Global Gate 98%, OP3 92%, Hải Vân 63%, Royal Island 44%) | 695/794 = 87,5% | không có | lưới căn |
| `property_type` | cả hai | 11 mã của DA40 | nhãn loại 13.337/16.372 = 81,5% | chữ tự do, không dùng ở vòng này | chưa đo | lưới căn |
| `bedrooms` (BedroomsTotal) | cao tầng | `bedroom` | không có | `number_of_room` 678/678 | 20.302/20.308 | lưới căn; đối chiếu GC2 theo toà × PN |
| `bathrooms` (BathroomsTotalInteger) | cao tầng | `bathroom`, Grand Park chỉ có 437 căn | không có | `number_of_wc`, chưa có căn nào so được với S16 | 437/437 | lưới căn |

Hai lời khai cũ sai, vòng này sửa ở `mappings.yaml` (migration 089 đã commit nên giữ nguyên, ghi đính chính ở tài liệu quy ước):

- `mappings.yaml` mục S08 ghi `construction_area → BuildingAreaTotal`. Đúng là sàn sử dụng (LivingArea) ở nhà thấp tầng.
- Migration 089 ghi `block_type` 177 là thấp tầng, 178 là cao tầng. Bản 21/12 có 115.567 dòng mang 178, phần lớn là nhà thấp tầng. Cao hay
  thấp phải suy từ loại sản phẩm.

## 2. Ô S16 đang thiếu và dữ liệu đã thu bù được

Hai nhóm dự án khác hẳn nhau: năm dự án có căn trong danh bạ (113.772 mã S16 theo khoá lỏng, 113.858 theo khoá chuẩn), chín dự án chưa có căn nào.

Cột «trùng hai nguồn» là ô mà S16 không có mẫu để so, S10 và S08 khớp nhau từ 90%: chỉ đếm, chưa tin.

| Trường | Đã nối: S16 có | S10, S08 bù, nhóm đạt | S17 bù (Grand Park) | Còn trống | Chưa nối: S16 có | nhóm đạt | trùng hai nguồn | dưới 90% | thiếu mẫu |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Sàn, thông thuỷ | 89.988 | 85 | 0 | 23.785 | 11.178 | 95 | 3.325 | 531 | 1.074 |
| Tim tường (chỉ cao tầng) | 70.242 | 0 | 0 | — | 704 | 0 | 0 | 0 | 728 |
| Đất (chỉ thấp tầng) | 19.746 | 89 | 0 | — | 10.475 | 764 | 5.060 | 7.689 | 284 |
| Hướng | 72.284 | 325 | 2.378 | 38.871 | 10.402 | 617 | 0 | 13.917 | 483 |
| Loại nhà | 87.938 | 174 | 1 | 25.745 | 11.171 | 977 | 0 | 1.409 | 12.365 |
| Phòng ngủ | 82.648 | 527 | 0 | 30.683 | 2.974 | 0 | 0 | 0 | 278 |
| WC | 25.446 | 0 | 19.840 | 68.572 | 0 | 0 | 0 | 0 | 218 |
| **Cộng** | 448.292 | **1.200** | **22.219** | | 46.904 | **2.453** | **8.385** | 23.546 | 15.430 |

1.200 ô chia theo dự án: Ocean Park 3 — hướng 299, loại nhà 174, đất 4; Ocean Park 2 — sàn 85, đất 85; Grand Park — phòng ngủ 497, hướng 26; Ocean Park 1 —
phòng ngủ 30. Hai ô hướng nữa bị bỏ vì S10 và S08 nói khác nhau. Đây là số theo mã S16, chưa trừ mã chưa có căn trong danh bạ (18/11: 97,8% mã đã
có căn, riêng Ocean Park 3 là 76%).

Cột «còn trống» gồm cả nhà không có thuộc tính đó. Đọc bảng này ra ba điều:

1. Bù ngay được vào danh bạ từ S10, S08: khoảng **1.200 ô**. Ít, vì năm dự án đã nối thì S16 đã đầy trừ Smart City.
2. Bù nhiều nhất trong danh bạ là **S17 đã thu**: 22.219 ô ở Grand Park. S17 chưa có bảng nạp trong kho mã (DA58, chưa làm).
3. Phần lớn căn thiếu mà S10 có số nằm ở chín dự án **chưa có căn trong danh bạ**: 2.453 ô ở nhóm đạt và 8.385 ô chỉ có S10 trùng S08. Phải chờ nhà thấp
   tầng thành toà (LC1 → DA12) rồi mới có chỗ ghi.
   Smart City thiếu 19.574 căn và **không nguồn nào đang giữ có số**.

## 3. Chiều khác

| Chiều | Giá trị | Số đếm | Xử lý | Ai đọc phía sau |
|---|---|---:|---|---|
| Khoá mã căn | bỏ hết dấu phân cách (cách đo cũ) | 497 cặp mã khác nhau bị gộp, vd `XQ-102` và `XQ1-02` | bỏ cách này | mọi bước ghép nguồn |
| | giữ vị trí dấu (bỏ dấu tiếng Việt, Đ → D, hoa, cụm dấu thành một gạch) | 0 cặp gộp nhầm trên 14 dự án; mất 32 căn khớp so với cách cũ | dùng | như trên |
| Mã trùng trong S10 | cùng mã, cùng giá trị | gộp một | ghi | lệnh in số |
| | cùng mã, khác giá trị | đất 81 · xây 127 · hướng 108 · loại 174 căn | trường lệch không ghi | lệnh in số |
| Mã trùng giữa hai dự án | vd 1.094 mã chung giữa hai dự án S10 | — | chỉ ghép trong cùng nút dự án | — |
| Hai nguồn đều đạt, S16 trống | lệch quá 0,5 m², hay khác hướng, khác loại | 2 ô ở năm dự án đã nối | không ghi, đếm | lệnh in số |
| | lệch trong 0,5 m² hay trùng | — | ghi một dòng, lấy nguồn có tỉ lệ khớp cao hơn ở nhóm đó | view, màn |
| Cao hay thấp tầng | S16 có `height_type` | mọi dòng S16 có số | theo S16 | — |
| | S16 trống, S08 có `project_type` | 13.767 cao · 7.858 thấp · 196 dòng không mã | theo S08 | — |
| | S16 trống, chỉ có S10 | suy từ loại sản phẩm; 201 căn không rõ | không rõ thì không ghi | lệnh in số |
| Số 0 | 0 là chưa có | — | không ghi | — |
| S08 cao tầng thiếu `carpet_area` | nhóm Shop khối đế | 115 | không lấy `land_area` thay | **bỏ, vì** ô này ở nhóm Shop chứa thông thuỷ còn nơi khác chứa đất |
| Căn trong danh bạ không có mã S16 | chỉ có mã S09 hay S08 | — | **ngoài phạm vi, vì** không có S16 để so độ khớp | — |
| S17 ngoài Grand Park | 5.336 dòng ở năm dự án khác | — | **ngoài phạm vi, vì** S16 không có dự án đó | — |
| Giá, trạng thái quỹ căn | S10, S08 có | — | **ngoài phạm vi, vì** không phải thuộc tính của căn (ADR-0016 §7.1) | — |

## 4. S10 trùng S08 có đủ làm chứng cho nhau không

Đo trên căn có đủ cả ba nguồn (nhà thấp tầng): khi S10 và S08 trùng nhau thì S16 có cùng số ở bao nhiêu căn.

| Trường | S10 = S08 | S16 cũng bằng |
|---|---:|---:|
| Đất | 744 | 744 (100%) |
| Hướng | 636 | 580 (91%) |
| Sàn | 489 | 420 (86%) |

Hai nguồn này có thể cùng chép một bảng hàng, nên trùng nhau chưa phải bằng chứng, nhất là với sàn. Vòng này **không ghi** từ căn cứ đó, chỉ đếm riêng. Hôm nay
không mất ô nào, vì cả 1.200 ô ở năm dự án đã nối đều so được thẳng với S16. Có nhận đất theo căn cứ này không là câu hỏi của DA79.

## 5. Ngưỡng và dung sai đổi số ô thế nào

| Cách đặt | Ô bù hôm nay | Chín dự án chưa nối (nhóm đạt) |
|---|---:|---:|
| **90%, lệch tới 0,5 m²** (khuyên) | 1.200 | 2.453 |
| 95%, 0,5 m² | 727 | 2.084 |
| 80%, 0,5 m² | 1.445 | 4.202 |
| 90%, lệch tới 0,1 m² | 1.115 | 2.015 |
| 90%, lệch tới 1 m² | 1.200 | 4.115 |

## 6. Đếm lại trên DB máy thu (22/12/2026, 16:04–16:06 giờ VN, chỉ đọc)

Lệnh: `probes/dem-doc-lap.sql` (SQL viết riêng, không gọi thư viện của hàng), cùng ngưỡng 90%, 30 căn, 0,5 m². Các bảng ở trên tính từ tệp và giả định dự án S10
đã nối vào danh bạ. Trên DB thì chưa: cả 120 mã dự án S10 đều «chưa nối».

| Trường hợp | Ô bù được (căn đã có) | Ô chờ căn, nhóm đạt |
|---|---:|---:|
| Tệp đã thu (§2) | 1.200 | — |
| **DB, chỉ liên kết dự án đang có hiệu lực** | **723** | 7 |
| DB, giả sử nối thêm S10 ở Ocean Park 1, 2, 3 | 748 | 470 |

723 ô gồm, đều từ S08: Grand Park phòng ngủ 497, hướng 26; Ocean Park 1 phòng ngủ 30; Ocean Park 2 sàn 85, đất 85. Loại nhà, tim tường và WC là 0.

Vì sao hụt 477 ô: ở Ocean Park 3, 477 ô của tệp (hướng 299, loại nhà 174, đất 4) thì 470 ô rơi vào mã S16 chưa có căn trong danh bạ, 7 ô còn lại chờ nối S10.

| Dự án | Mã S16 | Đã có căn | Chưa có căn | Mơ hồ toà |
|---|---:|---:|---:|---:|
| Grand Park | 38.063 | 37.999 | 64 | 0 |
| Ocean Park 1 | 35.022 | 34.201 | 821 | 0 |
| Smart City | 22.120 | 22.119 | 0 | 1 |
| Ocean Park 2 | 12.600 | 12.413 | 178 | 9 |
| Ocean Park 3 | 6.053 | 4.599 | 1.426 | 28 |
| Chín dự án chưa nối | 33.408 | 0 | 32.567 | 841 |

- Liên kết dự án S08 nằm ở hai bảng bù nhau: `s08_project_links` (Ocean Park 1, Grand Park) và `project_links` (Ocean Park 2, 3 và dự án khác). Lệnh phải đọc cả hai.
- Ô đang trống ở căn đã có tại Grand Park: WC 37.563, hướng 9.683, phòng ngủ 2.023. Đây là chỗ S17 đã thu bù được (hàng DA78).
- Phát biểu thuộc tính căn đang sống chỉ có của S16: 441.193 dòng, 84.822 căn.
