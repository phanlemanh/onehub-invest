# Review findings: cloud-sync-hong-phai-bao (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Dòng «Đồng bộ cloud» in ở mọi lượt chạy đầy đủ làm đỏ ca VH2-AC-4 của hồ sơ đã ký nhip-song-tach-slo; tới HEAD 2424898e0 vẫn chưa sửa (đã nêu ở vòng 1 và 2)**
  Người dùng thấy gì: Bộ kiểm tra cũ của thước nhịp sống sẽ báo đỏ vì lệnh kiểm độ tươi nay in thêm một dòng về đồng bộ cloud. Người dùng không thấy lỗi trên màn, nhưng lần chấm lại hồ sơ cũ sẽ không qua.
  Căn cứ: Chỉ làm đỏ một bộ kiểm tra nội bộ chứ không làm sai số liệu hay mất dữ liệu, và sửa bằng cách cập nhật bộ kiểm tra cũ sau này vẫn rẻ.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Nới TRAN_10 lên 240 giây nhưng ghi chú trong mã còn «chờ Mạnh duyệt» và trỏ tới sổ không có trên nhánh; expected đã ký của slt-dc-cham-va-giu-khoa-33033 không còn khớp**
  Người dùng thấy gì: Ghi chú trong mã và hồ sơ cũ của một bài kiểm tra khác nói lệch nhau về việc đã duyệt hay chưa và còn ghi con số cũ. Người dùng không bị ảnh hưởng, chỉ người đọc hồ sơ sau này có thể hiểu nhầm.
  Căn cứ: Chỉ là chữ ghi chú lệch, không ảnh hưởng dữ liệu hay chức năng, và có thể chỉnh lại bất cứ lúc nào.
  file: `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Dòng «Đồng bộ cloud» luôn in ở chế độ đầy đủ làm đỏ chắc chắn VH2-AC-4 trong scripts/nhip-song-db.test.mjs; tới HEAD chưa sửa**
  Người dùng thấy gì: Bài kiểm tra cũ của nhịp sống sẽ đỏ, và trên máy thu nó còn có thể đọc nhật ký đồng bộ thật nên kết quả lúc đúng lúc sai. Người dùng không thấy gì, chỉ làm lượt chấm cũ không đáng tin.
  Căn cứ: Không mất dữ liệu và không ảnh hưởng người dùng cuối, chỉ cần chỉnh bài kiểm tra cũ một lần là xong.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Lệnh đầy đủ bỏ mất kết quả «Đồng bộ cloud: hỏng» đã tính và không gửi webhook khi DB local không nối được**
  Người dùng thấy gì: Khi cơ sở dữ liệu máy thu sập, lệnh kiểm đầy đủ chỉ báo không chạy được và không nhắc việc đồng bộ cloud đang hỏng, cũng không gửi cảnh báo. Người dùng vẫn thấy lệnh báo lỗi và có thể chạy riêng lệnh kiểm đồng bộ cloud.
  Căn cứ: Vẫn có tín hiệu lỗi rõ ràng và có lệnh riêng để xem, nên hậu quả nhẹ; sổ đã chấp nhận và để hàng VH18 xử lý.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): AC-8 kiểm WEBHOOK_URL=[] trong hộp không hề đặt WEBHOOK_URL (còn từ vòng 2)**
  Người dùng thấy gì: Bài kiểm tra không phát hiện được nếu bước kiểm tổng thể vô tình để gửi thông báo ra ngoài. Người dùng không thấy khác biệt hiện nay.
  Căn cứ: Chỉ là bài kiểm tra yếu hơn mong muốn, hành vi hiện tại đúng, và sửa tốn công hơn hậu quả.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: wont-fix

- **Hình dạng 6 (gốc cây): AC-8 không phân biệt gốc log với gốc cây, vì trong hộp LOG_ROOT luôn trùng ROOT (còn từ vòng 2)**
  Người dùng thấy gì: Nếu bước kiểm tổng thể chạy từ một bản làm việc phụ và đọc nhầm nhật ký, bài kiểm tra sẽ không bắt được. Người dùng có thể thấy trạng thái đồng bộ cloud sai trong trường hợp hiếm đó.
  Căn cứ: Chỉ xảy ra khi chạy từ bản làm việc phụ, không mất dữ liệu, và người dùng chạy lại từ kho chính là có kết quả đúng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): node giả của AC-8 in dòng chép tay, không rút từ dongCloudSync (còn từ vòng 2)**
  Người dùng thấy gì: Nếu ai đó đổi chữ trong dòng báo hỏng, bước kiểm tổng thể có thể xếp sai mức mà bài kiểm tra vẫn xanh. Hiện người dùng chưa gặp vấn đề này.
  Căn cứ: Các bài kiểm tra khác đã khoá nguyên văn dòng này nên rủi ro thấp, sửa thêm không đáng chi phí.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (không ghim thông điệp): chiều đỏ «đếm cả bước khác» của AC-1 khớp mẫu /xen dòng/ có trong mọi thông điệp của kiemChuoi (còn từ vòng 2)**
  Người dùng thấy gì: Một ca kiểm tra có thể xanh dù lỗi khác với lỗi nó định bắt. Người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ làm một ca kiểm tra kém sắc, các ca kề bên đã ghim đúng, và không có hậu quả với người dùng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (chuỗi có mặt thay vì quan hệ): E9b không nối dòng lệnh in ra với nhật ký của checkout chính (còn từ vòng 2)**
  Người dùng thấy gì: Phép kiểm trên nhật ký thật chỉ xác nhận lệnh in ra một dòng hợp lệ, chưa chứng minh số lượt hỏng in ra đúng với nhật ký đang đọc. Người dùng có thể tin vào con số mà chưa được đối chiếu đầy đủ.
  Căn cứ: Đường đọc nhật ký đã được kiểm riêng nên rủi ro thấp, và có thể bổ sung phép đối chiếu sau mà không đụng dữ liệu.
  file: `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): hai dấu mở job DAU_JOB chép tay, không rút từ cloud-sync.sh, và «đếm riêng» của E9b dùng lại đúng regex của bên đọc**
  Người dùng thấy gì: Nếu công việc đồng bộ đổi cách ghi nhật ký, thước đo có thể bỏ sót lượt hỏng mà các bài kiểm tra vẫn xanh. Khi đó chủ kho có thể không được báo dù đồng bộ đang hỏng.
  Căn cứ: Chỉ xảy ra khi ai đó đổi định dạng nhật ký, và đã nằm ngoài phạm vi hợp đồng là không sửa job đồng bộ; nên ghi lại như hạn chế đã biết.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Thước mới không được cô lập trong các test CLI cũ (trái khuôn SAO_LUU_THU_MUC / NHIP_SONG_THU_MUC); luật giữ đỏ và treo của vòng này còn đổi cả mã thoát của VH2-AC-4 (r2 · tệp đã đổi)**
  Người dùng thấy gì: Một số bài kiểm tra cũ của lệnh kiểm độ tươi có thể báo đỏ hoặc cho kết quả khác nhau tuỳ tình trạng đồng bộ cloud thật trên máy thu. Sản phẩm chạy cho người dùng vẫn đúng, chỉ có phép kiểm tự động dễ báo sai.
  Căn cứ: Người dùng không gặp lỗi trực tiếp, chỉ gây báo đỏ giả cho người phát triển, và sửa bằng một việc nhỏ riêng sau này.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Chế độ đầy đủ nuốt kết quả «Đồng bộ cloud: hỏng» và không gửi webhook khi DB local không nối được, đúng lúc sync-cloud hỏng vì DB local (r2 · tệp đã đổi)**
  Người dùng thấy gì: Khi cơ sở dữ liệu trên máy thu sập, lệnh kiểm đầy đủ chỉ báo không chạy được và không nhắc việc đồng bộ cloud đang hỏng, cũng không gửi báo động. Người dùng vẫn có thể chạy riêng lệnh kiểm đồng bộ cloud để thấy cảnh báo.
  Căn cứ: Lúc DB sập người vận hành đã thấy lỗi rõ ràng ở lệnh đó và có đường chạy riêng để biết tình trạng đồng bộ, nên ghi nhận là hạn chế đã biết.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng «Đồng bộ cloud» luôn in ở chế độ đầy đủ làm đỏ VH2-AC-4 trong scripts/nhip-song-db.test.mjs, tới HEAD vẫn chưa sửa (r2 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tra nhịp sống của nguồn thu S03 sẽ báo đỏ vì lệnh kiểm nay có thêm một dòng đồng bộ cloud. Người dùng không bị ảnh hưởng, chỉ phép kiểm tự động cần cập nhật.
  Căn cứ: Dòng thêm là có chủ đích theo hợp đồng nên chỉ cần chỉnh lại bài kiểm tra cũ, người dùng không mất gì.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): AC-8 kiểm WEBHOOK_URL=[] trong hộp vốn không đặt WEBHOOK_URL (r2 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh được là lệnh soát toàn hệ thống không gửi báo động ra ngoài khi biến báo động đã được đặt sẵn. Nếu có người sửa nhầm, cảnh báo có thể bị gửi dư mỗi lần soát.
  Căn cứ: Hậu quả chỉ là có thể thêm vài tin báo dư, không mất dữ liệu, và dễ phát hiện cùng gỡ về sau.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (gốc cây): AC-8 không phân biệt gốc log với gốc cây, vì trong hộp LOG_ROOT luôn trùng ROOT (r2 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tra chưa phân biệt được việc lệnh soát đọc nhật ký ở thư mục chính hay thư mục làm việc tạm. Nếu sai, lệnh soát chạy từ nhánh làm việc sẽ luôn báo không đo được.
  Căn cứ: Lỗi nếu có chỉ làm dòng đồng bộ cloud hiện không đo được, người dùng thấy ngay và chạy lại từ thư mục chính được.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay vì quan hệ): E9b không nối dòng lệnh in ra với nhật ký của checkout chính (còn từ vòng 1) (r2 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm trên máy thu chỉ xác nhận lệnh có in một dòng đồng bộ cloud, chưa chứng minh số lượt in ra khớp với nhật ký thật. Người dùng có thể thấy số lượt sai mà phép kiểm vẫn xanh.
  Căn cứ: Đường đọc nhật ký đã được ghim bằng phép kiểm khác nên rủi ro thấp và chỉ ảnh hưởng độ tin của bằng chứng.
  file: `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): node giả của AC-8 in dòng chép tay, không rút từ dongCloudSync (còn từ vòng 1) (r2 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này đổi chữ của dòng cảnh báo đồng bộ cloud, lệnh soát toàn hệ thống có thể xếp ca hỏng thành cảnh báo nhẹ mà bài kiểm tra vẫn xanh. Người dùng khi đó sẽ thấy mức báo thấp hơn thực tế.
  Căn cứ: Chỉ xảy ra khi ai đó đổi chữ dòng báo, và chữ này được ghi là giao diện cố định nên khả năng thấp.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): chiều đỏ «đếm cả bước khác» của AC-1 khớp mẫu /xen dòng/ có trong mọi thông điệp của kiemChuoi (r2 · tệp đã đổi)**
  Người dùng thấy gì: Một ca kiểm tra chưa chứng minh chắc là nó đỏ đúng vì lý do đếm nhầm bước phụ. Người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ là độ chặt của bài kiểm tra, các ca kề bên đã phủ phần chính, sửa tốn công mà lợi ích rất nhỏ.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Lệnh đầy đủ check-freshness luôn in thêm dòng «Đồng bộ cloud», làm đỏ chắc chắn test hồi quy VH2-AC-4 trong scripts/nhip-song-db.test.mjs (chưa sửa) (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một bài kiểm tra cũ của nhịp sống DB sẽ báo đỏ vì lệnh kiểm độ tươi nay in thêm một dòng. Bài kiểm tra này nằm ngoài lượt chấm chung nên hồi quy có thể không ai thấy.
  Căn cứ: Không ảnh hưởng người dùng cuối nhưng làm một lưới an toàn cũ báo đỏ sai và dễ bị bỏ sót; sửa rẻ, nên mở việc riêng để chỉnh bài kiểm tra.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Lượt có dòng «sync bắt đầu» nhưng bị giết trước dòng JOB STEP bị bỏ lặng lẽ, và giờ cũ của nó gán nhầm cho lượt chết sớm kế tiếp (r1 · tệp đã đổi)**
  Người dùng thấy gì: Hiếm khi, nếu máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính giờ cũ hoặc bỏ sót. Cảnh báo đồng bộ cloud hỏng khi đó đến muộn hoặc không đến.
  Căn cứ: Chỉ xảy ra khi job bị giết đúng lúc và chỉ làm cảnh báo trễ chứ không mất dữ liệu; lượt hỏng kế tiếp vẫn bắt được, nên ghi thành giới hạn đã biết là đủ.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E8 có thể đạt khi ca dương bị bỏ qua, chỉ còn ca đột biến chạy (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trên máy có sẵn node ở thư mục hệ thống, bài kiểm tra audit-all có thể báo đạt dù phần chính của nó bị bỏ qua. Người dùng không thấy gì, nhưng cổng nghiệm thu có thể tin nhầm.
  Căn cứ: Máy thu thật hiện không rơi vào trường hợp này và người dùng không bị ảnh hưởng; chỉ là lưới kiểm lỏng hơn mong muốn, ghi lại để ai đổi máy chạy thì biết.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chế độ đầy đủ luôn in thêm dòng «Đồng bộ cloud», làm đỏ chắc chắn test hồi quy VH2-AC-4 trong scripts/nhip-song-db.test.mjs. Các test CLI cũ cũng không được cô lập CLOUD_SYNC_LOG (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tra nhịp sống của DB sẽ báo đỏ chắc chắn vì có thêm dòng đồng bộ cloud, và kết quả còn phụ thuộc nhật ký thật trên máy thu. Người vận hành thấy kiểm tra đỏ dù hệ thống không hỏng.
  Căn cứ: Chỉ làm đỏ bài kiểm tra chứ không ảnh hưởng dữ liệu hay người dùng cuối, và sửa rẻ bằng cách cô lập nhật ký trong các bài kiểm tra cũ.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

- **Bộ dựng lượt tự viết regex riêng cho nhật ký cloud-sync, trong khi scripts/lib/canh-bao/doc-nguon.mjs đã có bộ khớp cho cùng nhật ký (r1 · tệp đã đổi)**
  Người dùng thấy gì: Hai chỗ đọc cùng một nhật ký có thể hiểu khác nhau nếu sau này định dạng dòng nhật ký đổi, dẫn tới báo sai hoặc bỏ sót lỗi đồng bộ.
  Căn cứ: Hiện chưa gây sai lệch nào cho người dùng, chỉ là rủi ro về sau và sẽ được xử lý tự nhiên khi nối vào bộ cảnh báo ở hàng kế tiếp.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **paths của E6, E7, E9 thiếu scripts/lib/canh-bao/doc-nguon.mjs, dù đường đo phụ thuộc docDuoi trong tệp đó (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu ai đó sửa phần đọc nhật ký dùng chung, bằng chứng nghiệm thu cũ vẫn được coi là còn hiệu lực dù chưa chạy lại.
  Căn cứ: Không ảnh hưởng người dùng, chỉ làm hồ sơ nghiệm thu có thể lỗi thời trong trường hợp hiếm và dễ bổ sung sau.
  file: `_acceptance/cloud-sync-hong-phai-bao/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Ca chính của HT27-AC-8 bị t.skip nhưng vẫn thoát 0, nên E8 báo đạt dù chưa kiểm gì (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trên một máy lạ có node cài sẵn ở thư mục hệ thống, bước kiểm audit có thể báo đạt dù thực tế chưa được kiểm.
  Căn cứ: Chưa xảy ra trên máy nào đang dùng và chỉ ảnh hưởng độ tin cậy của bằng chứng, không ảnh hưởng người dùng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Lượt chết sớm có thể nhận giờ «sync bắt đầu» cũ của một lượt bị giết trước đó, thay vì giờ lượt kế tiếp (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trong tình huống hiếm máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính sai giờ và không được đếm, nên cảnh báo đỏ có thể đến muộn hoặc không đến.
  Căn cứ: Cần đúng chuỗi sự cố hiếm, hậu quả chỉ là cảnh báo chậm và các lượt hỏng liên tiếp sau đó vẫn sẽ kích hoạt báo.
  file: `scripts/check-freshness.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): node giả của AC-8 in dòng chép tay thay vì dòng rút từ dongCloudSync (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu chữ của dòng báo đồng bộ cloud bị sửa, bài kiểm tra audit vẫn có thể xanh dù báo cáo audit thật xếp sai mức.
  Căn cứ: Rủi ro nhỏ vì các bài kiểm tra khác đã ghim nguyên văn dòng, chi phí sửa không tương xứng.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (kiểm chuỗi có mặt trong khi lời hứa là quan hệ): E9b không nối dòng lệnh in ra với tệp nhật ký của checkout chính (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm chưa chứng minh chặt rằng lệnh đọc đúng tệp nhật ký của kho chính, có thể đọc nhầm một tệp nhật ký khác mà vẫn qua.
  Căn cứ: Hiện chưa có tệp nhật ký nhầm nào tồn tại nên không gây sai lệch, chỉ là kiểm tra lỏng hơn mức lý tưởng.
  file: `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Dòng «Đồng bộ cloud» luôn được in ở chế độ đầy đủ, làm đỏ test hồi quy VH2-AC-4 (nhip-song-db.test.mjs) trong suite scripts (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tự động cũ của tính năng nhịp sống dữ liệu sẽ báo đỏ vì lệnh kiểm độ tươi nay có thêm một dòng «Đồng bộ cloud». Tính năng mới vẫn chạy đúng, nhưng bộ kiểm chung báo đỏ làm người gộp khó tin kết quả.
  Căn cứ: Đây là lỗi bộ kiểm cũ chưa theo kịp dòng mới chứ không phải người dùng nhìn thấy sai kết quả; sửa rẻ, nhưng cho tới khi sửa thì bộ kiểm chung đỏ và có thể chặn gộp.
  file: `scripts/check-freshness.mjs`
  severity: high
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
