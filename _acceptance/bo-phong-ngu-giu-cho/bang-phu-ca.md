# Bảng phủ ca — DA84

Mục 1, 2 đếm thẳng trên bản thu thô S16 bằng `discovery/tho-s16.mjs` (số in ra ở `discovery/tho-s16-2612.txt`), không chạm DB. Mục 3: hai số nhà thấp tầng đếm trên DB máy thu sáng 26/12, sau lượt áp
DA81. Gian hàng và nguồn khác đếm bằng `discovery/do.sql`, chỉ đọc, trong lượt khoá áp DA80 lúc 13:51 (số in ra ở `discovery/do-2612.txt`); số chính xác sẽ rút có ở lượt chạy thử trước khi áp.

## 1. Nhóm nhà × số phòng ngủ nguồn khai (lần thu 18/11, 95.798 căn)

| Nhóm | Căn | Trống | 1 | 2 | 3 trở lên | Căn nhỏ nhất ghi 1 | Xử lý |
|---|---:|---:|---:|---:|---:|---:|---|
| Nhà thấp tầng | 24.992 | 6.507 | 18.485 | 0 | 0 | 169 m² sàn | để trống |
| Cao tầng, kiểu nhà nêu số phòng | 69.082 | 6.801 | 22.937 | 32.344 | 7.000 | 24 m² | ghi như cũ |
| Cao tầng, kiểu nhà không nêu số phòng (gian hàng tầng 1, 2) | 1.724 | 195 | 1.529 | 0 | 0 | 22 m² | để trống, theo Hỏi-1 |

Lần thu 24/11 (511 căn) và 27/11 (5.369 căn) cùng dạng: nhà thấp tầng và gian hàng chỉ có trống hoặc 1.

Nhóm cao tầng không nêu số phòng: mọi căn ở tầng 1 (1.698) hoặc tầng 2 (26). Mã kiểu nhà của các căn ghi 1: gian hàng 755, trống 352, shophouse 221, không khai 198, gian hàng biệt thự 3. Loại hình nguồn khai: không
khai 1.423, shophouse 216, penthouse 85 (85 căn này nguồn đã để trống phòng ngủ). Không căn nào khai là căn hộ. Nguồn khai cao hay thấp tầng ở cả 95.798 căn, nên nhóm «không rõ» là 0.

Nhà thấp tầng theo dự án gần như một giá trị cho cả dự án: Ocean Park 2, Ocean Park 1, Grand Park toàn 1; Global Gate 2.680 căn ghi 1 và 1 căn trống; Royal Island, Hải Vân Bay toàn trống; Ocean Park 3 có
3.057 căn ghi 1 và 560 căn trống. Mọi loại nhà đều vậy: liền kề 10.646 căn, shophouse 3.844, song lập 2.011, đơn lập 836, tứ lập 272.

## 2. Các trường cùng nhóm, có số giữ chỗ không

| Trường | Nhà thấp tầng | Gian hàng tầng trệt | Kết luận |
|---|---|---|---|
| Phòng tắm | trống ở cả 24.992 căn | trống ở cả 1.724 căn | chưa từng ghi, không phải sửa |
| Hướng | đủ tám hướng và ô hai hướng; 7.613 căn trống; 57 khu có từ 20 căn khai hướng, không khu nào chỉ một hướng | hướng ban công | số thật |
| Số tầng của căn nhà | trống ở mọi căn | trống | không đọc |
| Diện tích sàn, đất | thay đổi theo căn | thay đổi theo căn | số thật |

## 3. Dòng đang sống trong danh bạ máy thu

| Nhóm | Dòng phòng ngủ S16 đang sống | Xử lý |
|---|---:|---|
| Nhà thấp tầng, ghi trước 26/12 | 15.144 | rút |
| Nhà thấp tầng, ghi trong lượt DA81 sáng 26/12 | 2.776 | rút |
| Gian hàng tầng trệt | 1.534 (Ocean Park 736, Grand Park 728, Smart City 70) | rút, theo Hỏi-1 |
| **Tổng sẽ rút** | **19.454** | |
| Phòng ngủ của nguồn khác ở hai nhóm | 0 | giữ số người ghi; số bù S08 nếu có thì rút |

## 4. Ai đọc đầu ra này phía sau

| Bên đọc | Đọc gì | Đổi gì |
|---|---|---|
| API căn, rồi khách API | `registry_units.bedrooms` | `bedroomsTotal` từ 1 thành `null` |
| Trang dự án của Danh bạ, máy thu | `v_unit_thuoc_tinh` | «1 · —» thành «— · —» |
| Soát diện tích danh mục | nhóm căn theo toà × phòng ngủ | nhà thấp tầng ra khỏi nhóm 1 phòng ngủ |
| Lệnh bù S08, S10 | luật S16 và phát biểu đang sống | giữ trống ô; nhóm so không còn lẫn gian hàng |
| Cổng Invest, trang Lợi suất, khớp tin vào căn | không đọc phòng ngủ của căn | không đổi |

## 5. Ca ngược

Nhà thấp tầng thật sự một phòng ngủ: S16 không có dấu nào tách nó khỏi số giữ chỗ. Căn nhỏ nhất ghi 1 rộng 169 m² sàn, trung vị 274 m². Mất tối đa một ô đúng mỗi căn như vậy; người ghi tay vẫn đưa số vào được.
