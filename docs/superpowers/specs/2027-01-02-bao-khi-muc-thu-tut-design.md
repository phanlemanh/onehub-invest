# HT121 báo khi một mục thu tụt hẳn — thiết kế

Ngày 02/01/2027. Hồ sơ: `_acceptance/bao-khi-muc-thu-tut/`. Soạn cùng lúc với HT133 sàn tin thuê S06 ở ô đủ vì dùng chung số đo.

## 1. Chỗ hở

Từ 05:35 ngày 29/12 hai mục tin thuê Hà Nội của S06 rơi từ 7.468 và 3.955 tin xuống 150 và 50. Lượt thu vẫn báo xong nên không cảnh báo nào mở. Một
ngày sau mới có người thấy.

ZC43 S06 trang hỏng không mất cả mục sửa đúng nguyên nhân ấy: mục dừng giữa chừng thì lượt báo hỏng, và cảnh báo job hỏng đã có sẽ kêu. Phần còn hở: nguồn
trả lời bình thường mà thiếu tin. Lượt ấy vẫn báo xong. Hàng này lo phần đó.

## 2. Áp ngược ngưỡng

97 lượt thật từ 15/11 tới sáng 02/01: 88 lượt thường trong 44 ngày đều thu trọn, không ngày nào máy tắt, và 9 lượt của sự cố; 24 mục (sáu vùng × nhà đất hay căn hộ × bán hay thuê). Mỗi mục so với số cao nhất trong bốn
lượt trước của chính nó. Mục có nền dưới 200 tin không xét: Hải Phòng, Khánh Hoà.

| Báo khi còn dưới | Lần báo oan trên 88 lượt | Sự cố Hà Nội |
|---|---|---|
| 50% | 0 | mở ngay 29/12 05:35, cả hai mục |
| **70% (đề nghị)** | **0** | **mở ngay 29/12 05:35, cả hai mục** |
| 80% | 0 | như trên |
| 85% | 0 | như trên |
| 90% | 2 (Đà Nẵng căn hộ, bán và thuê) | như trên |
| 95% | 12, ở mười mục | như trên |

Lần tụt sâu nhất của một lượt thường: Đà Nẵng căn hộ thuê, 1.718 còn 1.493 ngày 20/11, tức 86,9%. Mức 70% cách nó 17 điểm, mức 80% cách 7 điểm. Chưa có số nào của dịp
Tết.

## 3. Cách làm

Bộ đẩy cảnh báo chạy 5 phút một lần và đã biết job nào đang chạy. Thêm một bộ đọc riêng cho nhật ký S06 hằng ngày:

1. `scripts/lib/canh-bao/nhat-ky-luot.mjs`: tách nhật ký theo dòng mở lượt (`regions (source_groups): …`), đọc số từng mục, giờ của lượt, và lượt có tới bước nạp hay không. Phần
   đứng trước dòng mở lượt đầu tiên thì bỏ.
2. `scripts/lib/canh-bao/xet-job.mjs`: giữ bốn số gần nhất của từng mục và vạch đọc riêng trong tệp trạng thái. Job đang chạy thì không đọc gì, đợi xong. Tụt dưới
   70% thì mở khoá `job-fail:s06-muc-tut` và giữ nguyên nền lúc tụt.
3. `scripts/lib/canh-bao/soan.mjs`: tiêu đề «Mục thu tụt — S06», thân nêu tên mục, số trước, số nay. Tên mục lấy từ danh sách đóng; mục lạ ghi «mục khác».
4. `scripts/lib/canh-bao/job.mjs`, `docs/ops/canh-bao-day.md`: tên mới và dòng hướng dẫn. Tên đứng ở danh sách riêng như HT130 đã làm, không vào danh sách job hỏng.

**Vạch đọc riêng, không dựa vào số lượt của launchd.** Bộ đẩy sẵn có bỏ qua nhật ký khi chưa có kết cục mới: lần đầu sau khi gộp, và sau khi máy khởi động lại. Với vạch riêng
thì cả hai ca, cùng ca mất tệp trạng thái, đều thành một việc: chưa có vạch thì đọc 2 MB cuối và phát lại mọi lượt theo thứ tự. Đã thử trên nhật ký thật: 0,25 MB cuối đã đủ
dựng lại nền 7.468 và 3.955.

