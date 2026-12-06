# Review findings: trang-du-an-invest (round 2)

Người chấm: M5.chấm-2, làn tay, run-log ghi lúc chạy, tại `5f49fa38a4880aeaef54b4eb50067d1f19aa7ec3`. Đo trên DB riêng lượt
`oneinvest_suite_da13ui` (TEMPLATE `oneinvest_may_thu` lúc 14:57:26–14:57:38Z, áp migration 164; đã xoá 15:52Z).

## Đính chính vòng 1

- **Mục «AC-3 / E17: hai chữ tiến độ S08 chưa có dòng ánh xạ» của vòng 1 là SAI.** Câu soát của người chấm cắt chữ ở dấu phẩy nên
  một chữ dài thành hai mảnh lạ. Thước E17 (tự so chữ nguyên vẹn) ở lượt thử 0d1820ae và ở vòng 2 đều ra chữ lạ = 0 (13 chữ tiến độ,
  1 chữ trạng thái bán). Đề xuất sửa `pipeline/mappings.yaml` của vòng 1 không cần làm.

## Trong hợp đồng

Không còn mục nào. Hai lỗi vòng 1 đã sửa và đo lại:
- AC-4 / E4: dòng nguồn in «cập nhật 2026-12-03.» trên dữ liệu thật (E9-step1, step3), đáp án ca E4 viết tay và có ca đòi không in «—».
- AC-12 / E17: thước dùng một mốc `now()` trong giao dịch REPEATABLE READ; 417 dự án, 10.106 tin khớp; đối chứng đột biến 2/2 lệch.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Toà khác lối viết vẫn hiện hai lần.** Hàm `gopToaTrung` gộp được bản giống chữ sau khi bỏ dấu («TOA A1» với «Toà A1»), nhưng
  không gộp bản khác cách viết số và khoảng trắng: E9-step1 còn cặp kiểu «HAIAU1» cạnh «Hải Âu 01», «SAOBIEN1» cạnh «Sao Biển 01».
  Hàm tự khai không gộp bí danh khác chữ (việc của danh bạ). severity: low. Đề xuất: new-contract (gộp bí danh toà ở dãy danh bạ).
- **Phân khu có mục không phải phân khu và bản trùng có hay không «The»** (tác tử E19 thấy trên E9-step1). Cùng gốc dữ liệu danh bạ.
  severity: low. Đề xuất: new-contract cùng mục trên.
- **«Căn chủ đầu tư còn 342 — Trên 342 căn trong quỹ»** vẫn như vòng 1: số còn bằng tổng quỹ. Chưa soát là dữ liệu bản chụp hay
  cách tính. severity: low. Đề xuất: soát ở vòng sau hoặc khi nạp bản chụp mới.
- **Huy hiệu «Đang mở bán» cạnh ô «Tình trạng: Chưa có thông tin»** — đúng thiết kế (chữ tiến độ nguồn không lên cloud, chỉ «Đã bàn
  giao» được ánh xạ thành chữ), nhưng người đọc thấy hai tín hiệu lệch nhau. severity: low. Đề xuất: known-limits.
- **`soThapPhanVn` không đổi dấu thập phân trước «m²»**: `\b` sau ký tự «²» không khớp, nên «12.5 m²» giữ nguyên (thử bằng node). Trên
  DB lượt: 0/62 quy mô có dạng này, 10 quy mô dạng «ha» đổi đúng. severity: low. Đề xuất: sửa khi chạm lại tệp.

## Không do hàng này

- **E9 lần chụp bước 3 đầu tiên ra trang lỗi** «Không tải được dữ liệu». Log dev server: Postgres «could not resize shared memory
  segment … No space left on device» — `/dev/shm` của container `one-invest-db` chỉ 64 MB và lúc đó E17 đang chạy song song. Chụp lại
  sau khi E17 xong: tab Cho thuê chạy bình thường. Đây là giới hạn hạ tầng M5 (cỡ shm), không phải code. Người chấm không giữ ảnh lỗi.
- Số tin trên trang dự án đổi giữa hai lần chụp (1.650 lúc ~14:59Z, 1.646 lúc 15:47Z): mốc 30 ngày trôi theo giờ, dữ liệu đúng.

Cụm ngoài vùng phủ: cluster: n-a.
