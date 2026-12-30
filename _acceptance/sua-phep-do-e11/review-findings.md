# Review findings: sua-phep-do-e11 (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mã thoát 2 «KHÔNG ĐO ĐƯỢC» mới của E11 bị chuoi-15-phut.sh đổi thành «CHƯA ĐẠT», thoát 1**
  Người dùng thấy gì: Nếu lượt kiểm chạy sau 23 giờ hoặc vắt qua nửa đêm, kết quả hiện «chưa đạt» thay vì «không đo được», dù sản phẩm không lỗi.
  Căn cứ: Chỉ ảnh hưởng người chấm trong khung giờ khuya, không mất hay lộ dữ liệu, chạy lại vào giờ khác là hết và sửa sau không tốn nhiều.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.sh`
  severity: medium
  Đề xuất: known-limits

- **chuoi-mot.mjs không nhận mã 2 của E11, nên lượt E1/E2 sau 23:00 hay vắt nửa đêm báo HỎNG thay vì không đo được**
  Người dùng thấy gì: Lượt kiểm chạy khuya có thể báo hỏng dù mã đúng, làm người đọc kết quả tưởng có lỗi thật.
  Căn cứ: Hậu quả nhẹ, chỉ xảy ra trong khung giờ khuya, không động tới dữ liệu và chạy lại ban ngày là gỡ được.
  file: `_acceptance/sua-phep-do-e11/rang/chuoi-mot.mjs`
  severity: low
  Đề xuất: known-limits

- **Bộ canh bộ nhớ gửi SIGTERM theo tệp pid cũ không được xoá, có thể trúng tiến trình khác**
  Người dùng thấy gì: Khi máy chấm cạn bộ nhớ, bộ canh có thể dừng nhầm một việc khác đang chạy trên cùng máy, tuy khả năng rất thấp.
  Căn cứ: Cần nhiều điều kiện hiếm cùng xảy ra, việc bị dừng nhầm chạy lại được và không mất dữ liệu sản phẩm.
  file: `_acceptance/sua-phep-do-e11/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **Lượt vắt nửa đêm vẫn bị báo HỎNG / CHƯA ĐẠT, vì cả hai lệnh bọc nuốt mã 2 «KHÔNG ĐO ĐƯỢC» của E11**
  Người dùng thấy gì: Kiểm vào khoảng 23 giờ tới nửa đêm, hoặc lượt kiểm kéo qua ngày mới, sẽ báo đỏ dù sản phẩm đúng.
  Căn cứ: Gây đỏ oan cho người chấm nhưng không ảnh hưởng dữ liệu hay sản phẩm, chạy lại vào giờ khác là hết và sửa sau rẻ.
  file: `_acceptance/sua-phep-do-e11/rang/chuoi-mot.mjs`
  severity: medium
  Đề xuất: known-limits

- **Nhóm «tệp đã gỡ hai dòng» của E3 chạy trên cây giống hệt nhóm đầu, nên không chứng được gì thêm**
  Người dùng thấy gì: Một nửa số lượt kiểm danh sách «đã biết» chỉ lặp lại nửa kia, nên trông như kiểm thêm một trường hợp mà thực ra không.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu và các trường hợp cần kiểm vẫn được chạy, chỉ tốn thời gian và dễ gây tin tưởng quá mức.
  file: `_acceptance/sua-phep-do-e11/rang/da-biet.mjs`
  severity: medium
  Đề xuất: known-limits

- **E4 sẽ sập sau khi gộp nếu hàng may-2 được đóng, trái lời hứa chạy lại được trên nhánh của việc khác**
  Người dùng thấy gì: Sau này khi một việc khác sửa xong một giới hạn còn lại, một phép kiểm của việc này sẽ báo đỏ dù việc kia làm đúng.
  Căn cứ: Chỉ lộ ra ở một việc tương lai, không động tới dữ liệu hay người dùng và lúc đó sửa phép kiểm cũng rẻ.
  file: `_acceptance/sua-phep-do-e11/rang/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

- **Canh bộ nhớ báo «đã dừng các lượt» nhưng tiến trình cháu vẫn chạy mồ côi**
  Người dùng thấy gì: Khi máy chấm cạn bộ nhớ, hệ thống báo đã dừng lượt kiểm nhưng phần nặng nhất vẫn chạy thêm một lúc và để lại tệp tạm, việc khác trên máy chưa được trả bộ nhớ ngay.
  Căn cứ: Chỉ xảy ra khi máy thiếu bộ nhớ, phần còn lại tự dừng sau đó, không mất dữ liệu nhưng thông báo dễ làm người vận hành hiểu sai.
  file: `_acceptance/sua-phep-do-e11/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): vế `s0 === await trangThai()` trong phép «ghi lại» không có đối chứng dương, bỏ hẳn DO3 vẫn đúng**
  Người dùng thấy gì: Nếu sau này bước đo vẫn ghi dòng kết quả nhưng thôi lưu ảnh chụp trạng thái, phép kiểm có thể vẫn báo đạt.
  Căn cứ: Chỉ là chỗ hở của phép kiểm trước một kiểu lỗi giả định, chưa được chạy thử, chưa gây mất dữ liệu và bổ sung sau được.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
  severity: low
  Đề xuất: known-limits

