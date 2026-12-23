---
schema_version: 1
feature: Dòng JOB STEP của lượt nạp ghi thêm giờ đồng hồ (trường luc ISO UTC cuối dòng) để đo được khúc «tệp snapshot → bảng nạp» của S03; mọi bộ đọc dòng ghim trong kho đọc được cả dòng cũ lẫn dòng mới
slug: job-step-gio-dong-ho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-17-job-step-gio-dong-ho-design.md
approved_by: Mạnh
approved_at: 2026-12-17
---

# Acceptance Contract: job-step-gio-dong-ho

## Context

Hàng ZC29. Phép đo trễ từng bước của lượt nạp S03 (HỎI claudedp-0512-12) cần giờ đồng hồ, mà log launchd của hai plist
không có. ZV viết mã trên nhánh `zcode/zv-zc29-job-step-gio` (a7cdacbb): `scripts/lib/job-step.sh` thêm trường `luc` ở
cuối dòng ghim. Vòng này dựng hồ sơ cho nhánh ấy và sửa tích hợp bộ đọc dòng ghim bị vỡ, theo phán của giám sát 17/12.

Hai hồ sơ đã ký bị chạm (design doc §2.3): `job-step-ghi-thoi-luong/E5` được thay bởi AC-1 của hồ sơ này;
`s03-tran-thoi-gian-luot-nap` đổi hai dòng awk của bộ đo lượt đêm. Mạnh duyệt phần đổi eval đã ký ở Cổng Bằng chứng.

## Criteria

- AC-1: Given một bước chạy qua `job_step` THẬT (mã 0 hoặc mã ≠ 0), When bước kết thúc, Then dòng ghim của nó khớp NGUYÊN
  khuôn `JOB STEP [<job>] bước <nhãn> mã <n> giây <s> nhanh <c> luc <YYYY-MM-DDTHH:MM:SSZ>`; `luc` là giờ UTC lúc bước
  kết thúc (bước ngủ 2 giây: `luc` ≥ giờ khởi + 2 giây); `luc − giây` cho giờ bắt đầu lệch không quá 1 giây; ở bước
  hỏng, dòng ghim vẫn đứng TRƯỚC dòng `JOB FAIL [<job>] bước <nhãn> mã <n>` nguyên văn. Mọi chỗ trong mã (ngoài test và
  `_acceptance/`) in dòng ghim là đúng MỘT dòng, ở `job_step_ghi` của `scripts/lib/job-step.sh`, nên mọi bước của lượt
  nhanh và lượt 00:00 (kể cả nhánh đụng khoá của `buoc_nhanh`) mang `luc`. Luật cột `nhanh` (chỉ chuỗi `1` mới là lượt
  nhanh) giữ như cũ. AC này thay job-step-ghi-thoi-luong/E5.
- AC-2: Given dòng ghim cũ không có `luc` (log đã có) và dòng mới có `luc`, When đọc bằng bộ đọc tiền tố
  `startsWith("JOB STEP ")` và regex không neo đáy `mã (\d+) giây (\d+) nhanh ([01])`, Then cả hai dạng cho đúng mã, giây,
  cột nhanh; dòng cũ khớp khuôn với `luc` vắng.
- AC-3: Given một log lẫn lượt 00:00 cũ (dòng không `luc`, tổng 10800 giây) rồi lượt 00:00 mới do bộ ghi thật sinh (có
  `luc`, kèm một dòng lượt nhanh lẫn vào giữa), When chạy bộ đo lượt đêm `do-luot-dem.sh`, Then nó chấm lượt MỚI (3 bước,
  không cộng dòng `nhanh 1`); thứ tự ngược lại thì nó chấm lượt cũ 10800 giây như trước vòng; năm log mẫu và khứ
  hồi AC-9 trên đầu ra thật của tệp bọc trong `do-luot-dem.test.sh` đều xanh. Chiều đỏ: bản sao bộ đo neo `nhanh 0$` như
  trước vòng chấm nhầm lượt cũ.
- AC-4: Given mọi tệp mã git theo dõi (`.sh .mjs .cjs .js .ts .tsx .py .awk`), When quét tìm chỗ neo cột `nhanh` ở
  cuối dòng mà không chừa `luc` (`nhanh 0$`, `nhanh [01]$`, `nhanh ([01])$`, `nhanh \d$`, `nhanh \d+$`, `nhanh (\d+)$`) và
  chỗ lấy token CUỐI của dòng ghim làm cột nhanh (`$NF`, `.at(-1)`, `.pop()`, `.endsWith(` trên dòng nói về dòng ghim),
  Then không có chỗ nào; mẫu đột biến của từng dạng bị bắt, còn dạng đã chừa `luc`, regex không neo đáy và biến tên
  `nhanh` không phải cột (nhánh git) không bị bắt.
