# Review findings: thu-tung-cot-nam-bang-danh-ba (round 2)

## Trong hợp đồng

- **Báo «bỏ sót» oan (LỆCH, thoát 1) khi dòng đổi, đổi về rồi đổi lại, dù mọi lượt đồng bộ ở giữa đều gửi đúng; lệnh so không dùng run_id của dòng sổ** — `pipeline/scripts/so-nam-bang-cloud.mjs:136` · medium · AC: AC-4
  `sot` (dòng 138) chỉ so băm của cặp [băm máy thu, băm sổ] với lần đo trước. Chú thích dòng 135 nói «dòng đổi đi rồi đổi lại thì sổ đã khác, không bị nhận nhầm là bỏ sót». Điều đó sai khi giữa hai lần đo có từ hai lượt đồng bộ, vì sổ cũng có thể quay về giá trị cũ.  Kịch bản, không lượt nào bỏ sót: 1. Lần đo 1 ở lượt L1: sổ = A, máy thu = B, nhớ cặp (B, A). 2. L2 gửi B, sổ = B. 3. Máy thu về A, L3 gửi A, sổ = A. 4. Máy thu lại thành B. 5. Lần đo 2 ở L3 thấy đúng cặp (B, A), in «LỆCH <bảng>: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước», thoát 1.  Đã chạy `soNamBang` và `inKetQua` thật với hai phía giả `doGia` của bộ thử, đưa đúng trạng thái cuối ấy (L1 rồi L3, may=1, so=0): ra `lech` có dòng «bỏ sót», mã 1.  Vì sao là lỗi: - AC-4 ghi «Dòng đổi thật giữa hai lần đo, kể cả đổi hai lần hay đổi lại, không bị nói là bỏ sót». - Đầu tệp (dòng 12-14) và mục Out of scope của hợp đồng chỉ nhận ca oan «mà không lượt nào bắt được». Ca này các lượt đều bắt được và đều gửi, nên không nằm trong giới hạn đã khai. - Dễ gặp ở cột dao động như `inventory_available`, `sales_status` hay dải diện tích, khi hai lần đo cách nhau nhiều lượt.  `ngo` (dòng 139) mắc cùng lỗi: sổ về giá trị cũ sau khi đã được ghi thì lệnh vẫn nói «lượt ở giữa không ghi gì cho chúng», thoát 4 oan.  Ca HT109/khong-bao-oan không bắt được vì chỉ chạy một lượt giữa hai lần đo, nên sổ chưa kịp quay về giá trị cũ.  Hướng sửa: `ghiSo` ghi `run_id` mới cho mỗi dòng nó gửi, và câu đọc sổ ở dòng 70 đã chạm cột này nhưng chỉ dùng để đếm `gui`. Đưa `run_id` của dòng sổ vào phần nhớ (băm dòng và băm sổ) thì phân biệt được «sổ không được ghi lại» với «sổ được ghi lại về giá trị cũ». Thêm ca thử có hai lượt ở giữa.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đầu tệp lệnh so và hợp đồng tả thiếu trường mới «băm sổ» của tệp nhớ**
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
