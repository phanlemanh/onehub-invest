## Trong hợp đồng

- **Ca VT1-AC-2/xung-dot-du-an báo xanh khi không chạy (return thay vì t.skip)**
  file: `pipeline/tests/gan-tin-len-cloud.itest.mjs:100`
  severity: low
  AC: AC-2
  source: bugs
  detail: Trong caDl("VT1-AC-2/xung-dot-du-an"), khi DB của lượt không có dự án thứ hai (`nen.duAn2` rỗng), ca chỉ `return` nên node:test ghi là PASS. Ca này là ô duy nhất kiểm `xung_dot_muc = 'du_an'` (muc NULL, project_node_id NULL) của view offer_registry_link. Các ca thiếu nền khác trong cùng tệp đều gọi `t.skip(...)` (dòng 49, 70, 147, 220), riêng ca này thì không. Hệ quả: bằng chứng E2/E3 có thể đếm ô xung đột dự án là đã đạt dù ca không hề chạy, tức một lỗi im lặng trong thước nghiệm thu. Sửa: nhận `t` rồi `return t.skip("DB lượt thiếu dự án thứ hai")`, hoặc assert rằng có nền.

- **Hình dạng 4 (âm-tính-một-mình): VT1-AC-7/revoke kiểm has_table_privilege=false nhưng anon chưa từng có quyền trên hai bảng**
  file: `pipeline/tests/gan-tin-ddl.itest.mjs:96`
  severity: high
  AC: AC-7
  source: measurement
  detail: Ca chạy `GRANT SELECT ON ALL TABLES IN SCHEMA ${SCH} TO anon` khi lược đồ còn rỗng (comment tự ghi «không có bảng nào lúc này»). GRANT ON ALL TABLES chỉ áp cho bảng đang có, nên hai bảng do CATCHUP tạo sau đó không bao giờ có quyền của anon/authenticated. Vì vậy `assert.equal(x.ok, false, ...)` vẫn xanh dù tệp catchup không có REVOKE. Ca thiếu đối chứng dương: chưa từng cho thấy anon đọc được bảng trước REVOKE, ví dụ bằng ALTER DEFAULT PRIVILEGES như Supabase, hoặc GRANT sau khi tạo bảng rồi áp lại CATCHUP. Trong ca này chỉ có `assert.match(CATCHUP, /REVOKE ALL ON .../)` giữ được lời hứa, mà đó là phép soi chuỗi trong tệp chứ không đo hành vi quyền.

- **Hình dạng 4 (âm-tính-một-mình): E1 / VT1-AC-1/khop-dem-thang chỉ assert soLech = [], chiều đỏ --thu-pha không nằm trong lệnh chấm**
  file: `pipeline/tests/gan-tin-len-cloud.itest.mjs:205`
  severity: high
  AC: AC-1
  source: measurement
  detail: `assert.deepEqual(soLech(a, b), [], ...)` và `a.moCoi = {upi:0,nut:0}` đều là assert «không lệch». Ở cả itest lẫn lệnh E1 (`vt1_dem` = `gan-tin-db.sh dem`, chỉ chạy `--chi-may-thu --doi-chieu`) không có ca nào cho thấy cùng phép so phát hiện được lệch. evals.yaml E1 ghi chiều đỏ là «ca cấy trong cùng lệnh, cờ --thu-pha … thoát 1 nêu «xung_dot lọt: offer_building»», nhưng không test nào gọi `chayDoiChieu({thuPha:true})` hay `viewDotBien`, và gan-tin-db.sh cũng không truyền `--thu-pha`. Nếu soLech hoặc demThang hỏng theo hướng luôn trả rỗng hay luôn khớp, E1 vẫn xanh. Thông điệp đỏ «xung_dot lọt: offer_building» cũng chưa được ghim ở đâu.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): VT1-AC-3/khop-data-api đọc hằng THU_TU_TEN bằng regex rồi tự viết lại thuật toán, không chạy hàm chọn tên của data-api**
  file: `pipeline/tests/gan-tin-len-cloud.itest.mjs:184`
  severity: medium
  AC: AC-3
  source: measurement
  detail: Ca dùng regex `/const THU_TU_TEN = \[([^\]]+)\]/` để rút mảng hằng trong data-api/src/routes/properties.ts, rồi tự tính `thuTu.map(...).find(Boolean)` làm giá trị mong đợi. evals.yaml E3 hứa so «tên do hàm chọn tên của data-api (properties.ts) ra», nhưng mã thật của data-api (vòng `for (const nguon of THU_TU_TEN) { const t = tens.find(...) }` quanh dòng 169, cùng câu truy vấn nạp `tens` với lọc retired_at và thứ tự first_seen) không bao giờ được gọi. Ca chỉ đo hằng số, tức chỉ dẫn, chứ không đo đầu ra của data-api. Data-api đổi cách nạp hay chọn `tens` mà giữ nguyên hằng thì ca vẫn xanh. Bộ toà cấy chọn đúng kiểu mỗi nguồn một tên, nên phép so rút về «thứ tự ARRAY trong view = thứ tự trong hằng».

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
