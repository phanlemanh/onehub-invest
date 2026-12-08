# Review findings: lop-bai-dang-chung (vòng 3)

Vòng 3 (vòng cuối) REJECT vì E13c đỏ (hồi quy GN2-AC-5 do bản sửa AC-6 ở label-ghep.mjs; xem evidence-report.md). Sáu phát hiện vòng 2 đã soát lại và đóng: AC-8 lọc theo captured_at (E10 gắn nhãn lệch 0), AC-8 cùng gốc, AC-6 dấu trùng mang luat (E10 xếp 29 thẻ vào lát lan-dang@1, lệch 0), AC-6 probe gan-nhan dựng lớp kèm album (E7: 9 thẻ album, lệch 0), AC-1 ghim 192 ô và bảy chiều bằng hằng viết tay, AC-9 có đối chứng dương cho bộ dò chữ bài và tên. Các mục dưới là phát hiện mới của lượt kit vòng 3.

## Trong hợp đồng

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): chiều đỏ E7 nhận mọi mã thoát khác 0**
  AC: AC-6
  file: `_acceptance/lop-bai-dang-chung/probes/gan-nhan.sh:33`
  severity: medium
  source: measurement
  detail: Chiều đỏ của E7 chỉ là `$G so gt2-cu "$W/cu.json" && { echo "ĐỎ…"; exit 1; }`. Phép kiểm qua khi `gan-nhan.mjs so` thoát với BẤT KỲ mã nào khác 0: DB sai tên (moi() ném lỗi), tệp cu.json hỏng, lỗi kết nối hay crash đều được tính là «chiều đỏ đúng». Probe không grep `item_id đầu <id>` trong đầu ra, trong khi evals.yaml E7 và AC-6 hứa «Chiều đỏ: bản đột biến ghi lại lát cũ làm ca đỏ, ghim item_id». Thêm nữa, `$G bam gt2-cu "$W/cu.json"` (dòng 22) không kiểm lỗi, nên ảnh chụp rỗng hay hỏng cũng làm bước so đỏ vì lý do khác. Kết quả là phép đo không phân biệt được đột biến bị bắt với lỗi hạ tầng.
  rationale: AC-6 đòi chiều đỏ ghim item_id; probe chấp nhận mọi mã thoát khác 0 nên không chứng minh được điều đó.

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): chiều đỏ 2 của E11 chỉ cần bộ soát thoát khác 0**
  AC: AC-9
  file: `_acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh:41`
  severity: medium
  source: measurement
  detail: `node $P/soat-dau-ra.mjs "$W/cay.txt" && { echo "ĐỎ…"; exit 1; }` chấp nhận mọi mã khác 0, kể cả mã 2 của rào DATABASE_URL hay một exception lúc kết nối DB. Probe không kiểm mã thoát đúng bằng 1 và không grep `post_id đầu …`, trong khi E11 hứa «cấy một đoạn chữ bài vào đầu ra làm bộ soát thoát 1, ghim post_id». Phép soát xanh ở dòng 32 (đầu ra thật, 0 trùng) là phép âm. Đối chứng dương duy nhất của nó chính là bước này, mà bước này lại không chứng minh được bộ soát đã bắt đúng đoạn chữ cấy vào.
  rationale: AC-9 đòi cấy chữ bài vào đầu ra thì bộ soát đỏ; probe không chứng minh bộ soát bắt đúng đoạn cấy.

