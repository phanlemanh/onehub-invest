# HT111 cảnh báo tới điện thoại — thiết kế

Hồ sơ: `_acceptance/canh-bao-toi-dien-thoai/`. Hàng HT111 của `docs/plan/lo-trinh.json`.

## Vấn đề

S03 mất phiên lúc 22:02 ngày 27/12. Máy báo đúng: issue số 7 mở lúc 22:10, nhắc lúc 04:13. Tới 07:16 sáng mới có người thấy, tức hơn chín giờ sau. Phiên S03 chỉ
Mạnh quét mã đăng nhập lại được, nên chín giờ ấy S03 không thu bài nào.

Đo ngày 28/12 trên kho cảnh báo riêng: 7 issue từ 15/12 tới 27/12, 0 issue có người được gán, 0 lần nhắc tên, 0 dấu của người. Số người theo dõi kho
đọc được là 0.

Tài liệu GitHub (trang «Configuring notifications», đọc 28/12) liệt kê những việc app điện thoại đẩy thông báo được: nhắc tên trực tiếp, được gán vào issue, được xin
soát PR, được xin duyệt triển khai. Issue mới hay bình luận mới trong kho đang theo dõi không nằm trong danh sách ấy. Theo dõi kho chỉ đưa tin vào hộp thư.

Chưa có tài liệu nào nói rõ việc gán hay nhắc tên do `github-actions` làm có đẩy tới điện thoại không. Vì vậy hàng này phải thử trên điện thoại thật.

## Cách làm

| Lúc | Hôm nay | Sau hàng này, chỉ với S03 mất phiên |
|---|---|---|
| Mở issue | tạo issue | tạo issue, rồi gán người nhận |
| Nhắc sau 6 giờ | bình luận | bình luận có nhắc tên người nhận |
| Đang đứt vì lý do khác, sau đó máy thấy mất phiên | chờ lượt nhắc 6 giờ | nhắc ngay ở lượt đó (nhịp 5 phút), một lần |
| Issue bị đóng tay khi S03 còn đứt | lượt nhắc sau mở issue mới | issue mới có gán người nhận |
| Hồi | bình luận rồi đóng | như cũ, không gọi |

Gán chỉ báo một lần, nên lượt nhắc phải dùng đường khác. Nhắc tên trong bình luận là đường đó. Gán chỉ xảy ra lúc tạo issue. Issue mở sẵn mà chưa gán ai (mở vì lý do khác, hay do bản cũ
mở) thì gọi bằng nhắc tên, không gán thêm, để mỗi lượt rung đúng một lần.

**Loại nào cần người.** Một bảng đóng ở tệp mới `scripts/lib/canh-bao/can-nguoi.mjs`. Bảng có một dòng: khoá `s03` với lý do heartbeat `session`. Lần đứt ngày 22/12 có lý do
`unknown` và tự hồi sau 20 phút, nên không gọi người. Một sự cố đã thành «cần người» thì giữ như vậy tới khi đóng, dù lý do heartbeat đổi qua lại.

**Gói tin.** Bộ đẩy ở máy thu thêm một trường `can_nguoi: true` vào gói, chỉ khi cần. Phiên bản gói vẫn là 1. Bộ xử lý cũ bỏ qua trường lạ; gói cũ không có trường thì bộ xử lý mới
làm như trước. Hai bên lên trước hay sau đều chạy được. Trường có mà không phải `true` hay `false` là gói lệch khuôn, cả hai bộ đọc cùng từ chối.

**Người nhận.** Workflow đọc biến `NGUOI_NHAN` của kho cảnh báo; chưa đặt biến thì lấy chủ kho (`github.repository_owner`). Không tên nào ghi cứng trong mã, và hôm nay không phải
đặt gì. Đổi người nhận là đặt biến ở kho cảnh báo.

