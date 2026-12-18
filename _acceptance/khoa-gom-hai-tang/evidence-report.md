---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: BLOCKED
failed_evals: ["E1","E2","E3","E4","E6","E8","E9"]
reason: "E10 — lệnh GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh vượt thời lượng đã khai (long_running); lệnh chờ trả __QUA_HAN, chưa có dòng thoát cuối. Cần chạy lại với timeout dài hơn, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 367a736ba3175b1bd658e76863f03614fbd2859d
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Round 4. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | FAIL |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | FAIL |
| E9 | AC-9 | script | FAIL |
| E10 | AC-10 | script | BLOCKED |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |
| E11d | AC-10 | test | PASS |

Lệnh đỏ không gắn thêm eval nào ngoài danh sách trên: cong-tac.sh phủ E1; ham-gom.sh phủ E2, E3, E4, E6, E8; thuoc.sh phủ E9. Lệnh chay-thu.sh (E10) bị chặn vì quá hạn, không phải lỗi mã.

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r4
  exit_code: 2
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    so sánh: 13825 tin → 13825 tin · offer_id lệch 0 · thành phần lệch 0
    đạt: thành phần tin giống hệt
    == đột biến A: đọc dòng công tắc cũ nhất
    AssertionError
    ĐỎ: không cấy được đột biến A (neo lệch)

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ tests 146 · pass 146 · fail 0
    ĐỎ: không tìm thấy chỗ đột biến «gộp khác người cùng chữ» — thước lệch mã
    ĐỎ: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    đạt: đột biến «bỏ người khỏi khoá tầng hai» bị bắt ở ô «GT5-AC-3 [đủ phường + diện tích] khác đúng trường người»
    ĐỎ: ham-gom (cùng lệnh với E2, thoát đỏ do chỗ cấy đột biến đầu lệch mã)

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    đạt: đột biến «cho bắc cầu (nhập khi có từ một ứng viên)» bị bắt
    đạt: đột biến «lối B: bỏ cửa sổ 7 ngày» bị bắt
    ĐỎ: ham-gom (cùng lệnh với E2)

- eval: E5
  run_id: r4-l3-1-20261218005539
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    XANH: phan-khu

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ tests 146 · pass 146 · fail 0
    ĐỎ: ham-gom (cùng lệnh với E2)

- eval: E7
  run_id: r4-l4-1-20261218005539
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    đạt: đột biến «bỏ chặn dạng bài» bị bắt ở ô «GT5-AC-8 bài rổ hàng»
    ĐỎ: ham-gom (cùng lệnh với E2)

- eval: E9
  run_id: r4-l5-1-20261218005539
  exit_code: 2
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ĐỎ: không thấy mẫu giữ riêng hay nhãn audit ở research-local của máy thu

- eval: E10
  run_id: minted-khoa-gom-hai-tang-E10-r4
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-18T00:55:39Z
  output: |
    BLOCKED: vượt thời lượng khai (long_running); lệnh chờ trả __QUA_HAN, chưa có dòng thoát cuối.
    == chiều đỏ: khoá không tất định
    (tiến trình bị Terminated khi hết hạn)

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ duration_ms 7503.556541

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ duration_ms 792243.521042

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ duration_ms 245017.416292

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-18T00:55:39Z
  output: |
    ℹ duration_ms 4506156.305209

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-18T00:55:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-18T00:55:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-18T00:55:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-18T00:55:39Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-18T00:55:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 3 — baseline khong do lai round nay.

Không có eval không-phân-biệt được liệt kê (evals.yaml không đổi từ lần đo baseline cuối ở round 3). Lệnh suite xanh cả hai phía là regression-guard bình thường.

## Variance

none — không eval nào chạy nhiều lần (mọi eval runs là 1, deterministic).

## Iterations

Round 1: E11d BLOCKED vì suite pipeline_that quá 90′ khi chưa khai long_running.
Round 2: E11d chạy tay 2241 s; bằng chứng xanh ghim ở eaa6460c7.
Round 3: E2, E3, E4, E8 chép kết quả round 2 (carried), chưa chạy lại trên mã sau 858d65ea0.
Round 4: E1, E2, E3, E4, E6, E8, E9 đỏ (E2, E3, E4, E6, E8 cùng do ham-gom.sh không tìm thấy chỗ cấy đột biến «gộp khác người cùng chữ» sau khi 858d65ea0 viết lại dòng k1; E1 do neo đột biến A lệch; E9 do thiếu mẫu giữ riêng ở research-local); E10 BLOCKED vì quá hạn long_running. Trả về triển khai: sửa chuỗi neo trong probes, chạy lại E10 với timeout dài hơn.
