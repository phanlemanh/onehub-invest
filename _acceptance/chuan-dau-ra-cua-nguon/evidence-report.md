---
schema_version: 2
feature_slug: chuan-dau-ra-cua-nguon
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e9aa6bf60f314ca0d10eff758a9a814208d2086b
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: chuan-dau-ra-cua-nguon

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-chuan-dau-ra-cua-nguon-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 2/2 ca «BT21-AC-1» chạy và đạt, mã 0

- eval: E2
  run_id: minted-chuan-dau-ra-cua-nguon-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 3/3 ca «BT21-AC-2» chạy và đạt, mã 0

- eval: E3
  run_id: minted-chuan-dau-ra-cua-nguon-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 2/2 ca «BT21-AC-3» chạy và đạt, mã 0

- eval: E4
  run_id: minted-chuan-dau-ra-cua-nguon-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 4/4 ca «BT21-AC-4» chạy và đạt, mã 0

- eval: E5
  run_id: minted-chuan-dau-ra-cua-nguon-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 3/3 ca «BT21-AC-5» chạy và đạt, mã 0

- eval: E6
  run_id: minted-chuan-dau-ra-cua-nguon-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 1/1 ca «BT21-AC-6» chạy và đạt, mã 0

- eval: E7
  run_id: minted-chuan-dau-ra-cua-nguon-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 1/1 ca «BT21-AC-7» chạy và đạt, mã 0

- eval: E8
  run_id: minted-chuan-dau-ra-cua-nguon-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 2/2 ca «BT21-AC-8» chạy và đạt, mã 0

- eval: E9
  run_id: minted-chuan-dau-ra-cua-nguon-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: 3/3 ca «BT21-AC-9» chạy và đạt, mã 0

- eval: E10
  run_id: minted-chuan-dau-ra-cua-nguon-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh
  verified_at: 2026-12-24T13:55:19Z
  output: |
    ĐẠT: mọi mục

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chuan-dau-ra-cua-nguon-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-24T13:55:19Z

## Known limits

- Giờ `verified_at` ở mọi khối là giờ của commit được chấm (mốc sớm nhất phép đo có thể chạy), vì kết quả máy không mang giờ chạy của từng lệnh.
- Đuôi đầu ra của các lệnh suite chỉ có dòng xuất xứ máy phụ, nên báo cáo này không nói được từng suite đã chạy test hay được `suite-neu-doi` bỏ qua.
- Đuôi đầu ra của E10 chỉ có dòng tổng «ĐẠT: mọi mục»; bảng bốn ô và số đo của từng nguồn không nằm trong bằng chứng chép ở đây.
- Giới hạn của chính ô «đúng khuôn» và ô «đủ» đã ghi ở mục Notes của contract.md.
- Phiên ghi thêm sau khi đọc nhật ký từng tác tử (không phải lời của tác tử tổng hợp): `agent`, `app`, `app_ui`, `pipeline_a`, `pipeline_b`, `pipeline_that`, `dc1` chạy thật trên M5-4; `ui_lint_rules` và `portal_static` được `suite-neu-doi` bỏ qua vì vòng không đổi tệp nào trong vùng của hai bộ ấy, nên mã 0 của chúng không chứng điều gì.

## Ngoài hợp đồng

Hai mục, chi tiết và đề xuất ở review-findings.md (vòng 3): nhãn trạng thái nguồn lệch từ vựng của CONTEXT.md; ca canh ghi chú số trang S01 không bắt được mọi kiểu đổi khuôn của bộ thu.

## Analyst

Không eval nào đo được là xanh cả hai phía. Baseline không chạy cho E1–E10 (eval mới), nên vòng này cũng không có số A/B cho thấy các eval đỏ trên code cũ.

Baseline khong do:

- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E1: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E2: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E3: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E4: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E5: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E6: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E7: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E8: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E9: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh E10: bo qua baseline: tep _acceptance/chuan-dau-ra-cua-nguon/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 344ef227713813fc8f8a1a50efad0ac9c5de91f5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: dừng giữa chừng, không có phán quyết. E1–E10 đã đạt ở commit 54189202; phiên dừng tay để sửa các lỗi bên soát nêu (lượt thu hỏng trọn vẫn ra đạt, và các chỗ hở của phép đo); suite chưa chạy trọn.

Round 2: dừng giữa chừng, không có phán quyết. E1–E10 đã đạt ở commit 31d669d0; phiên dừng tay để sửa các lỗi bên soát nêu (lượt hỏng của một thành phố bị che, và các chỗ hở của phép đo); suite chưa chạy trọn.

Round 3: E1–E10 và các lệnh suite đều đạt ở commit 2ff50a40.

### Re-pin lần 1 — 2026-12-25, do lấy main 13042250b sau chữ ký; trọn làn trên Mac mini vì E10 buộc máy thu
run_id: repin-20261225T164029Z-15512
sha: dd60f2f16a819734d812da132ff5d92c35d9076b · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (vùng bị chạm: collector/contract/hop-dong.mjs), E2 (vùng bị chạm: collector/contract/hop-dong.mjs), E3 (vùng bị chạm: collector/contract/hop-dong.mjs), E4 (vùng bị chạm: collector/contract/hop-dong.mjs), E5 (vùng bị chạm: collector/contract/hop-dong.mjs), E6 (vùng bị chạm: collector/contract/hop-dong.mjs), E7 (vùng bị chạm: collector/contract/hop-dong.mjs), E8 (vùng bị chạm: collector/contract/hop-dong.mjs), E9 (vùng bị chạm: collector/contract/hop-dong.mjs), E10 (vùng bị chạm: collector/contract/hop-dong.mjs)

### Re-pin lần 2 — 2026-12-28, do lấy main có bản sửa CG19-AC-2, sau lượt đỏ repin-20261227T151026Z-71565; trọn làn trên Mac mini vì E10 của BT21 buộc máy thu
run_id: repin-20261228T155523Z-80460
sha: e9aa6bf60f314ca0d10eff758a9a814208d2086b · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (vùng bị chạm: collector/contract/hop-dong.mjs), E2 (vùng bị chạm: collector/contract/hop-dong.mjs), E3 (vùng bị chạm: collector/contract/hop-dong.mjs), E4 (vùng bị chạm: collector/contract/hop-dong.mjs), E5 (vùng bị chạm: collector/contract/hop-dong.mjs), E6 (vùng bị chạm: collector/contract/hop-dong.mjs), E7 (vùng bị chạm: collector/contract/hop-dong.mjs), E8 (vùng bị chạm: collector/contract/hop-dong.mjs), E9 (vùng bị chạm: collector/contract/hop-dong.mjs), E10 (vùng bị chạm: collector/contract/hop-dong.mjs)
