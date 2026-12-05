---
schema_version: 1
feature: Nạp mô-đun chép DB sang M5 không cần dòng passwd; nhà theo passwd chỉ tính lúc chạy thật
slug: chep-db-m5-nap-khong-can-passwd
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-04T22:44:31Z
approved_by:
approved_at:
design_doc: _acceptance/chep-db-m5-nap-khong-can-passwd/design.md
---

# Acceptance Contract: chep-db-m5-nap-khong-can-passwd

## Context

Hàng HT58 (hàng nền CI, miễn con số trên màn). `scripts/chep-db-sang-m5.mjs` gọi `os.userInfo()` lúc nạp; trong container của
`ci-test-local` (uid không có dòng passwd) lời gọi ném và cả tệp test sập, làm đỏ ô `scripts` của mọi lượt soát M5.

## Criteria

- AC-1: Given `os.userInfo` ném lỗi `ENOENT` (giả lập uid không có dòng passwd), When nạp `scripts/chep-db-sang-m5.mjs` và
  `scripts/chep-db-sang-m5-kiem.mjs`, Then nạp không ném. Chiều đỏ: trên `main` (hằng `NHA` tính lúc nạp) ca này đỏ với lỗi
  `ENOENT`.
- AC-2: Given `os.userInfo` ném và `$HOME` trỏ một thư mục giả có `.config/onehub/hai-may.env`, When đường chạy thật gọi
  `docCauHinh()` không đối số, Then ném lỗi có tên «thư mục nhà theo passwd», không đọc tệp ở `$HOME`. Đối chứng dương: `userInfo`
  trả nhà A, `$HOME` là B → `docCauHinh()` đọc tệp ở A, không ở B.
- AC-3: Given giả lập thiếu passwd cho cả tiến trình test, When chạy `scripts/chep-db-sang-m5.test.mjs`, Then 11/11 ca cũ qua; và
  không ca cũ nào bị sửa hay bỏ.
- AC-4: Given diff của nhánh so `origin/main`, When quét tên tệp, Then chỉ đổi `scripts/chep-db-sang-m5.mjs`,
  `scripts/chep-db-sang-m5-nap.test.mjs` và tệp dưới `_acceptance/`; `scripts/chep-db-sang-m5.test.mjs` không đổi.
- AC-5: Given nhánh đã đẩy, When chạy một lượt soát M5 (`soat-m5 soat <sha>`), Then ô `scripts` xanh, 0 đỏ.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| passwd | có · thiếu | AC-1, AC-2, AC-3 |
| Nơi gọi | nạp mô-đun · đường chạy thật · test cũ | AC-1, AC-2, AC-3 |
| Nguồn nhà | passwd · `$HOME` (không được dùng) | AC-2 |
| Nơi chạy | Mac mini · container ci-test-local (M5) | AC-3, AC-5 |
| Ranh giới | tệp đổi | AC-4 |

## Out of scope

- OOS-1: Đổi cách `ci-test-local` dựng container (thêm dòng passwd) — HT53 đã chốt chạy user thường; vá ở mô-đun rẻ hơn.
- OOS-2: Sửa `scripts/day-ban-chep-*`, `nhan-ban-chep.sh`, `chep-db-sang-m5-kiem.mjs`, khoá hay `authorized_keys`.
- OOS-3: Rà các tệp khác có `os.homedir()` — không tệp nào khác gọi `os.userInfo()` lúc nạp (đo 05/12).

## Notes

- AC-5 chạy ngoài lượt chấm S4 (khoá soát M5 chỉ gọi được từ phiên trên Mac mini), ghi kết quả `soat-m5 ket-qua` vào báo cáo.
- Đường nền: lượt soát M5 `58379d0d6-20261205T041802` trên main `f181dc3ed` (nhánh DN4 chỉ đổi `_acceptance/`): app, pipeline,
  agent, data-api xanh; scripts đỏ một tệp `scripts/chep-db-sang-m5.test.mjs` — đúng lỗi hàng này vá.
- Ngoài-1 (máy định tuyến 2026-12-04, đề xuất S4 known-limits): Chạy `chep-db-sang-m5.mjs` hay `chep-db-sang-m5-kiem.mjs` trên máy không có dòng passwd thì nhận lỗi «không đọc được thư mục nhà theo passwd» kèm mã 1; chú thích đầu tệp ghi mã 2 cho «đối số/cấu hình sai». Kịch bản gọi lệnh mà phân nhánh theo mã sẽ xếp nhầm loại lỗi. — `scripts/chep-db-sang-m5.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Máy không có dòng passwd thì lệnh chép DB sang M5 báo lỗi rõ tên nhưng thoát mã 1, không phải mã 2 mà đầu tệp hứa cho lỗi cấu hình.
