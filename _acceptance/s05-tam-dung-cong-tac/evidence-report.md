---
schema_version: 2
feature_slug: s05-tam-dung-cong-tac
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 289cd07a1a84ed63a7d36f46d1f2fc57567dc617
human_signoff: Mạnh 2026-12-24
---

# Evidence Report: s05-tam-dung-cong-tac

Vòng 2: mười một eval đều đạt, tám lệnh suite hồi quy không gắn eval đều đạt.

Trước khi ký, đọc mục «Ngoài hợp đồng»: theo bộ rà, thẻ duyệt còn ghi phạm vi bốn tệp, trong khi AC-6 của hợp đồng là sáu tệp.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-1 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-4 | test | PASS |
| E8 | AC-4 | test | PASS |
| E9 | AC-6 | script | PASS |
| E11 | AC-1 | test | PASS |
| E10 | AC-1 (eval hạ tầng, không chấm tiêu chí) | test | PASS |

## Evidence

Giờ ghi ở `verified_at` là giờ khởi lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-s05-tam-dung-cong-tac-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-23T12:25:13Z
  output: |
    ZC33-AC-1 đạt
    __EXIT=0

- eval: E2
  run_id: minted-s05-tam-dung-cong-tac-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-23T12:25:13Z
  output: |
    ZC33-AC-2 đạt
    __EXIT=0

- eval: E3
  run_id: minted-s05-tam-dung-cong-tac-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs
  verified_at: 2026-12-23T12:25:13Z
  output: |
    ZC33-AC-3 đạt
    __EXIT=0

- eval: E4
  run_id: minted-s05-tam-dung-cong-tac-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/apify-facebook-daily.test.mjs
  verified_at: 2026-12-23T12:25:13Z
  output: |
    ℹ duration_ms 485.133916
    __EXIT=0

- eval: E5
  run_id: minted-s05-tam-dung-cong-tac-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-s05-tam-dung-cong-tac-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-s05-tam-dung-cong-tac-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-s05-tam-dung-cong-tac-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-s05-tam-dung-cong-tac-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    ZC33-AC-6 đạt: đúng 6 tệp mã, không job khác, không lịch, không migration
    __EXIT=0

- eval: E11
  run_id: minted-s05-tam-dung-cong-tac-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E10
  run_id: minted-s05-tam-dung-cong-tac-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-23T12:25:13Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

Các lệnh bọc `suite-neu-doi` có thể tự bỏ qua suite khi diff không đụng vùng của nó. Đuôi đầu ra lượt này không cho biết suite nào đã chạy thật.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s05-tam-dung-cong-tac-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s05-tam-dung-cong-tac-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-23T12:25:13Z

## Known limits

## Ngoài hợp đồng

Chín phát hiện ngoài hợp đồng, chi tiết ở `review-findings.md`; chưa qua bác bỏ đối kháng, người quyết ở Cổng Bằng chứng. Một số mục trùng nội dung do hai bộ rà cùng nêu.

Đáng chú ý trước khi gộp:

- `card-plain.json` và `card.html` còn ghi phạm vi bốn tệp; AC-6 và E9 là sáu tệp. Người ký cần lấy con số sáu.
- Chốt phụ của `probes/pham-vi.sh` bỏ sót mã vào nhánh qua commit gộp. Người gộp cần soát lại danh sách tệp đổi nếu còn thêm thay đổi.

## Analyst

Eval không phân biệt (đạt trên cả nhánh lẫn baseline): none — không eval nào được đo là xanh ở cả hai phía. Chỉ E10 đo được baseline (red), và E10 là eval hạ tầng không chấm tiêu chí nào. Các eval còn lại là n-a, nên lượt này không có số đo baseline cho tính phân biệt của chúng.

### Baseline khong do

- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-1: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-2: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs ZC33-AC-3: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/lich.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/apify-facebook-daily.test.mjs: bo qua baseline: tep scripts/apify-facebook-daily.test.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh xanh: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh do: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh hoi-quy: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh noi: bo qua baseline: tep _acceptance/s05-tam-dung-cong-tac/probes/bo-thu.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần, không có kết quả lẫn.

## Iterations

Round 1: không eval nào trượt; lệnh suite `pipeline_a` đỏ ở ca `CN-1` vì `scripts/s05-ma-tam-dung.test.mjs` chưa khai trong `pipeline/test-nua.json`. Trả về implementation.

Round 2: mười một eval và tám lệnh suite đều đạt. Phạm vi AC-6 đã mở từ bốn lên sáu tệp, thêm `scripts/s05-khoa-nap.test.mjs` và `pipeline/test-nua.json`.

### Re-pin lần 1 — 2026-12-24, do lấy main dd32358ba; các lần lấy main trước đổi pipeline/test-nua.json
run_id: repin-20261224T081546Z-86290
sha: 289cd07a1a84ed63a7d36f46d1f2fc57567dc617 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · giữ theo phần đổi từ 5d10f6b (paths không giao phần đổi, không chạy lại): E1←minted-s05-tam-dung-cong-tac-E1-r2, E2←minted-s05-tam-dung-cong-tac-E2-r2, E3←minted-s05-tam-dung-cong-tac-E3-r2, E4←minted-s05-tam-dung-cong-tac-E4-r2, E5←minted-s05-tam-dung-cong-tac-E5-r2, E6←minted-s05-tam-dung-cong-tac-E6-r2, E7←minted-s05-tam-dung-cong-tac-E7-r2, E8←minted-s05-tam-dung-cong-tac-E8-r2, E11←minted-s05-tam-dung-cong-tac-E11-r2 · chạy lại theo phần đổi: E9 (vùng bị chạm: pipeline/test-nua.json), E10 (lệnh trùng một suite chung — suite luôn chạy)
