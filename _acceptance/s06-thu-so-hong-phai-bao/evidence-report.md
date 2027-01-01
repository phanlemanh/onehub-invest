---
schema_version: 2
feature_slug: s06-thu-so-hong-phai-bao
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f1340c87eab7369d36e7ae1264f6d083970e6eec
human_signoff: Mạnh 2026-12-29
---

# Evidence Report: s06-thu-so-hong-phai-bao

Kết luận vòng 2 là PASS: sáu eval đều đạt, soát mã không còn mục nào trong hợp đồng. Có ba mục ngoài hợp đồng chờ người quyết.

Ba điều cần biết khi đọc bằng chứng:

- Đuôi đầu ra ghi lại của E1, E3, E4 và E5 chỉ có dòng xuất xứ máy chấm và mã thoát, không có dòng «đạt» mà `expected` nêu. Đuôi của E2 chỉ có thời lượng và mã thoát. Kết quả của các eval này dựa trên mã thoát.
- Lệnh suite `portal_static` KHÔNG chạy thật: `suite-neu-doi` bỏ qua vì tệp đổi nằm ngoài vùng của suite. Mã thoát 0 ở khối đó không chứng minh bộ kiểm cổng đạt. Đuôi đầu ra của các lệnh suite khác cũng chỉ có dòng xuất xứ và mã thoát, nên không cho biết suite đã chạy hay được bỏ qua.
- Giờ chạy thật của vòng này không ghi được. `verified_at` là giờ commit của `verified_commit` (lấy từ reflog), tức mốc sớm nhất mà lượt chấm có thể diễn ra.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-s06-thu-so-hong-phai-bao-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-thu-so-hong-phai-bao/probes/lich.sh
  verified_at: 2026-12-28T21:32:53Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-s06-thu-so-hong-phai-bao-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thu-so-s06-hong.test.mjs
  verified_at: 2026-12-28T21:32:53Z
  output: |
    ℹ duration_ms 101622.124166

    __EXIT=0

- eval: E3
  run_id: minted-s06-thu-so-hong-phai-bao-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-thu-so-hong-phai-bao/probes/nap-bu.sh
  verified_at: 2026-12-28T21:32:53Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-s06-thu-so-hong-phai-bao-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-thu-so-hong-phai-bao/probes/test-truoc-vong.sh
  verified_at: 2026-12-28T21:32:53Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-s06-thu-so-hong-phai-bao-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-thu-so-hong-phai-bao/probes/lich.sh
  verified_at: 2026-12-28T21:32:53Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-s06-thu-so-hong-phai-bao-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s06-thu-so-hong-phai-bao/probes/pham-vi.sh
  verified_at: 2026-12-28T21:32:53Z
  output: |
    ZC40-AC-5 đạt: 4 tệp mã, đều trong phạm vi; trần, ngưỡng, nhịp nghỉ, địa chỉ bằng bản trước vòng

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s06-thu-so-hong-phai-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-28T21:32:53Z

## Known limits

## Ngoài hợp đồng

Có 3 mục ngoài hợp đồng của vòng 2 chờ người quyết ở Gate 2, ghi ở `review-findings.md`. Các mục ngoài hợp đồng của vòng 1 không được mang sang và không chấm lại ở vòng này; chúng còn trong `run-log.jsonl` (các dòng finding của vòng 1).

## Analyst

carried tu round truoc — baseline không đo lại round này

Baseline không đo: mọi eval ghi `n-a` vì vòng này không chạy lại đối chứng trên mã cũ.

Danh sách eval không phân biệt được chuyển tới là rỗng. Vì baseline không đo ở vòng này, riêng điều đó không chứng minh eval nào đỏ trên mã cũ.

## Variance

Không có eval nào chạy nhiều lần hay có kết quả dao động.

## Iterations

Round 1: E1 tới E6 đạt; REJECT vì lỗi mức cao trong hợp đồng ở AC-3 (DB đứt kết nối giữa lượt làm bộ thu sập, số đã thu không được nạp bù). Trả về bước triển khai.

Round 2: E1 tới E6 đạt; soát mã không có mục trong hợp đồng; 3 mục ngoài hợp đồng chờ người quyết. PASS.

### Re-pin lần 1 — 2027-01-01, do lấy main 2b1218f64, lượt thử kit 3.12.0
run_id: repin-20270101T125807Z-91791
sha: f1340c87eab7369d36e7ae1264f6d083970e6eec · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · giữ theo phần đổi từ 380f6f3 (paths không giao phần đổi, không chạy lại): E2←minted-s06-thu-so-hong-phai-bao-E2-r2, E3←minted-s06-thu-so-hong-phai-bao-E3-r2, E4←minted-s06-thu-so-hong-phai-bao-E4-r2, E5←minted-s06-thu-so-hong-phai-bao-E5-r2, E6←minted-s06-thu-so-hong-phai-bao-E6-r2 · chạy lại theo phần đổi: E1 (vùng bị chạm: pipeline/so-luot-chay/job-theo-lich.mjs)
