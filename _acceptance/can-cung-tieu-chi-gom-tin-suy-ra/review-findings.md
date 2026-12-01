## Trong hợp đồng

- **Hình dạng 4 — assertion âm tính một mình: E6 thoát 0 chỉ vì «0 căn lệch sau hàng», không bắt buộc đối chứng dương trong lượt chấm**
  AC: AC-6
  file: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.mts:231`
  severity: medium
  source: measurement
  detail: Hàm `pha()` chỉ trả `lech.sau.tieuChi + lech.sau.phuong > 0 || lechDem.length > 0` (dòng 231). Số lệch của bản trước hàng (`lech.truoc`), số căn suy ra trên danh sách (`coSuy.size`, `kySuy.size`) và `tren20` chỉ được in ra, không có assert nào đòi các số này lớn hơn 0. Vì vậy, khi danh sách không có căn suy ra nào (pha 1 có nhãn nhưng không căn nào lọt vào danh sách, hoặc pha 2 gắn nhãn mà vẫn rỗng), `coSuy` và `kySuy` đều rỗng, `lechDem` = [], sau hàng 0 lệch, và probe thoát 0 dù không đo được gì. Đối chứng dương `--truoc-hang` mà evals.yaml E6 mô tả cũng không chạy trong lệnh chấm: `cmd: bash .../probes/do-may-thu.sh` không truyền `--truoc-hang`, và không eval nào khác gọi nó. Như vậy kết quả xanh của E6 là một phép âm tính đứng một mình. Lượt đo không tự kiểm `lech.truoc > 0` (hoặc `coSuy.size > 0`) ở pha có nhãn bật, nên không phân biệt được «bản sửa đúng» với «phép đo mù».
  rationale: AC-6 đòi probe in số căn lệch ở cả bản trước hàng lẫn sau hàng, kèm số căn có tab > 20 và đối chiếu số căn suy ra với đếm SQL độc lập; lệnh chấm chỉ xanh khi sau hàng bằng 0 mà không in hay kiểm số trước hàng thì không làm AC-6 đạt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
