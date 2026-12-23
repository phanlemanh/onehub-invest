# Review findings: nang-kit-3-11-0 (vòng 4)

## Trong hợp đồng

- **Câu «Đạt khi» ở bước 4 phần A của mục lùi không bao giờ đạt được: `/dispatch:status` là command, không in dòng «Base directory for this skill»** — `docs/plan/nang-kit-3-11-0.md:375` · medium · AC: AC-7
  Dòng 375 dặn từng phiên vừa mở gọi `/dispatch:status`, đạt khi «dòng «Base directory for this skill» có `/3.10.0/`». Dòng ấy chỉ hiện khi nạp một skill (SKILL.md). Gói dispatch 3.10.0 và 3.11.0 trong bộ đệm chỉ có `commands/` (status.md, open.md, resume.md…), không có thư mục `skills/`.  Đã đối chiếu nhật ký phiên thật. Lệnh `/dieu-phoi:tiep-tuc`, tên cũ của cùng gói và cũng là command, bung ra thẳng nội dung lệnh, không có dòng «Base directory». Mọi dòng «Base directory for this skill» của delivery-loop tìm được trong các phiên của kho đều thuộc feature-loop hoặc acceptance-gate (feature-loop, scope-slice, morphological-scan).  Hậu quả: đây là bước chặn trước khi mở lại pha lúc đang lùi. Giám sát làm đúng tài liệu sẽ không thấy dòng cần thấy ở phiên nào, nên hoặc kẹt, hoặc bỏ qua phép kiểm và không biết phiên nào còn giữ 3.11.0. Nó cũng trái đòi hỏi của AC-7 và E7 là mỗi bước có câu «đạt khi» dùng được.  Mẫu có sẵn ở bước 7 của cùng tệp (dòng 237) dùng `/feature-loop:feature-loop`, là skill thật. Nếu giữ `/dispatch:status` thì phải xét dấu hiệu khác, ví dụ đường `…/dispatch/3.10.0/scripts/dieu-phoi.mjs` trong lệnh mà phiên chạy.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mục «Đo trước» vẫn ghi lượt diễn 22/12 dùng «đúng bản công cụ của hồ sơ này» và «Chưa chạy lần nào trên cấu hình thật», cả hai không còn đúng sau bản vá**
  Người dùng thấy gì: Người đọc kế hoạch có thể tưởng bản công cụ nâng hiện tại đã được diễn trọn với phần mềm thật, trong khi lượt diễn đó thuộc bản trước khi vá.
  Căn cứ: Chỉ là ghi chép lỗi thời, không làm mất hay lộ dữ liệu; phần hợp đồng đã nói đúng rằng bản vá chưa chạy lại trên máy thật, và sửa câu chữ rất rẻ.
  file: `docs/plan/nang-kit-3-11-0.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca «ngắt lúc chép» tự tạo thư mục `3.11.0.tam-99`, không lấy từ chỗ ghi thật là `dat()`**
  Người dùng thấy gì: Công cụ hiện vẫn dọn được thư mục chép dở, nhưng nếu sau này cách chép đổi thì phép thử vẫn báo đạt và việc lùi bản có thể bị kẹt mà không ai biết trước.
  Căn cứ: Người dùng chưa gặp hậu quả nào, không mất hay lộ dữ liệu; đây là độ chặt của phép thử cho một công cụ nâng dùng một đợt.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): ca «cả hai cùng hỏng: dừng, chưa đổi gì» chỉ so sổ cài và bộ đệm, không so chợ**
  Người dùng thấy gì: Phép thử không phát hiện được nếu sau này lệnh lùi đổi kho gói dùng chung của cả máy rồi mới dừng, trong khi vẫn báo là chưa đổi gì.
  Căn cứ: Hiện chưa có hành vi sai, chỉ thiếu một phép kiểm cho tình huống hiếm là cả bản sao lưu lẫn bản cũ cùng hỏng; không mất dữ liệu người dùng.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): hai nơi mở phiên «worktree ghim v3.11.0» và «kho chưa ghim bản» là cùng một commit của chợ giả**
  Người dùng thấy gì: Tình huống lùi khi có kho khác không ghim phiên bản chưa thực sự được thử riêng, nên kết quả đạt của nó chỉ lặp lại tình huống kia.
  Căn cứ: Ảnh hưởng nhẹ, chỉ tới độ phủ phép thử; không mất hay lộ dữ liệu, và giới hạn lùi với kho chưa ghim đã được ghi sẵn để người ký biết.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

- **`nang` sau khi `lui` cài đè lên thư mục giữ chỗ: sổ cài trỏ gói rỗng suốt lượt nâng, và giữ nguyên như vậy nếu lượt dừng giữa chừng (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nâng lại sau khi đã lùi thì trong lúc đang nâng, hoặc khi lượt nâng dừng dở, các phiên mở hay nạp lại có thể chạy không có kit, kể cả các chốt chặn an toàn.
  Căn cứ: Hậu quả đáng kể nhưng chỉ xảy ra khi đã lùi rồi nâng lại, trong khoảng ngừng cấp lượt chấm, không mất dữ liệu và chạy lại lượt nâng cho xong là hết; ghi rõ để người làm khoảng ngừng biết.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: medium
  Đề xuất: known-limits

- **Sau `lui`, phiên đang mở nạp lại gói khi chợ ở 3.11.0 thì nạp đúng thư mục giữ chỗ rỗng: mất sạch lệnh và hook của kit, không báo lỗi (r3 · tệp đã đổi)**
  Người dùng thấy gì: Sau khi lùi, một phiên đang mở nạp lại kit có thể mất sạch lệnh và các chốt chặn mà không có dòng báo lỗi nào, trong khi lệnh lùi vẫn báo đạt.
  Căn cứ: Hậu quả nặng vì các chốt chặn biến mất âm thầm và người dùng khó tự nhận ra, nên đáng được làm thành việc riêng và người ký cần biết trước khi dùng đường lùi.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: high
  Đề xuất: new-contract

- **Nâng lại sau khi lùi: sổ cài trỏ vào thư mục giữ chỗ rỗng suốt lượt `nang`, và ở lại đó nếu lệnh dừng giữa chừng (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu đã lùi rồi nâng lại, các phiên mở trong lúc nâng, hoặc sau một lượt nâng dừng dở, có thể chạy không có kit mà không được báo.
  Căn cứ: Chỉ xảy ra trên đường lùi rồi nâng lại, không mất dữ liệu và chạy lại cho xong là hết, nên ghi thành hạn chế đã biết là đủ.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): lệnh `claude` giả ghi bản 3.11.0 theo hằng số, không đọc bản của chợ, nên ca «chợ bị kéo về ngay sau gói cuối: vẫn nâng» xanh nhờ lệnh giả (r3 · tệp đã đổi)**
  Người dùng thấy gì: Một ca thử báo đạt cho tình huống mà thực tế công cụ sẽ dừng và yêu cầu chạy lại; người nâng chỉ phải chạy thêm một lần.
  Căn cứ: Người dùng không bị hại vì công cụ dừng an toàn, không mất dữ liệu, chạy lại là được; chỉ phép thử nói quá điều nó chứng minh.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» thay cho quan hệ): ca «cả hai cùng hỏng: dừng, chưa đổi gì» chỉ kiểm thư mục 3.11.0 còn tồn tại, mà thư mục giữ chỗ mới thêm cũng mang đúng tên ấy (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này công cụ lùi lỡ gỡ bản mới trước khi dừng vì bản sao hỏng, bộ thử sẽ không phát hiện.
  Căn cứ: Hiện chưa có hậu quả nào cho người dùng, chỉ là lưới thử hở một chỗ ở tình huống hiếm khi cả hai bản cùng hỏng, sửa sau rẻ.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **`nang` có thể chép nội dung 3.10.0 vào thư mục 3.11.0 rồi vẫn in ĐẠT, khi chợ bị phiên khác đổi bản giữa chừng (r2 · tệp đã đổi)**
  Người dùng thấy gì: Nếu trong lúc nâng có phiên khác đổi chợ về bản cũ, máy có thể báo đã nâng xong nhưng thực chất vẫn chạy mã 3.10.0 dưới nhãn 3.11.0. Người vận hành không có dấu hiệu nào để nhận ra.
  Căn cứ: Hậu quả nặng vì sai mà im lặng, lượt chấm có thể dùng nhầm bản và người dùng khó tự phát hiện, nên đáng một việc riêng làm trước lượt nâng kế.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: high
  Đề xuất: new-contract

- **Sổ cài bị phiên khác đè ngay sau `theo_goc` thì báo nhầm là «ra bản 3.10.0 … lùi bằng lệnh lui», và tài liệu bảo lùi cả hai máy (r2 · tệp đã đổi)**
  Người dùng thấy gì: Khi một phiên khác ghi đè đúng lúc đang nâng, công cụ có thể bảo người vận hành lùi cả hai máy, trong khi chỉ cần chạy lại lệnh nâng.
  Căn cứ: Không mất hay lộ dữ liệu và chạy lại được, nhưng nên ghi rõ cho người vận hành để họ không lùi oan.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa «gốc kho có bản ghi: nâng xong mọi worktree ở 3.11.0» nhưng máy tạm chỉ có đúng một worktree (r2 · tệp đã đổi)**
  Người dùng thấy gì: Phép thử chỉ dựng một cây làm việc, nên nếu sau này công cụ chỉ nâng được một trong nhiều cây thì phép thử không báo. Người vận hành sẽ chỉ biết khi nâng trên máy thật.
  Căn cứ: Chưa gây lỗi cho người dùng, chỉ là lưới kiểm còn thưa, và bổ sung sau tốn ít công.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **PR đảo luật nâng kit đã chốt ở ROADMAP §3 mục 80 và đổi bản kit của kho, nhưng không cập nhật docs/ROADMAP.md (r1 · tệp đã đổi)**
  Người dùng thấy gì: Sổ quyết định chung của dự án vẫn ghi bộ công cụ bản cũ và luật không nâng giữa đợt, trái với những gì thật sự đã làm. Người hay trợ lý đọc sổ đó trước khi đề xuất việc sẽ làm theo luật cũ.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng sản phẩm không bị ảnh hưởng; chỉ là sổ ghi lệch, bổ sung sau rất rẻ nhưng nên ghi sớm để khỏi hiểu nhầm.
  file: `docs/plan/nang-kit-3-11-0.md`
  severity: medium
  Đề xuất: known-limits

- **Phụ thuộc bắt buộc vào HT72 chỉ ghi bằng văn xuôi, dung_tren của HT79 để rỗng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trang lộ trình hiển thị việc nâng công cụ như không phải chờ việc nào, dù thực tế phải đợi một việc khác gộp xong. Người xem lộ trình có thể chọn làm nó sớm.
  Căn cứ: Điều kiện chờ vẫn được viết rõ bằng chữ trong kế hoạch nâng, không đụng dữ liệu, sửa sau rất rẻ.
  file: `docs/plan/lo-trinh.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa «mỗi vế của lệnh kiểm có một ca hỏng riêng» nhưng vế «thiếu thư mục» không có ca nào (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm công cụ nâng có một trường hợp hỏng chưa được thử riêng, nên nếu sau này phần báo lỗi đó bị mất thì không ai biết. Công cụ hiện vẫn chạy đúng.
  Căn cứ: Hậu quả nhẹ vì một phần kiểm khác thường vẫn báo cùng tình huống; không đụng dữ liệu và công cụ chỉ dùng trong lượt nâng này.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): đối chứng «nhà chỉ có gói 3.10.0» cộng gộp ba tệp test, che một tệp vẫn xanh trọn (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép đối chứng hứa cả ba bộ kiểm đều phản ứng khi máy chỉ có bản cũ, nhưng thật ra một bộ không phân biệt được hai bản mà kết quả vẫn báo đạt. Người đọc bằng chứng có thể tin độ phủ rộng hơn thực tế.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ là lời hứa đo rộng hơn cái đo được, ghi lại làm hạn chế đã biết là đủ.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không có đối chứng dương): ca lùi «bản sao lưu hỏng mà bản trong bộ đệm lành» bỏ qua kết quả lượt nâng đứng trước, xanh cả khi không có gì để lùi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một bài thử lùi bản không kiểm bước nâng đứng trước có chạy thành công hay không, nên có thể báo đạt dù chẳng có gì để lùi. Hiện tại kết quả vẫn đúng.
  Căn cứ: Chưa có kết quả sai nào, không đụng dữ liệu, và bài thử này chỉ phục vụ một lượt nâng nên rủi ro về sau thấp.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
