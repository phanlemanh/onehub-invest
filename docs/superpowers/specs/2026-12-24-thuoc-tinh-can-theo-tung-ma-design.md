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
- S08: khoá (dự án S16, mã đã chuẩn hoá bằng `khoaMa`). Chọn lần thu mới nhất sau khi quy về khoá này, không theo mã thô: nguồn viết `ZA2.101` ở lần này, `ZA2-101` ở lần sau thì vẫn là một mã. Chọn trước khi quy thì
  hai lần thu bị gộp chéo.
- S10: cùng khoá với S08. Giám sát chốt 23/12 là đọc theo cặp dự án và loại khối, vì hai loại khối được thu riêng. Đọc theo mã gồm luôn việc ấy và chỉ cần một luật cho cả ba nguồn.
- Lần thu không có giờ thu đứng sau mọi lần có giờ. Mã chỉ có ở lần thu như vậy thì lệnh S16 không ghi, có đếm.

## 3. Hai lần thu lệch nhau

| Điều thấy ở nguồn | Hiểu là | Lệnh làm gì | Lý do in ra |
|---|---|---|---|
| Mã không còn ở lần thu mới nhất của dự án (S10: của dự án và loại khối) | căn rời bảng hàng | giữ số đã bù, đếm riêng kèm ngày thấy lần cuối | `giữ vì căn đã rời bảng hàng` |
| Mã còn, số khác lần trước | nguồn sửa số | rút số cũ, ghi số mới | `rút vì gia-tri-nguon-doi` |
| Mã còn, ô thành trống | nguồn bỏ số | rút số cũ, để trống (chưa gặp lần nào trong 25.673 lần so mỗi cột) | `rút vì nguon-bo-trong` |
| S16 đã có số | số gốc thắng | rút số bù | `rút vì s16-da-co-so` |
| Nhóm so tụt dưới 90% hay dưới 30 căn | nguồn hết đáng tin ở nhóm ấy | rút cả nhóm | `rút vì nhom-khong-dat` |

Bảng áp cho cả S16, trừ dòng «S16 đã có số» và dòng nhóm so. Căn S16 thành mã ở hai toà thì rút với `chuyen-mo-ho-toa` như cũ. Dòng rút không thuộc bảng mang `khong-con-can-cu`, in kèm nguyên nhân: mã trùng khác số
trong cùng lần thu, chữ lạ, mã mơ hồ, mất liên kết dự án.

## 4. Mức mỗi lượt

Cả hai lệnh đếm theo ô: **ô mới** (trống thành có số), **ô đổi** (số khác), **ô mất** (có số thành trống). Có hơn 100 ô mới, hoặc ô đổi cộng ô mất hơn 100, thì huỷ trọn giao dịch, không ghi
dòng nào, thoát 3 và in số theo từng lý do. Mức này chung cho hai lệnh.

**Lượt lớn có chủ ý: khai số dự kiến** (giám sát phán 24/12). Người chạy khai `--du-kien-moi`, `--du-kien-doi`, `--du-kien-mat`; loại nào khai thì chỉ ghi khi số thật lệch không quá 1% hay 5 ô, lấy số lớn hơn, cả
thiếu lẫn thừa. Loại không khai vẫn theo mức 100, nên ô mất không trốn được sau một số ô mới đã khai. Đây không phải nới trần: khai 12.000 mà ra 9.000 cũng dừng.

Hai chỗ hở, chặn bằng cách làm chứ không bằng mã: (1) chép số từ lượt chạy thử ngay trước đó thì phép so luôn khớp, nên số phải lấy từ `ap.md` của hồ sơ đã ký; (2) tổng khớp mà thành phần khác thì lọt, nên lượt chạy thử in
bảng theo dự án và trường để người chạy so với bảng trong `ap.md`.

Không đếm theo dòng: lệnh S16 rút rồi chèn lại mọi dòng của căn được thu lại, kể cả khi số không đổi. Đếm dòng thì lần thu nào cũng vượt trần, người chạy quen tay nới trần, và vài nghìn ô thành trống lẫn vào đó không ai
thấy. Ô được xác nhận lại cùng số in riêng, không tính vào mức.

Con số lấy từ phát lại chín tuần S08 (24/10–19/12) theo luật mới: từ 07/11 thêm nhiều nhất 32 ô mỗi tuần, đổi nhiều nhất 3; riêng 01/11, lần thu thứ hai, thêm 354 vì một nhóm vừa đạt ngưỡng; lượt đầu sau hàng này cần thêm 67; tuần 21/11 hướng ở Ocean Park 2 tụt
xuống dưới ngưỡng và rút 243 ô một lúc. 100 cho tuần thường đi qua, chặn lượt đổi phán. Lượt đầu có thể gồm thêm lần thu S08 tuần kế; vượt 100 thì đọc lượt chạy thử, báo giám sát rồi khai số dự kiến.

Vì sao chặn cả hai chiều: một nhóm so nằm sát ngưỡng 90% có thể đạt ở tuần này rồi tụt ở tuần sau, và đã xảy ra thật (tuần 21/11 ở trên). Hôm nay nhóm ấy là 83 trên 93 (89,2%); qua ngưỡng thì thêm 292 ô một lúc, tụt lại
thì rút từng ấy.

