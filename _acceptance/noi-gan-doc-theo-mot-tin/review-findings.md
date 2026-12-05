# Review findings: noi-gan-doc-theo-mot-tin (vòng 2)

# Review findings: noi-gan-doc-theo-mot-tin (round 2)

## Trong hợp đồng

- **E14 ca (3) không còn đo «nguồn chưa có migration» sau khi 166 áp lên máy thu, mà vẫn xanh**
  AC: AC-11
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/dung-db.sh:19`
  severity: low
  source: bugs
  detail: Ca (3) được ghi là «dump nguồn chưa có migration mới rồi áp», nhưng lệnh thật là `db-thu.sh oneinvest_suite_ng1a --chay node dung-db-kiem.mjs --ap`. Lệnh này chép từ bản mẫu oneinvest_suite_mau, và bản mẫu được dựng từ DB máy thu. Sau khi 166 áp lên máy thu, offer_registry_link ở bản mẫu đã là bảng, nên apGanTin rẽ vào nhánh laBang (áp lại 148 với đích đổi rồi làm tươi), không còn đường «view → bảng». Ca vẫn in relkind r và lệch 0, tức là xanh. Còn trước khi áp, ca (1) với cờ --buoc-db-thu cũng gọi apGanTin trên cùng bản chép chưa có bảng, nên ca (1) và ca (3) đi trùng một đường. Kết quả: E14 báo «ba cách dựng» nhưng thực tế không lúc nào phủ trọn ba cách. AC-11 đòi phủ cả ba cách dựng DB lượt, gồm bản chép từ dump chưa có bảng phải tự áp migration; ca (3) thực tế không đi đường đó nên không chứng minh được vế này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Migration 166 đổi tên view và dựng bảng ở các câu tự commit riêng: trong lúc áp, người đọc thấy offer_registry_link rỗng**
  Người dùng thấy gì: Trong vài giây lúc áp bản cập nhật lên máy thu, trang tin có thể tạm không thấy toà và phân khu của tin. Nếu việc áp hỏng giữa chừng thì phải lùi tay.
  Căn cứ: Chỉ xảy ra một lần, trong vài giây, lúc người vận hành chủ động áp, và đã có cách lùi trong hồ sơ áp; không mất dữ liệu gốc.
  file: `db/migrations/166_gan_tin_bang_tinh_san.sql`
  severity: medium
  Đề xuất: known-limits

- **cloud-sync.sh (launchd sản xuất) source một tệp lấy đường dẫn từ biến môi trường, chỉ để phục vụ test**
  Người dùng thấy gì: Lượt đồng bộ lên cloud có thêm một lối chỉ dành cho kiểm thử, về lý thuyết có thể bị đặt sai để đổi cách báo lỗi. Người dùng cuối không thấy gì khác.
  Căn cứ: Rủi ro rất nhỏ vì chỉ người vận hành máy mới đặt được biến này, và sửa không đem lại lợi ích nào cho người dùng.
  file: `scripts/cloud-sync.sh`
  severity: low
  Đề xuất: wont-fix

- **Soát tĩnh AC-10 nhận `apGanTin` là lời gọi làm tươi, nên tệp chỉ áp migration trong before() vẫn qua**
  Người dùng thấy gì: Một bài kiểm thử có thể xanh mà không thật sự kiểm tra dữ liệu mới nhất, nên lỗi hiển thị nơi gắn của tin có thể lọt qua mà không ai biết.
  Căn cứ: Chỉ làm kiểm thử yếu đi chứ không làm sai dữ liệu người dùng, và khi test thật sự đọc dữ liệu cũ thì thường vẫn đỏ ở lượt chạy.
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho quan hệ thứ tự): probe AC-10 đậu khi chỉ có dòng import**
  Người dùng thấy gì: Bước soát chỉ biết tệp kiểm thử có nhắc tới việc làm tươi, chưa biết nó gọi đúng lúc. Một bài kiểm thử đọc dữ liệu cũ có thể vẫn được tính là đạt.
  Căn cứ: Đây là điểm yếu của công cụ soát nội bộ chứ không phải lỗi người dùng thấy, và test vẫn phải chạy xanh trên DB thật nên rủi ro thấp.
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
