---
schema_version: 2
feature_slug: s06-dung-som
verdict: PASS
failed_evals: []
reason:
verified_by: feature-loop:cham-lenh
enforcement_mode: strict
bypass_used: false
verified_commit: 1376a1503f1b002547b3a4c0b24cc4f685e9bde4
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: s06-dung-som

Vòng chấm 2. Tác tử chấm chạy E1–E5 ở `9fcdc5ec0` (mã `5ca16af0c`); từ đó tới `81110883c` chỉ đổi `_acceptance/s06-dung-som`. E6 do LL chạy lại
ở `81110883c` sau khi cho nó soát cả `_acceptance`. Tác tử chấm không viết mã này. Không chạm DB, mạng, trình duyệt hay launchd.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |

## Evidence

E1–E4 cùng lệnh, chạy một lần. Output thô ở `.acceptance-runs/s06-dung-som/r2-20261203T121750Z/` và `r2b-20261203T122308Z/`.

- eval: E1
  run_id: r2-20261203T121750Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-03T12:17:52Z
  output: |
    ✔ 0312-19 nguongCaptcha: vắng → 2 (hạ từ 5); chỉ nhận 1 hoặc 2; ngoài khoảng → ném (0.118917ms)
    ✔ 0312-19 nguongCaptcha-đỏ: bản nhận mọi số → 5 vẫn được nhận (1.809916ms)
    ℹ tests 54
    ℹ pass 54
    ℹ fail 0
    ℹ skipped 0

- eval: E2
  run_id: r2-20261203T121750Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-03T12:17:52Z
  output: |
    ✔ 0312-19 vòng 2 hai luồng · ngưỡng 1: captcha ở A khi B đang dở, B xong bằng tin có số → không tin nào mở thêm, thoát 2 (1.092209ms)
    ✔ 0312-19 vòng 2 hai luồng · ngưỡng 2: hai captcha ở A đủ ngưỡng khi B đang dở, B xong bằng tin có số → không tin nào mở thêm, thoát 2 (0.250542ms)
    ✔ 0312-19 vòng 2 hai luồng · luồng đang nghỉ khi cờ bật: nghỉ xong không lấy tin kế, thoát 2 (0.16ms)
    ✔ 0312-19 vòng 2 hai luồng · 403/429: dừng ngay từ lần đầu, luồng kia chỉ xong tin đang dở, thoát 2 (0.143791ms)
    ℹ tests 54
    ℹ pass 54
    ℹ fail 0
    ℹ skipped 0

- eval: E3
  run_id: r2-20261203T121750Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-03T12:17:52Z
  output: |
    ✔ 0312-19 vòng 2 không chặn: hết hàng → mở đủ bốn tin (kể cả tin cuối), thoát 0; hết cửa sổ / hết việc từ đầu → không mở trang nào (0.217625ms)
    ℹ tests 54
    ℹ pass 54
    ℹ fail 0
    ℹ skipped 0

- eval: E4
  run_id: r2-20261203T121750Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-03T12:17:52Z
  output: |
    ✔ 0312-19 chỉ-chạy-qua-wrapper: thiếu S06_TU_WRAPPER → lượt thu thật thoát 1 ngay tại rào (chưa nối DB, chưa đụng trình duyệt) (38.522416ms)
    ✔ 0312-19 chỉ-chạy-qua-wrapper-đỏ: bản bỏ rào → chạy thẳng không có dấu vẫn đi qua (42.347542ms)
    ℹ tests 54
    ℹ pass 54
    ℹ fail 0
    ℹ skipped 0

- eval: E5
  run_id: r2-20261203T121750Z
  exit_code: 0
  verifier: scripts/thu-so-s06-run.test.mjs
  verified_at: 2026-12-03T12:19:09Z
  output: |
    ✔ W4 ghi dấu dừng ngày: bộ thu thoát 2, 130, 143 hoặc báo captcha đạt ngưỡng → ghi dấu (đúng ngày, quyền 600); thoát 0, 1, 3, 4, 137 → không ghi; mã t
    ✔ W13 số quá dài: trần tin, ngưỡng, hạn chờ, hạn treo nhiều chữ số hơn chỗ cho phép → thoát 64, bộ thu không được gọi (483.655166ms)
    ✔ W15 không ghi được dấu: thư mục dấu không tạo được → log nói CHƯA ghi, thoát 5, nhả khoá (328.8105ms)
    ✔ W15-đỏ: bản đột biến «if [ "$DA_GHI" = 1 ]; then» → ca dương phải đỏ (381.996875ms)
    ℹ tests 51
    ℹ pass 51
    ℹ fail 0
    ℹ skipped 0

