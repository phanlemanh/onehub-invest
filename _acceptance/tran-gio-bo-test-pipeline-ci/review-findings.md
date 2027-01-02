# Review findings: tran-gio-bo-test-pipeline-ci (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai phép đo vẫn xanh khi commit sau mốc ghim đổi tiếp ci-test.yml**
  Người dùng thấy gì: Nếu sau lần đo còn ai sửa thêm cấu hình chạy kiểm tự động trong cùng yêu cầu gộp, hai phép kiểm vẫn báo đạt dựa trên bản cũ. Người duyệt có thể tưởng bản sắp gộp đã được chứng minh trong khi chưa.
  Căn cứ: Không ảnh hưởng người dùng sản phẩm hay dữ liệu và kết quả hôm nay vẫn đúng; chỉ cần nhớ đo lại nếu cấu hình bị sửa thêm trước khi gộp.
  file: `_acceptance/tran-gio-bo-test-pipeline-ci/probes/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ca «xanh: cây có job agent 40» thực ra đổi job app, không đổi agent**
  Người dùng thấy gì: Một ca tự thử của phép kiểm ghi là đã thử đổi giới hạn giờ của phần trợ lý, nhưng thực ra đổi của phần ứng dụng. Bằng chứng vì thế nói đã thử một tình huống mà thật ra chưa thử.
  Căn cứ: Hậu quả nhẹ: không ảnh hưởng người dùng hay dữ liệu, cấu hình thật không sai vì lỗi này, và sửa sau vẫn rẻ.
  file: `_acceptance/tran-gio-bo-test-pipeline-ci/probes/mot-so.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
