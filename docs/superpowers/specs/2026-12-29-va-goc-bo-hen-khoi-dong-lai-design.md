# VHZ3 vá gốc bộ hẹn khởi động lại — thiết kế

Hồ sơ: `_acceptance/va-goc-bo-hen-khoi-dong-lai/`. Hạng T3 vì chạm an toàn S03.

## Chuyện gì đang hỏng

Gateway hỏi plugin «phiên còn dùng được không» trước mỗi lần mở kênh, và mỗi phút một lần trong vòng sức khoẻ. Plugin trả «mất phiên» cho mọi lỗi.

1. Lượt hỏi mỗi phút gặp lỗi: plugin bỏ phiên trong bộ nhớ và tắt luôn kết nối đang nghe tin.
2. Gateway hẹn 5 giây, hỏi lại, vẫn lỗi, nghe «mất phiên» nên bỏ qua kênh: không ghi nhật ký, không hẹn nữa. Bộ tự kiểm 5 phút coi «mất phiên» là
   chuyện bình thường nên cũng không mở lại.

Ngày 28/12 đọc trạng thái gateway sau ca 27/12: `running=false`, `linked=false`, `restartPending=false`, `reconnectAttempts=1`. Bộ hẹn đã chạy.
Câu «bộ hẹn khởi động lại không chạy» ở lộ trình là sai.

Trưa 29/12 lỗi xảy ra trên máy thật: kết nối đóng lúc mạng hỏng, mạng lành rồi gateway tự hỏi thấy phiên còn, kênh vẫn không lên. Ghi ở
`_acceptance/va-goc-bo-hen-khoi-dong-lai/evidence/ca-may-that-2912.md`.

## Đo trên bản giả, sáng 29/12

Mã lõi thật ở `568ed825b` (bước mở kênh và bộ tự kiểm 5 phút), đồng hồ giả. Kênh giả làm theo mã plugin; vòng hỏi mỗi phút dựng bằng tay. Phép đo của
vòng sẽ thay cả hai bằng mã thật.

| Ca | Bản đang chạy | Bản đề nghị |
|---|---|---|
| Mạng chớp 20 giây, kênh đang sống | kết nối bị tắt, kênh chết, 60 phút sau chưa lên | không đứt lần nào |
| Kết nối đóng, mạng đứt 2 phút | chết | lên 2 phút sau khi mạng lành |
| Kết nối đóng, mạng đứt 180 phút | chết; 182 lần đăng nhập | lên 4 phút sau khi mạng lành; 194 lần đăng nhập |
| Máy chủ từ chối, 180 phút | đứng yên; 182 lần đăng nhập | đứng yên; 182 lần đăng nhập |

Nhịp thử có sẵn của gateway: lần đầu trong 5 phút, sau đó mỗi 15 phút. Vì vậy trần là 15 phút sau khi mạng lành.

Thư viện kênh thật (2.2.0) trên mạng giả, chín dạng hỏng lúc đăng nhập:

| Dạng | Lỗi thư viện ném ra | Xếp vào |
|---|---|---|
| Rớt mạng | `TypeError fetch failed` | chưa hỏi được |
| Treo | bên gọi tự cắt ở 12 giây | chưa hỏi được |
| 503, 429 | «Failed to fetch login info: …» | chưa hỏi được |
| Trang HTML | `SyntaxError` | chưa hỏi được |
| Bước hai của đăng nhập hỏng | «Failed to fetch server info: …» | chưa hỏi được |
| Từ chối, không có dữ liệu | «Đăng nhập thất bại» | mất phiên |
| Từ chối, dữ liệu rỗng | «Đăng nhập thất bại» | mất phiên |
| Máy chủ bận, trả 200 kèm mã lỗi | «Đăng nhập thất bại» | mất phiên (không tách được) |

Thư viện phân biệt được từ chối với lỗi mạng, trừ dòng cuối: nó bỏ mã lỗi của máy chủ. Muốn đọc mã thì phải bọc hàm gọi mạng mà mọi lời gửi tin cũng
đi qua, và mã có thể nằm trong lớp mã hoá mà plugin không mở được. Vì vậy vòng này không đọc mã.

## Cách làm

- Thêm một hàm hỏi phiên ba kết quả trong tệp phiên của plugin, nối qua `accounts.ts` tới `shared.ts`; chỉ câu hỏi của gateway và lệnh trạng thái dùng nó.
  Hàm cũ trả đúng/sai giữ nguyên từng byte và không gọi hàm mới, nên năm chỗ còn lại, trong đó có chỗ nhắn người đã ghép, không đổi.
- «Mất phiên» chỉ khi kho đọc được mà không có phiên, hoặc máy chủ trả lời mà không cho đăng nhập. Mọi lỗi khác, kể cả kho đọc lỗi và bước hai của
  đăng nhập hỏng, là «chưa hỏi được».
- Lỗi mạng hay lỗi máy chủ thì không bỏ phiên trong bộ nhớ, nên không tắt kết nối đang sống. Kết nối chết thật thì bộ canh riêng của kết nối vẫn đóng nó.
- Phiên trong bộ nhớ bị từ chối: đang có kết nối sống thì bỏ phiên như hiện nay, gateway mở lại kênh và hỏi lại sau 5 giây. Không có kết nối sống thì
  đăng nhập một lần bằng phiên lưu ngay trong lượt hỏi. Tách hai ca vì đăng nhập mới có thể đua với bước dọn của kết nối đang đóng.
- Mỗi lượt hỏi hỏng ghi một dòng nhật ký ở plugin. Plugin không biết ai đang hỏi, nên ghi mọi lượt hỏng là cách duy nhất chắc chắn lần bỏ qua kênh nào
  cũng có dòng; giá là khoảng 60 dòng mỗi giờ lúc đứt.
- Giao dạng `.patch` thứ hai cạnh bản vá mã album, dùng lại bộ dựng và diễn tập lùi của hồ sơ `ma-album-s03`.

## Lối đã bỏ

- Sửa lõi gateway để tự hẹn lại khi bị bỏ qua: phải thay cả bản phát hành đang chạy, và mỗi lần nâng cấp lại mất.
- Bộ canh tự khởi động lại gateway (VHZ2): khởi động lại chạm mọi kênh và có thể chạy lại lượt agent dở; để làm lưới sau, không phải cách sửa gốc.
- Ghi gộp, chỉ khi kết quả đổi: ít dòng hơn, nhưng các lần bỏ qua kênh sau đó không có dòng riêng, trái điều giám sát yêu cầu.
- Giảm số lần tự đăng nhập khi đã mất phiên: phải nhớ thêm trạng thái trong plugin; không thuộc lỗi đang vá.
- Hẹn giờ riêng trong plugin: thêm một bộ hẹn thứ hai bên cạnh hai bộ có sẵn.

## Cài và lùi

Dựng, sao lưu, tiền kiểm, cài, khởi động lại theo `docs/ops/runbook-openclaw-hook.md` mục «Mã album», thay hai điều: bản đang cài để so là bản đã
có mã album, và chỉ thay thư mục `dist` (handler, tệp khai báo không đổi). Lệnh cụ thể nằm ở `ap.md`, viết trong vòng làm. Khởi động lại gateway là
lời riêng của Mạnh.

## Lộ trình

Dòng VHZ3 đã đổi câu giao, điều kiện xong, lý do và bỏ «đứng trên VHZ2», theo lời giám sát ngày 29/12.