**Gọi hỏng thì cảnh báo vẫn còn.** Tạo issue hay đăng bình luận trước, gọi sau. Trước khi gán hay nhắc tên, bộ xử lý hỏi GitHub tên ấy có gán được trong kho không; tên không tồn tại hay không
có quyền thì không gọi. Gán xong thì đọc lại danh sách người được gán. Thiếu tên thì lượt workflow đỏ (thoát 2) kèm một dòng lý do, issue và bình luận giữ nguyên. Lượt đỏ chỉ thấy ở trang Actions của
kho cảnh báo, không có gì báo cho ai; vì vậy sau mỗi lần đổi người nhận phải chạy lại phép thử điện thoại.

**Giờ hỏng.** Mọi issue S03, vì lý do nào cũng vậy, thêm dòng `Đỏ từ: …` theo khuôn đang có của job nền, lấy từ dòng DOWN đầu tiên của chuỗi heartbeat đang đứt. Không có dòng DOWN thì
không ghi. Đây là khác biệt duy nhất ở issue S03 không phải mất phiên.

## Thước: tới lúc người biết

`node scripts/canh-bao-day/do-nguoi-biet.mjs --tu <ngày> [--den <ngày>]`, chỉ đọc, qua `gh` đang đăng nhập trên máy thu. Mỗi sự cố cần người một dòng: hỏng lúc · mở lúc · người biết lúc ·
phút từ hỏng tới biết.

- «Người biết» là lúc người nhận thả 👍 trên issue hoặc trên một bình luận nhắc. Chỉ tính 👍. Bình luận và việc đóng issue không tính, vì các phiên máy dùng chung tài khoản
  GitHub của Mạnh. Sổ tay cấm phiên máy thả 👍 ở kho này.
- «Người nhận» của một issue là người được gán hay được nhắc tên trên chính issue đó; issue cũ không có ai thì lấy người nhận đang cấu hình.
- Không có 👍 mà S03 đã hồi: ghi «chậm nhất <giờ hồi>», tách khỏi số đo được. Giờ hồi lấy từ bình luận hồi của máy, không từ giờ đóng issue. Issue bị đóng tay thì ghi «đóng tay, không rõ lúc hồi».
- Không có 👍 và chưa hồi: ghi «chưa ai biết, đã N phút». Không bao giờ lấy giờ mở issue thay cho giờ người biết.
- Issue cũ không có dòng `Đỏ từ`: tính từ giờ máy báo và ghi rõ.

## Thử trên điện thoại

`node scripts/canh-bao-day.mjs --thu-dien-thoai <mo|nhac|dong>` gửi một gói với khoá riêng `thu-dien-thoai`, tiêu đề «Thử điện thoại, không có sự cố». Khoá riêng nên không lẫn vào issue S03 đang mở, và lệnh
không đọc, không ghi tệp trạng thái của bộ đẩy. Bộ đẩy chạy nền, cả bản đang chạy
trên máy thu lẫn bản mới, chỉ xét khoá nằm trong tệp trạng thái và vài khoá có tên, nên bỏ qua issue này.

Thứ tự:

1. Mã xong, test xanh.
2. Có lời riêng của Mạnh: đẩy hai tệp workflow lên kho `onehub-canh-bao`. Từ lúc này mọi cảnh báo thật đi qua bộ xử lý mới; bộ đẩy ở máy thu vẫn là bản cũ nên chưa cảnh báo thật nào gọi điện thoại.
   Các bước 4 tới 6 cũng là phép kiểm bộ xử lý mới mở, nhắc, đóng được. Bước nào hỏng thì hoàn lại hai tệp ngay.
3. Mạnh kiểm năm chỗ trên điện thoại: app GitHub đã đăng nhập đúng tài khoản; hệ điều hành cho app gửi thông báo; trong app bật «Direct mentions» và «Assignments»; tắt «Working Hours» hoặc đặt trọn
   ngày; app GitHub được phép báo khi máy ở chế độ ngủ hay không làm phiền, nếu Mạnh muốn được gọi ban đêm.