- **Hình dạng 4 (âm tính một mình): E4 «0 nối album khi không có album_meta» không có đối chứng dương lẫn chiều đỏ trong lệnh đo của E4**
  AC: AC-3
  file: `pipeline/tests/lan-dang.test.mjs:130`
  severity: medium
  source: measurement
  detail: Câu `assert.equal(cach.filter((c) => c === "album").length, 0);` là phép âm trần, không có thông điệp. E4 chạy `probes/lan-dang-don-vi.sh`, và lệnh này chỉ chạy `tests/lan-dang.test.mjs`. Tệp đó không có ca nào cho ra cach album, nên phần đối chứng mà E4 hứa («tập có album có ≥ 1») không nằm trong lượt đo; ca album nằm ở lan-dang-album.test.mjs, thuộc E3. Ngoài ra, lan-dang-don-vi.sh chỉ cấy đúng một đột biến (luật hoà trong gop-anh.mjs). Không có bản đột biến nào «ghi album cho nối chữ ↔ ảnh» như evals E4 và AC-3 hứa, và cũng không có bước nào ghim post_id. Vì vậy E4 dùng chung lệnh với E1 mà không có chiều đỏ của riêng nó.
  rationale: AC-3 đòi không bài nào mang album khi không có album_meta và có chiều đỏ ghim post_id; lệnh đo của E4 chưa có chiều đỏ riêng.

- **Hình dạng 3 (chuỗi có mặt thay vì quan hệ): trong fixture, M ảnh album trùng N ảnh nên không phân biệt được nhãn lấy từ đâu**
  AC: AC-7
  file: `app/tests/labels-anh-lan-dang.test.tsx:70`
  severity: low
  source: measurement
  detail: AC-7 hứa hai giá trị khác nhau: «Ghép suy ra · N ảnh» (N = số ảnh của thẻ) và «M ảnh cùng album» (M = so_anh_album). Ở cả ca album (dòng 68–70) lẫn ca không chữ (dòng 84–87), test render với `anh: duong(2)` trong khi fixture ghepChoMau cho so_anh_album = 2, rồi assert chuỗi `"2 ảnh cùng album"`. Vì M = N = 2, một bản renderer sai dùng `anh.length` (hoặc `anh_refs.length`) cho NhanAlbum vẫn xanh. Phép assert kiểm chuỗi có mặt chứ không kiểm M lấy từ so_anh_album. Cần ít nhất một ca có số ảnh khác số ảnh album, chẳng hạn album kèm một ảnh lẻ suy ra.
  rationale: AC-7 đòi hai giá trị M và N tách bạch trên thẻ; fixture để M bằng N nên không chứng minh được.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Album without a text post now gives every sampled image card the whole album, and those cards are not deduplicated**
  Người dùng thấy gì: Khi một album ảnh không có bài chữ, người gắn nhãn có thể gặp cùng một bộ ảnh nhiều lần trên nhiều thẻ và phải gắn nhãn lặp lại.
  Căn cứ: Hậu quả vừa: tốn công gắn nhãn lặp và có thể làm lệch số mẫu, nhưng không mất hay lộ dữ liệu, và người dùng tự bỏ qua thẻ trùng được.
  file: `pipeline/lib/ghep-mau.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): album_meta viết tay trong test đếm album thắng**
  Người dùng thấy gì: Nếu bộ nạp mã album đổi khuôn dữ liệu, con số album thắng luật thời gian trên báo cáo vẫn có thể hiện xanh dù thực tế đã lệch.
  Căn cứ: Rủi ro thấp và chỉ xảy ra khi khuôn dữ liệu đổi sau này; không ảnh hưởng dữ liệu người dùng, và các ca khác đã đi qua bộ nạp thật.
  file: `pipeline/tests/do-lan-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đường dẫn hardcode về checkout của tác giả): seed E9 rơi về SnapshotWriter của ~/dev/onehub-invest**
  Người dùng thấy gì: Dữ liệu mẫu để chấm màn gắn nhãn có thể được tạo bằng bản build khác với cây đang kiểm, nên bằng chứng chấm có thể kém sát bản đang giao.
  Căn cứ: Chỉ ảnh hưởng độ chặt của bằng chứng nội bộ, không chạm người dùng cuối, và chạy lại bản build đúng là tự khắc phục được.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/lop-bai-dang-chung/probes/gan-nhan.sh, _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
