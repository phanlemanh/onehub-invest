## Trong hợp đồng

- **Tệp test mới làm đỏ job pipeline của CI: 25/76 ca hỏng vì CI không đặt DATABASE_URL**
  file: `pipeline/so-thuc-the/kiem.test.mjs:36`
  severity: high
  AC: AC-7
  source: conventions
  detail: `pipeline/package.json` thêm 'so-thuc-the/*.test.mjs' vào `npm test`. Trong job `pipeline` của `.github/workflows/ci-test.yml`, `npm test` gọi `db/db-thu.sh … --chay`. Job này không đặt DATABASE_URL, chỉ service ở :5433 dựng từ migration; ngoài ra không có container one-invest-db và CI=true, nên db-thu.sh chạy thẳng lệnh (`exec "$@"`) mà không cấp DATABASE_URL. Các ca cần DB đều mở bằng `canDb()` = `assert.ok(process.env.DATABASE_URL, …)`, và kiem.mjs cố ý không rơi về localhost, nên mọi ca DB đều đỏ. Đã chạy lại đúng điều kiện CI (`env -u DATABASE_URL CI=true node --test so-thuc-the/kiem.test.mjs`): `# tests 76 · # pass 51 · # fail 25`, gồm AC-1 (3 ca), AC-3 (8), AC-4 (7), AC-5 «trên DB lượt» (5), AC-6 (2). `scripts/ci-test-local.mjs` cũng đỏ theo, vì nó chép đúng workflow này và M5 dùng nó để chấm. Quy ước sẵn của kho cho test cần DB (rào HT35, `pipeline/lib/db-thu-chot.mjs`) là `chotDbThu({ khiThieu: 'bo-qua' })`: thiếu URL thì bỏ qua có lời. Cách khác là rơi về `localhost:5433/oneinvest` như phần lớn `scripts/*.test.mjs`. Bằng chứng nghiệm thu E7b chỉ chạy `test:a` qua `--chay-trong` (lối này có đặt DATABASE_URL), nên không bắt được lỗi.
  rationale: AC-7 đòi CI chạy npm test của pipeline và bộ test của hàng chạy xanh; finding cho thấy trong CI thật 25 ca đỏ.

