# Review findings: do-mot-can-nha (round 1)

## Trong hợp đồng

- **dungTheoMuc mức căn: tầng của người nhập không đọc được vẫn tính là đúng khi máy không có tầng** — `pipeline/do-mot-can-nha.mjs:157` · low · AC: AC-3
  Nhánh mức 'can' so sánh `chuanTang(String(nhap.floor)) === chuanTang(String(nguoi.floor))` mà không có chặn `!== null` như nhánh trục (dòng 155). chuanTang trả null cho chuỗi không đọc được. Khi tầng máy gắn là null, chuanTang('null') ra null; nếu người ghi một tầng không đọc được (ví dụ «trệt», «PH»), vế phải cũng ra null, nên null === null cho true và thẻ được tính 'gắn đúng'. Hai tầng khác nhau mà cùng không đọc được cũng bị coi là khớp. Cần thêm điều kiện `chuanTang(String(nhap.floor)) !== null`, giống cách đã làm với trục.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chú thích JSDoc của khối GT4 bị đẩy lên đầu hàm MotCanNhaKhoi**
  Người dùng thấy gì: Người dùng không thấy gì khác trên màn hình. Chỉ người đọc mã thấy mô tả của khối này nằm nhầm chỗ.
  Căn cứ: Không ảnh hưởng người dùng và không mất dữ liệu; sửa lúc nào cũng rẻ nên không cần mở việc riêng.
  file: `app/src/app/ops/quality/page.tsx`
  severity: low
  Đề xuất: wont-fix

- **cheChuThe chép luật che SĐT/URL từ agent nhưng thiếu test giữ hai bản khớp nhau**
  Người dùng thấy gì: Hôm nay thẻ cặp che số điện thoại đúng. Nếu sau này luật che ở nơi khác được sửa mà bản này không sửa theo, hai loại thẻ có thể che khác nhau và không ai được báo.
  Căn cứ: Chưa có hậu quả với người dùng lúc này; rủi ro chỉ phát sinh khi luật che đổi, nên ghi lại để người đổi luật nhớ sửa cả hai chỗ.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: low
  Đề xuất: known-limits

