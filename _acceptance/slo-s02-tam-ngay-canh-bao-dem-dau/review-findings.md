## Trong hợp đồng

- **Hình dạng 4 (assertion âm tính một mình): ca CLI localhost của HT48-AC-10 kiểm «từng lỗi con» bằng vòng lặp với mọi phần tử, rỗng vẫn qua**
  AC: AC-10
  file: `scripts/check-freshness.test.mjs:1220`
  severity: medium
  source: measurement
  detail: Tên ca và E10 hứa CLI thật in «từng lỗi con». Ở nhánh localhost, dòng 1218–1220 chỉ có `for (const l of gd.slice(1)) assert.match(l, /^ {2}connect ECONNREFUSED /)`. Ca không ghim số dòng con (không có `gd.length >= 3` hay đếm theo số địa chỉ ::1/127.0.0.1), và không có đối chứng dương nào cho thấy CLI thật đã in ít nhất một lỗi con. Khi stderr chỉ có dòng đầu, `gd.slice(1)` rỗng nên vòng lặp qua mà không assert nào chạy. Các phép còn lại không bù được chỗ này. `loiConLoi(moTaLoi)` (dòng 1221) gọi thẳng hàm export, không đi qua CLI. Chiều đỏ (dòng 1232) cũng chỉ đột biến rồi gọi `moTaLoi` trực tiếp. Hệ quả: nếu `main()` của scripts/check-freshness.mjs (dòng 105) thôi in các dòng của `moTaLoi(e)` sau dòng đầu, hoặc pg không trả AggregateError cho localhost, ca HT48-AC-10 vẫn xanh, trong khi lời hứa ở bề mặt CLI không được đo.
  rationale: AC-10 đòi chạy CLI thật và chiều đỏ «bỏ phần in lỗi con thì ca đỏ»; ca CLI hiện vẫn xanh khi không có lỗi con nào, nên chiều đỏ của AC-10 không được đo ở bề mặt CLI.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **moTaLoi ưu tiên e.code hơn e.message: lỗi Postgres/kết nối thường chỉ còn mã, mất thông điệp**
  Người dùng thấy gì: Khi phép đo độ tươi không chạy được vì lỗi cơ sở dữ liệu hay kết nối đơn lẻ, người vận hành chỉ thấy một mã lỗi ngắn, không thấy tên bảng hay địa chỉ máy bị lỗi. Phải tự tra mã mới biết nguyên nhân.
  Căn cứ: Lệnh vẫn thoát đỏ và vẫn nêu mã lỗi, nên không mất dữ liệu và không bị báo nhầm là ổn; chỉ chẩn đoán chậm hơn, và sửa sau rất rẻ.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
