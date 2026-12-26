---
schema_version: 2
feature_slug: script-kiem-dung-tren-mac-mini
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 15b3ec3ffcb4f871bd736c85a62ac63e7c801db1
human_signoff: Mạnh 2026-12-26
---

# Evidence Report: script-kiem-dung-tren-mac-mini

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | judgment | PASS |

## Evidence

- eval: E1
  run_id: minted-script-kiem-dung-tren-mac-mini-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/check-db-autostart.test.mjs
  verified_at: 2026-12-26T05:49:31Z
  output: |
    ℹ duration_ms 3963.002375
    __EXIT=0

- eval: E2
  run_id: minted-script-kiem-dung-tren-mac-mini-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/check-db-autostart.test.mjs
  verified_at: 2026-12-26T05:49:31Z
  output: |
    ℹ duration_ms 3307.7805
    __EXIT=0

- eval: E3
  run_id: minted-script-kiem-dung-tren-mac-mini-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/check-db-autostart.test.mjs
  verified_at: 2026-12-26T05:49:31Z
  output: |
    ℹ duration_ms 5384.394334
    __EXIT=0

- eval: E4
  run_id: minted-script-kiem-dung-tren-mac-mini-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/script-kiem-dung-tren-mac-mini/rang/doi-chieu-may-that.mjs
  verified_at: 2026-12-26T05:49:31Z
  output: |
    KHỚP — lượt này chứng chiều xanh
    __EXIT=0

- eval: E5
  run_id: minted-script-kiem-dung-tren-mac-mini-E5-r1
  exit_code: 0
  baseline: red
  verifier: scripts/check-db-autostart.sh
  verified_at: 2026-12-26T05:49:31Z
  output: |
    check-db-autostart mutation: ĐẠT
    __EXIT=0

- eval: E6
  judged_by: judge-subagent (fresh context)
  verdict: PASS
  verified_at: 2026-12-26T05:49:31Z
  rationale: Đề xuất của hội đồng là PASS, ba phiếu cùng chiều. Tài liệu có đủ bốn điều, nhãn và thông điệp khớp script, không câu nào bảo agent tự khởi động lại colima.
  judges:
    - domain-correctness: PASS — Mục «DB local tự khởi động» có đủ bốn điều: hai nhãn và máy thu dùng sh.brew.colima; nghĩa của xanh/đỏ; sự cố 17/12 (12:34, thoát 1, không thử lại, đọc nhầm số tiến trình cũ, HT73); thứ tự colima stop rồi kickstart, gián đoạn DB, cần lời của Mạnh. Nhãn, ngưỡng 60 giây và các thông điệp đỏ khớp với check-db-autostart.sh, và không câu nào bảo agent tự khởi động lại colima (mục này nói rõ là không).
    - operational-feasibility: PASS — Mục «DB local tự khởi động» có đủ bốn điều: hai nhãn, máy thu dùng `sh.brew.colima` (dòng 387-388); nghĩa của xanh và đỏ, gồm DB có thể vẫn chạy (414-417); sự cố 17/12 (390-392); thứ tự `colima stop` rồi `kickstart`, gây gián đoạn và cần lời của Mạnh (420-423). Các điều này khớp với nhánh `live` và danh sách nhãn của `check-db-autostart.sh`, và không câu nào bảo agent tự khởi động lại colima (các dòng 404, 410, 420, 440 đều đòi lời hay khung giờ của Mạnh).
    - spec-alignment: PASS — Mục «DB local tự khởi động» có đủ bốn điều: hai nhãn colima với sh.brew.colima là nhãn máy thu hôm nay; nghĩa của xanh và của dòng đỏ «launchd không giữ colima»; sự cố 17/12 (12:34, thoát 1, không thử lại, Lima đọc nhầm số tiến trình cũ, HT73); thứ tự `colima stop` rồi `launchctl kickstart`, gây gián đoạn DB, cần lời của Mạnh. Các điểm này khớp với script (NHAN_COLIMA, check_colima, ghi chú chế độ live), và không câu nào bảo agent tự khởi động lại colima, vì tài liệu ghi «agent chỉ báo dòng đỏ, không tự làm».
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l11-1-20261226054931
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-script-kiem-dung-tren-mac-mini-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T05:49:31Z

## Known limits

- Phép đối chiếu trên máy thật (E4) lượt này chỉ chứng chiều xanh. Chiều đỏ chỉ được chứng trên mẫu (các ca của E2, E3 và bản hỏng của live-selftest), xem decisions.jsonl mục d-20261226T003031Z-15.

## Ngoài hợp đồng

- Có ba phát hiện ngoài hợp đồng chờ người quyết ở Gate 2, chi tiết ở review-findings.md.

## Analyst

none — không eval nào xanh ở cả nhánh lẫn baseline. E5 đỏ trên baseline (có phân biệt). E1, E2, E3, E4 không đo được baseline, lý do ở dưới.

Baseline khong do

- node --test --test-name-pattern '^HT7-AC-1 ' scripts/check-db-autostart.test.mjs: bo qua baseline: tep scripts/check-db-autostart.test.mjs co o cay dang kiem nhung chua co o merge-base 298b7c6066dfccb15d3b00c6b573ce0f2678e351 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT7-AC-2 ' scripts/check-db-autostart.test.mjs: bo qua baseline: tep scripts/check-db-autostart.test.mjs co o cay dang kiem nhung chua co o merge-base 298b7c6066dfccb15d3b00c6b573ce0f2678e351 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT7-AC-3 ' scripts/check-db-autostart.test.mjs: bo qua baseline: tep scripts/check-db-autostart.test.mjs co o cay dang kiem nhung chua co o merge-base 298b7c6066dfccb15d3b00c6b573ce0f2678e351 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/script-kiem-dung-tren-mac-mini/rang/doi-chieu-may-that.mjs: bo qua baseline: tep _acceptance/script-kiem-dung-tren-mac-mini/rang/doi-chieu-may-that.mjs co o cay dang kiem nhung chua co o merge-base 298b7c6066dfccb15d3b00c6b573ce0f2678e351 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào khai nhiều lượt chạy.

## Iterations

Round 1: sáu eval đạt, không lệnh nào đỏ hay bị chặn. Giờ verified_at lấy chung từ dấu giờ trong run_id của lượt suite pipeline_that (20261226054931), không phải giờ đo riêng từng lệnh.
