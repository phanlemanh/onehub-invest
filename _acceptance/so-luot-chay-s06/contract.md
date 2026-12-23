---
schema_version: 1
feature: "Sổ lượt chạy cho S06: mỗi bước của mỗi lượt là một dòng trong DB máy thu (job, nguồn, bước, bắt đầu, kết thúc, mã thoát), nạp từ dòng JOB STEP sẵn có trong log, không thêm lệnh ghi vào job"
slug: so-luot-chay-s06
owner: phanlemanh@gmail.com
risk_tier: T3      # máy suy: db/migrations/** khớp t3_paths (lộ trình ghi T2)
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-21-so-luot-chay-s06-design.md
approved_by: Mạnh
approved_at: 2026-12-21
---

# Acceptance Contract: so-luot-chay-s06

## Context

Hàng BT5 của mốc MSD3. Hôm nay 0% lượt chạy tra được bằng truy vấn: muốn biết đêm qua hỏng ở đâu phải đọc log. Vòng này dựng bảng
`job_step_runs`, view `job_runs` và bộ nạp đọc log của job S06; không job nào đổi. BT6 (mọi job) và BT6b (màn Ops) dựng trên nó.

Source input: docs/plan/lo-trinh.json, hàng BT5; `_acceptance/so-luot-chay-s06/opportunity.md`.

## Criteria

- AC-1: Given DB trống dựng từ migration và DB đã áp migration mới một lần, When áp migration (lại), Then có hai bảng `job_step_runs`,
  `job_step_rejects` và view `job_runs` đúng cột ở design §3.1, áp lần hai không lỗi và không đổi dòng nào; dòng có đúng một trong hai
  ô giờ trống bị DB từ chối; câu lùi trong hồ sơ áp gỡ sạch cả ba; không tên nào trong ba tên ấy có trong danh sách bảng `sync-cloud` gửi đi.
- AC-2: Given log do `job_step` THẬT sinh, gồm dòng có `luc`, và các dòng cũ chép nguyên văn từ log máy thu, When chạy bộ nạp, Then
  mỗi dòng `JOB STEP` của job thành đúng một dòng sổ với job, nguồn `S06`, bước, mã thoát, thời lượng khớp dòng log; dòng có `luc` có
  `ended_at` bằng `luc` và `started_at` bằng `luc` trừ số giây; dòng không `luc` để trống cả hai giờ; dòng của job khác không vào sổ.
- AC-3: Given sổ vừa nạp từ một log, When chạy `nap.mjs --kiem`, Then lệnh in số dòng trong log, số dòng trong sổ kèm phần trăm, số
  dòng đã ghi là không đọc được, và thoát 0 chỉ khi không dòng ghim nào của S06 (kể cả dòng dính giữa dòng khác, trừ dòng cuối đang ghi
  dở) nằm ngoài hai nhóm ấy; phần trăm chỉ là 100 khi mọi dòng có trong sổ; gỡ một dòng sổ thì lệnh thoát khác 0 và gọi tên dòng thiếu.
  Phép đếm phía log không dùng bộ đọc của bộ nạp.
- AC-4: Given sổ đã nạp, When nạp lại cùng log, Then thêm 0 dòng; When log có thêm lượt mới, Then chỉ thêm dòng của lượt ấy; When dòng
  cuối đang ghi dở, Then dòng ấy chưa vào sổ, và vào đúng một lần sau khi ghi xong; When hai bộ nạp chạy cùng lúc, Then số dòng bằng
  một lượt nạp; hai dòng cùng bước, cùng giây, khác mã thoát (hoặc giống hệt nhau) đều có trong sổ.
- AC-5: Given các lượt: xanh đủ bước, hỏng một bước rồi chạy tiếp, hỏng hai bước, bị cắt giữa chừng, mất dòng của một bước ở giữa, và
  lượt mới nhất còn dở, When hỏi `job_runs`, Then mỗi lượt đúng một dòng với trạng thái `ok` (chỉ khi đủ mọi bước đã khai và đều mã 0),
  `failed`, `incomplete` (thiếu bước, đã có lượt sau hoặc bước cuối xong quá 2 giờ) hoặc `open`; câu
  `SELECT * FROM job_runs WHERE status IN ('failed', 'incomplete')` trả đúng các lượt hỏng và thiếu bước, gọi đúng bước hỏng đầu tiên
  với mã của nó, hoặc bước cuối đã xong; hai lượt liền nhau, kể cả khởi cùng một giây, không bị nhập làm một.
