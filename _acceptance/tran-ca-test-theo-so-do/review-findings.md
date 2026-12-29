# Review findings: tran-ca-test-theo-so-do (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chú thích «Số cao nhất đã đo» cạnh trần và so-do.json đã sai so với chính bằng chứng M5 của hồ sơ**
  Người dùng thấy gì: Ghi chú cạnh giới hạn giờ vẫn nêu số đo cũ, thấp hơn nhiều so với lần chạy mới nhất, nên người đọc sẽ tưởng còn dư nhiều thời gian. Có chỗ thực tế chỉ còn dư khoảng một phút.
  Căn cứ: Giới hạn mới vẫn đủ nên chưa ai bị đỏ oan và không mất dữ liệu, nhưng cần ghi lại để lần chỉnh sau không dựa vào số cũ.
  file: `pipeline/scripts/test-posts.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **paths của E3 và E5 thiếu tệp mà phép đo thật sự phụ thuộc (db/db-thu.sh, scripts/ci-bo-qua.json)**
  Người dùng thấy gì: Nếu sau này ai đó sửa công cụ chạy kiểm hoặc danh sách ca bắt buộc, hệ thống không nhắc rằng bằng chứng của hai phép đo đã cũ.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, lỗi chỉ lộ ra khi phép đo được chạy lại.
  file: `_acceptance/tran-ca-test-theo-so-do/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Chú thích và so-do.json ghi «số cao nhất đã đo» của AC-2 là 399 s, trong khi bằng chứng cùng nhánh đo được 970,6 s; E1 vẫn xanh**
  Người dùng thấy gì: Số đo ghi cạnh giới hạn giờ của một ca thấp hơn hai lần so với lần chạy mới nhất, nên người đọc tưởng ca mới dùng khoảng 30% giới hạn trong khi thực tế là 72%.
  Căn cứ: Sai ở số ghi chép chứ giới hạn vẫn đủ, không mất dữ liệu, ghi lại thành hạn chế đã biết là được.
  file: `pipeline/scripts/test-posts.test.mjs`
  severity: low
  Đề xuất: known-limits