4. Điện thoại đang khoá, gửi `mo`: rung lần một (gán). Mạnh thả 👍 ở issue.
5. Gửi `nhac` sau ít nhất 10 phút, khi điện thoại đang khoá: rung lần hai (nhắc tên). Mạnh thả 👍 ở bình luận.
6. Gửi `dong`. Không rung.
7. Ngay sau lượt thử, Mạnh nói đã thấy thông báo ở lượt nào. Lời ấy cùng các giờ được chép vào `evidence/dien-thoai.md`, trước Cổng Bằng chứng.
8. Chạy lệnh đo thật trên issue thử: giờ 👍 lệnh in ra phải khớp giờ trên GitHub. Chép trả lời thật của lời gọi gán và của 👍 làm mẫu, rồi chạy lại các ca đang dùng mẫu viết tay.

Bước 4 hay 5 không rung thì dừng, ghi đúng như thế, không trình ký. Khi ấy phải tìm đường khác (ngoài phạm vi hàng này) và báo lại.

## Lối đã loại

- **Theo dõi kho (Watch):** tin chỉ vào hộp thư, app không đẩy. VH17 đã ghi bước này trong hồ sơ áp; ngày 28/12 số người theo dõi đọc được là 0 (số này có thể không tính kiểu theo dõi «Custom»).
- **Chỉ gán, không nhắc tên:** gán một lần chỉ báo một lần. Bỏ lỡ lần đầu thì các lượt nhắc sau vẫn im.
- **Gỡ rồi gán lại ở mỗi lượt nhắc:** thêm hai sự kiện mỗi lượt, và giữa hai lời gọi issue không có người nhận.
- **Để kho nhận tự đọc chữ «Lý do heartbeat» trong thân issue:** bảng «cần người» sẽ nằm ở hai nơi, và mỗi lần đổi phải đẩy lại workflow.
- **Tạo issue kèm người gán trong một lời gọi:** tên sai thì lệnh có thể hỏng cả, mất luôn cảnh báo.
- **Giữ tin lại ban đêm:** sự cố 27/12 xảy ra lúc 22:02. Muốn yên ban đêm thì đặt «Working Hours» hay chế độ ngủ trên điện thoại, không cần sửa mã. Đã đặt thì đêm ấy điện thoại không rung.

## Bảng phủ ca

Số trong ô đếm từ 7 issue của kho cảnh báo, 15/12 tới 27/12. Người đọc đầu ra: điện thoại của Mạnh và lệnh đo.

| Loại cảnh báo | Mở | Nhắc | Đóng | Gọi điện thoại |
|---|---|---|---|---|
| S03 đứt, mất phiên (`session`) | 1 | 1 | 0 | có, ở mở và nhắc · AC-1, AC-2 |
| S03 đứt, lý do khác (`stopped`, `unknown`, không có) | 1 | 0 | 1 | không · AC-3 |
| S03 đứt lý do khác rồi thành mất phiên | 0 | 0 | 0 | có, ngay ở lượt đó · AC-2 |
| Nguồn hỏng đăng nhập (S02, S16) | 2 | 8 | 2 | không · AC-3, xem câu hỏi trên thẻ |
| Job nền hỏng | 1 | 3 | 1 | không · AC-3 |
| Postgres không nghe · facts không lên cloud | 2 | 0 | 2 | không · AC-3 |
| Model hỏng · tiền model tới 80% ngày, 80% tháng, chạm trần ngày, chạm trần tháng · khoá lượt hỏng | 0 | 0 | 0 | không · AC-3 |

## Áp

Không đổi plist, token, DB hay cloud. Hai bước tách nhau: đẩy workflow lên kho cảnh báo (trước Cổng Bằng chứng, có lời riêng), rồi gộp PR và kéo `main` vào checkout chính. Từ lượt kế của bộ đẩy là chạy thật.
Lùi: hoàn lại commit ở kho cảnh báo; hoàn lại PR. Hai bên lùi độc lập được. Năm thứ của hồ sơ áp nằm ở `_acceptance/canh-bao-toi-dien-thoai/ap.md`, viết ở bước làm.
