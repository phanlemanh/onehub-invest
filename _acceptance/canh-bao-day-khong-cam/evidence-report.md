---
schema_version: 2
feature_slug: canh-bao-day-khong-cam
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') chạy nền (task balfl715c, output /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/5cd54b28-b08e-4e4a-b917-c676ac21a5d0/tasks/balfl715c.output) vẫn chưa có dòng kết thúc __EXIT sau khoảng 95 phút, vượt trần 90 phút khai ở long_running trong _acceptance/bo-lop-kev-o-ops-va-audit/evals.yaml và _acceptance/db-thu-tach-khoi-cum-that/evals.yaml (75 phút ở canh-bao-day-toi-nguoi). Worktree canh-bao-day-khong-cam không có eval nào khai pipeline_that nên trần không rõ ràng. Tệp output rỗng suốt thời gian chờ vì npm chưa xả stdout. Không có __EXIT nên không có mã thoát thật. Không dừng tiến trình vì không chắc PID nào là của mình (có hai suite-neu-doi đang chạy: PID 19161 và 65257). Không chạy lại, không sửa code, không git checkout hay stash. Cách gỡ: chạy lại pipeline_that với trần công cụ dài hơn."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 26e3232f4619004fa95ab3c7c02e480e2fdd77e1
human_signoff:
---

# Evidence Report: canh-bao-day-khong-cam

Round 2. Hồ sơ này thay trọn round cũ; lịch sử các round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |

Cả bảy eval của hợp đồng đều xanh. Verdict tổng là BLOCKED vì lệnh suite pipeline_that không kết thúc (xem `reason` và mục Lệnh suite). Ngoài ra suite app_ui có một ca đỏ không gắn eval nào (xem dưới).

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-khong-cam-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_thu_muc
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-1 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 775.547625
    __EXIT=0

- eval: E2
  run_id: minted-canh-bao-day-khong-cam-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_loi_khoa
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-2 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 958.988208
    __EXIT=0

- eval: E3
  run_id: minted-canh-bao-day-khong-cam-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_moi
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-3 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 56.418375
    __EXIT=0

- eval: E4
  run_id: minted-canh-bao-day-khong-cam-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_cu
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-4 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 330.829708
    __EXIT=0

- eval: E5
  run_id: minted-canh-bao-day-khong-cam-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_gianh_khoa
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-5 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 7199.097125
    __EXIT=0

- eval: E6
  run_id: minted-canh-bao-day-khong-cam-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_tra_khoa
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-6 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 72.644125
    __EXIT=0

- eval: E7
  run_id: minted-canh-bao-day-khong-cam-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_hoi_quy
  verified_at: 2026-12-02T02:19:56Z
  output: |
    node --test scripts/canh-bao-day.test.mjs
    ℹ duration_ms 14285.060584
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-khong-cam-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T02:19:56Z

Lệnh suite không xanh, không gắn eval nào (ghi nhận để người quyết xem):

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  ket_qua: đỏ — 1364 ca xanh, 12 bỏ qua, đúng 1 ca đỏ (tests 1377)
  ca_do: tests/dong-chay-cloud.test.tsx, ca "DC-AC-1 thời gian thật — 600 trên DB local thật trong giao dịch ROLLBACK": 600 chạy 34.5 giây, vượt trần 30 giây của ca
  nhan_xet: ca đo thời gian trên DB local, không chạm tệp nào của feature này (khoá lượt của bộ đẩy cảnh báo); nghi do máy bận (hai suite-neu-doi khác đang chạy cùng lúc), chưa chạy lại để xác nhận.
  verified_at: 2026-12-02T02:19:56Z

Lệnh suite không kết thúc (lý do BLOCKED):

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_that-r2
  ket_qua: chưa kết thúc — không có dòng __EXIT trong output sau khoảng 95 phút, tệp output rỗng; không có mã thoát thật
  verified_at: 2026-12-02T02:19:56Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này (evals.yaml không đổi từ lần baseline cuối). Field baseline của từng eval ghi n-a.

Eval không phân biệt (xanh trên cả HEAD lẫn baseline): không có.

Judge panel: không có judgment item nào trong hợp đồng này.

## Variance

none — mọi eval chạy một lần, tất định, không có eval nào có pass_rate lẫn.

## Iterations

Round 1: baseline đã đo; kết quả giữ ở lịch sử round 1, hồ sơ này thay thế round đó.
Round 2: bảy eval E1-E7 xanh; BLOCKED vì lệnh suite pipeline_that không kết thúc trong trần thời gian (cần chạy lại với trần công cụ dài hơn, không phải sửa code); suite app_ui có một ca đo thời gian đỏ không gắn eval.
