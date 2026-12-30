---
schema_version: 2
feature_slug: bao-may-thu-chet-dung-hen
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d88926ae3f3b3beb3a4b414e9188161c9c2a2d7d
human_signoff: Mạnh 2026-12-30
---

# Evidence Report: bao-may-thu-chet-dung-hen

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
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người quyết vì T3) |

## Evidence

- eval: E1
  run_id: minted-bao-may-thu-chet-dung-hen-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 1 - chiều đỏ HT114-AC-1: ref đọc từ URL → «ref bị đổi»; nạp lib/db → «đọc cơ sở dữ liệu»

    __EXIT=0

- eval: E2
  run_id: minted-bao-may-thu-chet-dung-hen-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 1 - chiều đỏ HT114-AC-2: bỏ bước kiểm khoá trống → «môi trường thiếu khoá mà vẫn gọi»

    __EXIT=0

- eval: E3
  run_id: minted-bao-may-thu-chet-dung-hen-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 2 - HT114-AC-3 GitHub treo không trả lời: 502 «het-gio» trong 15 giây, không gọi lại

    __EXIT=0

- eval: E4
  run_id: minted-bao-may-thu-chet-dung-hen-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    api-surface mutation: ĐẠT
    __EXIT=0

- eval: E5
  run_id: minted-bao-may-thu-chet-dung-hen-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 5 - HT114-AC-5 mẫu thật chỉ có giờ và chữ trong danh sách đóng

    __EXIT=0

- eval: E6
  run_id: minted-bao-may-thu-chet-dung-hen-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 10 - HT114-AC-6 đọc danh sách lượt chạy lỗi hay sai khuôn: thoát 1, một dòng lý do, ba cảnh báo cũ vẫn xét đủ

    __EXIT=0

- eval: E7
  run_id: minted-bao-may-thu-chet-dung-hen-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ℹ duration_ms 5926.852041

    __EXIT=0

- eval: E8
  run_id: minted-bao-may-thu-chet-dung-hen-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh
  verified_at: 2026-12-29T15:15:47.476Z
  output: |
    ok 8 - HT114-AC-8 gh lỗi, trả lời sai khuôn, khoảng ngày không có lượt nào, thiếu tham số: thoát 2 kèm lý do, không in bảng

    __EXIT=0

- eval: E9
  judged_by: judge-subagent panel (fresh context)
  verdict: PASS
  verified_at: 2026-12-29T15:15:47.476Z
  rationale: Đề xuất của hội đồng ba góc nhìn, cả ba cùng một hướng; rationale từng người ở mục "Hội đồng chấm E9". Với T3 đây chỉ là đề xuất, người phải tự quyết.
  human_override: Mạnh 2026-12-30 — Đạt

### Hội đồng chấm E9

- domain-correctness: PASS — ap.md cùng mục dead-man của runtime-map có đủ các ý được hỏi: hai khoá (tên, nơi tạo, quyền, nơi đặt), câu agent không tạo và không giữ khoá, thứ tự áp, ba mốc số, hạn và ngày nhắc 30/11/2027, cách lùi không deploy, xử lý khoá hết hạn, và câu điện thoại chưa rung. Không lệnh nào in khoá ra màn hay để khoá trong lịch sử gõ (openssl nối thẳng vào pbcopy, rồi xoá bộ nhớ tạm), và không thấy câu nào mâu thuẫn giữa hai tài liệu.
- operational-feasibility: PASS — Hồ sơ áp, cùng mục dead-man của sổ tay, có đủ mọi ý câu hỏi nêu: hai khoá, việc agent không tạo hay giữ khoá, thứ tự bốn bước, số phải thấy ở ba mốc, hạn và ngày nhắc 30/11/2027, cách lùi không deploy, cách xử khi khoá hết hạn, và câu điện thoại chưa rung. Lệnh sinh `CRON_SECRET` đưa thẳng vào bộ nhớ tạm, không in ra màn và không để khoá trong lịch sử gõ; khoá GitHub được chép bằng nút rồi dán, và tôi không thấy chỗ nào giữa hai tài liệu mâu thuẫn nhau.
- spec-alignment: PASS — `ap.md` cùng mục dead-man của `runtime-map.md` có đủ mọi mục câu hỏi nêu (hai khoá, nơi tạo, quyền, nơi đặt, agent không giữ khoá, thứ tự, các số phải thấy, hạn và ngày nhắc 30/11/2027, cách lùi không deploy, khoá hết hạn, điện thoại chưa rung), và hai tệp khớp nhau. Không lệnh nào in khoá ra màn hay ghi khoá vào lịch sử gõ: `openssl` đẩy thẳng vào `pbcopy` rồi xoá bộ nhớ tạm, token GitHub chép bằng nút, các lệnh `gh` không chứa khoá.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bao-may-thu-chet-dung-hen-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-29T15:15:47.476Z

## Known limits

## Ngoài hợp đồng

Năm mục chờ người quyết ở Gate 2, chi tiết và đề xuất ở review-findings.md.

## Analyst

none — không eval nào được ghi nhận là xanh trên cả nhánh lẫn baseline. Lưu ý: baseline của cả E1–E8 đều không đo được (n-a), nên vòng này chưa chứng minh bằng A/B rằng eval nào phân biệt được code cũ với code mới.

Baseline khong do:

- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh goi: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh chan: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh hong: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh so && node scripts/check-api-surface.mjs static && node scripts/check-api-surface.mjs mutation: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh hen: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh canh: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh cu && node --test scripts/dead-man.test.mjs scripts/dead-man-workflow.test.mjs: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh do: bo qua baseline: tep _acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh co o cay dang kiem nhung chua co o merge-base d03bbb440105e1c19a0c0eb97b160ceda7e01f5a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn (mỗi eval máy chạy một lần).

## Iterations

Round 1: không eval máy nào trượt; E9 (judgment, T3) chờ người quyết. Giờ chấm từng lệnh không ghi được nên verified_at chỉ ghi ngày.