- AC-6: Given log vắng, DB chưa áp migration, một dòng `JOB STEP` lệch khuôn, hoặc một bước chưa khai, When chạy bộ nạp, Then mỗi ca
  cho đúng mã thoát và thông điệp gọi tên ở design §3.4; hai ca đầu không ghi gì, hai ca sau vẫn nạp các dòng đúng; chạy lại trên cùng
  log thì hai ca sau thoát 0, còn một dòng lỗi MỚI (kể cả giống hệt dòng lỗi cũ) lại thoát 3; qua `chay.sh`, mỗi lần thoát khác 0 in
  dòng `JOB FAIL [so-luot-chay]`, và bộ cảnh báo có sẵn tự tìm ra tệp log ấy từ lịch đã cài rồi ghi dòng ấy vào nhật ký của nó. Báo tới
  người chưa có ở vòng này: chờ VH5 (Out of scope).
- AC-7: Given diff của vòng, Then không tệp nào dưới `scripts/`, `collector/`, `pipeline/cron/` đổi, đo từ sha gốc (điểm chung với main
  tính SAU lần lấy main cuối) tới sha mã cuối, cả hai ghi trong hồ sơ; và ở mọi cây về sau, bộ nạp không đổi nội dung hay giờ sửa của
  tệp log, chuỗi bước S06 bộ nạp khai bằng đúng dãy `job_run chotot-daily` trong `scripts/chotot-daily.sh`, còn bản sao tệp ấy thêm một
  bước thì phép kiểm đỏ, và phép kiểm này nằm trong bộ test CI của pipeline.
- AC-8: Given sổ đã nạp, When log bị cắt đầu (kể cả giữa một lượt đang chạy) hoặc bị thay bằng tệp mới, Then dòng cũ trong sổ còn nguyên,
  không dòng nào có bản trùng, dòng mới vẫn vào, lượt đang chạy lúc cắt vẫn là một dòng trong `job_runs`, và lệnh thoát 0.
- AC-9: Given lời đáp Hỏi-1, Then có tệp mẫu lịch `com.oneinvest.so-luot-chay` chạy `chay.sh` 15 phút một lần, log riêng dưới
  `pipeline/logs/`, và vòng không cài nó; hồ sơ áp có đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.

## Coverage

Bảng phủ ca đủ ô, số đếm từ log thật và cột người đọc phía sau: design doc §4.

- Trục A — dạng dòng: cũ | mới | lệch khuôn | ghi dở [thước CE: khuôn của `job_step_ghi`, đếm 345 dòng thật]
- Trục B — kết cục bước và lượt: xanh | hỏng một | hỏng nhiều | cắt giữa chừng | mất dòng ở giữa | còn dở | hỏng trước dòng ghim đầu [thước CE: nhánh của
  `job_run` và của `chotot-daily.sh`]
- Trục C — trạng thái log: nối thêm | cắt đầu | thay tệp | vắng [thước CE: [CE chưa kiểm chứng] kho chưa có luật xoay log]
- Trục D — lượt nạp: lần đầu | lặp lại | song song | chưa áp migration [thước CE: khuôn idempotent của pipeline]

Ô ngoài phạm vi: hỏng ở bước thu hay nạp tệp (0 lượt trên 69 kể từ 17/11), và hai job S06 không in `JOB STEP`.

## Đường đo

- Thước: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ · số từ: `nap.mjs --kiem` trên máy thu sau khi áp · bảo đảm bởi: AC-3
- Thước: câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn · số từ: `SELECT * FROM job_runs WHERE status IN ('failed', 'incomplete')` · bảo đảm bởi: AC-5
- Thước: job không đổi một dòng · số từ: diff giữa hai sha ghi trong hồ sơ · bảo đảm bởi: AC-7

## Out of scope

- Lượt chết trước dòng `JOB STEP` đầu tiên (bước thu, bước nạp tệp của `chotot-daily.sh`): sổ không có dòng nào cho lượt ấy.
- `thu-duoi-s06`, thu số S06 và mọi job khác: BT6.
- Màn lượt chạy trên Ops, đưa sổ lên cloud: BT6b.
- Giờ của dòng cũ trước ZC29: để trống, không suy đoán.
- Báo người khi lượt nạp hỏng: bộ cảnh báo đang tắt kênh báo cho mọi job (`JOB_BAT` rỗng) tới khi VH5 xong; tới lúc đó lượt nạp hỏng chỉ
  nằm trong nhật ký.
- Đổi số thứ nhất trong bảng sáu số của ADR-0020 (`scripts/ranh-gioi/luat.json`): số ấy chỉ rời 0% khi BT6 xong.
- Cài lịch launchd và áp migration lên máy thu: bước triển khai sau gộp.

## Notes

- Hàng nền, miễn số trên màn.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: việc nạp sổ lượt chạy không hiện trong danh sách việc chạy nền trên trang Ops; nó hỏng hay ngừng chạy thì phải mở nhật ký mới biết.
- Dữ liệu thật chưa có ca hỏng nào có dòng ghim, nên ca hỏng trong test do `job_step` thật sinh.
- Tên job `chotot-daily` chỉ nằm ở máy thu; BT6b phải hiện mã S06 thay cho tên này.
