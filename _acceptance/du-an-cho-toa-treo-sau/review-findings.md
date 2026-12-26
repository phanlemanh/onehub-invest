# Review findings: du-an-cho-toa-treo-sau (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mốc cứng «dòng đổi = {1, 16}» đặt trong script đo dùng chung, làm eval E5 của hồ sơ PB41 đã ký phụ thuộc dữ liệu ngày 22/12**
  Người dùng thấy gì: Người dùng cổng và đối tác không thấy gì khác. Khi danh bạ của một trong hai dự án được sửa sau này, phép kiểm nghiệm thu có thể báo đỏ dù sản phẩm chạy đúng và làm đội phải dừng lại kiểm tra.
  Căn cứ: Không mất, không lộ dữ liệu và không đổi gì trên màn người dùng; chỉ ảnh hưởng việc kiểm nội bộ khi dữ liệu đổi, sửa sau được với chi phí nhỏ nên ghi là hạn chế đã biết.
  file: `pipeline/scripts/dem-so-du-an.mjs`
  severity: medium
  Đề xuất: known-limits

- **E10 (hồi quy route) không khai `data-api/src/lib/**`, nên đổi tệp luật mới không làm eval này chạy lại**
  Người dùng thấy gì: Hôm nay người dùng không bị ảnh hưởng. Về sau, một lần sửa cách xác định dự án của toà có thể không được kiểm lại đầy đủ, nên lỗi ở danh sách toà hay dự án dễ lọt tới đối tác.
  Căn cứ: Chỉ là rủi ro cho lần sửa sau, không làm lộ hay mất dữ liệu hiện tại và bổ sung rất rẻ.
  file: `_acceptance/du-an-cho-toa-treo-sau/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **`complexName` lấy phân khu xa toà nhất, trong khi L11 và CONTEXT.md quy định nhóm có tên gần toà nhất**
  Người dùng thấy gì: Nếu sau này có nhóm có tên riêng nằm lồng trong một phân khu, đối tác sẽ nhận tên phân khu lớn thay vì tên nhóm gần toà. Hiện chưa có trường hợp nào như vậy.
  Căn cứ: Chưa ảnh hưởng ai, không lộ hay mất dữ liệu, và cách làm hiện tại khớp tiêu chí đã duyệt.
  file: `data-api/src/lib/du-an-gan-nhat.ts`
  severity: low
  Đề xuất: known-limits

- **Mô tả E5, E6, E13 và chiều đỏ của E7, E13, E14 không khớp test đã viết**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Người chấm đối chiếu hồ sơ với bài kiểm sẽ không tìm thấy đúng tên được nêu, và việc mất một vài bài kiểm có thể không bị phát hiện.
  Căn cứ: Chỉ ảnh hưởng khả năng soát hồ sơ, không đụng dữ liệu, sửa sau rẻ.
  file: `_acceptance/du-an-cho-toa-treo-sau/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **dem-so-du-an.mjs ghim cứng tập đổi {1, 16}: phép đo E5 đã ký của PB41 sẽ đỏ khi DA8 sửa dữ liệu đúng**
  Người dùng thấy gì: Người dùng không thấy gì. Khi đợt sau sửa dữ liệu toà đúng cách, bước kiểm tự động sẽ báo sai và chặn đợt đó cho tới khi được chỉnh.
  Căn cứ: Không ảnh hưởng dữ liệu hay đối tác, chỉ gây vướng cho đợt làm sau và chỉnh được với chi phí thấp.
  file: `pipeline/scripts/dem-so-du-an.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bước soát «danh sách đóng» của hoi-quy so với merge-base: sau khi gộp, nó soát diff của nhánh khác và đỏ sai**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Sau khi gộp, một thay đổi không liên quan về sau có thể bị bước kiểm này báo đỏ sai và phải chờ xử lý.
  Căn cứ: Không đụng dữ liệu, chỉ làm phiền đội làm ở các đợt sau và sửa rẻ.
  file: `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

- **Bước soát diff của hoi-quy nuốt lỗi `git diff` thành «không có dòng lệch»**
  Người dùng thấy gì: Người dùng không thấy gì. Trong tình huống hiếm khi công cụ so sánh bị lỗi, bước kiểm vẫn báo đạt dù chưa soát gì.
  Căn cứ: Xảy ra hiếm, không ảnh hưởng dữ liệu, sửa rất rẻ.
  file: `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): bước soát diff của hoi-quy chỉ đòi «LECH rỗng», không có chiều đỏ, không gọi tên tệp**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng trực tiếp. Nhưng nếu ai đó đổi giá trị mong đợi trong bài kiểm cũ, bước soát này có thể không phát hiện, nên mức bảo đảm thấp hơn lời hứa trong hồ sơ.
  Căn cứ: Không lộ hay mất dữ liệu, chỉ giảm độ tin của một bước kiểm phụ; người ký nên biết điều đó.
  file: `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): «tổng qua mọi ?project=» chỉ gọi X, Y, Z, bỏ dự án W đã cấy**
  Người dùng thấy gì: Chưa thấy lỗi nào với người dùng. Nếu lọc theo dự án trả thừa một toà ở dự án ngoài cùng, bài kiểm hiện tại sẽ không phát hiện.
  Căn cứ: Rủi ro nhỏ ở trường hợp biên không có trong dữ liệu thật, bổ sung sau rất rẻ.
  file: `data-api/test/toa-treo-sau.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» trong khi lời hứa là quan hệ): nhật ký 0.3.1 chỉ kiểm có chữ buildingCount, unitCount, projectId**
  Người dùng thấy gì: Chưa có lỗi nào trong tài liệu đối tác đọc được nêu ra. Nếu sau này câu chữ bị viết ngược ý, bài kiểm tự động sẽ không bắt được.
  Căn cứ: Hậu quả chỉ xảy ra khi có lần sửa chữ sai về sau, người đọc soát được bằng mắt và sửa rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 5/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/du-an-cho-toa-treo-sau/evals.yaml, _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
