---
schema_version: 2
feature_slug: hop-dong-thu-ban-may-kiem
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 07cf22c2cfa2a351ea1503034d17c159662fc8a3
human_signoff:
---

# Evidence Report: hop-dong-thu-ban-may-kiem

còn 5 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Round 2. Mười eval máy đều đạt, không eval nào trượt. Verdict của vòng (tính sẵn) là PENDING-JUDGMENT, chờ người quyết. Review còn ghi năm phát hiện nằm trong hợp đồng (AC-1, AC-4, AC-6) và mười bảy mục ngoài hợp đồng, xem `review-findings.md`. Mười eval đạt không có nghĩa năm phát hiện ấy đã được đóng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-8 | test | PASS |

## Evidence

`verified_at` trong mọi khối là giờ gọi lượt chấm (`invokedAt` trong `s4-args.json`); giờ riêng của từng lệnh không ghi được.

- eval: E1
  run_id: minted-hop-dong-thu-ban-may-kiem-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-1 đạt

- eval: E2
  run_id: minted-hop-dong-thu-ban-may-kiem-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-2 đạt

- eval: E3
  run_id: r2-l3-1-20261222103922
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-3 đạt

- eval: E4
  run_id: minted-hop-dong-thu-ban-may-kiem-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-4 đạt

- eval: E5
  run_id: minted-hop-dong-thu-ban-may-kiem-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-5 đạt

- eval: E6
  run_id: minted-hop-dong-thu-ban-may-kiem-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-6 đạt

- eval: E7
  run_id: minted-hop-dong-thu-ban-may-kiem-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-7 đạt

- eval: E8
  run_id: minted-hop-dong-thu-ban-may-kiem-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-8 đạt

- eval: E9
  run_id: minted-hop-dong-thu-ban-may-kiem-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh
  verified_at: 2026-12-22T10:39:22Z
  output: |
    BT3-AC-9 đạt: đúng sáu tệp; package.json chỉ đổi lệnh test và kiem-kho; không lượt thu, bước nạp hay cổng nào gọi bộ kiểm; bộ kiểm không có lệnh ghi

- eval: E10
  run_id: minted-hop-dong-thu-ban-may-kiem-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-22T10:39:22Z
  output: |
    ℹ duration_ms 171.554291

### Lệnh suite (hồi quy)

Các lệnh `agent`, `app`, `app_ui`, `pipeline_that`, `ui_lint_rules`, `portal_static` được `suite-neu-doi` bỏ qua vì diff không chạm vùng của chúng; mã thoát của chúng không phải kết quả chạy suite.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l16-1-20261222103922
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hop-dong-thu-ban-may-kiem-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-22T10:39:22Z

## Known limits

## Ngoài hợp đồng

Có mục chờ người quyết ở Gate 2, xem `review-findings.md`.

## Analyst

none — không eval nào đo được là đạt trên cả nhánh lẫn baseline. Cũng không eval nào đo được là đỏ trên baseline: cả mười eval đều `n-a`, nên vòng này chưa có bằng chứng A/B rằng chúng phân biệt được code cũ với code mới.

Phần đầu ra ghi lại được của mỗi eval chỉ là dòng kết cuối. Các con số mà `expected` nêu (số ô ma trận, số bản quét kho, số ca test) không nằm trong phần đã ghi, nên báo cáo này không xác nhận riêng từng con số. Dòng ghi lại của E10 là thời lượng của một phần chuỗi lệnh test, không phải số ca hay tổng thời gian.

### Baseline khong do

- node _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs BT3-AC-1: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs BT3-AC-2: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs BT3-AC-3: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs BT3-AC-4: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs BT3-AC-5: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/ma-tran.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs BT3-AC-6: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs BT3-AC-7: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/kho.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs BT3-AC-8: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/lenh.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh: bo qua baseline: tep _acceptance/hop-dong-thu-ban-may-kiem/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- cd collector && npm test: exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: không eval máy nào trượt; verdict REJECT, review nêu phát hiện trong hợp đồng ở AC-4 (dòng `files[]` thiếu hay sai kiểu `name` làm lệnh ném lỗi; mốc giờ sai khuôn vẫn đạt) và AC-5 (meta S09 `can-thap-tang` và trường `seller` sai vẫn đạt). Trả lại khâu làm.

Round 2: không eval máy nào trượt; verdict PENDING-JUDGMENT. Review nêu phát hiện trong hợp đồng ở AC-1 (đầu ra qua ống bị cắt, mất dòng kết luận; tệp rất lớn làm lệnh ném lỗi), AC-4 (gọi lệnh bằng `.` thì bản hỏng được BỎ QUA) và AC-6 (ca (1b) bỏ qua bản thiếu cả hai mốc giờ, hai phát hiện cùng gốc). Chờ người quyết.