- eval: E6
  run_id: r2b-20261203T122308Z
  exit_code: 0
  verifier: probes/soat-ten.sh
  verified_at: 2026-12-03T12:23:14Z
  output: |
    14 tệp soát phần thêm · 0 trúng
    SOAT TEN OK

Network truth: không có eval `ui-check`: n-a (driver).

## Phản chứng

Trên bản chép, mỗi phép phá làm test đỏ: cờ dừng không một chiều; bỏ ghi dấu khi thoát 130; nới trần 460; bỏ kiểm số chữ số; bỏ bật cờ khi
nhận tín hiệu (hai chỗ); báo đã ghi dấu dù ghi hỏng. Chiều đỏ của E6 đạt 12/12.

## Known limits

  - Ngoài-1: mọi test dùng trang giả và bộ thu giả; chưa chạy với Chrome for Testing hay nguồn thật.
  - Ngoài-2: luồng đang dở một tin khi cờ bật vẫn làm nốt tin ấy, nên sau captcha đạt ngưỡng có thể có thêm tối đa một tin đang dở.
  - Ngoài-3: lỗi trang và timeout tính chung với captcha, nên mạng chậm cũng có thể dừng lượt và ghi dấu dừng ngày.
  - Ngoài-4: `pipeline/thu-so-s06.mjs` đã trúng lưới ngay trên main (nợ cũ); AC-6 chỉ soát phần nhánh thêm.
  - Ngoài-5: captcha xen kẽ với tin lành không bao giờ đủ «liên tiếp» ở ngưỡng 2; ngưỡng 1 thì dừng ngay.
  - Ngoài-6: kill -9 script rồi lượt sau có thể chạy chồng; TERM đến trước khi gắn bẫy thì không có dấu dừng; hai lượt cùng gỡ khoá
    sót có thể cùng vào; lượt qua nửa đêm ghi dấu cho ngày bắt đầu.
  - Ngoài-7: script chờ bộ thu tới 75 giây, dài hơn hạn mặc định 20 giây của launchd khi gỡ job: plist phải đặt ExitTimeOut lớn hơn
    75 trước khi nạp.
  - Ngoài-8: một luồng ghi hỏng thì tin đang dở của luồng kia có thể bị tính là lỗi trang và ghi dấu dừng ngày nhầm (sai về phía an toàn).
  - Ngoài-9: tín hiệu tới sau khi vòng lặp xong thì bộ thu thoát 0; script vẫn ghi dấu vì tự nhớ tín hiệu.
  - Ngoài-10: tin đang dở kéo quá 25 giây khi dừng có thể sót một lô chưa nạp; số còn trong state và snapshot, bù bằng bu-seller-v5.
  - Ngoài-11: nhận tín hiệu lúc khởi động vẫn có thể mở trình duyệt rồi tắt, không mở tin nào.
  - Ngoài-12: không ghi được dấu thì script thoát 5, che mã gốc của bộ thu; lý do còn trong nhật ký.

## Ngoài hợp đồng

Không có mục nào ngoài các giới hạn trên.

## Analyst

Baseline không đo riêng; bản hỏng đúng logic vòng 1 nằm trong bộ test.

## Variance

none — eval dùng trang giả và bộ thu giả, mỗi lệnh chạy một lần.

## Iterations

Round 1 (`48f1d7749`): sáu lệnh xanh nhưng AC-5 hỏng, trần tin là số rất lớn lọt rào; zt sửa ở `5ca16af0c`.

Round 2: 6/6 eval đạt. PASS.

### Re-pin lần 1 — 2026-12-29, do HT99 sửa phép đo cũ đỏ sẵn
run_id: repin-20261229T080828Z-78700
sha: 1376a1503f1b002547b3a4c0b24cc4f685e9bde4 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (khoá làn đổi môi trường chạy eval so pin cũ), E2 (khoá làn đổi môi trường chạy eval so pin cũ), E3 (khoá làn đổi môi trường chạy eval so pin cũ), E4 (khoá làn đổi môi trường chạy eval so pin cũ), E5 (khoá làn đổi môi trường chạy eval so pin cũ), E6 (khoá làn đổi môi trường chạy eval so pin cũ)
