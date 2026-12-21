---
schema_version: 2
feature_slug: db-tu-len-sau-khoi-dong
verdict: BLOCKED
failed_evals: [E2]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong. evals.yaml chưa khai long_running cho lệnh pipeline_that (suite-neu-doi), nên hạn mặc định là 30 phút. Nhật ký không có dòng __EXIT. Tiến trình nền (pid 60514) đã được dừng bằng tay sau 30 phút. Nhật ký dừng ở 25 dòng và im từ khoảng 01:54, lúc đang chờ ssh tới M5. Không đoán PASS hay FAIL từ đầu ra dở dang. Cách gỡ: chạy lại với hạn dài hơn hoặc khai long_running cho lệnh này."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1d9c7dd2eecc0fbfd61c3c77f5cfd92b669322d0
human_signoff:
---

# Evidence Report: db-tu-len-sau-khoi-dong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | FAIL |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E8 | AC-5 | script | PASS |
| E7 | AC-6 | judgment | chờ người (đề xuất PASS, chưa có human_override) |

không chạy theo hồ sơ: E5, E6

Lệnh fail không gắn eval nào: không có. Lệnh fail gắn eval: `bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh khong-cham-nham` (E2). Lệnh suite pipeline_that không ra kết quả (xem phần Lệnh suite).

## Evidence

- eval: E1
  run_id: minted-db-tu-len-sau-khoi-dong-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T18:15:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-db-tu-len-sau-khoi-dong-E2-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T18:15:06Z
  output: |
    ── máy ảo sống, launchd giữ colima
        trước: hostagent=30030 StartedAt=2026-12-21T19:38:30.59236821Z runs=1
        sau 40 giây: hostagent=30030 StartedAt=2026-12-21T19:39:31.570202536Z runs=1
      ĐỎ   không gì đổi, đo ngay và sau 40 giây
    KẾT: ĐỎ
    Nhận xét: ở cảnh launchd giữ colima, StartedAt của container đổi sau 40 giây (19:38:30 sang 19:39:31) trong khi AC-2 đòi không đổi. Các ca khác của E2 đều ĐẠT.

- eval: E3
  run_id: minted-db-tu-len-sau-khoi-dong-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/colima-tu-len/chay.test.mjs
  verified_at: 2026-12-21T18:15:06Z
  output: |
    duration_ms 29039.175958
    __EXIT=0

- eval: E4
  run_id: minted-db-tu-len-sau-khoi-dong-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/colima-tu-len/cai.test.mjs
  verified_at: 2026-12-21T18:15:06Z
  output: |
    duration_ms 48827.887667
    __EXIT=0

- eval: E8
  run_id: r1-l5-1-20261221181506
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T18:15:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Judgment

- eval: E7
  judged_by: judge panel đề xuất (3 lens, fresh context)
  verdict: PASS
  rationale: Đề xuất của máy, chưa được người chốt. Mục «DB local tự khởi động» trong docs/ops/runtime-map.md (dòng 373-423) có đủ sáu điều và khớp hai tệp kia. Việc khởi động lại colima đều ghi cần lời của Mạnh hoặc agent không tự làm.
  votes:
    - domain-correctness: PASS — Sáu điều đều có. (1) Dòng 397 và 417-418 nói phải có người đăng nhập thì colima và tác vụ gỡ mới chạy. (2) Dòng 389-392 mô tả tác vụ com.oneinvest.colima-tu-len, thôi sau 60 giây DB chạy liền hoặc sau 10 phút hay 5 lượt; các số khớp CTL_ON_DINH=60, CTL_HAN=600, CTL_SO_LUOT=5 trong chay.sh. (3) Dòng 400-401 dời cả ba tệp và chỉ làm khi ps không còn dòng limactl. (4) Dòng 404 cấm colima stop --force vì giết nhầm chương trình lạ. (5) Dòng 404-405 yêu cầu colima stop êm trước khi khởi động lại hay tắt máy. (6) Dòng 387 xác nhận nhãn sh.brew.colima, khớp CTL_NHAN_COLIMA. Đường dẫn nhật ký không có trong chay.sh nên chỉ đối chiếu được với chính tài liệu.
    - operational-feasibility: PASS — Mục runtime-map.md (dòng 373-423) có đủ sáu điều: cần người đăng nhập; tác vụ com.oneinvest.colima-tu-len với mốc 60 giây, 10 phút, 5 lượt và nhật ký ở pipeline/logs/colima-tu-len.log; gỡ tay dời ba tệp ha.pid, vz.pid, usernet_user-v2.pid chỉ khi ps không còn limactl; cấm colima stop --force; dừng colima êm trước khi khởi động lại máy; nhãn sh.brew.colima. Mọi việc khởi động lại colima đều ghi cần lời của Mạnh hoặc agent không tự làm.
    - spec-alignment: PASS — Mục «DB local tự khởi động» (dòng 373-423) có đủ sáu điều và khớp hai tệp kia (chay.sh và db-khong-tu-len-1712.md). Dòng 399 và 423 ghi cần lời của Mạnh; dòng 405 chỉ cho agent dừng êm khi có lời của Mạnh. Không có câu nào cho agent tự khởi động lại colima.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-12-21T18:15:06Z
  ghi chú: không chấm. Quá 30 phút chưa xong, tiến trình được dừng bằng tay; nhật ký có dòng __CHUA_XONG và __QUA_HAN_DUNG_TAY, không có __EXIT. Chưa có khai báo long_running cho lệnh này. Không suy PASS hay FAIL từ đầu ra dở dang.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-21T18:15:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có baseline để so (n-a), không có eval nào được xác nhận xanh trên cả hai phía.

Baseline không đo:
- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh dau-vet: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh khong-cham-nham: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT73-AC-[23] ' scripts/colima-tu-len/chay.test.mjs: bo qua baseline: tep scripts/colima-tu-len/chay.test.mjs co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT73-AC-[45] ' scripts/colima-tu-len/cai.test.mjs: bo qua baseline: tep scripts/colima-tu-len/cai.test.mjs co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh dien-tap: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy nhiều lần đều đồng nhất (mọi eval chạy một lần).

## Iterations

Round 1: E2 chưa đạt (cảnh launchd giữ colima: StartedAt của container đổi sau 40 giây); lệnh suite pipeline_that quá 30 phút chưa xong nên cả vòng BLOCKED. E5 và E6 không chạy theo hồ sơ; E7 chờ người chốt.
