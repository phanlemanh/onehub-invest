# VHZ6 khoá tin riêng khi thêm tài khoản S03 — thiết kế

Hồ sơ: `_acceptance/khoa-tin-rieng-tai-khoan-s03/`. Hạng T3 vì chạm bộ canh.

## Đường tự trả lời

Plugin kênh S03 xét tin nhắn riêng theo `dmPolicy`: `disabled` thì bỏ; vắng thì mặc định `pairing`, tức người lạ nhắn thì máy ghi một dòng vào bảng
yêu cầu ghép của gateway rồi trả đoạn chữ kèm mã. Mỗi người chỉ được trả một lần trong 60 phút. Đường này không qua agent, nên các lớp canh lượt
agent không thấy, và nhật ký thường không ghi.

Hai chỗ trong `app/src/lib/zalo-admin.ts` dựng tài khoản mà không ghi khoá: nút thêm tài khoản, và bước tự dựng tài khoản chính trong nút ấy. Nhánh
dựng tài khoản khi bật nhóm không bao giờ chạy tới, vì hàm từ chối tài khoản chưa có trước đó.

## Cách làm

1. **Mọi nơi gọi cửa ghi của Ops điền khoá trước khi ghi.** Một hàm thuần điền `disabled` cho tài khoản nào vắng khoá; cả ba nơi gọi hàm ghi đi qua
   nó, và một thước tĩnh bắt nơi gọi nào quên. Thân hàm ghi giữ nguyên, vì phép đo đã ký đòi ba dòng kiểm, sao lưu, ghi đứng liền nhau. Bố cục không
   có danh sách tài khoản thì điền ở cấp kênh.
2. **Khoá sai giá trị thì từ chối**, thêm một lớp vào hàm kiểm có sẵn. Vắng khoá không phải vi phạm ở hàm kiểm, vì cửa ghi tự sửa được.
3. **Bộ canh thêm một tệp** `scripts/lib/khoa-tin-rieng.sh` với hai phép kiểm: khoá của từng tài khoản đang bật, tính cả thừa hưởng từ cấp kênh; và
   giờ của yêu cầu ghép mới nhất so với mốc. Đọc kho bằng `sqlite3` chỉ đọc, chỉ lấy số đếm và giờ.
4. **Phản ứng** khi đỏ: theo Hỏi-1.

Kho bận hay đổi khuôn thì phép đếm yêu cầu ghép chỉ ghi một dòng nhắc; ba nhịp liền thì gửi cảnh báo, không tắt gì: khoá cấu hình vẫn đứng riêng, và
tắt gateway vì một lần kho bận là mất S03 oan. Mốc dùng cờ «lần đầu» riêng như lớp L4d, để kho bận đúng lần đầu không nuốt yêu cầu mới vào mốc.

Thừa hưởng: plugin gộp nông, nên khoá `null` ở tài khoản đè lên cấp kênh rồi thành mặc định `pairing`. Phép kiểm xét theo khoá có mặt hay không.

Biến mới ở dòng ok viết dạng có mặc định rỗng, vì một phép đo đã ký chạy riêng dòng ấy với hai biến cũ.

## Phương án bỏ

- Vắng khoá là vi phạm ở hàm kiểm: cấu hình giả của các phép đo đã ký không có khoá, nên phải sửa chúng.
- Vá plugin đổi mặc định sang `disabled`: mỗi lần nâng plugin phải mang theo bản vá, và cần cài vào gateway.
- Dò chữ trong nhật ký gateway: plugin chỉ ghi các dòng ấy ở chế độ chi tiết.
