# Review findings: chep-db-m5-nap-khong-can-passwd (round 1)

Soát mã ngữ cảnh mới trên e71c90537 (tác tử riêng, chỉ đọc: hợp đồng, evals, thiết kế, sổ quyết định, diff cả hàng, mã
`chep-db-sang-m5.mjs`, `-kiem.mjs`, `.itest.mjs`, hai tệp test, khoá `ht58_*` của config). Không có lỗi mã nào làm hành vi trái câu
AC-1…AC-5; mục high duy nhất nằm ở `evals.yaml` của hồ sơ (khoá config), không ở mã. Không tệp nào khác trong kho còn dùng hằng đã bỏ (`NHA`, `CAU_HINH`); mọi chỗ gọi `docCauHinh` giữ nghĩa
cũ khi có passwd.

Người chấm chạy thêm đối chứng độc lập trên M5 (tệp nạp trước giả lập thiếu passwd do người chấm viết, không dùng test của tác giả):
trên `main` f181dc3ed `chep-db-sang-m5.test.mjs` sập ENOENT và nạp mô-đun ném ENOENT; trên nhánh 11/11 qua, nạp không ném, và
`docCauHinh()` với `$HOME` có tệp cấu hình ném «không đọc được thư mục nhà theo passwd (ENOENT) — không rơi về $HOME». Các đối chứng
này lấp phần chiều đỏ mà test của tác giả đo hẹp (mục thứ hai, thứ ba dưới).

## Trong hợp đồng

Mục đầu chặn làn máy (vòng này BLOCKED); các mục còn lại là phép đo hẹp hơn câu AC, hành vi hiện tại đúng, nên không làm vòng này
REJECT.

- **`evals.yaml` trỏ khoá config không có: E1–E5 khai `config:executors.script.ht58_*`, ba khoá nằm dưới `executors.test` (AC-1…AC-5)**
  — `_acceptance/config.yaml` dòng 123-125 đặt `ht58_test`, `ht58_ranh_gioi`, `ht58_soat_m5` trong mục `test:`; mục `script:` không có
  chúng. Cổng ghi bằng chứng từ chối báo cáo trỏ khoá khai, `repin-lane.mjs` dừng khi giải lệnh E1, nên hồ sơ không ghim được và lưới
  trước gộp không có pin hợp lệ. Sửa: đổi 5 dòng `cmd` thành `config:executors.test.ht58_*` (chỉ `_acceptance/`), rồi ghim lại; lệnh
  ở khoá thật người chấm đã chạy, xanh.
  file: `_acceptance/chep-db-m5-nap-khong-can-passwd/evals.yaml` (dòng 7, 14, 21, 28, 35) · severity: high
- **E5 (AC-5) chưa có bằng chứng máy; lệnh khai cho E5 là `echo`, luôn thoát 0 (AC-5)** — E5 khai `status: not-run`, hợp đồng ghi
  chạy ngoài lượt chấm bằng `soat-m5` từ phiên trên Mac mini. Lượt chấm này không gọi được khoá soát M5 nên AC-5 chưa đo. Nếu bộ
  chấm nào đó thi hành `ht58_soat_m5`, nó ra mã 0 mà không đo gì.
  file: `_acceptance/config.yaml` · severity: medium
- **Ca chiều đỏ `HT58-AC-1-do` đo trên bản sao dựng lại, không trên `main` (AC-1)** — ca chép mô-đun mới rồi nối lại dòng `NHA`, chỉ
  chứng tỏ một lời gọi `userInfo` lúc nạp thì ném dưới giả lập. Chiều đỏ trên `main` thật do người chấm đo (đối chứng `dc_main_nap`,
  `dc_main_test`: ném ENOENT).
  file: `scripts/chep-db-sang-m5-nap.test.mjs` (dòng 52-63) · severity: low
