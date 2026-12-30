# Review findings: s01-quet-them-giua-tuan (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E1, E2 và E4 thiếu tệp mã mà chính lệnh kiểm chạy**
  Người dùng thấy gì: Về sau, nếu phần dùng chung mà các phép kiểm dựa vào bị sửa, kết quả nghiệm thu cũ có thể vẫn được coi là còn đúng. Một lỗi ở lượt thu thứ Tư hay ở dấu báo hỏng khi đó có thể lộ ra muộn.
  Căn cứ: Hiện lượt thu vẫn chạy đúng và không mất hay lộ dữ liệu; đây là lỗ hổng của hồ sơ kiểm, ghi lại rồi bổ sung sau với chi phí thấp.
  file: `_acceptance/s01-quet-them-giua-tuan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình 4 (không ghim thông điệp đủ phân biệt): chiều đỏ AC-2 «bản phá đặt sleep trước cổng nguồn» nhận cả bản phá vỡ vì lý do khác**
  Người dùng thấy gì: Phép kiểm cho việc nguồn đang tạm dừng thì không được nghỉ chờ chưa đủ chặt: nó có thể báo đã bắt được lỗi dù thật ra hỏng vì lý do khác. Nếu sau này lỗi ấy xuất hiện, có thể không được phát hiện đúng.
  Căn cứ: Người dùng không bị ảnh hưởng lúc này, không mất hay lộ dữ liệu, và siết phép kiểm về sau là việc nhỏ.
  file: `scripts/s01-giua-tuan.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết từng mục

### 1. `paths` của E1, E2, E4

Vị trí: `_acceptance/s01-quet-them-giua-tuan/evals.yaml:9`. Nguồn: conventions.

`paths` quyết định khi nào bằng chứng bị coi là cũ. Hàm `cay()` trong `scripts/s01-giua-tuan.test.mjs` (dòng 78) chép `scripts/lib/job-step.sh` thật vào cây tạm, và `kiemAc1`, `kiemAc2` khẳng định trên dòng JOB STEP, JOB FAIL do tệp ấy in ra; E3 và E5 có khai tệp này, E1 và E2 thì không. Ca kiểm của E4 nạp `scripts/chuan-dau-ra/xet.mjs`, tệp này import `../lib/freshness.mjs` (dòng 7), nhưng `paths` của E4 không có `scripts/lib/freshness.mjs`. Cùng loại lỗi vòng 1 đã nêu cho E5; quyết định d-20261229T163809Z-18 chỉ bổ sung cho E5.

### 2. Chiều đỏ AC-2 «đặt sleep trước cổng nguồn»

Vị trí: `scripts/s01-giua-tuan.test.mjs:403`. Nguồn: measurement.

`assert.throws(() => kiemCong(r, "thứ Tư", 3), /thứ Tư: cổng trả 3/u)` chỉ khớp phần đầu của câu lỗi chung mà `kiemCong` (dòng 352) in ra, bất kể lệch mã thoát, cổng không được gọi hay có lần nghỉ thừa. Ca không có đối chứng dương trên bản phá (mã thoát của bản phá, sổ lời gọi bắt đầu bằng `sleep N` rồi `node:vong-doi S01`). Người soát thử `kiemCong` rút gọn với kết quả giả của một tệp bọc vỡ cú pháp và `assert.throws` vẫn qua. Ca chiều đỏ ngay trên (dòng 393–395) đã có đối chứng. Đây là độ yếu của phép đo, không phải lỗi hành vi của tệp bọc.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
