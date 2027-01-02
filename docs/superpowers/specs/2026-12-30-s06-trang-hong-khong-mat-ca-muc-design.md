# ZC43 S06 trang hỏng không mất cả mục — thiết kế

Ngày 30/12/2026. Hồ sơ: `_acceptance/s06-trang-hong-khong-mat-ca-muc/`.

## 1. Chuyện gì xảy ra

Bộ quét danh sách S06 đọc mỗi mục (vùng × loại nhà × bán hay thuê) theo trang 50 tin. Từ lượt 05:35 ngày 29/12, hai mục thuê của Hà Nội gãy
giữa chừng: 7.468 và 3.955 tin (lượt 14:13 ngày 28/12) còn 150 và 50, rồi 250 và 100, rồi 600 và 300. Lượt vẫn thoát 0 nên không ai được báo.

Nguyên nhân, đo bằng 5 lời gọi lúc 08:28 ngày 30/12 (hai lời gọi sau đó xác nhận nguồn nhận cỡ trang 5 và 1):

- Một tin căn hộ thuê đăng khoảng 22:00 ngày 28/12 mang mã đơn vị diện tích mà nguồn không có nhãn. Trang nào chứa tin ấy thì nguồn trả 404 cho cả
  trang, thân ghi «entity not found - param value label not found, key: u.1010.size_unit.1».
- Bộ quét thử lại 3 lần rồi bỏ hết phần còn lại của mục. Mục nhà đất thuê gồm cả căn hộ thuê nên hai mục cùng hỏng.
- Trang kế tiếp đọc bình thường. Bỏ phần nhãn khỏi lời gọi vẫn 404. Chia đôi trang hỏng thì nửa không chứa tin ấy đọc được.
- Tin ấy trôi dần xuống khi có tin mới, nên trang hỏng lùi từ 4 và 2 tới 13 và 7.

## 2. Đổi gì

1. **Trang hỏng thì chia nhỏ** (`pipeline/lib/quet-muc-s06.mjs`): 50 → 25 → 5 → 1. Bỏ đúng tin hỏng, thu phần còn lại, đi tiếp trang sau. Một tin hỏng
   tốn 12 lời gọi thêm; tin căn hộ nằm ở hai mục nên 24. Cả lượt được thêm tối đa 120, đủ cho năm tin căn hộ,
   trên khoảng 1.570 lời gọi thường. Chỉ chia khi 404 mang đúng lời «entity not found».
2. **Mục dở phải được nói ra.** Mục dừng vì lỗi khác, vì 3 trang liền không đọc được tin nào, hay vì hết 120 lời gọi thêm là «dở»: ghi vào
   `counts.failed` của đúng vùng ấy và vào ghi chú, in ở cuối lượt, bộ quét thoát mã 4. Ghi chú vẫn cộng dồn qua các vùng và dòng nhật ký «… ads» giữ
   nguyên chữ, vì phần chạy bóng S06 (BT7) đọc cả hai để nhận ra lượt hằng ngày; tin hỏng in ở dòng riêng.
3. **Lịch hằng ngày** (`scripts/chotot-daily.sh`): mã 4 thì vẫn nạp phần đã thu và chạy đủ chuỗi, rồi cả lượt kết thúc bằng mã 4. Cảnh báo máy thu đọc mã
   thoát của launchd nên sẽ kêu.

Giữ nguyên: nhịp nghỉ 0,6–1,8 giây giữa hai lời gọi (lời gọi thêm cũng nghỉ), địa chỉ, tham số, trần 210 trang, 403 và 429 dừng cả lượt với mã 3.

## 3. Lối khác đã bỏ

- Bỏ cả trang hỏng rồi đi tiếp: đơn giản hơn, nhưng 49 tin quanh tin hỏng bị bỏ lặp lại ở mọi lượt, vì chúng đứng cạnh nhau và trôi cùng nhau.
- Bỏ tham số xin nhãn: đã thử, vẫn 404.
- Chia nhỏ mọi 404: nguồn đổi đường thì phí 120 lời gọi mà không được gì.
- Thoát khác 0 khi chỉ bỏ một tin hỏng: tin ấy có thể nằm đó nhiều tuần, cảnh báo sẽ kêu mỗi lượt vì một việc không ai sửa được.

## 4. Việc tách ra

- **Luật ngừng rao sau 21 ngày** (migration 085) lấy mốc bằng lần quét mới nhất theo vùng và loại tin, không biết mục nào dở. Mục dở kéo dài quá 21 ngày
  thì tin bị ghi nhầm «Ngừng rao». Với sự cố này, mốc sớm nhất là khoảng 18/01/2027; bản sửa ở đây làm mục hết dở nên không tới mức ấy. Cần
  migration, là hàng riêng.
- Bộ thu đuôi S06 dùng cùng kiểu gọi, nay chỉ chạy vùng hcmc: gặp tin như vậy thì hỏng trang đầu tới khi tin trôi qua. Hàng riêng.