- **Ca AC-2 trên `main` đỏ vì thiếu hàm `nhaTheoPasswd`, không vì đọc `$HOME`; `HT58-AC-2-thieu-tep` không có chiều đỏ (AC-2)** —
  trên `main` cấu hình vốn theo passwd nên vế «không đọc ở `$HOME`» đúng sẵn; riêng `HT58-AC-2-duong` đỏ đúng nghĩa.
  file: `scripts/chep-db-sang-m5-nap.test.mjs` (dòng 66-88) · severity: low
- **AC-1 cho `-kiem.mjs` đo thật chỉ nhờ thứ tự nạp (AC-1)** — `-kiem.mjs?ht58=n` nạp `./chep-db-sang-m5.mjs` không kèm query; phép
  đo có nghĩa vì tệp test không import tĩnh mô-đun đó, ca AC-1 đứng đầu và `node --test` cô lập mỗi tệp. Thêm import tĩnh, đổi thứ
  tự ca hay chạy `--test-isolation=none` thì vế này thành đo suông; ca không tự khẳng định điều kiện ấy.
  file: `scripts/chep-db-sang-m5-nap.test.mjs` (dòng 43-50) · severity: low
- **Dấu kiểm giả lập của AC-3 có thể đến từ tiến trình runner cha (AC-3)** — tệp nạp trước in dấu ở mọi tiến trình nạp nó; dấu
  không chứng tỏ tiến trình con chạy tệp test nhận `--import`. Đối chứng `dc_main_test` của người chấm cho thấy giả lập tới được
  tiến trình con (trên `main` tệp sập ENOENT).
  file: `scripts/chep-db-sang-m5-nap.test.mjs` (dòng 90-106) · severity: low
- **Danh sách cho phép của E4 rộng hơn chữ AC-4 (AC-4)** — `ht58_ranh_gioi` cho qua thêm `PRODUCT-MAP.md`, `LO-TRINH.html`; diff hiện
  không chạm hai tệp đó nên kết quả đúng.
  file: `_acceptance/config.yaml` · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thiếu passwd thì lệnh chép DB thoát mã 1, trong khi đầu tệp hứa mã 2 cho lỗi cấu hình**
  Người dùng thấy gì: Chạy `chep-db-sang-m5.mjs` hay `chep-db-sang-m5-kiem.mjs` trên máy không có dòng passwd thì nhận lỗi «không đọc được thư mục nhà theo passwd» kèm mã 1; chú thích đầu tệp ghi mã 2 cho «đối số/cấu hình sai». Kịch bản gọi lệnh mà phân nhánh theo mã sẽ xếp nhầm loại lỗi.
  Căn cứ: `scripts/chep-db-sang-m5.mjs:15, 295, 311-313`; `scripts/chep-db-sang-m5-kiem.mjs:16, 134, 422, 434` — lỗi ném ra ngoài `main()` rơi vào `.catch` → `process.exit(1)`.
  file: `scripts/chep-db-sang-m5.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích nói chỉ định `nha` thì không đụng passwd, nhưng `docCauHinh(undefined, { nha })` vẫn đụng**
  Người dùng thấy gì: Không ai gặp hôm nay — không chỗ nào gọi kiểu này; ai gọi sau này sẽ nhận lỗi passwd dù đã truyền `nha`, vì mặc định `tep = cauHinhMacDinh()` tự tính nhà. Hành vi giống mã cũ; chỉ chú thích nói rộng hơn mã.
  Căn cứ: `scripts/chep-db-sang-m5.mjs:38, 47, 50`.
  file: `scripts/chep-db-sang-m5.mjs`
  severity: low
  Đề xuất: wont-fix

- **Test mới để lại thư mục tạm, chú thích sai chỗ đặt bản sao**
  Người dùng thấy gì: Mỗi lượt chạy để lại vài thư mục `ht58-*` trong thư mục tạm của máy, không xoá; chú thích ghi bản sao nằm cạnh mô-đun và «xoá ngay», mã thì đặt trong `os.tmpdir()` và không xoá.
  Căn cứ: `scripts/chep-db-sang-m5-nap.test.mjs:36-41, 55-57, 91`.
  file: `scripts/chep-db-sang-m5-nap.test.mjs`
  severity: low
  Đề xuất: wont-fix
