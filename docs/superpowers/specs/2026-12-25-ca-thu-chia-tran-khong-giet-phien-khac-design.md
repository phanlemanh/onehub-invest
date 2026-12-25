# HT101 ca thử chia trần không giết phiên khác — thiết kế

## Vấn đề

`scripts/zalo-import-chia-tran-zcode.test.mjs` kiểm đồng hồ của lượt nạp S03 lúc 00:00. Ba ca (5), (6) và chiều đỏ của chúng khởi một
tiến trình giả phớt lệnh dừng, rồi đếm xem nó còn sống không. Tệp đếm và dọn tiến trình ấy theo tên tệp `doc-gop-phong-term.mjs` trên cả
máy (`ps`, `pkill -9 -f`). Hai lượt chấm chạy cùng lúc trên một máy thì giết và đếm nhầm tiến trình của nhau.

Gặp thật ngày 25/12 trên M5: cùng một commit, lượt chạy một mình đỏ 0/1228 ca, lượt chạy cùng giờ với phiên khác đỏ 2/1228. Tái hiện trên
Mac mini: một mình đạt 2/2, hai bản lệch nhau 12 giây thì một bản đỏ cả hai ca.

## Cách sửa

- Đếm và dọn theo đường đầy đủ của tệp giả trong thư mục tạm của ca. Hai lượt không bao giờ trùng đường.
- Dọn bằng số tiến trình đọc từ `ps`, bỏ `pkill`.
- Đổi tên tệp giả thành `node-gia-phot-term.mjs`. Nhánh nào chưa có bản sửa vẫn giết theo tên cũ trên cả máy; tên mới không khớp mẫu ấy.

- Tiến trình giả tự thoát sau 5 phút, trước đây sống mãi. Bản cũ dọn theo tên nên dọn luôn đồ sót của lượt bị ngắt; bản mới không làm việc
  ấy nữa, nên tự nó phải có hạn. Ca dài nhất giữ nó chừng 50 giây.

Mọi câu kiểm giữ nguyên. `scripts/zalo-import-daily.sh` và mã thu không đổi.

Lối khác đã bỏ: chỉ xếp lịch cho hai dãy không chạy trùng giờ thì vẫn dựa vào người nhớ.

## Đã đọc các chỗ khác

Đọc tay mọi chỗ gọi `pkill`, `killall`, `pgrep` hay `ps -ax` trong tệp test của kho tại commit gốc 275b1da20:

| Tệp | Tìm theo | Kết luận |
|---|---|---|
| `scripts/zalo-import-tran.test.mjs` | đường đầy đủ trong thư mục tạm của ca | không cùng lỗi |
| `scripts/zalo-import-tran-zcode.test.mjs` | đường đầy đủ trong thư mục tạm của ca, chỉ đếm | không cùng lỗi |
| `scripts/pipeline-that-chia.test.mjs` | mẫu mang thư mục tạm của kho giả | không cùng lỗi |
| `pipeline/scripts/thu-so-s06-e2e.itest.mjs` | thư mục hồ sơ Chrome tạm của kịch bản | không cùng lỗi |
| `app/tests/quyen-bon-vai.test.tsx` | thư mục tạm của lượt | không cùng lỗi |
| `scripts/db-thu-trong.test.mjs` | container theo tiền tố mang mã tiến trình | không cùng lỗi |
| `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs` | đường tạm của ca, nhưng xem dưới | khác loại |
| `collector/` | không tệp test nào gọi | không có |

`thu-duoi-nhuong-luot.test.mjs` cố ý dựng một tiến trình tên `scripts/chotot-daily.sh`. Chạy trên máy thu thì lịch thu đuôi S06 thật có thể
nhường lượt một lần trong vài giây ca ấy chạy, rồi 5 phút sau chạy lại. Ca không giết gì; để ngoài hàng này.

## Phép đo

`_acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs`. Bản cũ trong phép đo mang tên tệp giả riêng, nên không giết tiến trình
của lượt chấm thật nào đang chạy trên cùng máy.
