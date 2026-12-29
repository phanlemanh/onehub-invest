# Review findings: dem-tin-theo-toa-nhanh-lai (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mẫu cắt không khớp thì thoát 1, trong khi evals E2 và quy ước mã thoát của hồ sơ ghi thoát 2**
  Người dùng thấy gì: Người dùng không thấy gì khác. Người chạy kiểm có thể tưởng số đếm sai trong khi thực ra chính phép kiểm bị hỏng.
  Căn cứ: Hậu quả nhẹ và chỉ chạm người vận hành: phép kiểm vẫn báo hỏng, không báo đạt giả, không mất hay lộ dữ liệu.
  file: `pipeline/tests/dem-tin-theo-toa.than.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 (đo CHỈ DẪN thay vì ĐẦU RA): E8 đòi số chạy thử khớp bằng chứng E1, E3, E4 nhưng người chấm chỉ được đưa tệp ap.md**
  Người dùng thấy gì: Người ký hồ sơ áp có thể thấy phần chấm đạt dù người chấm chưa đối chiếu được số chạy thử với kết quả đo thật, cũng chưa đọc câu kiểm chạy sau khi áp.
  Căn cứ: Không đụng dữ liệu hay người dùng cổng, nhưng là chỗ người ký nên tự đối chiếu số và câu kiểm trước khi áp ở máy thu.
  file: `_acceptance/dem-tin-theo-toa-nhanh-lai/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng số assert không bằng số phần tử): tám ca của E2 có hai ca là cùng một fixture**
  Người dùng thấy gì: Trường hợp toà đã ngừng chưa được thử tách riêng: nó được thử giống hệt một toà không nằm trong danh sách hiển thị.
  Căn cứ: Dữ liệu thật hiện không có toà đã ngừng nào và câu đếm xử hai loại toà này như nhau, nên rủi ro cho số người dùng thấy rất thấp.
  file: `pipeline/tests/dem-tin-theo-toa.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): E7 «không bảng hay dòng nào đổi» không có đối chứng dương, chỉ đếm số dòng trên DB trống**
  Người dùng thấy gì: Lời hứa lùi thay đổi mà không đụng dữ liệu chưa được kiểm chặt: nếu bước lùi lỡ sửa hay xoá dữ liệu, phép kiểm hiện tại có thể không phát hiện.
  Căn cứ: Hiện chưa thấy bước lùi làm đổi dữ liệu, nhưng nếu có thì hậu quả nặng vì khó gỡ, nên người ký cần biết giới hạn này.
  file: `_acceptance/dem-tin-theo-toa-nhanh-lai/rang/ap-lui.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture VIẾT TAY đúng khuôn bên đọc): chiều đỏ của E5 chạy trên chuỗi mẫu tự gõ, không phải bản sao đầu ra như tệp tuyên bố**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Khả năng phát hiện lỗi của phép kiểm này mới được chứng minh trên mẫu do người viết tự soạn, chưa trên kết quả chạy thật.
  Căn cứ: Mức nhẹ, chỉ chạm công cụ kiểm nội bộ; kết quả đạt vẫn lấy từ lượt chạy thật và không có rủi ro mất hay lộ dữ liệu.
  file: `_acceptance/dem-tin-theo-toa-nhanh-lai/rang/kiem-data-api.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