- **kiem.test.mjs đỏ 25 ca trong job pipeline của GitHub CI vì CI không có DATABASE_URL**
  file: `pipeline/so-thuc-the/kiem.test.mjs:36`
  severity: high
  AC: AC-7
  source: bugs
  detail: Tệp test được thêm vào `npm test` của pipeline (pipeline/package.json) và vào nửa a (pipeline/test-nua.json). Job `pipeline` trong .github/workflows/ci-test.yml chạy `NODE_OPTIONS=… npm test` mà không đặt DATABASE_URL: job này không có khối `env:`, chỉ job data-api có (dòng 123-124). Lệnh `npm test` gọi `db-thu.sh oneinvest_suite_pipeline --chay`. Trên runner không có container one-invest-db và CI=true, nên script đi thẳng tới `exec "$@"` (db-thu.sh khoảng dòng 151-154) mà không export DATABASE_URL. Mọi ca gọi `canDb()` (`assert.ok(process.env.DATABASE_URL, …)`) vì thế báo lỗi chứ không bỏ qua. Các test DB khác của pipeline thì tự skip hoặc dùng URL mặc định localhost:5433/oneinvest. Đã chạy lại đúng điều kiện CI (`env -u DATABASE_URL CI=true node --test so-thuc-the/kiem.test.mjs`): 25 ca hỏng, gồm AC-1, toàn bộ AC-3, AC-4, AC-5 «trên DB lượt», AC-6 rào tên và AC-6 đối chứng dương. Không có mục nào trong scripts/ci-bo-qua.json cho tệp này. Hậu quả: PR của hàng sẽ làm job ci-test/pipeline đỏ. Thiết kế (spec §Test và CI: «Như mọi test pipeline, CI chạy nó trên PostGIS dựng từ migration») và hợp đồng AC-7 giả định CI chạy được, nhưng thực tế không. Lượt chấm cục bộ không thấy lỗi này vì `--chay-trong` có export DATABASE_URL.
  rationale: Cùng lỗi với mục trên: bộ test của hàng đỏ trong CI, trái AC-7.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test chạy DDL trên DB do DATABASE_URL trỏ tới mà không có rào tên DB (lệch quy ước chotDbThu của HT35)**
  Người dùng thấy gì: Nếu ai đó chạy bài thử này trực tiếp khi đang trỏ vào kho dữ liệu máy thu, bài thử có thể tạm khoá một bảng quan trọng và làm chậm việc ghi dữ liệu ban đêm.
  Căn cứ: Chỉ xảy ra khi chạy tay sai cách, không làm mất dữ liệu, tự hết khi bài thử xong; sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ca AC-6 tạo DB trong vùng tên dành riêng cho bản chép máy thu (oneinvest_may_thu*) trên cụm dùng chung**
  Người dùng thấy gì: Nếu bài thử bị ngắt giữa chừng, một kho dữ liệu tạm có tên giống bản chép máy thu có thể nằm lại và không công cụ nào tự dọn.
  Căn cứ: Hậu quả nhẹ, hiếm gặp, không mất dữ liệu thật và người dùng tự xoá được bằng tay.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **kiem-khoi-to-chuc.mjs thoát 0 im lặng, không kiểm gì, khi gọi qua đường dẫn symlink**
  Người dùng thấy gì: Nếu gọi bộ kiểm khối thuật ngữ qua đường dẫn tắt, nó báo xanh mà không kiểm gì, có thể làm người duyệt tưởng đã kiểm.
  Căn cứ: Chỉ dính khi đổi cách gọi, hiện chưa xảy ra; người chạy lại bằng đường thật là có kết quả đúng, sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs`
  severity: low
  Đề xuất: known-limits

- **Lỗi đọc CONTEXT.md, mappings.yaml hay docs/adr thoát mã 1 («có lệch») kèm stack trace, thay vì mã 2**
  Người dùng thấy gì: Khi một tệp tài liệu hỏng hay mất, lệnh kiểm báo như thể sổ bị lệch thay vì báo hạ tầng lỗi, nên người đọc có thể hiểu sai nguyên nhân.
  Căn cứ: Vẫn báo đỏ nên không lọt lỗi thật, chỉ sai nhãn nguyên nhân; sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Thẻ Cổng Phạm vi ghi «không thêm/sửa term nào trong CONTEXT.md» trong khi hàng thêm thuật ngữ «Tổ chức»**
  Người dùng thấy gì: Thẻ trình người ký nói không có từ vựng mới, trong khi thực tế có thêm một thuật ngữ, nên người ký có thể xem thiếu chỗ này.
  Căn cứ: Cổng Phạm vi đã duyệt và thuật ngữ nằm rõ trong hợp đồng; chỉ là ghi chú cũ, không ảnh hưởng người dùng cuối.
  file: `_acceptance/so-thuc-the/card.html`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét lớp nhưng chỉ có điểm-case: ô giu.khoa của ma trận AC-2 chỉ thử nhánh «bang», bỏ nhánh «tep»**
  Người dùng thấy gì: Nếu sau này ai làm hỏng phần kiểm khoá của thực thể giữ ở tệp, bài thử vẫn xanh và sổ sai không bị bắt.
  Căn cứ: Hiện chưa sai gì; rủi ro chỉ xuất hiện khi sửa mã sau này và thêm ca thử rất rẻ.
  file: `pipeline/so-thuc-the/lib.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — đối chứng dương của AC-6 không cùng điều kiện với ca âm: chạy với CI=true nên không đo được rào theo tên DB**
  Người dùng thấy gì: Bài thử không chứng minh được rằng kho thử hợp lệ luôn được chấp nhận khi không chạy trong CI, nên một lỗi chặn nhầm có thể lọt.
  Căn cứ: Chỉ làm bài thử yếu hơn lời hứa, không gây hại cho người dùng; bổ sung ca sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — hồ sơ tuyên «mỗi chỗ trỏ × bốn trạng thái» nhưng test chỉ có danh sách điểm-case, nhiều loại tham chiếu không có ca nào**
  Người dùng thấy gì: Hồ sơ nói mọi kiểu tham chiếu đều được thử ở bốn trạng thái, nhưng thực tế một số kiểu chưa có ca thử, nên lỗi ở đó có thể không bị bắt.
  Căn cứ: Mã vẫn đúng hiện nay; chỉ độ tin cậy lời tuyên thấp hơn thực tế, bổ sung ca thử dần được.
  file: `_acceptance/so-thuc-the/card-plain.json`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — ca «sổ hỏng (không phải danh sách)» không ghim thông điệp: dữ liệu thử rơi vào nhánh YAML hỏng, nhánh «không phải danh sách» không có ca nào**
  Người dùng thấy gì: Một sổ viết đúng cú pháp nhưng sai hình dạng có thể làm lệnh kiểm chết bằng lỗi khó hiểu mà bài thử không bắt được.
  Căn cứ: Hiếm gặp, vẫn báo đỏ chứ không báo xanh giả, sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — ô «giu» của ma trận AC-2 không ghim được thông điệp: chuỗi chờ là phần đầu của thông điệp ba trường con**
  Người dùng thấy gì: Bài thử không phân biệt được lời báo thiếu cả khối nơi giữ với lời báo thiếu từng phần con, nên đổi cách báo lỗi sẽ không bị phát hiện.
  Căn cứ: Chỉ ảnh hưởng độ chính xác lời báo lỗi nội bộ, không mất dữ liệu và không đụng người dùng cuối.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 — dữ liệu thử viết tay đúng khuôn bên đọc: diff AC-8 và danh sách tệp AC-10 dựng tay, không lấy từ git như evals ghi**
  Người dùng thấy gì: Bài thử dùng dữ liệu tự dựng thay vì dữ liệu thật từ git như hồ sơ ghi, nên một số lỗi định dạng thực tế có thể không bị bắt trong bài thử.
  Căn cứ: Phần kiểm thật trên git vẫn chạy ở lệnh riêng nên rủi ro thấp; chỉnh lại lời mô tả hoặc dữ liệu thử rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/13 lỗi rơi vào file không bộ đo nào phủ (_acceptance/so-thuc-the/card.html, _acceptance/so-thuc-the/card-plain.json) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