- **`paths` của E3 và E5 thiếu tệp mà phép đo thật sự chạy hoặc đọc, nên bằng chứng cũ vẫn được coi là còn hiệu lực**
  Người dùng thấy gì: Bằng chứng cũ có thể vẫn được coi là còn hiệu lực dù phần công cụ mà nó dựa vào đã đổi, ví dụ việc dọn tiến trình còn sót.
  Căn cứ: Chỉ xảy ra khi có người sửa các phần đó sau này, không ảnh hưởng người dùng hay dữ liệu hiện tại.
  file: `_acceptance/tran-ca-test-theo-so-do/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): phép kiểm «nguồn số đo cạnh trần» không kiểm số đo thuộc ca nào**
  Người dùng thấy gì: Phép kiểm tự động không phát hiện được nếu số đo trong ghi chú bị gán nhầm sang ca khác.
  Căn cứ: Nội dung hiện tại không bị chỉ ra là gán nhầm, người dùng không gặp gì và đây chỉ là phép kiểm của hàng nền này.
  file: `_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo khai báo thay vì đầu ra): cảnh «máy bận» của test-posts trong E3 không chạy thân ca nào, chỉ đo lại số trần đã khai**
  Người dùng thấy gì: Phần thử cảnh máy bận cho một trong hai nhóm ca chỉ giả lập thời gian chờ, nên không phát hiện được nếu bên trong ca có giới hạn khác cắt sớm hơn.
  Căn cứ: Chưa có dấu hiệu giới hạn nào như vậy, nếu có thì lượt chạy sẽ đỏ và chạy lại được, không mất dữ liệu.
  file: `_acceptance/tran-ca-test-theo-so-do/rang/e3.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm): E1 tuyên năm ca «đủ nguồn số đo» nhưng chỉ kiểm bốn, AC-8 thiếu số đo mà không đỏ**
  Người dùng thấy gì: Phép kiểm nói đã soát đủ năm ca nhưng thật ra chỉ soát số đo của bốn ca, ca thứ năm không có số đo ghi kèm.
  Căn cứ: Ca thứ năm nằm ngoài phần được đổi lần này, không ảnh hưởng người dùng hay dữ liệu.
  file: `_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): nhánh «chưa vào main» của E4 không có bản hỏng nào chứng minh nó đỏ được**
  Người dùng thấy gì: Một phần của phép kiểm thay đổi ngoài phạm vi chưa được chứng minh là sẽ báo đỏ khi có thay đổi thật.
  Căn cứ: Phần so sánh chính đã có đối chứng, người dùng không bị ảnh hưởng và không có dữ liệu nào gặp rủi ro.
  file: `_acceptance/tran-ca-test-theo-so-do/rang/e4.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Số đo cạnh trần cũ hơn bằng chứng M5 (nguồn: conventions)
`pipeline/scripts/test-posts.test.mjs:126`. Chú thích ghi AC-2 399 s (M5, 2026-12-10); `evidence/m5-pipeline-that.txt` đo 970.592 ms. Chú thích KDM nêu lượt con xanh trung bình 1.369 s và số bị cắt 1.800 s; `evidence/m5-kdm.txt` có lượt con «--thu» 2.109,3 s. `rang/so-do.json` chưa có hai số này. Trần mới vẫn đủ theo luật cộng 25% (1.213 s < 1.350 s; 2.637 s < 2.700 s), biên KDM còn khoảng 63 s.

### 2. paths của E3 và E5 (nguồn: conventions)
`_acceptance/tran-ca-test-theo-so-do/evals.yaml:22`. E3 phụ thuộc bẫy TERM (nhan_dung, xoa_db) của `db/db-thu.sh`; E5 (dòng 33) đọc danh sách ca từ `scripts/ci-bo-qua.json`. Cả hai tệp không có trong `paths`.

### 3. Số đo AC-2 sai nguồn (nguồn: bugs)
`pipeline/scripts/test-posts.test.mjs:126`. `rang/so-do.json` dòng 5 ghi giay=399; `loiNguon()` trong `chung.mjs` chỉ so trần với so-do.json, không đối chiếu bằng chứng M5. Cách sửa: cập nhật số AC-2 ở so-do.json và chú thích theo lượt 23/12.

### 4. paths của E3 và E5 (nguồn: bugs)
`_acceptance/tran-ca-test-theo-so-do/evals.yaml:21`. Cách sửa: thêm `db/db-thu.sh` vào `paths` của E3 và `scripts/ci-bo-qua.json` vào `paths` của E5 (`e5.mjs` dòng 13 và 15 đọc tệp sau).

### 5. loiNguon không gắn số đo với ca (nguồn: measurement)
`_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs:77`. Mã ca `d.ca` không có trong biểu thức. Thử trên bản sao trong bộ nhớ: đổi chéo «AC-5 609 s» và «AC-4 682 s», hoặc bỏ chữ «là số bị cắt» ở AC-6, loiNguon vẫn trả [].

### 6. Cảnh máy bận của test-posts không chạy thân ca (nguồn: measurement)
`_acceptance/tran-ca-test-theo-so-do/rang/e3.mjs:34`. `than: "cho"` thay thân ca bằng `setTimeout(choMs)` (`nap.mjs` dòng 34). Phía KDM chạy thân thật.

### 7. AC-8 không có mục trong so-do.json (nguồn: measurement)
`_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs:72`. loiNguon lặp theo mục có trong so-do.json (AC-2, AC-4, AC-5, AC-6), không theo danh sách năm ca của `e1.mjs`.

### 8. Nhánh «chưa vào main» của E4 không có đối chứng (nguồn: measurement)
`_acceptance/tran-ca-test-theo-so-do/rang/e4.mjs:47`. Mọi kho giả đặt chot trùng HEAD (dòng 58-70), nên xoá dòng 47-50 thì phép tự kiểm vẫn xanh.

⚠ Cụm ngoài vùng phủ: 6/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/tran-ca-test-theo-so-do/evals.yaml, _acceptance/tran-ca-test-theo-so-do/rang/chung.mjs, _acceptance/tran-ca-test-theo-so-do/rang/e3.mjs, _acceptance/tran-ca-test-theo-so-do/rang/e4.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
