# Review findings: nhip-song-db-khong-ghi-cay-kho (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E1 kiểm .gitignore nhưng `paths` không khai .gitignore, nên bằng chứng không cũ đi khi .gitignore đổi**
  Người dùng thấy gì: Nếu sau lần chấm có người sửa danh sách tệp bị bỏ qua của kho, kết quả kiểm cũ vẫn được coi là còn hiệu lực dù điều kiện đã không còn đúng. Bộ test vẫn chạy đúng, chỉ là cảnh báo bằng chứng đã cũ có thể không bật.
  Căn cứ: Hậu quả nhẹ, không mất dữ liệu, chỉ ảnh hưởng độ tin của bằng chứng cũ và người ký vẫn chạy lại được khi nghi ngờ.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **dau_app ngã về `stat -f` kiểu GNU (stat hệ tệp) trên Linux, làm so mtime lệch giả**
  Người dùng thấy gì: Nếu bước kiểm này chạy trên máy Linux, nó sẽ báo đỏ giả dù không có gì đổi. Trên hai máy đang dùng thì không xảy ra.
  Căn cứ: Chưa gây hại vì chỉ hai máy macOS chạy bước này; gặp thì chỉ là đỏ giả, chạy lại hay sửa sau đều rẻ.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: E3/AC-3 chỉ kiểm chiều âm (không đỏ), bộ dò này không có đối chứng dương, và chỉ số «giao nhau» đo khoảng chạy của tiến trình chứ không đo cửa sổ dò**
  Người dùng thấy gì: Phép thử chạy chồng hai bộ test chỉ chứng minh không bị đỏ, nó không tự chứng minh được rằng bản chưa sửa sẽ đỏ. Việc chứng minh lỗi cũ nằm ở phép kiểm cây kho, nên rủi ro bỏ sót là nhỏ.
  Căn cứ: Không mất dữ liệu và không ảnh hưởng người dùng cuối; phần bắt lỗi cũ đã có ở phép kiểm khác nên khoảng hở chỉ là độ chặt của bằng chứng.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
