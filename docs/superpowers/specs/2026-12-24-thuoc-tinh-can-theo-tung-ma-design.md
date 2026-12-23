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

Cả hai lệnh có trần cho số dòng thêm và số dòng rút của một lượt `--ghi`. Vượt trần thì huỷ trọn giao dịch, không ghi dòng nào, thoát 3 và in số cần cho từng lý do. Muốn ghi thật thì người
chạy khai trần mới bằng cờ `--tran-them <n>`, `--tran-rut <n>`; số ấy lấy từ lượt chạy thử và ghi vào `ap.md`. Trần mặc định: ‹TRAN›.

Vì sao trần cả hai chiều: một nhóm so nằm sát ngưỡng 90% có thể đạt ở tuần này rồi tụt ở tuần sau. Hướng ở Ocean Park 2 đang là 83 trên 93 (89,2%); qua ngưỡng thì thêm khoảng 292 ô một lúc, tụt lại
thì rút từng ấy.

Với lệnh S16 thì thêm và rút đếm bằng số dòng thật của câu ghi trong giao dịch, sau bước giữ ô loại nhà của DA81, nên trần không đoán.

## 5. Lệnh S16 sau DA81

- Mỗi căn mang giờ của lần thu chứa nó. Bước rút «lần thu sau thắng» so theo giờ của từng căn, không theo một mốc chung. Căn không có lần thu mới hơn thì không bị rút, không bị chèn lại.
- `--snapshot <id>` giữ nguyên nghĩa: chỉ đọc đúng lần thu ấy.
- Bước giữ ô loại nhà của DA81 nay gặp cả 84.822 căn đã ghi từ tháng 11, trong đó 3.845 shophouse đang mang «mặt bằng». Đầu ra phải tách hai nhóm: «giữ trống» (chưa có loại nhà) và «giữ giá trị
  cũ» (đã có từ lần thu trước). Chỉ nhóm đầu là việc còn phải làm. Gộp một số thì 519 nhảy lên hơn 4.000 mà không căn nào đổi.
- Số đo 23/12 trên bản chép: đọc theo từng mã, 0 ô lệch với số đang sống; mọi ô thiếu đều thuộc 3.046 căn của DA81. Sau DA81, chạy lại lệnh hôm nay thêm 0, rút 0. Phần S16 của hàng này là để
  lần thu sau không bỏ sót.

## 6. Ô «Chưa vào danh bạ»

Câu đọc của trang lấy lần thu mới nhất của từng mã trong các dự án của trang, rồi loại mã đã có căn, mã ở hai toà, mã mơ hồ như cũ. Nhãn và chỗ đặt không đổi. Trang đọc thêm khoảng 100 nghìn dòng
bảng nạp nên có đo giây trước và sau; ‹GIAY›.

## 7. Khi nào được chạy lại `--ghi`

Lệnh tự chặn, không dựa vào lời dặn:

1. Bản chiếu chưa có lớp lọc của migration 181 thì từ chối (đã có từ DA77).
2. Vượt trần thêm hay trần rút thì từ chối (mục 4).
3. Ô loại nhà lấy từ nhãn Shophouse, TMDV của S10 ở nhà thấp tầng: không ghi, đếm là «giữ, chờ DA12». Theo mục 81, shophouse có đất riêng là nhà phố và mã đổi sau DA12. Hôm nay 0 ô, vì chưa dự án S10
   nào được nối; DA79 nối xong thì các ô khác của S10 vẫn ghi được.

Người chạy còn hai việc, ghi trong `ap.md`: chạy đối chiếu không cờ trước, và báo giám sát khi có dòng rút với lý do ngoài bảng ở mục 3. Lượt ghi đầu sau khi hàng này gộp thêm khoảng ‹THEM-LAI› ô ở máy thu, 0 ô lên
cloud.

## 8. Ranh giới với DA81 và DA77

| | Ghi gì | Lên cloud | Thứ tự |
|---|---|---|---|
| DA81 | thuộc tính S16 của 3.046 căn; để trống 2.258 ô loại nhà | có, 2.766 căn | trước |
| DA80 | không ghi số S16 nào mới; ‹THEM-LAI› ô bù từ S08 | không | sau, trên mã đã có DA81 |
| Ghi nốt loại nhà | 2.258 ô | có | sau DA12, chạy lệnh của DA80 |

Hai hàng sửa chung `thuoc-tinh-can-s16.mjs` và lớp đọc của trang, nên DA80 chỉ viết mã khi DA81 đã vào `main`. DA81 bị trả hay cắt thì DA80 vẫn làm được phần trang và phần S08; phần S16 khi ấy phải
soạn lại, vì chạy lệnh theo từng mã mà chưa có bước giữ ô thì bốn khu thấp tầng rời cloud.
