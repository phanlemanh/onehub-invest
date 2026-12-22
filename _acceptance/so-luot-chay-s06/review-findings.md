# Review findings: so-luot-chay-s06 (round 1)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): SLC-AC-7 «chuỗi bước lệch tệp bọc» bỏ sót job_run thụt lề và job_step** — `pipeline/scripts/so-luot-chay-thuan.test.mjs:181` · medium · AC: AC-7
  AC-7 và E8 hứa: tệp bọc scripts/chotot-daily.sh thêm một bước thì phép kiểm đỏ. Đây là lời hứa cho cả lớp «mọi cách thêm bước». Hàm kiemChuoiBuoc rút bước bằng regex neo đầu dòng `^job_run ${khai.job} (\S+)` (cờ gm), nên chỉ thấy dòng job_run không thụt lề. Chiều đỏ trong ca «SLC-AC-7 khai job đúng tên, nguồn, log và chuỗi bước của tệp bọc» chỉ nối đúng một dạng: `\njob_run chotot-daily buoc-moi node x.mjs\n` ở cột 0, tức đúng dạng regex bắt được. Không có ca cho job_run nằm trong if/for (thụt lề), cũng không có ca cho `job_step chotot-daily …`, dù job_step cũng in dòng JOB STEP [chotot-daily] mà bộ nạp đọc.  Đã chạy thử cùng regex trên bản sao trong bộ nhớ của scripts/chotot-daily.sh, chèn khối `if true; then` + `  job_run chotot-daily buoc-moi node x.mjs` + `fi` và một dòng `job_step chotot-daily b7 node y`: danh sách rút ra vẫn đúng năm bước cũ, nên phép kiểm vẫn xanh dù tệp bọc có thêm hai bước. Dạng thụt lề có thật trong kho: scripts/cloud-sync.sh dòng 64–83 dùng `  job_run cloud-sync …`.  Hậu quả: CI xanh trong khi khai ở pipeline/so-luot-chay/job.mjs đã lệch tệp bọc. Lệch chỉ lộ lúc chạy, dưới dạng «bước lạ» với step_no trống, và job_runs vẫn có thể kết luận lượt là ok vì không đòi bước mới.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Plist của job mới nằm ngoài pipeline/cron nên màn job trên Ops sẽ không bao giờ thấy lịch com.oneinvest.so-luot-chay**
  Người dùng thấy gì: Sau khi cài lịch, người vận hành sẽ không thấy việc nạp sổ lượt chạy trong danh sách việc chạy nền trên trang Ops. Nếu nó hỏng hoặc ngừng chạy, chỉ biết được khi mở nhật ký.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ thiếu tầm nhìn trong lúc kênh báo lỗi vốn đang tắt; ghi thành hạn chế đã biết để xử lý ở bước triển khai hoặc hàng làm màn Ops.
  file: `pipeline/so-luot-chay/com.oneinvest.so-luot-chay.plist`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
