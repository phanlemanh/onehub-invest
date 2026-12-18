# Review findings: chep-db-m5-nap-khong-can-passwd (round 2)

Vòng 2 trên dbde24683: mã giữ nguyên như vòng 1 (e71c90537 → dbde24683 chỉ đổi `_acceptance/`, `PRODUCT-MAP.md`, `LO-TRINH.html`), nên
soát mã vòng 1 (tác tử riêng, chỉ đọc: hợp đồng, evals, thiết kế, sổ quyết định, diff cả hàng, `chep-db-sang-m5.mjs`, `-kiem.mjs`,
`.itest.mjs`, hai tệp test) còn nguyên giá trị: không lỗi mã nào làm hành vi trái AC-1…AC-5, không tệp nào khác còn dùng hằng đã bỏ
(`NHA`, `CAU_HINH`). Vòng này soát thêm phần đổi: `config.yaml` (ba khoá dời sang `executors.script`, kit giải đủ năm lệnh), `evals.yaml`
(E5 thôi not-run, đo job `scripts` của ci-test-local), dòng sổ `d-20261204T232029Z-9`.

Hai mục vòng 1 đã hết: (1) khoá config sai mục — nay giải được, cổng ghi bằng chứng nhận; (2) E5 là `echo` — nay là job `scripts` thật
trong container uid không có dòng passwd: nhánh 815 qua · 0 đỏ, đối chứng `main` f181dc3ed đỏ đúng một tệp
`scripts/chep-db-sang-m5.test.mjs` («uv_os_get_passwd returned ENOENT» tại `chep-db-sang-m5.mjs:29`).

## Trong hợp đồng

Các mục dưới là phép đo hẹp hơn câu AC hay lệch chữ; hành vi hiện tại đúng, nên không làm vòng này REJECT.

- **AC-5 viết theo lượt soát M5, E5 đo bằng `ci-test-local --job scripts`; Notes hợp đồng còn ghi AC-5 chạy ngoài lượt chấm (AC-5)** —
  E5 chạy đúng job `scripts` của CI trong container như lượt soát M5 làm, nhưng không qua lệnh `soat-m5` và không ghi `soat-m5
  ket-qua`; dòng sổ S4-r1 nêu đổi chỗ trỏ, chữ AC-5 và dòng Notes («chạy ngoài lượt chấm S4») chưa sửa theo.
  file: `_acceptance/chep-db-m5-nap-khong-can-passwd/contract.md` (dòng 35, 55) · severity: low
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
