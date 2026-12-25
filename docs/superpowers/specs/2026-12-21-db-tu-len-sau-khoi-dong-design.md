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

`scripts/colima-tu-len/chay.sh`, nhãn `com.oneinvest.colima-tu-len`, chỉ có `RunAtLoad`, không lịch lặp. Mỗi nhịp xét năm quy tắc theo thứ tự, gặp quy tắc nào khớp thì dừng ở đó:

| Thấy gì | Làm gì |
|---|---|
| `one-invest-db` đã chạy liền 60 giây | ghi log, thoát 0 |
| `one-invest-db` vừa chạy, chưa đủ 60 giây | chờ |
| Còn tiến trình `limactl` của máy ảo này | chờ. **Không bao giờ dời tệp, không bao giờ gọi colima** |
| Tác vụ colima của Homebrew đang có tiến trình | chờ |
| Không có cả hai | dời tệp số cũ, rồi `launchctl kickstart` tác vụ colima |

Quá 10 phút, hoặc đã 5 lượt colima chạy thật (đếm bằng `runs` của launchd) mà DB chưa lên thì ghi log, thoát 1; cảnh báo DB sẵn có báo người. Hai lần gọi cách nhau ít nhất 30
giây, vì launchd không chạy lại một tác vụ dày hơn 10 giây một lần.

**Dời tệp nào.** Tệp có ngày ghi trước giờ khởi động máy (`kern.boottime`), và số trong tệp không thuộc một tiến trình `limactl`. Thứ tự: `vz.pid`, `usernet_user-v2.pid`, `ha.pid`. Tệp được chuyển vào
thư mục lưu, không xoá. Không gửi tín hiệu tới tiến trình nào.

**Vì sao đòi 60 giây.** Docker bật cùng máy ảo nên DB lên sớm, rồi colima ghi lại cấu hình và khởi động lại Docker một lần (đo trên M5: thường 7–10 giây sau
lần lên đầu, có lượt 40 giây). Ghi «xong» ở lần lên đầu là báo non nếu lần thứ hai hỏng. Giới hạn: hai trong khoảng mười hai lượt đo, máy ảo chưa báo khởi động xong sau 60 giây dù DB đã phục vụ;
khi ấy Docker còn có thể khởi động lại một lần sau dòng «xong», DB ngừng khoảng một giây.

**Thế nào là máy ảo sống.** Có tiến trình `limactl hostagent` mang đúng đường dẫn `ha.pid` của máy ảo này. Riêng tiến trình mạng `limactl usernet` còn sống thì không tính; tệp số của nó
được giữ nhờ luật «số thuộc `limactl` thì không dời».

**Vì sao không bao giờ dời khi máy ảo sống.** Dời tệp khi máy ảo còn sống thì Lima tưởng nó đã dừng và bật máy ảo thứ hai trên cùng đĩa DB. Gọi colima khi máy ảo đã chạy ngoài launchd, như Mac mini hôm nay,
thì sinh vòng lặp 10 giây một lần đã gặp 23/11.

Sau khi tác vụ thoát, người dừng colima có chủ đích thì không bị nó bật lại.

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

**Lùi.** Gỡ một plist. Trong lúc diễn tập, lỗi hoặc quá 3 phút thì theo đúng các quy tắc ở mục 2: tác vụ colima chưa nạp thì nạp lại; máy ảo còn sống mà DB không lên thì `colima stop` êm,
chờ hết tiến trình rồi mới nạp lại; dừng không được thì không đụng gì thêm và báo người. Không đổi bản phần mềm nào nên không có gì để hạ cấp.

## 5. Bảng phủ ca

| Tệp số cũ | Lúc tác vụ chạy | Kết quả | Tiêu chí |
|---|---|---|---|
| `ha.pid`, `vz.pid` trỏ tiến trình lạ (17/12) | colima đã lỗi | lên | AC-1 |
| chỉ `usernet_user-v2.pid` trỏ tiến trình lạ | đã lỗi hoặc đang thử | lên | AC-1 |
| cả ba | đã lỗi | lên | AC-1, AC-5 |
| trỏ tiến trình đã chết, hoặc không có tệp | colima đang khởi động | lên, không gọi thêm | AC-1 |
| tệp mới hơn giờ khởi động máy, hoặc số thuộc `limactl` | không có tiến trình | không dời | AC-2 |
| không tính | DB chạy tốt, launchd giữ colima | không làm gì | AC-2 |
| không tính | DB chạy tốt, launchd không giữ colima (Mac mini hôm nay) | không làm gì, không sinh vòng lặp | AC-2, AC-4 |
| không tính | máy ảo sống mà DB không lên | chờ, rồi thoát 1, không dời, không gọi | AC-2, AC-3 |
| dời rồi vẫn lỗi vì lý do khác | lỗi mãi | 5 lượt rồi thôi, thoát 1 | AC-3 |
| không tính | người dừng sau khi tác vụ thoát | không bật lại | AC-3 |

Ngoài bảng: đăng xuất rồi đăng nhập lại mà không khởi động lại máy. Tệp số khi đó mới hơn giờ khởi động nên không được dời.
