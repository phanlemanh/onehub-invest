## Trong hợp đồng

- **AC-4: phép quét lược đồ bị bỏ qua ở CI dựa trên tiền đề sai «CI không có DB»; bảng mới quên khai vẫn qua CI xanh** — `pipeline/scripts/tin-anh-luoc-do.test.mjs:35` · medium · AC: AC-4
  Commit e2a760f8b cho ba ca quét (một ca xanh, hai chiều đỏ) skip khi thiếu DATABASE_URL, với lý do «CI trên GitHub chạy npm test không có DB». Lý do này sai. Job `pipeline` của .github/workflows/ci-test.yml có service PostGIS ở cổng 5433 và bước `node scripts/ci-db-init.mjs` dựng DB từ mọi migration trước khi chạy `npm test`. db/db-thu.sh dòng 153-154 cũng ghi «CI có Postgres riêng dựng từ migration». Thứ thiếu chỉ là biến DATABASE_URL: job pipeline không đặt, còn job data-api thì đặt `oneinvest_suite_dapi`. DB của job pipeline tên `oneinvest`, nên nếu chỉ đặt biến mà không đổi tên DB thì `lyDoTuChoi` vẫn từ chối.  Hậu quả: hợp đồng AC-4 ghi «phép quét nằm trong `npm test` mà CI gọi», nhưng trên CI cả ba ca luôn skip. Ca duy nhất của tệp còn chạy là ca kiểm tên tệp có trong package.json. Phép soát thuần `bangConThieuLocTinAnh` chỉ thấy bảng đã khai ở CHILD_OF_LIVE. Vì vậy một bảng mang mã tin được thêm vào FILL mà quên khai, đúng ca tệp này sinh ra để bắt (dòng 2-3), sẽ qua CI xanh và đưa dòng của tin ảnh lên cloud. ADR-0018 dòng 33 chép lại cùng tiền đề sai, còn contract.md AC-4 chưa sửa theo.  Hướng sửa: cho job pipeline một DB tên oneinvest_suite_* kèm DATABASE_URL như job data-api, hoặc sửa AC-4 và ADR cho đúng thực tế.
- **Phép quét lược đồ AC-4 bị bỏ qua im lặng trên CI, dù job pipeline của CI có sẵn DB dựng từ mọi migration** — `pipeline/scripts/tin-anh-luoc-do.test.mjs:38` · medium · AC: AC-4
  `coDb = { skip: DB ? false : ... }` bỏ qua cả ba ca quét khi thiếu DATABASE_URL. Job `pipeline` trong .github/workflows/ci-test.yml không đặt DATABASE_URL, và `db-thu.sh --chay` khi CI=true mà không có container one-invest-db thì `exec` thẳng lệnh. Vì vậy trên CI ba ca này luôn skip và job vẫn xanh. Lượt CI trước (run 50830942775, sha c1e9e79c9) đỏ đúng ở các ca này; commit e2a760f8b chữa bằng cách thêm skip.  Chú thích ở dòng 35 («CI trên GitHub chạy npm test không có DB») không đúng. Job có service PostGIS ở cổng 5433 và bước `node scripts/ci-db-init.mjs` dựng DB từ mọi migration. Chỉ thiếu biến DATABASE_URL và tên DB dạng `oneinvest_suite_*`; job data-api đã làm đúng cách đó.  Hậu quả: ai thêm vào FILL một bảng mang mã tin mà quên khai ở CHILD_OF_LIVE thì CI vẫn xanh. Phép soát thuần `bangConThieuLocTinAnh` chỉ xét bảng đã khai nên không bắt được. Đây đúng là lỗ mà AC-4 phải bịt («phép quét nằm trong `npm test` mà CI gọi»). ROADMAP V29 cũng ghi hai phép soát trong `npm test` bắt được bảng mới; chỉ ADR-0018 có nói CI bỏ qua phép quét này. Ca «nằm trong npm test» vẫn xanh vì chỉ kiểm khuôn tên tệp, không kiểm ca quét có chạy hay không.
