# Review findings: ops-cloud-hien-s03 (vòng 2)

## Trong hợp đồng

Không có phát hiện nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khai cloud-attention.ts vào SCAN_FILES chưa phủ hết chữ của tệp: tên các phần «chưa đo được» vẫn không được quét nhãn**
  Người dùng thấy gì: Tên các phần «chưa đo được» trên khung «Cần chú ý» không được tự động soát từ ngữ. Sau này có chữ sai từ vựng hay tiếng Anh lọt vào đó thì người vận hành sẽ thấy mà không có gì báo trước.
  Căn cứ: Hiện chưa thấy chữ nào sai, không mất hay lộ dữ liệu, chỉ là lưới soát chữ còn hở và bù sau được với chi phí thấp.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2+3 — Fixture viết tay phá quan hệ giữa các giờ: ca «bản tin 44 phút» (AC-3) không bắt được lỗi tính tuổi nhịp theo giờ xem, bản phá phải cộng tay 44**
  Người dùng thấy gì: Bài thử chưa chắc chắn bắt được trường hợp trang báo «Dò trễ» oan chỉ vì bản tin đã hơi cũ. Nếu sau này lỗi ấy bị đưa vào, người vận hành có thể thấy kênh bị báo trễ dù máy thu vẫn dò đúng giờ.
  Căn cứ: Chưa thấy trang chạy sai, không mất hay lộ dữ liệu, nhưng đây là lớp bảo vệ còn hở cho một lời hứa đã ghi nên cần ghi lại để sửa sau, chi phí thấp.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 — Đối chứng đỏ không phải lỗi đã tuyên: bản phá AC-2 ép `connected: false` thay vì chỉ bỏ điều kiện nối**
  Người dùng thấy gì: Phần chứng minh rằng kênh đang nối không bị ghi «đứt từ» yếu hơn lời mô tả. Người dùng hiện không thấy khác gì.
  Căn cứ: Theo chính finding, trang vẫn hiển thị đúng và còn một phép kiểm khác giữ điều kiện này, nên hậu quả nhẹ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm-tính-một-mình: «0 Mọi thứ ổn» ở các ca 2-8 của AC-5 luôn đúng trên bản tin gốc `tin.noi`**
  Người dùng thấy gì: Bài thử chưa thật sự chứng minh rằng bản tin hỏng tín hiệu kênh thì trang không ghi «Mọi thứ ổn». Nếu sau này lỗi ấy xuất hiện, người vận hành có thể tưởng mọi thứ ổn trong khi không biết kênh ra sao.
  Căn cứ: Chưa thấy trang chạy sai và phép kiểm đầu vào ở phần danh sách vẫn có, nhưng lời hứa không báo ổn oan là quan trọng nên nên ghi lại và sửa sau, chi phí thấp.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — Assert «chuỗi có mặt» trong khi lời hứa là quan hệ một đầu vào hỏng → ĐÚNG tên phần ấy (AC-6)**
  Người dùng thấy gì: Bài thử không phát hiện được nếu trang kể thừa các phần «chưa đo được» khi chỉ một phần bị thiếu. Người vận hành khi đó có thể đi kiểm nhầm chỗ.
  Căn cứ: Hậu quả nếu xảy ra chỉ là thông báo rộng hơn cần thiết, không che việc hỏng và không mất dữ liệu.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — Tuyên phủ «từng cảnh báo» và «0 badge từ hai cảnh báo» nhưng chỉ có điểm-case cả hai cờ cùng bật**
  Người dùng thấy gì: Trường hợp chỉ có một trong hai cảnh báo (im lặng hoặc lệch danh sách) chưa được thử ở khung «Ống S03». Nếu trang bỏ sót dòng cảnh báo lúc đó, người vận hành sẽ không biết đã có cảnh báo trong 24 giờ qua.
  Căn cứ: Chưa thấy trang chạy sai, cảnh báo này chỉ là dòng nhắc và trạng thái thật vẫn xem được ở máy thu, thêm ca thử sau rất rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — Tuyên quét chữ của cloud-attention.ts nhưng bộ rút chuỗi không thấy tên các phần chưa đo**
  Người dùng thấy gì: Tên các phần «chưa đo được» in đầu khung «Cần chú ý» không được tự động soát từ ngữ, dù hồ sơ ghi là đã soát. Chữ sai từ vựng thêm vào sau này sẽ đến thẳng người vận hành.
  Căn cứ: Chỉ ảnh hưởng cách dùng từ, không ảnh hưởng số liệu hay dữ liệu, và bổ sung sau được với chi phí thấp.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm-tính-một-mình: `conLai` không kiểm vùng tồn tại trước khi `doesNotMatch`**
  Người dùng thấy gì: Nếu thông báo «Phần còn lại của trang chưa có số trên máy chủ» biến mất khi đã có bản tin, bài thử có thể không nhận ra. Người vận hành khi đó không được nhắc rằng một số phần còn thiếu số.
  Căn cứ: Khả năng xảy ra thấp và hậu quả chỉ là thiếu một dòng nhắc, không che trạng thái kênh đứt.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 — Assertion âm-tính-một-mình: «0 xanh» trong danh sách «Cần chú ý» không thể đỏ**
  Người dùng thấy gì: Một phép kiểm «không có màu xanh» trong khung «Cần chú ý» không có tác dụng thật. Người dùng hiện không bị ảnh hưởng gì.
  Căn cứ: Khung này hiện không có cách nào tô xanh, nên công sửa lớn hơn lợi ích thấy được.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 — Dòng nhật ký cổng viết tay theo khuôn bên đọc, không phải dòng bên ghi sinh ra**
  Người dùng thấy gì: Bài thử dùng dòng nhật ký tự viết, không giống hẳn dòng máy thu thật ghi ra. Nếu cách ghi nhật ký đổi, trang có thể ngừng báo đúng trạng thái kênh mà bài thử vẫn báo đạt.
  Căn cứ: Hiện các dòng vẫn mang đúng dấu hiệu mà trang cần, và bước đối chiếu trên dữ liệu thật sau khi gộp sẽ lộ sai lệch, nên ghi lại là đủ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Chú thích mã nói ống S03 không dựng trên cloud, nay sai (r1)**
  Người dùng thấy gì: Người dùng không thấy khác gì. Chỉ người bảo trì sau này có thể hiểu nhầm số của khung Ống S03 lấy từ đâu.
  Căn cứ: Không ảnh hưởng màn hình hay dữ liệu, chỉ là ghi chú nội bộ lỗi thời, sửa kèm lần chạm sau cũng được.
  file: `app/src/components/ops/collections/collections-content.tsx`
  severity: low
  Đề xuất: wont-fix

