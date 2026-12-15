# Review findings: db-thu-nguon (round 2)

Chép từ mục «Ngoài hợp đồng» của `evidence-report.md` (vòng 2, verified_commit 8e44ef1ff95c88a509f286d797c36b6fc6406b26), không chấm lại. Ô mà lượt chấm không ghi dữ liệu thì để «không ghi được».

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`db/db-thu.sh:28` — kiểm nguồn chặn cả `--chay-trong`.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9); `db/db-thu.sh` không đổi ở vòng 2 nên còn nguyên.
  file: `db/db-thu.sh`
  severity: low
  Đề xuất: không ghi được.

- **`db/db-thu.sh:25` — chú thích cuối dòng/tab thoát 2; dòng thụt bị bỏ qua.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9); `db/db-thu.sh` không đổi ở vòng 2 nên còn nguyên.
  file: `db/db-thu.sh`
  severity: low
  Đề xuất: không ghi được.

- **`db/db-thu.sh:237-238` — VACUUM và dropdb chung một nhánh lỗi, có thể sót bản.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9); `db/db-thu.sh` không đổi ở vòng 2 nên còn nguyên.
  file: `db/db-thu.sh`
  severity: low
  Đề xuất: không ghi được.

- **`that.sh:19` — đọc tệp vai khác `db-thu.sh`.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9), còn nguyên ở vòng 2.
  file: `_acceptance/db-thu-nguon/probes/that.sh`
  severity: low
  Đề xuất: không ghi được.

- **`that.sh:40` — `sed ,+1d` (đã thử: chạy được trên macOS).**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9), còn nguyên ở vòng 2; đã thử chạy được trên macOS.
  file: `_acceptance/db-thu-nguon/probes/that.sh`
  severity: low
  Đề xuất: không ghi được.

- **`db-thu.test.mjs:612-620` — ca chỉ bắt createdb/dropdb.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp từ soát vòng 1 (00bd88fc9), còn nguyên ở vòng 2.
  file: `scripts/db-thu.test.mjs`
  severity: low
  Đề xuất: không ghi được.

- **`probes/that.sh` gọi `kiem_bang` bên trong `thong_ke` — lời gọi bên trong là thừa.**
  Người dùng thấy gì: không ghi được.
  Căn cứ: mục thấp mới (đọc diff probe vòng 2). Khi `thong_ke` chạy trong `$(…)`, `exit 4` của nó chỉ thoát subshell. Không sai kết quả vì mọi chỗ đếm đều gọi `kiem_bang` trực tiếp trước (và đường `--chay` có kiểm số riêng thoát 4), nhưng lời gọi bên trong là thừa.
  file: `_acceptance/db-thu-nguon/probes/that.sh`
  severity: low
  Đề xuất: không ghi được.
