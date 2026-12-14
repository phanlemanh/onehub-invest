# Review findings: data-api-doi-khong-gian-ma-nha (vòng 3)

## Trong hợp đồng

- **Lấy main về làm E6 (rào kho) đỏ ở HEAD: docs/ops/cap-khoa-doi-tac.md còn chuỗi urn:onehub:upi: nhưng không nằm trong VUNG_LICH_SU**
  AC: AC-6
  file: `docs/ops/cap-khoa-doi-tac.md:24`
  severity: high
  source: bugs
  detail: Commit merge e55368334 kéo docs/ops/cap-khoa-doi-tac.md từ PB36 (#768) sang. Dòng 24 của tệp nói «để không đối tác nào lưu mã `urn:onehub:upi:` cũ» và «`/v1/properties` không còn trả `urn:onehub:upi:`». Tệp này không khớp mục nào trong VUNG_LICH_SU của pipeline/tests/khong-gian-upi-rao.test.mjs (dòng 23-40). Chạy lệnh của E6 (`config:executors.test.pb37_rao`) tại HEAD 013ce086e cho ra `✖ PB37-AC-6 rào kho` với lỗi `'PB37 mã cũ ngoài vùng lịch sử: docs/ops/cap-khoa-doi-tac.md:24'`. Vậy E6 đỏ thật ở cây mà S4 vòng 3 sẽ chấm (s4-args-r3.json mang generated_sha 013ce086e), trong khi bằng chứng PASS của vòng 2 có trước lần merge. Hai cách sửa: viết lại câu ở dòng 24 để không chép nguyên chuỗi tiền tố cũ (ví dụ «mã khuôn cũ»), hoặc thêm docs/ops/cap-khoa-doi-tac.md vào VUNG_LICH_SU kèm lý do (cách này đổi phạm vi rào AC-6). E1 (danh-ba-vat-the.test.mjs, 19/19 xanh) và E5/PB36 (ten-vnre.test.ts, 4/4 xanh) tại HEAD không bị ảnh hưởng. Lệnh soát cây E7 trong Known limits (`git diff --name-only 90f41875… HEAD -- db/migrations …`) vẫn in rỗng sau merge.
  rationale: AC-6 đòi mọi chỗ khớp tiền tố cũ nằm trong danh sách vùng lịch sử; tệp tài liệu hiện hành này khớp mà không nằm trong danh sách, nên rào kho đỏ thật.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Executor pb37_thu còn trong config.yaml sau khi bỏ E7, chú thích vẫn ghi «E7»**
  Người dùng thấy gì: Trong tệp cấu hình còn một dòng lệnh chạy thử không còn bài kiểm nào dùng tới, chú thích vẫn ghi tên bài kiểm đã bỏ. Người đọc sau có thể tưởng bài kiểm ấy còn, nhưng sản phẩm và dữ liệu không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ, chỉ gây hiểu nhầm cho người đọc cấu hình, không mất hay lộ dữ liệu, và dọn lại bất cứ lúc nào rất rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): vế cloud của E13 đọc số 0 từ tệp khai đã commit chứ không đếm cloud**
  Người dùng thấy gì: Bài kiểm xem còn khoá họ cũ trên cloud hay không đang đọc một con số 0 đã ghi sẵn từ sáng, không đếm lại trên cloud. Nếu sau đó có người cấp khoá họ cũ, bài kiểm vẫn báo xanh.
  Căn cứ: Rủi ro có thật nhưng chỉ khi có khoá cũ được cấp sau mốc đo, hiện chưa cấp khoá thật nào; không mất dữ liệu và việc đếm lại tay trên cloud trước khi áp là đủ.
  file: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs`
  severity: medium
  Đề xuất: known-limits

- **E4 paths thiếu tệp tiến trình con mới data-api/test/pb37-con.ts mà ca E4 giờ phụ thuộc (r2 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này ai đó sửa tệp phụ trợ của phép kiểm mã nhà, kết quả đạt cũ vẫn được coi là còn hiệu lực dù phép kiểm đã khác. Khách API không bị ảnh hưởng trực tiếp, chỉ độ tin cậy của bằng chứng giảm.
  Căn cứ: Hệ quả chỉ nằm ở hồ sơ nghiệm thu về sau, không làm mất hay lộ dữ liệu của người dùng, và dễ phát hiện, dễ sửa khi có ai đụng tới tệp đó.
  file: `_acceptance/data-api-doi-khong-gian-ma-nha/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E4 phụ thuộc tiến trình con pb37-con.ts nhưng paths của E4 không khai tệp này (r2 · tệp đã đổi)**
  Người dùng thấy gì: Bằng chứng đạt của phép kiểm mã nhà có thể vẫn được tin dù phần phụ trợ của nó bị sửa sai về sau. Khách API không thấy gì khác ở thời điểm phát hành.
  Căn cứ: Không ảnh hưởng dữ liệu hay khách API ở lần phát hành này, chỉ là một lỗ hổng nhỏ trong cách hồ sơ phát hiện thay đổi về sau, sửa sau không tốn kém.
  file: `_acceptance/data-api-doi-khong-gian-ma-nha/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chiều đỏ trên DB mẫu chỉ kiểm bộ quét bắt mã cũ ở danh sách, trong khi dòng quyết định ghi là bắt ở cả danh sách, chi tiết toà và chi tiết căn (r2 · tệp đã đổi)**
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