## Phụ lục — chi tiết từng mục (theo thứ tự trên)

### 1. chuoi-15-phut.sh:18 (nguồn: conventions)

Tệp .mjs thêm trạng thái «lượt vắt qua nửa đêm» với mã 2 (dòng 20 và 138), nhưng chuoi-15-phut.sh không được sửa theo: dòng 18 gộp mọi mã khác 0 thành «CHƯA ĐẠT». Người soát đã thử với giờ giả 23:10 và đưa mã 2 qua đúng câu lệnh ở dòng 18. Bộ kiểm giờ giả của E1 gọi thẳng tệp .mjs nên không thấy. Sửa thì cần thêm tệp .sh vào CHO_PHEP của pham-vi.mjs và danh sách tệp ở E4.

### 2. chuoi-mot.mjs:57 (nguồn: conventions)

Hàm xanh() chỉ nhận mã 0, nên khi E11 trả mã 2 thì in «HỎNG [bộ kiểm] tệp mới đạt mọi mục», kéo theo các mục sau cũng HỎNG và chay.sh in «CHƯA ĐẠT». Lượt mat-nk2 đòi mã 1 nên cũng hỏng theo.

### 3. chay.sh:29 (nguồn: conventions)

luot() ghi tệp pid khi bắt đầu nhưng không xoá khi xong. Khi bộ nhớ trống dưới 15%, canh() gửi TERM tới mọi tệp pid, kể cả của lượt đã kết thúc. Nếu số pid đã được cấp lại, tiến trình khác bị dừng.

### 4. chuoi-mot.mjs:57 (nguồn: bugs)

Cùng gốc với mục 1 và 2: cả chuoi-mot.mjs lẫn chuoi-15-phut.sh đều nuốt mã 2. Design §2 ghi đây là không đo được, không phải hỏng. chay.sh có mã riêng cho ca thiếu bộ nhớ nhưng không có đường tương ứng cho nửa đêm.

### 5. da-biet.mjs:50 (nguồn: bugs)

cay() (dòng 25) luôn lọc hai dòng S02 và S09 khỏi nền trước khi ghép lại, nên hai nhóm của vòng ngoài sinh muc-tieu.json trùng từng byte ở cả năm biến thể. Vế kỳ vọng «tệp hiện hành đã gỡ hai dòng» của E3 không thể đỏ khác nhóm đầu.

### 6. pham-vi.mjs:66 (nguồn: bugs)

Chiều đỏ thứ ba đòi hàng may-2 còn `song`. Người soát dựng lại trong kho tạm: chỉ đổi may-2 sang `chet` thì lệnh đỏ với lỗi «chiều đỏ không đổi được so-gioi-han.tsv», dù bốn hàng cần canh vẫn đóng.

### 7. chay.sh:29 (nguồn: bugs)

TERM chỉ tới chuoi-mot.mjs, đang kẹt trong spawnSync, nên tiến trình đo bên dưới không nhận tín hiệu; khối finally không chạy, thư mục tạm bt36-* bị bỏ lại. Người soát đã thử cơ chế bằng một cặp tiến trình cha con.

### 8. chuoi-15-phut.mjs:85 (nguồn: measurement)

Vế so trạng thái (md5 của enrichment_value_state và enrichment_value_change) chỉ so «không đổi», trong khi xoaKy không xoá gì ở hai bảng ấy; mục «bản bỏ DO3» vẫn đòi vế này đúng. Đọc mã, chưa chạy đột biến. Phần dòng dq_check_results đã có đối chứng.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