- **Nhãn UI mới không có trong CONTEXT.md, định nghĩa «Tín hiệu sống» trái với hành vi mới (r1)**
  Người dùng thấy gì: Người vận hành thấy chữ «Dò trễ» và «Chưa kết luận được» mà bảng từ vựng chung chưa giải nghĩa. Bảng ấy còn nói tín hiệu quá hạn nghĩa là kênh đứt, khác với điều trang đang hiện.
  Căn cứ: Trang hiện đúng theo tiêu chí đã duyệt và không lộ hay mất dữ liệu; phần lệch là tài liệu từ vựng, bổ sung sau rất rẻ.
  file: `app/src/components/ops/collections/cloud-attention.ts`
  severity: low
  Đề xuất: known-limits

- **Ca thử AC-3 phụ thuộc đồng hồ thật, biên chỉ 60 giây và khoảng 30 giây (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Khi máy chạy chậm, bài kiểm tự động có thể báo hỏng oan và phải chạy lại.
  Căn cứ: Hậu quả nhẹ, chỉ gây mất thời gian chạy lại, chưa đo thấy xảy ra.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Chiều đỏ của AC-2 là giả: bản phá ép connected=false chứ không «bỏ điều kiện connected=false» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Hiện kênh đang nối không bị hiện giờ đứt cũ. Nhưng bài kiểm không chứng minh được sẽ bắt lỗi đó nếu sau này nó quay lại, dù hồ sơ ghi là bắt được.
  Căn cứ: Người dùng chưa gặp lỗi và vẫn còn một phép kiểm khác giữ điều kiện này, nhưng người ký nên biết bằng chứng yếu hơn lời mô tả.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hàm lùi bản tin không lùi mốc trong `health`, nên ca «44 phút» của AC-3 không phân biệt được tuổi nhịp lúc đo với tuổi theo giờ xem (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm cho bản tin 44 phút tuổi dùng giờ không giống thật nên khó bắt lỗi báo trễ oan. Một ảnh chụp mẫu cũng hiện giờ tín hiệu cuối muộn hơn giờ máy thu ngừng đẩy số.
  Căn cứ: Không ảnh hưởng người dùng thật, chỉ làm yếu bằng chứng và gây khó hiểu khi xem ảnh mẫu; sửa sau rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Nguồn «Chưa khai SLO» (no-slo) không được tính là phần chưa đo, danh sách vẫn ghi «Mọi thứ ổn · Nguồn trong hạn» (r1)**
  Người dùng thấy gì: Nếu có nguồn đang chạy mà chưa đặt hạn cập nhật, trang vẫn có thể ghi «Mọi thứ ổn» và «Nguồn trong hạn» dù không ai theo dõi nguồn đó trễ hay không.
  Căn cứ: Có thể làm người vận hành yên tâm nhầm, nhưng chỉ khi có nguồn bật mà chưa đặt hạn, điều chưa được xác nhận là đang xảy ra; không mất hay lộ dữ liệu.
  file: `app/src/components/ops/collections/cloud-attention.ts`
  severity: low
  Đề xuất: known-limits

- **Khung ống in «0 tin thấy, 0 đẩy, 0 nhận» như số đã đo khi lần đọc funnel hỏng (r1)**
  Người dùng thấy gì: Khi việc đọc số trên máy chủ lỗi thoáng qua, khung Ống S03 có thể ghi 0 tin trong 7 ngày như số thật, khiến người vận hành tưởng ống không nhận được gì.
  Căn cứ: Hiếm và tải lại trang sau ít lâu thường hết, không mất dữ liệu; cách nuốt lỗi này có từ trước và ô số trên cùng cũng chịu chung.
  file: `app/src/components/ops/collections/pipe-panels.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2+3 — Fixture viết tay không khớp bên ghi, làm mất quan hệ giữa các giờ: ca «bản tin 44 phút» (AC-3) không bắt được lỗi tính tuổi nhịp theo giờ xem, bản phá phải cộng tay 44 mới đỏ (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trang hiện chưa được chứng minh là sai, nhưng nếu sau này nó báo trễ oan cho bản tin hơi cũ thì bài kiểm này sẽ không phát hiện.
  Căn cứ: Người dùng chưa gặp lỗi; rủi ro là bằng chứng yếu hơn lời mô tả, sửa bài kiểm sau khá rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm-tính-một-mình: «0 Mọi thứ ổn» ở ca 2-8 của AC-5 luôn đúng, vì bản tin gốc `tin.noi` không bao giờ ra «Mọi thứ ổn» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm không chứng minh được rằng bản tin hỏng sẽ không bao giờ khiến trang ghi «Mọi thứ ổn».
  Căn cứ: Chưa thấy trang hiện sai, nhưng lời hứa này là trọng tâm của tính năng nên nên ghi rõ phần bằng chứng còn thiếu.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — Assert «chuỗi có mặt» trong khi lời hứa là quan hệ đầu vào → ĐÚNG tên phần ấy (AC-6) (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này trang kể thừa các phần chưa đo được và chỉ người vận hành đi kiểm sai chỗ, bài kiểm vẫn báo đạt.
  Căn cứ: Chưa có lỗi người dùng nhìn thấy, chỉ là lưới kiểm thưa; siết sau rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — Tuyên phủ «từng cảnh báo» nhưng chỉ có điểm-case cả hai cờ cùng bật hoặc cùng tắt (AC-7) (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trường hợp chỉ có một trong hai cảnh báo 24 giờ chưa được kiểm trên khung Ống S03, nên nếu dòng cảnh báo bị mất hay sai thì không ai được báo.
  Căn cứ: Cảnh báo này chỉ là dòng chữ tham khảo, chưa thấy hiện sai, bổ sung ca thử sau rất rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Đối chứng đỏ không phải lỗi đã tuyên: bản phá AC-2 ép mọi kênh thành «đứt» thay vì chỉ bỏ điều kiện nối (r1 · tệp đã đổi)**
  Người dùng thấy gì: Hồ sơ nói bài kiểm bắt được lỗi hiện giờ đứt cũ trên kênh đang nối, nhưng phép kiểm ở mức trang thực ra không bắt đúng lỗi đó.
  Căn cứ: Trang đang hiện đúng và còn một phép kiểm khác giữ điều này; chỉ cần ghi nhận để không tin quá vào bằng chứng.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm-tính-một-mình: «0 xanh» trong danh sách «Cần chú ý» không có đối chứng dương (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng vì khung «Cần chú ý» hiện không có chỗ nào tô xanh.
  Căn cứ: Khung này không có trạng thái xanh nào nên thêm đối chứng tốn công mà lợi ích gần như không có.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 — Assertion âm-tính-một-mình: `conLai` không kiểm vùng có tồn tại trước khi `doesNotMatch` (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu hộp ghi chú «Phần còn lại của trang chưa có số» biến mất, bài kiểm vẫn báo đạt và người xem không còn biết phần nào chưa có số.
  Căn cứ: Hiện chưa xảy ra, hậu quả nhẹ và sửa bài kiểm sau rất rẻ.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — Dòng nhật ký cổng viết tay theo khuôn bên đọc, không phải dòng bên ghi thật sinh ra (r1 · tệp đã đổi)**
  Người dùng thấy gì: Hiện trang đọc đúng nhật ký thật. Nếu bên ghi đổi cách viết, bài kiểm có thể vẫn báo đạt trong khi trang không còn thấy cảnh báo.
  Căn cứ: Chưa có lỗi sản phẩm, rủi ro chỉ xuất hiện khi bên ghi thay đổi, mà vòng này không sửa bên ghi.
  file: `app/tests/kenh-s03-tren-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/10 lỗi rơi vào file không bộ đo nào phủ (app/tests/ops-nhan/visible-strings.ts) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
