# Review findings: data-api-doi-khong-gian-ma-nha (vòng 4)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

Không có mục mới ở vòng này. Sáu mục mang từ vòng trước sẽ được máy chèn thêm, kèm nhãn vòng.

- **Executor pb37_thu còn trong config.yaml sau khi bỏ E7, chú thích vẫn ghi «E7» (r3)**
  Người dùng thấy gì: Trong tệp cấu hình còn một dòng lệnh chạy thử không còn bài kiểm nào dùng tới, chú thích vẫn ghi tên bài kiểm đã bỏ. Người đọc sau có thể tưởng bài kiểm ấy còn, nhưng sản phẩm và dữ liệu không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ, chỉ gây hiểu nhầm cho người đọc cấu hình, không mất hay lộ dữ liệu, và dọn lại bất cứ lúc nào rất rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): vế cloud của E13 đọc số 0 từ tệp khai đã commit chứ không đếm cloud (r3)**
  Người dùng thấy gì: Bài kiểm xem còn khoá họ cũ trên cloud hay không đang đọc một con số 0 đã ghi sẵn từ sáng, không đếm lại trên cloud. Nếu sau đó có người cấp khoá họ cũ, bài kiểm vẫn báo xanh.
  Căn cứ: Rủi ro có thật nhưng chỉ khi có khoá cũ được cấp sau mốc đo, hiện chưa cấp khoá thật nào; không mất dữ liệu và việc đếm lại tay trên cloud trước khi áp là đủ.
  file: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs`
  severity: medium
  Đề xuất: known-limits

- **E4 paths thiếu tệp tiến trình con mới data-api/test/pb37-con.ts mà ca E4 giờ phụ thuộc (r2)**
  Người dùng thấy gì: Nếu sau này ai đó sửa tệp phụ trợ của phép kiểm mã nhà, kết quả đạt cũ vẫn được coi là còn hiệu lực dù phép kiểm đã khác. Khách API không bị ảnh hưởng trực tiếp, chỉ độ tin cậy của bằng chứng giảm.
  Căn cứ: Hệ quả chỉ nằm ở hồ sơ nghiệm thu về sau, không làm mất hay lộ dữ liệu của người dùng, và dễ phát hiện, dễ sửa khi có ai đụng tới tệp đó.
  file: `_acceptance/data-api-doi-khong-gian-ma-nha/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E4 phụ thuộc tiến trình con pb37-con.ts nhưng paths của E4 không khai tệp này (r2)**
  Người dùng thấy gì: Bằng chứng đạt của phép kiểm mã nhà có thể vẫn được tin dù phần phụ trợ của nó bị sửa sai về sau. Khách API không thấy gì khác ở thời điểm phát hành.
  Căn cứ: Không ảnh hưởng dữ liệu hay khách API ở lần phát hành này, chỉ là một lỗ hổng nhỏ trong cách hồ sơ phát hiện thay đổi về sau, sửa sau không tốn kém.
  file: `_acceptance/data-api-doi-khong-gian-ma-nha/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chiều đỏ trên DB mẫu chỉ kiểm bộ quét bắt mã cũ ở danh sách, trong khi dòng quyết định ghi là bắt ở cả danh sách, chi tiết toà và chi tiết căn (r2)**
  Người dùng thấy gì: Nếu sau này có lỗi làm trang chi tiết toà hoặc chi tiết căn trả mã sai khuôn, phép kiểm tự động có thể không báo đỏ. Hiện tại khách API vẫn nhận mã đúng khuôn mới.
  Căn cứ: Chỉ làm yếu lưới bắt lỗi cho hồi quy tương lai, không gây sai lệch cho người dùng hôm nay, và phần chi tiết đã có kiểm riêng ở ca chính nên rủi ro thấp.
  file: `data-api/test/khong-gian-upi.test.ts`
  severity: low
  Đề xuất: known-limits

- **sync-public.sh dựng ảnh chụp data-api từ HEAD thay vì main như bản cũ (r1)**
  Người dùng thấy gì: Nếu ai chạy lệnh đẩy ra kho công khai từ một nhánh đang làm dở, mã chưa gộp và chưa ký có thể lên thẳng kho công khai của API. Lời ghi phiên bản trong lần đẩy cũng có thể lệch với nội dung thật nếu còn sửa chưa lưu.
  Căn cứ: Chỉ xảy ra khi người chạy đẩy sai chỗ, lệnh này vốn do người gọi tay và có hỏi quyền trước; hậu quả là lộ mã chưa duyệt, nhưng sửa lại được bằng một lượt đẩy đúng và không đụng dữ liệu người dùng.
  file: `tools/sync-public.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
