## Trong hợp đồng

- **Nhánh `-f` của phanLop nhận mọi `-f "$ROOT/x.mjs"`, kể cả `rm -f`/`cp -f`/`ln -f`, không chỉ phép kiểm tồn tại**
  file: `scripts/audit-p1-resilience/acceptance.mjs:368`
  severity: low
  AC: AC-9
  source: conventions
  detail: Điều kiện là `/-f\s+$/.test(truoc)` (và regex `kiemTon` ở dòng 349 cũng thế). Nó không đòi ngữ cảnh `[ … -f` hay `test -f`. Một dòng `rm -f "$ROOT/pipeline/x.mjs"` hay `cp -f …` sẽ lặng lẽ vào lớp module_tuy_chon. Đường ấy còn vào `kiemTon`, nên một phép gán trỏ cùng tệp cũng qua. AC-9 nói lớp thứ năm chỉ dành cho «tệp .mjs có kiểm tồn tại -f», còn dạng gọi thước không nhận thì phải thoát 3 và gọi tên. Lỗ này cho một dạng gọi lạ lọt qua mà không đỏ. Nên bám vào ngữ cảnh kiểm tồn tại, ví dụ `(\[\[?|\btest)\s+(!\s+)?-f\s+$`, và thêm một ca đỏ cho `rm -f`.
  rationale: AC-9 đòi lớp module tuỳ chọn chỉ nhận tệp có kiểm tồn tại -f và dạng gọi không nhận phải thoát 3, mà rm -f/cp -f lại lọt vào lớp ấy.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép kiểm dương của lớp module tuỳ chọn yếu hơn lời E11: chỉ đòi > 0, lời đòi «nhận đủ hai lần»**
  Người dùng thấy gì: Bộ kiểm có thể vẫn báo xanh khi một dòng của bước bù ảnh bị mất, nên một thay đổi nhỏ ở đó có thể không bị phát hiện.
  Căn cứ: Chỉ làm bộ kiểm lỏng hơn lời hứa trong tài liệu, không ảnh hưởng dữ liệu hay người dùng cuối, và sửa sau rẻ.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **E10 đòi mỗi ca in dòng an toàn, thước chỉ in một lần và không kiểm cờ SAI**
  Người dùng thấy gì: Bộ kiểm chỉ ghi dòng xác nhận an toàn một lần thay vì ở mọi ca, nên người đọc kết quả khó thấy bằng chứng cho từng ca.
  Căn cứ: Việc chặn chạy sai chỗ vẫn hoạt động, chỉ thiếu bằng chứng hiển thị, không mất hay lộ dữ liệu.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Phép soát môi trường không có DATABASE_URL/PG*/khoá model không bao giờ đỏ được**
  Người dùng thấy gì: Phép soát rằng lượt thử không mang khoá hay địa chỉ cơ sở dữ liệu thật đúng nhờ cách dựng, nhưng không tự bắt được nếu sau này ai đó thêm vào.
  Căn cứ: Hiện không có rủi ro vì mọi bước đều là bản giả, và nếu có lỗi sau này cũng chỉ ảnh hưởng bộ kiểm, không ảnh hưởng người dùng.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: known-limits

- **Check lớp module tuỳ chọn dùng `> 0`, yếu hơn lời E11 «nhận đủ hai lần»**
  Người dùng thấy gì: Bộ kiểm có thể vẫn xanh khi bước bù ảnh mất một nửa cách khai báo, nên thay đổi nhỏ ở đó khó bị phát hiện.
  Căn cứ: Chỉ làm bộ kiểm lỏng hơn lời hứa, không ảnh hưởng người dùng, và sửa sau rẻ.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: kiểm «có mặt» (>0) thay cho lời hứa quan hệ «nhận đủ hai lần $ROOT của bước bù ảnh S03»**
  Người dùng thấy gì: Bộ kiểm chỉ xác nhận có mặt chứ không so đúng cặp khai báo của bước bù ảnh, nên một sai lệch một nửa có thể lọt.
  Căn cứ: Thiếu chặt chẽ ở bộ kiểm chứ không ở sản phẩm, không mất dữ liệu và sửa sau rẻ.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho QUAN HỆ): dòng 'an toàn: HOME và TMPDIR dưới sandbox' in ra vô điều kiện (r2 · tệp đã đổi)**
  Người dùng thấy gì: Công cụ kiểm tra có một dòng báo an toàn luôn hiện ra dù điều kiện thật có đúng hay không, nên dòng đó có thể làm người đọc tưởng đã được kiểm.
  Căn cứ: Chỉ làm giảm độ tin của báo cáo kiểm tra, không làm mất hay lộ dữ liệu của người dùng; ghi lại là đủ, sửa sau không tốn kém.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không đối chứng dương): gác DATABASE_URL/PG*/khoá model không bao giờ nổ được (r2 · tệp đã đổi)**
  Người dùng thấy gì: Phép soát rằng lượt thử không dùng nhầm cơ sở dữ liệu hay khoá thật không bao giờ báo lỗi được, nên nó chưa chứng minh được điều nó hứa.
  Căn cứ: Rủi ro chỉ ở chỗ kiểm tra có thể bỏ sót khi có người sửa thước sai, không ảnh hưởng người dùng cuối; có thể ghi nhận và sửa khi tiện.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): hai ca «chiều đỏ» AC-5 và AC-7 chỉ phủ định điều kiện xanh (r2 · tệp đã đổi)**
  Người dùng thấy gì: Hai ca thử trường hợp lỗi chỉ xác nhận là không thành công mà không nói rõ vì sao, nên có thể xanh vì một lỗi khác.
  Căn cứ: Chỉ làm giảm độ tin của phép kiểm tra, không gây mất dữ liệu cho người dùng; sửa sau rẻ và an toàn.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không thể sai): «script không spawn» ở đối chứng HOME đúng theo cấu trúc (r2 · tệp đã đổi)**
  Người dùng thấy gì: Một phép kiểm trong công cụ thử luôn đúng theo cách dựng nên không phát hiện được lỗi, nhưng nó không ảnh hưởng đến người dùng.
  Căn cứ: Giá trị bắt lỗi thấp, không gây hại cho người dùng, chi phí sửa lớn hơn lợi ích nên chấp nhận và ghi vết.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