Số ô đếm bằng cách so `v_unit_thuoc_tinh` của các căn bị chạm trước và sau câu ghi trong cùng giao dịch, sau bước giữ ô loại nhà của DA81, nên số không đoán.

## 5. Lệnh S16 sau DA81

- Mỗi căn mang giờ của lần thu chứa nó. Bước rút «lần thu sau thắng» so theo giờ của từng căn, không theo một mốc chung. Căn không có lần thu mới hơn thì không bị rút, không bị chèn lại.
- `--snapshot <id>` giữ nguyên nghĩa: chỉ đọc đúng lần thu ấy. Lần thu không giờ kèm `--ghi` thì từ chối: hôm nay lệnh gán giờ hiện tại cho nó, và số ấy sẽ thắng mọi lần thu sau.
- Căn mang hai mã S16 thì theo mã có giờ thu mới hơn; không thì hai mã rút của nhau ở mỗi lượt.
- Bước giữ ô loại nhà của DA81 nay gặp cả 84.822 căn đã ghi từ tháng 11, trong đó 3.845 shophouse đang mang «mặt bằng». Đầu ra phải tách hai nhóm: «giữ trống» (chưa có loại nhà) và «giữ giá trị
  cũ» (đã có từ lần thu trước). Chỉ nhóm đầu là việc còn phải làm. Gộp một số thì 519 nhảy lên hơn 4.000 mà không căn nào đổi.
- Số đo 23/12 trên bản chép: đọc theo từng mã, 0 ô lệch với số đang sống; mọi ô thiếu đều thuộc 3.046 căn của DA81. Sau DA81, chạy lại lệnh hôm nay thêm 0, rút 0. Phần S16 của hàng này là để
  lần thu sau không bỏ sót.

## 6. Ô «Chưa vào danh bạ»

Câu đọc của trang lấy lần thu mới nhất của từng mã trong các dự án của trang, rồi loại mã đã có căn, mã ở hai toà, mã mơ hồ như cũ. Nhãn và chỗ đặt không đổi. Nhãn «Chưa chốt loại hình» mà DA81 thêm cũng đổi sang cách đọc này: đọc theo lần thu mới nhất của cả nguồn thì căn đang chờ sẽ hiện «—», tức nguồn không khai, ngay
khi có lần thu thiếu nó. Trang đọc thêm khoảng 100 nghìn dòng
bảng nạp nên có đo giây trước và sau; đo 24/12 ở năm dự án: 1,9–2,2 giây trước, 1,9–2,5 giây sau, chậm hơn nhiều nhất 0,5 giây.

## 7. Khi nào được chạy lại `--ghi`

Lệnh tự chặn, không dựa vào lời dặn:

1. Bản chiếu chưa có lớp lọc của migration 181 thì từ chối (đã có từ DA77).
2. Vượt mức 100, hay lệch số đã khai, thì từ chối (mục 4).
3. Ô loại nhà lấy từ nhãn Shophouse, TMDV của S10 ở nhà thấp tầng: không ghi, đếm là «giữ, chờ DA12». Theo mục 81, shophouse có đất riêng là nhà phố và mã đổi sau DA12. Hôm nay 0 ô, vì chưa dự án S10
   nào được nối; DA79 nối xong thì các ô khác của S10 vẫn ghi được. Ô bị giữ vẫn tính vào nhóm so. Luật này thay lời cấm `--ghi` cho S10 trong `ap.md` của DA77; `quy-uoc-thuoc-tinh-can.md` ghi lại.

Lùi theo `run_id` của lượt chạy, không dùng `--rut S08`: lệnh ấy rút cả 730 dòng DA77 đã ghi. Câu lùi không dựng lại dòng mà lượt chạy đã rút, nên lượt áp đầu có dòng rút thì không ghi, báo giám sát.

Người chạy còn hai việc, ghi trong `ap.md`: chạy đối chiếu không cờ trước, và báo giám sát khi có dòng rút với lý do ngoài bảng ở mục 3. Lượt ghi đầu sau khi hàng này gộp thêm 67 ô ở máy thu, 0 ô lên
cloud.

## 8. Ranh giới với DA81 và DA77

| | Ghi gì | Lên cloud | Thứ tự |
|---|---|---|---|
| DA81 | thuộc tính S16 của 3.046 căn; để trống 2.258 ô loại nhà | có, 2.766 căn | trước |
| DA80 | không ghi số S16 nào mới; 67 ô bù từ S08 | không | sau, trên mã đã có DA81 |
| Ghi nốt loại nhà | 2.258 ô | có | sau DA12, chạy lệnh của DA80 |

Hai hàng sửa chung `thuoc-tinh-can-s16.mjs` và lớp đọc của trang, nên DA80 chỉ viết mã khi DA81 đã vào `main`, vì cùng sửa hai tệp ấy. DA80 gộp không phải chờ DA81 áp: lượt áp hơn 12 nghìn dòng của DA81 khi ấy khai số dự kiến theo `ap.md` của DA81. Lời in «ghi nốt sau DA12 và DA80» của DA81 đổi thành «sau DA12» ở hàng này. DA81 bị trả hay cắt thì DA80 vẫn làm được phần trang và phần S08; phần S16 khi ấy phải
soạn lại, vì chạy lệnh theo từng mã mà chưa có bước giữ ô thì bốn khu thấp tầng rời cloud.