- **dung-thu.mjs DROP/CREATE DATABASE trên bất kỳ máy chủ nào DATABASE_URL trỏ tới, không chặn máy ngoài**
  Người dùng thấy gì: Công cụ dựng cơ sở dữ liệu thử có thể xoá và tạo lại dữ liệu trên máy chủ khác nếu ai đó trỏ nhầm cấu hình. Người dùng cuối không bị ảnh hưởng, nhưng người vận hành có thể mất dữ liệu ở nơi trỏ nhầm.
  Căn cứ: Hậu quả có thể nặng (mất dữ liệu không lùi được) nhưng chỉ khi chạy tay với cấu hình sai; chỉ là công cụ nghiệm thu nên ghi cảnh báo là đủ.
  file: `_acceptance/do-mot-can-nha/rang/dung-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **BangLat trả null khi lát rỗng, vùng dữ liệu không có trạng thái rỗng như khối anh em**
  Người dùng thấy gì: Khi chọn một lát không có số nào, khung hiện trống trơn, không có chữ giải thích. Người xem có thể tưởng trang hỏng.
  Căn cứ: Chỉ làm khó hiểu chứ không mất hay sai dữ liệu, người xem tải lại hoặc chọn lát khác là xong; hiếm gặp vì dữ liệu mới luôn có ô chưa gắn.
  file: `app/src/components/ops/quality/mot-can-nha-bang.tsx`
  severity: low
  Đề xuất: known-limits

- **viTriTin không lấy được dự án/toà/trục của tin đã nghỉ, nên lát «rời chào» dồn hết vào ô chua-gan**
  Người dùng thấy gì: Ở số đo độ trễ tin ngừng rao, mọi tin đã rời chào đều bị tính là «chưa gắn» khi xem theo dự án hoặc toà. Người xem thấy số trông đủ nhưng không biết dự án hay toà nào có tin nghỉ chậm.
  Căn cứ: Số hiện ra sai lệch mà không có cảnh báo nên dễ bị tin nhầm, nhưng chỉ là chiều xem chi tiết, tổng chung vẫn đúng; sửa cần đổi nguồn đọc vị trí nên đáng làm thành việc riêng.
  file: `pipeline/do-mot-can-nha.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình 5 (tuyên quét lớp, chỉ có điểm-case): ma trận lát AC-7 dựng động từ đầu ra, không viết trước, chỉ chặn mt.length >= 10**
  Người dùng thấy gì: Nếu sau này một dòng số đo biến mất khỏi kết quả, bài kiểm tra có thể vẫn báo xanh. Người xem trang chất lượng có thể thiếu một chỉ số mà không ai hay.
  Căn cứ: Không làm sai gì hôm nay, chỉ giảm độ tin của lưới an toàn; ghi lại và siết khi có đợt sửa phần này.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): ngày D-4 «chưa soát» ở AC-10 được UPDATE tay theo đúng điều kiện duong-do.sql đọc**
  Người dùng thấy gì: Bài kiểm tra chuỗi ngày liên tiếp dùng dữ liệu sửa tay nên chưa chứng minh câu đo khớp với dòng mà hệ thống thật ghi. Nếu hai bên lệch, bộ đếm «bảy ngày liên tiếp» có thể đếm sai.
  Căn cứ: Rủi ro nằm ở độ tin của phép đo sống, không làm mất dữ liệu; có thể kiểm lại khi đo trên dữ liệu thật.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo chỉ dẫn thay vì đầu ra): «--thu không ghi» và «mã thoát» được chứng bằng regex trên mã nguồn main()**
  Người dùng thấy gì: Bài kiểm tra chưa chạy lệnh thật để xác nhận chế độ thử không ghi gì. Nếu về sau lệnh lỡ ghi ở chế độ thử, bài kiểm tra có thể không bắt được.
  Căn cứ: Hôm nay lệnh chạy đúng, chỉ thiếu bảo chứng chắc; ghi lại và để người sửa lệnh này sau chạy tay kiểm.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo chỉ dẫn thay vì đầu ra): ca «loader ném lỗi → Alert + Thử lại» chỉ grep văn bản page.tsx và region-error.tsx**
  Người dùng thấy gì: Chưa có bài kiểm tra nào thật sự làm số đo lỗi rồi nhìn màn hình. Nếu màn lỗi hỏng, người xem có thể thấy trang trống thay vì nút Thử lại.
  Căn cứ: Chỉ ảnh hưởng khi có lỗi và người dùng tải lại trang là xong; nên xem tay một lần khi nghiệm thu.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 3 (assert chuỗi có mặt, lời hứa là quan hệ): giá trị nháp trục/tầng của thẻ AC-1 chỉ khớp regex, không đối với tin của thẻ**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh trục và tầng điền sẵn trên thẻ soát đúng là của tin đó. Nếu gán nhầm, người soát thấy nháp sai và phải sửa tay nhiều hơn.
  Căn cứ: Hậu quả nhẹ vì người soát thấy và sửa được ngay, không mất dữ liệu; chỉ làm tỉ lệ đồng ý với máy kém tin cậy nếu lỗi xảy ra.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét lớp, chỉ có điểm-case): «đúng thứ tự md5 trong mỗi mức» chỉ kiểm mức căn**
  Người dùng thấy gì: Cách chọn tin để soát ở mức trục và toà chưa được kiểm tra bằng bài kiểm tra. Nếu chọn lệch, mẫu soát có thể thiên về một số tin nhất định.
  Căn cứ: Không mất dữ liệu, chỉ có nguy cơ mẫu soát kém ngẫu nhiên; có thể kiểm lại bằng một lần đối chiếu thủ công.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): dòng do2-* của AC-8 dựng tay cho loader, khứ hồi E15 chỉ phủ ganDung.truc**
  Người dùng thấy gì: Khối «Một Căn Nhà» được thử với dữ liệu viết tay cho phần tách nhầm, gộp nhầm và độ trễ. Nếu phía ghi đổi tên trường, màn hình có thể hiện trống mà bài kiểm tra vẫn xanh.
  Căn cứ: Màn hình sẽ lộ ngay khi xem thật và không mất dữ liệu; nguy cơ chỉ xuất hiện khi phía ghi số đổi khuôn.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo chính tay test, không đo đầu ra): «bộ chặn là chanLo» chứng bằng chanLo.name**
  Người dùng thấy gì: Một dòng kiểm tra luôn đúng nên không chứng gì thêm. Người dùng không bị ảnh hưởng.
  Căn cứ: Chặn rò rỉ đã được chứng bằng bản phá riêng nên dòng thừa này không làm yếu thêm gì; chỉ là rác trong bài kiểm tra.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình 4 (assert âm tính một mình): detail không chứa tên người đăng, labeler, tên nguồn thật mà không có đối chứng dương**
  Người dùng thấy gì: Chưa có bản phá chứng minh việc chặn thật sự bắt được tên người đăng hay tên nguồn thật. Nếu bộ chặn hỏng, tên có thể lọt vào số đo mà bài kiểm tra vẫn xanh.
  Căn cứ: Rò tên nguồn hay người đăng là hậu quả nặng về quyền riêng tư và không thu hồi được, nên đáng thêm bản phá khi có dịp, dù hôm nay chưa thấy rò.
  file: `pipeline/do-mot-can-nha.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): DRAFT của AC-2 chép tay khuôn dungNhapDo2 thay vì lấy từ writer**
  Người dùng thấy gì: Màn soát được thử với nháp viết tay chứ không phải nháp do hệ thống thật sinh ra. Nếu khuôn nháp đổi, ô điền sẵn trên màn soát có thể trống mà bài kiểm tra vẫn xanh.
  Căn cứ: Người soát vẫn nhập tay được nên không chặn công việc và không mất dữ liệu; chỉ rủi ro khi khuôn nháp đổi.
  file: `app/tests/mot-can-nha-quality.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
