# ZC25 nạp lại raw S03 chịu ngắt, gánh PL40: thiết kế

Bộ nạp ghi bài S03 bằng một câu «thêm, trùng thì cập nhật». Cột danh sách ảnh lấy trọn bản nạp sau (`import-airbnb.mjs:433`), nên bản gốc ghi «tải lỗi» nạp sau bản bù thì xoá ảnh đã bù. ZC20 né
bằng cách xếp bản bù xuống cuối khi con trỏ về 0. Con trỏ chỉ nhớ một mốc giờ, nên lượt bị ngắt thì hoặc quay lại thứ tự tên, hoặc bỏ hẳn các bản bù có tên cũ hơn con trỏ.

## Cách làm

1. **Luật gộp ảnh theo từng link**, đặt trong chính câu ghi `ON CONFLICT`: tải được > link chết (404) > lỗi khác; ngang nhau thì bản có mã băm, rồi tới mã bản thu lớn hơn. Mọi vế đọc từ dữ liệu của phần tử, không từ
   thứ tự nạp. Kết quả xếp theo thứ tự link trong bài. Biểu thức SQL xuất từ `pipeline/lib/gop-anh-bai.mjs`. Nằm trong một câu ghi nên hai tiến trình nạp cùng bài không làm mất phần của nhau.
2. **`snapshot_id` của bài lấy theo giờ thu sớm nhất**, cùng luật với cột `captured_at` ngay cạnh. Bỏ xếp cuối mà không đổi cột này thì 695 bài sẽ mang mã bản bù thay cho bản gốc.
3. **Bỏ nhánh xếp bản bù xuống cuối** ở `zalo-import-daily.sh` và hàm `sapXepReplay`; ca «replay state 0» của `zalo-import-replay.test.mjs` viết lại theo thứ tự tên. Con trỏ đã ghi sau mỗi bản, nên ngắt đâu tiếp đó.
4. `finalize-hanoi.sh` không đổi: nó nhớ bản đã nạp trong DB và nay thứ tự không còn quan trọng. Thêm phép kiểm.
5. **Tải bù**: bước nạp hỏng thì dừng ngay, thoát 4, in tên bản thu và lệnh nạp lại. Bản thu mang giờ lúc bắt đầu tải nên khi ghi xong, con trỏ có thể đã đi qua nó.

6. **Con trỏ**: đọc qua một hàm nhỏ, giống nhau ở hai tệp bọc. Vắng thì mốc 0; có mặt thì phải là mốc 0 hoặc khớp khuôn mốc thời gian, không thì thoát 3, nêu tên tệp, cách tìm mốc đúng trong DB, và cấm xoá tệp hay đặt về mốc 0. Ghi ra tệp tạm cùng thư mục rồi đổi tên.
   Áp cho con trỏ tin (hai tệp bọc) và con trỏ hồ sơ; con trỏ hồ sơ hỏng chỉ bỏ vòng hồ sơ, chuỗi tin vẫn chạy.

## Đã cân nhắc

- Ghi hàng đợi nạp lại ra tệp, giữ thứ tự bù cuối: thêm một trạng thái phải giữ khớp với con trỏ, và `finalize-hanoi.sh` vẫn phải sửa riêng.
- Con trỏ thứ hai cho bản bù: chỉ chữa lần ngắt, không chữa `finalize-hanoi.sh`.
- Đọc danh sách cũ ra rồi gộp bằng JS: cần khoá dòng, và bài mới do hai tiến trình cùng thêm vẫn đè nhau.

## Phép đo

Bộ thử DB dựng bản thu bằng hàm ghi thật của lệnh tải bù và bộ nạp thật; tệp bọc và `finalize-hanoi.sh` chạy thật, chỉ các bước sau nạp là giả. Số đúng đếm riêng từ tệp raw, không qua luật gộp.
