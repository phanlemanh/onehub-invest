# DA80 thuộc tính căn lấy lần thu mới nhất của từng mã — thiết kế

Hồ sơ: `_acceptance/thuoc-tinh-can-theo-tung-ma/`. Số đo: `bang-phu-ca.md` cùng thư mục. Dựng tiếp trên DA40, DA77 và DA81.

## 1. Vấn đề

Ba chỗ đọc «lần thu mới nhất» theo cả nguồn hay cả dự án, trong khi mỗi lần thu chỉ có một phần số mã:

1. **Ô «Chưa vào danh bạ»** trên trang dự án chỉ đếm mã của lần thu S16 27/11 (5.369 trên 101.167 mã). Ocean Park 3 hiện 470, đúng ra 1.262.
2. **Lệnh ghi S16** cũng chỉ thấy 5.369 mã ấy. Căn nào chưa ghi ở lần thu trước thì chạy lại không bao giờ gặp nữa.
3. **Lệnh bù của DA77** đọc S08 ở lần thu mới nhất của từng dự án. S08 là bảng hàng: căn bán xong thì rời bảng. Lượt ghi sau sẽ rút số của căn ấy dù số vẫn đúng.

## 2. Cách đọc mới

**Mỗi mã căn lấy lần thu mới nhất có mã đó**, riêng từng nguồn. Chọn lần thu trước, rồi mới gộp dòng trùng mã trong cùng lần thu. Gộp chéo hai lần thu thì số nguồn vừa sửa sẽ bị coi là
«mã trùng khác giá trị» và bỏ trống.

- S16: khoá (dự án, mã). Mã ở hai toà vẫn loại như DA40, xét trong lần thu mới nhất của mã ấy.
- S08: khoá (dự án, mã).
- S10: khoá (dự án, mã). Giám sát chốt 23/12 là đọc theo cặp dự án và loại khối, vì hai loại khối được thu riêng. Đọc theo mã gồm luôn việc ấy và chỉ cần một luật cho cả ba nguồn.
- Lần thu không có giờ thu đứng sau mọi lần có giờ. Mã chỉ có ở lần thu như vậy thì lệnh S16 không ghi, có đếm.

## 3. Hai lần thu lệch nhau

| Điều thấy ở nguồn | Hiểu là | Lệnh làm gì | Lý do in ra |
|---|---|---|---|
| Mã không còn ở lần thu mới của dự án | căn rời bảng hàng | giữ số đã bù, đếm riêng kèm ngày thấy lần cuối | `giữ vì căn đã rời bảng hàng` |
| Mã còn, số khác lần trước | nguồn sửa số | rút số cũ, ghi số mới | `rút vì gia-tri-nguon-doi` |
| Mã còn, ô thành trống | ‹B-C› | ‹B-C› | ‹B-C› |
| S16 đã có số | số gốc thắng | rút số bù | `rút vì s16-da-co-so` |
| Nhóm so tụt dưới 90% hay dưới 30 căn | nguồn hết đáng tin ở nhóm ấy | rút cả nhóm | `rút vì nhom-khong-dat` |

## 4. Trần mỗi lượt

