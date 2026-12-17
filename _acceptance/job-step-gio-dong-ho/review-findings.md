## Trong hợp đồng

- **Hình dạng 5: tuyên quét LỚP nhưng ma trận chiều đỏ thiếu phần tử, AC-4 kê 10 dạng mà chỉ có 8 mẫu đột biến**
  file: `scripts/job-step-gio-doc.test.mjs:154`
  severity: medium
  AC: AC-4
  source: measurement
  detail: AC-4 của contract kê sáu dạng neo cuối dòng (`nhanh 0$`, `nhanh [01]$`, `nhanh ([01])$`, `nhanh \d$`, `nhanh \d+$`, `nhanh (\d+)$`) và bốn dạng lấy token cuối (`$NF`, `.at(-1)`, `.pop()`, `.endsWith(`), rồi hứa «mẫu đột biến của từng dạng bị bắt». Ca «JSG-AC-4 chiều đỏ và ô dương» (dòng 154–171) chỉ có 8 assert bắt: `nhanh 0$`, `([01])$`, `[01]$`, `\d+$`, `(\d+)$`, `$NF`, `.at(-1)`, `.endsWith(" nhanh 1")`. Hai dạng `nhanh \d$` (nhánh `\d\+?` khi không có `+` của NEO_CUOI, dòng 134) và `.pop()` (một nhánh của TOKEN_CUOI) không có mẫu đột biến nào. Nếu sau này ai sửa regex làm rơi hai nhánh đó, lưới quét toàn kho vẫn trả mảng rỗng và vẫn xanh. evals.yaml E6 cũng tự kê «tám mẫu đột biến», nghĩa là ma trận viết trước đã có ít phần tử hơn lớp mà AC-4 tuyên. Số assert (8) khác số phần tử của lớp (10).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca phạm vi JSG-AC-6 nằm vĩnh viễn trong scripts/*.test.mjs, so với merge-base nên sẽ làm đỏ CI của mọi PR sau**
  Người dùng thấy gì: Sau khi gộp, các thay đổi không liên quan của người khác (kể cả sửa nhỏ ở phần khác của sản phẩm) có thể bị báo đỏ oan ở bước kiểm tự động, làm chặn việc gộp.
  Căn cứ: Hậu quả nặng vì chặn mọi thay đổi sau, nhưng không mất dữ liệu và chỉ là báo đỏ giả; sửa rẻ và nên làm thành việc riêng ngay sau vòng này.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Ca JSG-AC-6 kiểm phạm vi nhánh nằm cố định trong scripts/*.test.mjs, sẽ đỏ trên mọi PR sau này**
  Người dùng thấy gì: Sau khi gộp, mọi thay đổi khác của đội, dù chỉ sửa tài liệu, có thể bị báo đỏ oan ở bước kiểm tự động và bị kẹt không gộp được.
  Căn cứ: Hậu quả nặng với tiến độ của cả đội nhưng không hỏng dữ liệu hay người dùng cuối; chỉ cần gộp chung với việc xử lý t1 trong một hàng riêng.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 3: chỉ kiểm chuỗi có mặt, trong khi lời hứa là quan hệ giữa dòng cũ và dòng mới (do-luot-dem.sh chỉ khác ở đuôi neo)**
  Người dùng thấy gì: Bộ đo thời lượng lượt đêm có thể bị sửa sai ngoài phần đã định mà bài kiểm vẫn báo xanh, làm số đo sau này lệch mà không ai hay.
  Căn cứ: Rủi ro chỉ xảy ra nếu sau này có người sửa nhầm, không ảnh hưởng người dùng hiện tại và chỉ làm sai số đo nội bộ; ghi lại là đủ.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: lời hứa «mọi bước của lượt nhanh, lượt 00:00 và nhánh đụng khoá đều mang luc» chỉ được đo trên điểm-case, còn các ca chạy tệp bọc thật lại nhận dòng không có luc**
  Người dùng thấy gì: Nếu sau này có người thêm một đường in dòng log khác, một số bước có thể mất giờ đồng hồ mà bài kiểm vẫn không báo.
  Căn cứ: Hiện mã chỉ có một chỗ in nên log đúng; rủi ro chỉ là bắt chậm lỗi tương lai về số đo nội bộ, không hại người dùng và tự thấy được khi đọc log.
  file: `scripts/job-step-thoi-luong.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