**Trường cấu hình riêng.** Không dùng lại trường nhật ký của ba job cũ: thêm S06 vào đó sẽ đổi chữ ngưỡng và tín hiệu của cảnh báo job S06 đang có, và làm đỏ phép đo đã ký.
Làm theo cách này thì không phép đo đã ký nào phải sửa.

**Mục vắng trong một lượt đã tới bước nạp thì tính là 0 tin** nếu vùng của nó có trong dòng mở lượt. Lượt dừng trước bước nạp thì mục vắng là không biết. Vùng bị tắt ở Ops thì
không còn trong dòng mở lượt: mục của nó thôi được xét và thôi giữ cảnh báo.

Không gọi nguồn, không đọc DB, không migration. Không sửa `dieu-kien.mjs`, `doc-nguon.mjs` và `scripts/canh-bao-day.test.mjs`.

**Vì sao giữ nền lúc tụt:** nếu nền trôi theo thì sau bốn lượt hụt liền, số hụt thành bình thường. Ngày 31/12 mục nhà đất thuê Hà Nội lên 1.300 sau các lượt 700, phép so trôi ra
đạt dù còn thiếu khoảng 6.000 tin.

**Nguồn co lại thật thì sao:** cảnh báo không tự tắt theo thời gian, sáu giờ nhắc một lần. Người nhận mức mới bằng một dòng trong danh sách đóng ở `job.mjs`, nêu mục, ngày và lý
do, qua PR. Dòng ấy bỏ mọi số trước ngày nhận, không làm gì khác, nên để lại trong tệp vẫn báo được lần tụt sau.

**Sau khi đóng:** nền bắt đầu lại từ lượt đủ ấy. Mất nhiều nấc nhỏ, mỗi nấc trên 70%, thì không báo.

**Lúc nào báo:** khoảng 5 phút sau khi cả lượt hằng ngày xong. Lượt 05:35 thường xong khoảng 06:30, lượt chiều khoảng 15:00.

## 4. Khác HT133 chỗ nào, có nên gộp không

Không trùng, đề nghị không gộp.

| | HT121 báo khi một mục thu tụt hẳn | HT133 sàn tin thuê S06 ở ô đủ |
|---|---|---|
| Trả lời câu | Có chuyện vừa xảy ra không | Nguồn hôm nay có đạt chuẩn không |
| So với | Bốn lượt ngay trước | Mức cố định, Mạnh duyệt |
| Phủ | 16 mục, cả bán và thuê | 5 mục thuê |
| Lúc nào | Sau mỗi lượt, hai lần một ngày | 11:00 mỗi ngày |
| Ai thấy | Người nhận cảnh báo | Trang Ops và thước mốc MSD1 |
| Đọc số ở đâu | Nhật ký của lượt | Bản thu đã nạp vào DB |
| Tệp chạm | Bộ đẩy cảnh báo | Lệnh kiểm chuẩn đầu ra |
| Hạn | Trong mốc MSD5 | Có hiệu lực chót 16/01 |

Hai hàng không chạm chung tệp mã nào nên làm song song hay nối tiếp đều được. Gộp thì hạn 16/01 phải chờ HT130 chừa bộ nhớ đồng bộ, đang sửa đúng bốn tệp của bộ đẩy.

## 5. Thứ tự

Viết mã sau khi HT130 chừa bộ nhớ đồng bộ (PR 928) và ZC43 S06 trang hỏng không mất cả mục (PR 924) vào main: hàng đầu sửa cùng bốn tệp, hàng sau thêm dòng tin hỏng và mục dở vào
nhật ký. HT111 cảnh báo tới điện thoại và AC7 ảnh cho tin mới cũng sửa bộ đẩy, lấy main trước khi chấm. Không cần chờ HT133.

Lùi: trước khi hoàn lại PR thì đóng tay cảnh báo đang mở, vì bản cũ không biết khoá này.
