# Review findings — data-api-v1-me (round 4)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4: kiểm tĩnh «không có đường đọc khoá thứ hai» chỉ có vế âm, không có đối chứng dương**
  Người dùng thấy gì: Đường xem hạn mức vẫn chạy đúng và không lộ khoá. Chỉ có một bài tự kiểm nội bộ chưa tự chứng minh được là nó sẽ báo đỏ nếu sau này ai đó vô tình thêm cách đọc khoá thứ hai.
  Căn cứ: Không ảnh hưởng người dùng hôm nay; rủi ro chỉ là một lỗi tương lai có thể lọt qua bài kiểm này, và các bài kiểm khác về lộ khoá vẫn đang chặn.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: kiểm «503 không lộ chữ lỗi pg» chỉ có vế âm; chiều đỏ duy nhất không đi qua nhánh này**
  Người dùng thấy gì: Khi kho dữ liệu lỗi, khách vẫn nhận thông báo lỗi chung chung. Chỉ có bài tự kiểm chưa được chứng minh là sẽ báo đỏ nếu sau này thông báo lỗi vô tình để lộ chữ kỹ thuật của cơ sở dữ liệu.
  Căn cứ: Không có hại cho người dùng hiện tại; chỉ là bài kiểm còn mỏng ở một nhánh hiếm, bổ sung sau rẻ và không gấp.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (vòng 3, chép lại vì bản soi vòng 4 viết đè): trạng thái «owner hạ trần giữa ngày» và «khoá thứ hai» dựng bằng INSERT chép tay, không qua bên ghi thật**
  Người dùng thấy gì: Bài kiểm tra dựng tình huống hạ trần giữa ngày và khoá thứ hai bằng cách chép tay, không qua đường ghi thật của ứng dụng. Nếu đường ghi thật đổi cách làm, bài kiểm tra vẫn xanh trong khi khách có thể thấy số sai.
  Căn cứ: Nguồn: hội đồng soi vòng 3 (review-findings.md tại 95c2d268, mục Ngoài-2); vòng 4 không còn mục này vì tệp bị viết lại mỗi vòng. Hôm nay hai cách cho cùng kết quả nên người dùng chưa chịu hậu quả nào; rủi ro chỉ xuất hiện khi đường ghi thật đổi sau này.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

- **Soát tay vòng 4 (hội đồng không nêu): câu «lời gọi nào được đếm» nói thiếu hai ca — đường lạ (404) và đường đã gỡ (410) vẫn bị đếm dù thoả thuận có lớp nào**
  Người dùng thấy gì: README và mô tả usage.calls nói một lời gọi chỉ được đếm khi lớp dữ liệu của đường nằm trong thoả thuận; thực tế gọi một đường không có (404) hay đường đã gỡ (410: /v1/deals/*, /v1/asset-stats/*, /v1/markets/:id/insights) vẫn bị tính một lượt, kể cả khi thoả thuận chỉ có lớp khác. Khách đọc tài liệu có thể bất ngờ khi thấy lượt tăng.
  Căn cứ: Nguồn: soát tay của phiên chấm vòng 4 (evidence/cham1-soat-tay.md, mục «Vòng 4», điểm (b)); chưa có khẳng định máy nào kiểm câu này. Hành vi đếm đúng như PB15-N3 đã ký, chỉ chữ mô tả nói thiếu. GS khuyên: sửa câu này ở PB30 tài liệu tham chiếu chính sách, kèm một khẳng định máy.
  file: `data-api/README.md`
  severity: low
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
