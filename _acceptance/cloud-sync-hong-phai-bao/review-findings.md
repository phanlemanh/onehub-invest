# Review findings: cloud-sync-hong-phai-bao (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh đầy đủ check-freshness luôn in thêm dòng «Đồng bộ cloud», làm đỏ chắc chắn test hồi quy VH2-AC-4 trong scripts/nhip-song-db.test.mjs (chưa sửa)**
  Người dùng thấy gì: Một bài kiểm tra cũ của nhịp sống DB sẽ báo đỏ vì lệnh kiểm độ tươi nay in thêm một dòng. Bài kiểm tra này nằm ngoài lượt chấm chung nên hồi quy có thể không ai thấy.
  Căn cứ: Không ảnh hưởng người dùng cuối nhưng làm một lưới an toàn cũ báo đỏ sai và dễ bị bỏ sót; sửa rẻ, nên mở việc riêng để chỉnh bài kiểm tra.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Lượt có dòng «sync bắt đầu» nhưng bị giết trước dòng JOB STEP bị bỏ lặng lẽ, và giờ cũ của nó gán nhầm cho lượt chết sớm kế tiếp**
  Người dùng thấy gì: Hiếm khi, nếu máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính giờ cũ hoặc bỏ sót. Cảnh báo đồng bộ cloud hỏng khi đó đến muộn hoặc không đến.
  Căn cứ: Chỉ xảy ra khi job bị giết đúng lúc và chỉ làm cảnh báo trễ chứ không mất dữ liệu; lượt hỏng kế tiếp vẫn bắt được, nên ghi thành giới hạn đã biết là đủ.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E8 có thể đạt khi ca dương bị bỏ qua, chỉ còn ca đột biến chạy**
  Người dùng thấy gì: Trên máy có sẵn node ở thư mục hệ thống, bài kiểm tra audit-all có thể báo đạt dù phần chính của nó bị bỏ qua. Người dùng không thấy gì, nhưng cổng nghiệm thu có thể tin nhầm.
  Căn cứ: Máy thu thật hiện không rơi vào trường hợp này và người dùng không bị ảnh hưởng; chỉ là lưới kiểm lỏng hơn mong muốn, ghi lại để ai đổi máy chạy thì biết.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chế độ đầy đủ luôn in thêm dòng «Đồng bộ cloud», làm đỏ chắc chắn test hồi quy VH2-AC-4 trong scripts/nhip-song-db.test.mjs. Các test CLI cũ cũng không được cô lập CLOUD_SYNC_LOG (r1)**
  Người dùng thấy gì: Bộ kiểm tra nhịp sống của DB sẽ báo đỏ chắc chắn vì có thêm dòng đồng bộ cloud, và kết quả còn phụ thuộc nhật ký thật trên máy thu. Người vận hành thấy kiểm tra đỏ dù hệ thống không hỏng.
  Căn cứ: Chỉ làm đỏ bài kiểm tra chứ không ảnh hưởng dữ liệu hay người dùng cuối, và sửa rẻ bằng cách cô lập nhật ký trong các bài kiểm tra cũ.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Bộ dựng lượt tự viết regex riêng cho nhật ký cloud-sync, trong khi scripts/lib/canh-bao/doc-nguon.mjs đã có bộ khớp cho cùng nhật ký (r1)**
  Người dùng thấy gì: Hai chỗ đọc cùng một nhật ký có thể hiểu khác nhau nếu sau này định dạng dòng nhật ký đổi, dẫn tới báo sai hoặc bỏ sót lỗi đồng bộ.
  Căn cứ: Hiện chưa gây sai lệch nào cho người dùng, chỉ là rủi ro về sau và sẽ được xử lý tự nhiên khi nối vào bộ cảnh báo ở hàng kế tiếp.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **paths của E6, E7, E9 thiếu scripts/lib/canh-bao/doc-nguon.mjs, dù đường đo phụ thuộc docDuoi trong tệp đó (r1)**
  Người dùng thấy gì: Nếu ai đó sửa phần đọc nhật ký dùng chung, bằng chứng nghiệm thu cũ vẫn được coi là còn hiệu lực dù chưa chạy lại.
  Căn cứ: Không ảnh hưởng người dùng, chỉ làm hồ sơ nghiệm thu có thể lỗi thời trong trường hợp hiếm và dễ bổ sung sau.
  file: `_acceptance/cloud-sync-hong-phai-bao/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Ca chính của HT27-AC-8 bị t.skip nhưng vẫn thoát 0, nên E8 báo đạt dù chưa kiểm gì (r1)**
  Người dùng thấy gì: Trên một máy lạ có node cài sẵn ở thư mục hệ thống, bước kiểm audit có thể báo đạt dù thực tế chưa được kiểm.
  Căn cứ: Chưa xảy ra trên máy nào đang dùng và chỉ ảnh hưởng độ tin cậy của bằng chứng, không ảnh hưởng người dùng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Lượt chết sớm có thể nhận giờ «sync bắt đầu» cũ của một lượt bị giết trước đó, thay vì giờ lượt kế tiếp (r1)**
  Người dùng thấy gì: Trong tình huống hiếm máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính sai giờ và không được đếm, nên cảnh báo đỏ có thể đến muộn hoặc không đến.
  Căn cứ: Cần đúng chuỗi sự cố hiếm, hậu quả chỉ là cảnh báo chậm và các lượt hỏng liên tiếp sau đó vẫn sẽ kích hoạt báo.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): node giả của AC-8 in dòng chép tay thay vì dòng rút từ dongCloudSync (r1)**
  Người dùng thấy gì: Nếu chữ của dòng báo đồng bộ cloud bị sửa, bài kiểm tra audit vẫn có thể xanh dù báo cáo audit thật xếp sai mức.
  Căn cứ: Rủi ro nhỏ vì các bài kiểm tra khác đã ghim nguyên văn dòng, chi phí sửa không tương xứng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (kiểm chuỗi có mặt trong khi lời hứa là quan hệ): E9b không nối dòng lệnh in ra với tệp nhật ký của checkout chính (r1)**
  Người dùng thấy gì: Phép kiểm chưa chứng minh chặt rằng lệnh đọc đúng tệp nhật ký của kho chính, có thể đọc nhầm một tệp nhật ký khác mà vẫn qua.
  Căn cứ: Hiện chưa có tệp nhật ký nhầm nào tồn tại nên không gây sai lệch, chỉ là kiểm tra lỏng hơn mức lý tưởng.
  file: `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Dòng «Đồng bộ cloud» luôn được in ở chế độ đầy đủ, làm đỏ test hồi quy VH2-AC-4 (nhip-song-db.test.mjs) trong suite scripts (r1)**
  Người dùng thấy gì: Bộ kiểm tự động cũ của tính năng nhịp sống dữ liệu sẽ báo đỏ vì lệnh kiểm độ tươi nay có thêm một dòng «Đồng bộ cloud». Tính năng mới vẫn chạy đúng, nhưng bộ kiểm chung báo đỏ làm người gộp khó tin kết quả.
  Căn cứ: Đây là lỗi bộ kiểm cũ chưa theo kịp dòng mới chứ không phải người dùng nhìn thấy sai kết quả; sửa rẻ, nhưng cho tới khi sửa thì bộ kiểm chung đỏ và có thể chặn gộp.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