- **Hình dạng 1 — Đo chỉ dẫn thay vì đầu ra: «nằm trong npm test» chỉ soi khuôn tệp ở package.json, còn trên CI ba ca quét lược đồ tự bỏ qua** — `pipeline/scripts/tin-anh-luoc-do.test.mjs:74` · medium · AC: AC-4
  AC-4 hứa «phép quét nằm trong `npm test` mà CI gọi». Ca ở dòng 74–80 chỉ khẳng định khuôn tệp trong `package.json` và `test-nua.json` có tên tệp này, không khẳng định phép quét CHẠY. Dòng 37–38 đặt `skip` cho cả ba ca quét khi thiếu `DATABASE_URL`.  Job `pipeline` của .github/workflows/ci-test.yml gọi `npm test` mà không đặt `DATABASE_URL` (biến này chỉ có ở dòng 124, job khác). `db/db-thu.sh --chay` khi CI=true và không có container `one-invest-db` thì `exec "$@"` luôn, cũng không đặt biến. Vì vậy trên CI ca «nằm trong npm test» xanh trong khi cả ca quét và hai chiều đỏ đều skip. Thêm vào FILL một bảng mang `offer_id` mà quên khai CHILD_OF_LIVE thì CI vẫn xanh.  Lời chú ở dòng 35 «CI trên GitHub chạy npm test không có DB» cũng không khớp: job ấy có dịch vụ Postgres :5433 và bước `ci-db-init.mjs` dựng DB từ migration, chỉ thiếu biến trỏ tới. ADR-0018 đã ghi việc CI bỏ qua, nhưng AC-4 và ca này vẫn cho kết quả đạt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh xoá không lùi được không chặn `--dich supabase` khi DATABASE_URL trỏ DB không phải máy thu**
  Người dùng thấy gì: Nếu người chạy lệnh dọn ảnh trỏ nhầm vào một bản chép cũ của dữ liệu trong khi vẫn nối thùng ảnh công khai thật, ảnh có thể bị xoá trên thùng mà dữ liệu thật vẫn còn trỏ tới chúng. Ảnh của tin thường khi đó sẽ hiện hỏng.
  Căn cứ: Chỉ xảy ra khi người chạy cấu hình sai và có cờ lời Mạnh, nhưng ảnh đã xoá khỏi thùng thì không lấy lại được.
  file: `pipeline/scripts/don-anh-tin-anh.mjs`
  severity: medium
  Đề xuất: known-limits

- **`xoa()` của đích supabase nuốt lỗi đọc thân và coi mọi HTTP 404 là «tệp không có»; lượt `--tiep` sai đích vẫn thoát 0**
  Người dùng thấy gì: Nếu địa chỉ thùng ảnh cấu hình sai, lệnh dọn có thể báo đã xong dù chưa xoá tệp nào, nên ảnh của tin ảnh vẫn mở được công khai trong khi các phép kiểm đều báo đạt.
  Căn cứ: Chỉ xảy ra khi cấu hình sai và người chạy kiểm bằng mắt vẫn phát hiện được, nhưng bị báo xong nhầm thì ảnh lộ ra ngoài mà không ai hay.
  file: `pipeline/lib/day-anh.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: sổ băm đồng bộ của cửa (c) lệnh dọn không đi qua bộ ghi thật**
  Người dùng thấy gì: Nếu sau này cách ghi sổ đồng bộ đổi khuôn, lệnh dọn có thể không nhận ra dòng tin ảnh còn trên cloud và vẫn xoá ảnh, mà bộ test hiện tại không báo.
  Căn cứ: Chưa gây hại hôm nay, chỉ là lưới an toàn có thể thủng khi code đổi; thêm ca vòng kín sau này không đắt.
  file: `pipeline/tests/tin-anh-len-cloud.itest.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

