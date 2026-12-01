# Review findings: can-gia-tot-tren-invest (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối giá tốt trên thẻ phủ z-10 trọn chiều ngang, chặn liên kết phủ thẻ (lệch mẫu w-fit có sẵn)**
  Người dùng thấy gì: Trên thẻ tin giá tốt, bấm vào dòng lý do hoặc khoảng trống cạnh nhãn không mở trang chi tiết như các thẻ khác. Người dùng vẫn bấm vào giá hay phần còn lại của thẻ để mở được.
  Căn cứ: Chỉ làm vùng bấm hẹp hơn một chút trên thẻ, không mất dữ liệu hay hiện sai số, người dùng tự đi đường khác được, và sửa sau rẻ.
  file: `app/src/components/listing/offer-deal.tsx`
  severity: medium
  Đề xuất: known-limits

- **API công khai /api/v1/listings lặng lẽ nhận deal, hide_suspect, sort=best-deal mà không làm gì**
  Người dùng thấy gì: Khách gọi API tin rao công khai với tham số giá tốt sẽ nhận danh sách sắp theo mới nhất mà không có báo lỗi, nên có thể tưởng nhầm là đã lọc giá tốt.
  Căn cứ: Chỉ ảnh hưởng người gọi API dùng tham số mới chưa được tài liệu hoá, không lộ dữ liệu, và có thể ghi chú hoặc sửa sau khi có khách dùng thật.
  file: `app/src/lib/offers-filters.ts`
  severity: low
  Đề xuất: known-limits

- **DB chưa có bảng hạng mà URL có ?deal=1: kiểu sắp vẫn là «best-deal», không nằm trong danh sách của ô Sắp xếp**
  Người dùng thấy gì: Khi hệ thống chưa có dữ liệu giá tốt mà ai đó mở đường dẫn có bật giá tốt, ô Xếp theo hiện một giá trị lạ trong khi danh sách thực tế sắp theo mới nhất.
  Căn cứ: Chỉ gặp khi vào bằng đường dẫn tự gõ hoặc cũ trên môi trường chưa có dữ liệu giá tốt, chỉ lệch chữ trên ô chọn, bỏ tham số hoặc tải lại là hết.
  file: `app/src/components/listing/offers-region.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: fixture bảng hạng viết tay theo khuôn bên đọc, trái lời evals.yaml nói có round-trip qua 422**
  Người dùng thấy gì: Bài kiểm tự động dựng dữ liệu hạng bằng tay nên nếu cách chấm hạng đổi nghĩa thì bài kiểm vẫn xanh trong khi nhãn giá tốt trên màn có thể sai.
  Căn cứ: Không ảnh hưởng người dùng ngay hôm nay mà chỉ giảm khả năng bắt lỗi sau này; số liệu thật vẫn được đối chiếu ở bước đo trên dữ liệu thật.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 1: E18 đo một hàm đếm riêng của probe, không đo đầu ra của trang**
  Người dùng thấy gì: Phép đo số tin mang tên dự án đối chiếu hai câu đếm với nhau chứ không đếm trên trang thật, nên nếu trang nhân đôi thẻ thì phép đo không thấy.
  Căn cứ: Rủi ro là số liệu nghiệm thu kém chắc chắn hơn chứ người dùng chưa thấy lỗi nào; có thể bổ sung phép đo trên cloud sau khi triển khai.
  file: `_acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: AC-7 chỉ có assert âm trên HTML, không đối chứng dương rằng màn đã dựng tin cấy dò và tin S02/S08 lẽ ra lọt**
  Người dùng thấy gì: Bài kiểm chống lộ số điện thoại và tên nguồn có thể vẫn xanh khi màn trống, nên chưa chứng minh chắc rằng các màn có tin thật mà vẫn không lộ.
  Căn cứ: Chưa thấy lộ thật, chỉ là bằng chứng chưa chặt; do liên quan quyền riêng tư nên nên bổ sung sớm nhưng không chặn người dùng hiện tại.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: AC-11 chỉ assert vắng tên dự án ở ba tin không tên, không ghim «dòng vị trí như trước»**
  Người dùng thấy gì: Nếu một lỗi làm tin không có tên dự án mất luôn dòng vị trí phường thì bài kiểm vẫn không báo đỏ.
  Căn cứ: Chỉ là lưới bắt lỗi thưa, hiện không có lỗi thật được ghi nhận và thêm kiểm sau rất rẻ.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: AC-11 trên Trang tin chỉ kiểm tên dự án có mặt, trong khi lời hứa là tên đứng trước phường**
  Người dùng thấy gì: Bài kiểm không bắt được việc đảo thứ tự tên dự án và phường trên trang chi tiết, nên nếu đảo thì không ai báo.
  Căn cứ: Chỉ lệch thứ tự hai chữ trên một dòng, không mất hay lộ dữ liệu, nên chi phí viết thêm kiểm vượt xa hậu quả.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1/3: AC-9 grep CONTEXT.md và HTML bằng hai bản chuỗi chép tay riêng, không có quan hệ nhãn HTML = nhãn CONTEXT**
  Người dùng thấy gì: Bài kiểm không buộc chữ trên màn khớp với bảng thuật ngữ, nên sau này sửa chữ một bên có thể lệch mà không ai báo.
  Căn cứ: Hiện chữ trên màn chưa được ghi nhận là sai, lệch chữ chỉ gây khó hiểu nhẹ và sửa rất dễ khi phát hiện.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
