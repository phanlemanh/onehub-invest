---
schema_version: 1
feature: "Sổ lượt chạy phủ mọi job có in giờ trên máy thu, và danh sách gọi tên mọi lịch chưa đo được, không gộp hai nhóm thành một con số"
slug: so-luot-chay-moi-job
owner: phanlemanh@gmail.com
risk_tier: T3      # máy suy: migration 182 chạm db/migrations/** (lộ trình ghi T2)
surfaces: [cli]
status: draft
design_doc: docs/superpowers/specs/2026-12-23-so-luot-chay-moi-job-design.md
approved_by:
approved_at:
---

# Acceptance Contract: so-luot-chay-moi-job

## Context

BT5 dựng sổ lượt chạy cho một job. Trên máy thu có 25 lịch; 6 lịch in dòng `JOB STEP`, sổ mới đọc 1. Vòng này khai đủ sáu lịch ấy và liệt
tên 19 lịch còn lại kèm làn phải sửa. Không tệp bọc nào đổi. Hôm nay bốn log ấy có 3.752 lượt mà không câu truy vấn nào hỏi được.

Source input: docs/plan/lo-trinh.json, hàng BT6; `_acceptance/so-luot-chay-moi-job/opportunity.md`.

## Criteria

- AC-1: Given sổ đang có dòng của S06 theo migration 178, When áp migration 182 rồi áp lại, Then mỗi dòng cũ còn nguyên giá trị và nhận
  đúng lịch của nó, trạng thái mọi lượt cũ không đổi, lần áp thứ hai không đổi gì, và nạp lại log cũ thêm 0 dòng; tệp lùi trả lược đồ 178
  khi sổ chỉ có dòng S06, còn khi có dòng của lịch khác thì dừng và nói vì sao, không xoá dòng nào.
- AC-2: Given log của sáu lịch, gồm dòng do `job_step` thật sinh, When chạy bộ nạp, Then mỗi dòng `JOB STEP` thành đúng một dòng sổ có đủ
  lịch, tên trong dòng ghim, mã nguồn (trống khi tác vụ liên nguồn), bước, mã thoát, thời lượng; `--kiem` in cho từng mục số dòng log, số dòng
  sổ, phần trăm, và thoát 0 chỉ khi không thiếu dòng nào; gỡ một dòng sổ thì đỏ và gọi tên mục ấy.
- AC-3: Given hai lịch S03 cùng in một tên và lượt của chúng xen kẽ theo giờ, When nạp cả hai log theo thứ tự bất kỳ, Then không lượt nào
  chứa bước của lịch kia, và số lượt của mỗi lịch bằng số lượt khi nạp riêng.
- AC-4: Given các lượt đủ mọi dạng ở trục B, When hỏi `job_runs`, Then lượt đúng một dạng hợp lệ là `ok` (đủ chuỗi nay; chuỗi cũ ở dòng
  không giờ; `cloud-sync` một bước hoặc bốn bước), lượt có bước hỏng là `failed` kèm bước hỏng đầu tiên, mọi lượt khác đã qua hai giờ là
  `incomplete` — gồm lượt S05 chết khi chờ khoá và lượt S03 mới thiếu bước thứ sáu.
- AC-5: Given các lịch đang cài thật và hai danh sách khai báo (có sổ, chưa đo), When chạy `nap.mjs --phu`, Then lệnh in số lịch có sổ, số
  lịch chưa đo kèm tên, lý do, làn phải sửa, và số lịch chạy liên tục không có lượt; còn lịch chưa đo thì không dòng nào in 100% cho cả máy;
  lịch cài mà không có trong danh sách nào, hoặc khai mà không còn cài, thì thoát khác 0 và gọi tên.
- AC-6: Given bản chép log thật của sáu lịch, When nạp lần đầu rồi nạp lại, Then lượt nạp lại xong trong 5 giây và lần đầu trong 60 giây;
  log bị cắt đầu hay thay tệp giữa hai lượt thì dòng cũ còn nguyên, dòng mới vào đủ, không dòng nào trùng.
- AC-7: Given diff của vòng, Then trong `scripts/`, `collector/`, `pipeline/cron/` chỉ một tệp đổi là `scripts/ranh-gioi/luat.json`, và thước sáu số
  in số thứ nhất là «có sổ» thay cho «0%, chưa có sổ»; chuỗi bước khai ở `job.mjs` bằng đúng dãy bước trong từng tệp bọc, thêm một bước vào
  bản sao tệp bọc thì phép kiểm đỏ và gọi tên lịch; không tên thật của nguồn nào có trong tệp của vòng.
- AC-8: Given một mục có log vắng hoặc lệch khuôn, When chạy bộ nạp, Then các mục khác vẫn nạp đủ, mã thoát khác 0 và thông điệp gọi tên
  đúng mục hỏng; hồ sơ áp có đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.

## Coverage

Bảng phủ lịch và hình dạng lượt, số đếm từ máy thật: design doc §2, §3.

- Trục A — lịch: có sổ | in giờ mà chưa khai | chưa in giờ | chạy liên tục | lạ [thước CE: mọi tệp `com.oneinvest.*` đang cài, 25 lịch]
- Trục B — hình dạng lượt: đủ chuỗi nay | đủ chuỗi cũ, dòng không giờ | dạng ngắn hợp lệ | thiếu bước | hỏng [thước CE: 3.752 lượt gom từ bốn log, cộng mọi nhánh bỏ bước trong tệp bọc]
- Trục C — quan hệ log và job: một-một | hai log cùng tên job | hai job trong một log [thước CE: đếm tên job trong từng log]
- Trục D — trạng thái log: nối thêm | cắt đầu | thay tệp | vắng [thước CE: [CE chưa kiểm chứng] kho chưa có luật xoay log]

## Đường đo

- Thước: mọi dòng `JOB STEP` của sáu lịch có trong sổ · số từ: `nap.mjs --kiem` trên máy thu sau khi áp · bảo đảm bởi: AC-2
- Thước: số thứ nhất của ADR-0020 rời «0%, chưa có sổ» · số từ: `node scripts/ranh-gioi/sau-so.mjs` · bảo đảm bởi: AC-7
- Thước: số lịch chưa đo, có tên và làn sửa · số từ: `nap.mjs --phu` · bảo đảm bởi: AC-5

## Out of scope

- «Chạy xong, không có dữ liệu mới»: dòng `JOB STEP` không mang số dòng thu được, phải đọc manifest của bản thu; đề nghị một hàng riêng.
- Bọc `job_step` cho 19 lịch chưa in giờ: lịch của ZCode đi qua lời giao (design doc §6); bốn lịch của làn Claude không đổi ở vòng này (design doc §4).
- Tự báo số phần trăm trong 7 ngày lên một màn: BT6b. Vòng này chỉ có lệnh.
- Đưa sổ lên cloud: BT6b.
- Lý do của lượt chết ở đoạn không in `JOB STEP`: sổ chỉ nói thiếu bước.
- Cài lịch hay áp migration lên máy thu: bước triển khai sau gộp.

## Notes

- Hàng nền, miễn số trên màn. Ngưỡng của ô ghi «100% lượt của mọi job»: vòng này đạt 100% cho lịch có in giờ, và gọi tên phần còn lại.
