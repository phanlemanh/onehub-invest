# Review findings: thu-tung-cot-nam-bang-danh-ba (round 3)

## Trong hợp đồng

Không có mục nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Giới hạn báo «bỏ sót» oan được giao cho hàng HT123, nhưng HT123 không có trong docs/plan/lo-trinh.json**
  Người dùng thấy gì: Việc sửa một ca báo «bỏ sót» oan chưa có trên lộ trình, nên người bật đường đẩy riêng tin S03 có thể không biết phải sửa trước. Khi đó người trực có thể nhận cảnh báo sai và tắt nhầm đồng bộ tăng dần.
  Căn cứ: Đường đẩy riêng ấy chưa bật nên hiện chưa ai gặp, không mất hay lộ dữ liệu, và thêm một dòng vào lộ trình trước khi bật thì rất rẻ.
  file: `pipeline/scripts/so-nam-bang-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 - Assertion âm-tính không ghim lý do: các ca «tệp nhớ của bản cũ, thiếu trường» vẫn xanh khi gỡ chốt số khuôn hoặc chốt ba băm**
  Người dùng thấy gì: Hiện lệnh so vẫn bỏ qua đúng tệp nhớ cũ hay hỏng, nhưng nếu sau này ai gỡ mất phần kiểm đó thì bài thử không báo. Khi ấy người trực có thể đọc một kết luận dựa trên tệp nhớ không hợp lệ.
  Căn cứ: Chưa có lỗi đang chạy và không mất hay lộ dữ liệu; đây là lỗ của phép thử, ghi lại để siết khi có dịp sửa lệnh so.
  file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 - Tuyên quét LỚP nhưng thiếu phần tử: «mọi câu gửi cloud đều chỉ đọc» không chạm câu đọc sync_stage.swaps**
  Người dùng thấy gì: Hiện lệnh so vẫn chỉ đọc dữ liệu trên cloud, nhưng bài thử không soi một câu đọc chạy từ lần đo thứ hai trở đi. Nếu sau này câu đó mất chốt chỉ đọc thì không có gì báo.
  Căn cứ: Người dùng chưa gặp hậu quả nào, câu bị bỏ sót khỏi phép thử chỉ là câu đọc, và bổ sung phép thử sau này rẻ.
  file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Đầu tệp lệnh so và hợp đồng tả thiếu trường mới «băm sổ» của tệp nhớ (r2 · tệp đã đổi)**
  Người dùng thấy gì: Phần mô tả về thứ lệnh so ghi nhớ trên máy thu còn thiếu một mục mới. Người đọc tài liệu sẽ hiểu chưa đủ, còn việc so dữ liệu vẫn chạy như cũ.
  Căn cứ: Chỉ là tài liệu chưa cập nhật, mục được thêm cũng là dạng mã hoá một chiều nên không lộ dữ liệu, sửa sau rất rẻ.
  file: `pipeline/scripts/so-nam-bang-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Đầu tệp lệnh so nói chỉ có MỘT ca báo oan «bỏ sót», nhưng đường đẩy riêng PL22 đã có trong cây tạo ra ca thứ hai (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi đường đẩy riêng tin S03 được bật, người trực có thể thấy lời báo «bỏ sót» dù không có gì bị sót. Ghi chú họ đọc khi vận hành chỉ nói tới một ca báo oan khác nên dễ tin báo động giả.
  Căn cứ: Hôm nay chưa xảy ra vì công tắc chưa bật, không mất hay lộ dữ liệu, và đã có hàng việc riêng phải xong trước khi bật.
  file: `pipeline/scripts/so-nam-bang-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **`paths` của E1-E5, E8, E9 thiếu thư viện mà lệnh so và đồng bộ dùng trực tiếp, nên bằng chứng không bị đánh dấu cũ khi chúng đổi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Sau này nếu một phần dùng chung của việc so và đồng bộ bị sửa, hồ sơ này vẫn được coi là còn mới, nên người duyệt có thể không biết cần thử lại năm bảng danh bạ.
  Căn cứ: Không lộ hay mất dữ liệu và người dùng chưa gặp gì ngay, rủi ro chỉ xuất hiện khi có thay đổi sau này, và bổ sung danh sách theo dõi thì rẻ.
  file: `_acceptance/thu-tung-cot-nam-bang-danh-ba/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Dòng bị lượt bỏ sót mà đổi thêm lần nữa trước lần đo sau thì không bị báo; lệnh thoát 0 và nói «không dòng nào bị bỏ sót» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một dòng đã bị đồng bộ bỏ sót mà sau đó lại đổi tiếp trên máy thu thì phép so vẫn báo không sót gì. Số liệu hay đổi như giá hoặc số căn còn lại có thể cũ trên trang mà người trực không được báo.
  Căn cứ: Hậu quả đáng kể vì người trực nhận lời trấn an sai, nhưng không lộ hay mất dữ liệu và lượt chép trọn hằng đêm đưa số về đúng, nên người ký cân nhắc giữa ghi giới hạn và mở việc sửa.
  file: `pipeline/scripts/so-nam-bang-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 - Assertion âm-tính-một-mình: ca «tin cha đổi» của them-xoa không chứng tin cha đã được gửi lại (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài thử cho tình huống tin gốc đổi chưa chứng minh tin ấy thật sự được gửi lại, nên nếu sau này nơi gắn bị mất trong tình huống đó thì có thể không được phát hiện.
  Căn cứ: Chưa thấy lỗi nào trên dữ liệu, chỉ là bài thử yếu ở một tình huống, và bổ sung kiểm chứng sau này rẻ.
  file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 - Tuyên quét LỚP nhưng thiếu số đếm toàn phần: chiều «giá trị khác» của tung-cot được bỏ qua im lặng, không assert số phần tử (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này danh sách giá trị dùng để thử bị thu hẹp, bài thử có thể bỏ qua một kiểu thay đổi của một cột mà vẫn báo đạt.
  Căn cứ: Đây là rủi ro của bài thử trong tương lai, không ảnh hưởng dữ liệu hiện tại và không lộ gì, thêm phép đếm sau này rẻ.
  file: `pipeline/sync-cloud-nam-bang-pg.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