- AC-5: Given cây sau vòng, Then các bộ test đọc dòng ghim có sẵn đều xanh: `jst_unit` (E1–E9 của
  job-step-ghi-thoi-luong cùng ba ca ZC29-GIO), `jst_regress` (năm bộ job), `ht13_chia_tran` (lưới chia trần của ZCode,
  có hai regex ZV nới), `ht13_tran` (trần thời gian và khứ hồi bộ đo).
- AC-6: Given diff của cây so với mốc tách nhánh `git merge-base origin/main HEAD`, Then chỉ các tệp đã kê đổi (ba tệp
  `scripts/` của ZV, bộ test mới, sổ TEP_NHAC của `scripts/zalo-import-job.test.mjs`, bộ đo lượt đêm, `_acceptance/config.yaml`, hồ sơ và design doc của vòng, evals/run-log/evidence của hai hồ sơ đã ký bị
  chạm, tệp lộ trình sinh); `scripts/lib/job-step.sh` đổi đúng một dòng mã là dòng `echo` thêm ` luc $(date -u …)`;
  `do-luot-dem.sh` đổi đúng hai dòng, chỉ phần đuôi neo; tệp bọc lượt nạp và mọi plist không đổi.

## Coverage

Quét hình thái preset test-matrix; bảng trục, Core, Later, Never ở design doc §4.

- Trục A — dạng dòng: cũ | mới | lẫn trong một tệp [thước CE: log launchd trước ZC29 và các lượt sau áp]
- Trục B — kiểu bộ đọc: tiền tố hay không neo đáy | neo cột nhanh cuối dòng | tách cột theo token
  [thước CE: bảng bộ đọc design doc §2.2, đếm bằng máy; lưới AC-4 giữ nó đúng về sau]
- Trục C — chế độ lượt: nhanh | 00:00 | job khác [thước CE: NHAN_DU / NHAN_NHANH của scripts/s03-nap-nhanh.test.mjs]
- Trục D — kết cục bước: mã 0 | mã ≠ 0 | đụng khoá [thước CE: nhánh của job_step và buoc_nhanh]

81 ô cắt theo lát trục B; sáu ô Core ↔ AC-1..AC-6.

## Đường đo

- Câu hỏi ngưỡng: «Log lượt nạp nhanh S03 có giờ bắt đầu, kết thúc của từng bước; bộ đọc thời lượng cũ vẫn chạy».
- Số từ log launchd `pipeline/logs/s03-nap-15phut.log` và `pipeline/logs/zalo-import.log` sau lượt nạp đầu tiên chạy
  mã đã gộp (lệnh kiểm sau ở design doc §3). AC-1 bảo đảm dòng có giờ, AC-3 và AC-5 bảo đảm bộ đọc cũ vẫn chạy.

## Out of scope

- Phép đo trễ từng khúc của 0512-12 và sổ lượt chạy BT5: hàng riêng, dùng trường `luc` này.
- Trường giờ bắt đầu riêng: suy được bằng `luc − giây`.
- Mili-giây: `date +%N` không có trên bash 3.2 của macOS.
- Đổi tệp bọc `scripts/zalo-import-daily.sh`, plist, mã thoát hay thứ tự bước.
- Cổng Ops hay bảng cảnh báo đọc `luc` để vẽ giờ: chưa có ai đọc.

## Notes

Mã của ZV, dựng hồ sơ và sửa tích hợp bởi LL. Thứ tự sau ký: thêm `status: not-run` + `superseded_by:
job-step-gio-dong-ho#AC-1` vào ô E5 của `_acceptance/job-step-ghi-thoi-luong/evals.yaml`, rồi ghim lại hai hồ sơ đã ký.

- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-1: Lời mô tả kỳ vọng của E10 và E6 trong hồ sơ lệch cách kiểm thật ở HEAD; chỉ người chấm có thể hiểu nhầm.
  - Ngoài-2: Ca JSG-AC-6 chỉ xem chuỗi đuôi neo có mặt ở dòng đổi của bộ đo lượt đêm, không so dòng bớt với dòng thêm.
  - Ngoài-3: Ca JSG-AC-6 khẳng định tệp bọc và plist không đổi mà không có đối chứng dương cho cùng khoảng diff.
  - Ngoài-4: Ca JSG-AC-1 nhận bộ ghi bằng mẫu không gồm `print`, nên chỗ in dòng giờ viết kiểu khác có thể lọt.
  - Ngoài-5: Lưới JSG-AC-4 chỉ biết một danh sách cú pháp cố định; bộ đọc viết kiểu lạ có thể đọc nhầm cột mà không bị báo.
  - Ngoài-6: Ca ZC29-GIO-2 so mã, giây và cột lượt nhanh trên một dòng mẫu cả ba đều bằng 0, nên không phân biệt được chúng.
