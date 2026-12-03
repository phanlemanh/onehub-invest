# Review findings: chi-so-muc-gan (round 2)

## Trong hợp đồng

- **Hình dạng 2 (fixture viết tay): tin xung đột của AC-1 có dạng mà bên ghi thật không sinh ra**
  AC: AC-1
  file: `pipeline/tests/muc-gan.itest.mjs:114`
  severity: high
  source: measurement
  detail: Dòng 47-49 thay view offer_building và offer_unit bằng bảng viết tay. Dòng 114 cấy status=xung_dot kèm muc=toa. View thật (db/migrations/131, dòng 131-132) luôn để muc NULL khi status=xung_dot; probes/may-thu.mjs dòng 18 cũng ghi như vậy. Với dòng thật, đột biến dem-xung-dot của sqlDem chỉ nới status rồi đọc muc, nên offer_building vẫn cho điểm 0 và không số nào đổi. Ca đột biến ở dòng 156 đỏ chỉ vì fixture có dạng không tồn tại, nên chưa chứng được luật «xung đột không tính là gắn» trên dữ liệu thật. Ngoài ra, tin gắn căn và trục (dòng 106-107) không có dòng offer_building, trong khi view offer_unit chỉ sinh dòng cho tin đã gắn toà.

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): kiemPhanTram không kiểm số nằm đúng ô**
  AC: AC-6
  file: `app/tests/muc-gan.test.tsx:100`
  severity: medium
  source: measurement
  detail: AC-6 hứa mỗi ô (vùng × mức) hiện đúng phần trăm và số tin. Dòng 100 chỉ kiểm chuỗi «phần trăm + số» có ở đâu đó trong chữ của toàn khung, sau khi bỏ hết thẻ. Component đặt số sang cột khác hay đổi số giữa hai dòng vùng thì ca vẫn xanh. HTML có sẵn data-muc-gan-dong và data-muc nhưng hàm này không dùng để kiểm từng ô. Cũng không có phép so MUC_GAN của app với detail.muc của bên ghi, nên lệch thứ tự nhãn cột vẫn lọt.

- **Hình dạng 5 (tuyên cả lớp, chỉ có một ca): «bốn dòng do1-* khác giữ nguyên» chỉ kiểm một dòng**
  AC: AC-5
  file: `pipeline/tests/muc-gan.itest.mjs:221`
  severity: medium
  source: measurement
  detail: E5 trong evals.yaml hứa dòng ngày khác và bốn dòng do1-* khác giữ nguyên id và detail. Dòng 221 chỉ cấy do1-giu-nhap của ngày D-2; không cấy do1-chuyen-bac, do1-bo-sot, do1-tin-hieu, dù bước xoá liệt kê tên từng loại. Đột biến xoa-moi-ngay (dòng 235) bị bắt ngay ở phần tử đầu của vòng lặp (dòng muc-gan ngày D-3), nên không chứng được phép kiểm dòng do1-* khác bắt được lỗi.

- **Hình dạng 5 (tuyên hai trạng thái, chỉ kiểm một): không ca nào kiểm status = pass**
  AC: AC-2
  file: `pipeline/scripts/muc-gan.test.mjs:27`
  severity: medium
  source: measurement
  detail: AC-2 và E2 hứa 44% cho status warn, 46% cho status pass. canhBao không trả status; status do mucGan đặt. Ca dòng 19 ghi «status warn» trong tên nhưng không assert status; ca 46% ở dòng 27-30 chỉ assert canh_bao rỗng. Các nơi kiểm status của mucGan đều là chiều warn (itest dòng 196, app test dòng 106). Nếu mucGan luôn ghi warn thì các ca này vẫn xanh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ghi chú trong data-level.ts nay sai: phiếu tin và bảng đếm bậc không còn cùng luật**
  Người dùng thấy gì: Người đọc mã sau này có thể tin rằng phiếu tin và thang bậc dữ liệu luôn cùng một luật, trong khi tin chỉ tới tỉnh hiện hiện ở bậc thấp ở phiếu nhưng vẫn được đếm bậc cao hơn ở thang bậc. Người dùng trang Dòng chảy dữ liệu có thể thấy hai số không khớp.
  Căn cứ: Chỉ là chú thích lệch, không mất hay sai dữ liệu người dùng thấy ngoài chỗ lệch đã khai; ghi vào han che đã biết là đủ và sửa chú thích rất rẻ.
  file: `app/src/lib/data-level.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ mã nguồn thay cho đầu ra): ca «thiếu bảng thì mức rỗng, không lỗi» không chạy câu SQL**
  Người dùng thấy gì: Nếu một bảng gắn nào đó chưa có trên máy, bước đo hằng ngày có thể báo lỗi thay vì để trống mức đó, mà test hiện tại sẽ không phát hiện. Người vận hành có thể thấy trang đo trống hoặc lỗi trong tình huống hiếm này.
  Căn cứ: Chỉ xảy ra khi thiếu bảng, tình huống hiếm ở máy thật, không làm mất hay sai dữ liệu và người vận hành chạy lại được; ghi lại là đủ.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay): lịch sử do1-muc-gan không đi qua bên ghi rồi bên đọc**
  Người dùng thấy gì: Nếu bên ghi đổi khuôn lịch sử mà bên đọc không đổi theo, cảnh báo giảm có thể âm thầm tắt trên máy thật mà test vẫn xanh. Người vận hành sẽ không được báo khi một ô tụt.
  Căn cứ: Hậu quả là mất cảnh báo lặng lẽ nhưng chỉ khi mã đổi sau này; thêm một ca đi vòng ghi rồi đọc khá rẻ nên nên làm thành việc riêng.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 1 (đo chữ mã nguồn): nối dây trang và Tabs kiểm bằng regex và hàm phụ, không qua phần dựng thật**
  Người dùng thấy gì: Nếu sau này việc chọn tab nguồn hoặc loại nhà ghi sai tham số vào địa chỉ trang, người vận hành sẽ thấy lựa chọn không giữ sau khi tải lại, mà test tự động không báo trước.
  Căn cứ: Lỗi sẽ lộ ngay khi bấm thử trên trang và người dùng tải lại được, không mất dữ liệu; có bước kiểm giao diện thủ công che phần lớn.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (chỉ khẳng định phủ định): đột biến bo-cua-so dùng notEqual trên giá trị có thể vắng**
  Người dùng thấy gì: Một lỗi làm cảnh báo biến mất hẳn có thể bị test nhầm là đã bắt đúng cửa sổ ngày. Tác động chỉ đến độ tin cậy của test, người dùng không thấy gì trực tiếp.
  Căn cứ: Rủi ro nhỏ vì các ca khác đã kiểm cảnh báo có mặt; sửa không đáng so với hậu quả.
  file: `pipeline/scripts/muc-gan.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
