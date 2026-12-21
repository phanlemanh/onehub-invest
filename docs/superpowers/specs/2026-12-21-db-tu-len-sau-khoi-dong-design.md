# HT73 DB máy thu tự lên sau khởi động

Nguyên nhân và chứng cứ: `docs/research/db-khong-tu-len-1712.md`.

## 1. Lựa chọn

| Cách | Gỡ được | Đụng gì | Kết luận |
|---|---|---|---|
| Tác vụ launchd nhỏ, chạy một lần lúc đăng nhập: dọn tệp số cũ rồi gọi lại colima | cả ba tệp số, và lỗi khởi động thoáng qua | một plist mới, một script ngắn; cài không dừng DB | **chọn** |
| Nâng Lima lên 2.3.1 | hai trên ba tệp | một gói; DB ngừng một lần | để sau, không thay được cách trên |
| Đổi `KeepAlive` thành luôn chạy lại | không: tiến trình lạ còn sống thì lỗi mãi | plist Homebrew, bị ghi đè | loại |
| `colima stop --force` trước mỗi lần khởi động | hai trên ba tệp, và giết nhầm chương trình lạ | plist | loại |

## 2. Tác vụ làm gì

`scripts/colima-tu-len/chay.sh`, nhãn `com.oneinvest.colima-tu-len`, chỉ có `RunAtLoad`, không lịch lặp.

1. Colima đang chạy tốt thì ghi một dòng rồi thoát. Đây cũng là điều xảy ra lúc cài.
2. Dọn: với từng tệp trong ba tệp số, nếu **ngày ghi của tệp cũ hơn giờ khởi động máy** (`kern.boottime`) thì chuyển vào thư mục lưu. Tệp ghi sau giờ khởi động thì
   không đụng. Không gửi tín hiệu tới tiến trình nào.
3. Tác vụ colima của Homebrew đang có tiến trình thì chờ; không có thì gọi lại bằng `launchctl kickstart`.
4. Lặp bước 1–3 tới khi colima chạy, tối đa 5 lần gọi trong 10 phút, rồi thôi. Mỗi lần ghi nhật ký có giờ. Hết lượt mà chưa lên thì thoát 1; cảnh báo DB sẵn
   có báo người.

Dùng giờ khởi động máy thay vì hỏi «số này của ai»: tệp ghi trước lần khởi động này thì chắc chắn vô nghĩa, dù số đang thuộc về ai. Đây cũng là
cách Lima 2.3 tự vá.

Tác vụ này và tác vụ colima cùng chạy lúc đăng nhập nên có thể đua nhau. Cả hai thứ tự đều ổn: dọn trước thì colima lên ngay; dọn sau thì colima lỗi một lần rồi
được gọi lại.

Sau 10 phút đầu tác vụ đã thoát, nên người dừng colima có chủ đích thì không bị nó bật lại.

## 3. Thử ở đâu

Trên M5, cùng bản Colima 0.10.3 và Lima 2.2.0 với Mac mini, trong một máy ảo nhỏ tách hẳn: 1 nhân, 2 GB, tên riêng, `COLIMA_HOME`, `LIMA_HOME`, `DOCKER_CONFIG` riêng, hai
nhãn launchd thử. Không đụng colima của M5 (đang chạy hơn hai mươi container của việc khác), không đổi context Docker hay cấu hình SSH, không tải gì.

Dấu vết 17/12 đặt lại đúng: giết đột ngột tiến trình giữ máy ảo để `ha.sock` còn mà không ai nghe, ghi số tiến trình lạ vào tệp, lùi ngày ghi về trước giờ khởi
động máy.

## 4. Trên Mac mini

**Cài** không dừng DB: chép plist, nạp tác vụ, nó thấy colima đang chạy và thoát.

**Diễn tập** là phép đo thật mà không khởi động lại máy, DB ngừng một lần: dừng colima êm, đặt dấu vết (tạo lại cả `ha.sock` chết, vì dừng êm xoá nó), rồi nạp lại hai tác vụ
theo đúng cách launchd nạp lúc đăng nhập. Khác lần khởi động máy thật ở hai điểm: giờ khởi động máy không đổi (nên phải lùi ngày ghi của tệp), và không có
các chương trình khác tranh nhau lúc đăng nhập.

Colima lên mất 14–21 giây (bốn lần đo). Ước DB ngừng khoảng 2 phút; số thật lấy từ M5.

**Lùi.** Gỡ một plist. Trong lúc diễn tập, quá 3 phút DB chưa trả lời thì dời ba tệp số và gọi lại colima; không đổi bản phần mềm nào nên không có gì để hạ cấp.

## 5. Bảng phủ ca

| Tệp số cũ | Colima lúc tác vụ chạy | Kết quả | Tiêu chí |
|---|---|---|---|
| `ha.pid`, `vz.pid` trỏ tiến trình lạ (17/12) | đã lỗi | lên | AC-1 |
| chỉ `usernet_user-v2.pid` trỏ tiến trình lạ | đã lỗi hoặc đang thử | lên | AC-1 |
| cả ba | đã lỗi | lên | AC-1, AC-5 |
| trỏ tiến trình đã chết, hoặc không có tệp | đang khởi động | lên, tác vụ không gọi thêm | AC-1 |
| tệp mới hơn giờ khởi động máy | đang khởi động | không đụng tệp | AC-2 |
| không tính | đang chạy tốt | không làm gì | AC-2 |
| dọn rồi vẫn lỗi vì lý do khác | lỗi mãi | 5 lần rồi thôi, thoát 1 | AC-3 |
| không tính | người dừng sau 10 phút | không bật lại | AC-3 |
