---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: PASS
failed_evals: []
reason: "PASS theo lời Mạnh 19/12 («Cho đổi sang PASS»): kit ra BLOCKED chỉ vì suite pipeline_that bị cắt ở trần 30 phút; suite pipeline_that thay bằng chạy tay ở cùng mã (run_id tay-khoa-gom-hai-tang-pipeline_that-r8, exit 0, 37/37), nhật ký ~/.local/share/onehub/cham/gt5-suite-tay-v8-20261219T142231Z/ trên M5, quyết định của GS 19/12. 14/14 eval đạt, 0 lỗi trong hợp đồng."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: db4fb00ec9c9cca1561fba3611858896fbd7dfe6
human_signoff: Mạnh 2026-12-19
---

# Evidence Report: khoa-gom-hai-tang

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 7) |
| E2 | AC-2 | test | PASS (mang từ vòng 7) |
| E3 | AC-3 | test | PASS (mang từ vòng 7) |
| E4 | AC-4 | test | PASS (mang từ vòng 7) |
| E5 | AC-5 | script | PASS (mang từ vòng 7) |
| E6 | AC-6 | test | PASS (mang từ vòng 7) |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS (mang từ vòng 7) |
| E9 | AC-9 | script | PASS (mang từ vòng 7) |
| E10 | AC-10 | script | PASS |
| E11a | AC-10 | test | PASS (mang từ vòng 7) |
| E11b | AC-10 | test | PASS (mang từ vòng 7) |
| E11c | AC-10 | test | PASS (mang từ vòng 7) |
| E11d | AC-10 | test | PASS (mang từ vòng 7) |

## Evidence

- eval: E7
  run_id: r8-l1-1-20261219130357
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-19T13:03:57Z
  output: |
    XANH: duong-noi

- eval: E10
  run_id: minted-khoa-gom-hai-tang-E10-r8
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-19T13:03:57Z
  output: |
    XANH: chay-thu

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-khoa-gom-hai-tang-E5-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/dang-bai.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-khoa-gom-hai-tang-E9-r7
  exit_code: 0
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r7
  exit_code: 0
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r7
  exit_code: 0
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r7
  exit_code: 0
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r7
  exit_code: 0
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-19T00:46:19Z
  carried_from_round: 7
  # carry-forward tu round 7 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_a-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_b-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: tay-khoa-gom-hai-tang-pipeline_that-r8
  exit_code: 0
  verified_at: 2026-12-19T15:26:19Z
  # lượt kit (run_id minted-khoa-gom-hai-tang-SUITE-test_that-r8, 13:03:57Z) không có kết quả: verifier tự dừng cây tiến trình sau hơn 30 phút
  # suite pipeline_that thay bằng chạy tay, nhật ký ~/.local/share/onehub/cham/gt5-suite-tay-v8-20261219T142231Z/ trên M5, quyết định của GS 19/12: exit 0, tests 37 · pass 37 · fail 0, xem mục Iterations

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r8
  exit_code: 0
  verified_at: 2026-12-19T13:03:57Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều phân biệt được hoặc không đo được baseline (xem dưới).

Baseline không đo:
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 6e0bf0a348d14d14e6063abb7a11c4896cdc29ff — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh co o cay dang kiem nhung chua co o merge-base 6e0bf0a348d14d14e6063abb7a11c4896cdc29ff — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt chạy đều đồng nhất

## Iterations

Round 8: E7, E10 chạy lại và xanh; các eval còn lại mang từ round 7 (delta không chạm paths của chúng). Verdict BLOCKED vì suite pipeline_that quá 30 phút chưa có tổng kết, verifier tự dừng; cần chạy lại khi máy rảnh hoặc khai trần long_running.
- Suite pipeline_that chạy tay riêng ở cùng mã (giám sát phán 19/12, trần 90 phút, tách phiên, DB lượt riêng `oneinvest_suite_gt5tay`): lệnh `cd pipeline && npm run test:that`, 14:22:32Z–15:26:19Z ngày 19/12, exit 0, tests 37 · pass 37 · fail 0 · skipped 0, duration_ms 3805741. Cây chạy ở 138a08e6dffdb82eb66dfe29344f618663f109de, chỉ khác mã đã chấm ở `_acceptance/`. Tải lúc mở 3,25 / 3,24 / 3,58, lúc xong 2,96 / 3,48 / 3,27. DB thử của lượt tự xoá khi lệnh dừng. Frontmatter giữ verdict BLOCKED như kit ghi; đổi verdict là việc của giám sát.
- Verdict đổi sang PASS theo lời Mạnh 19/12 («Cho đổi sang PASS»), ghi theo khuôn vòng 2: BLOCKED của kit chỉ do suite pipeline_that bị cắt ở trần 30 phút; suite pipeline_that thay bằng chạy tay, nhật ký ~/.local/share/onehub/cham/gt5-suite-tay-v8-20261219T142231Z/ trên M5, quyết định của GS 19/12. Không sửa phép đo, không sửa mã. 14/14 eval đạt, 0 lỗi trong hợp đồng; 6 lỗi mới và 4 lỗi mang sang ngoài hợp đồng chờ Mạnh quyết ở Cổng Bằng chứng.

### Re-pin lần 1 — 2026-12-19, do hoá cũ do lấy main 89f032924 (NG3 chạm app/src/**, paths của E11a–c); GS phán 19/12; lượt hai, trần 265′ sau lượt 165′ vượt trần
run_id: repin-20261219T183055Z-70963
sha: ecd12e8d7f9c4236a97dfbd22773134bcb2fe01e · suites: 9 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-24, do lấy main 1f4b312d6 đã có GT17; thước GT5 đã sửa ở HT89; chạy trên M5
run_id: repin-20261224T153055Z-86481
sha: db4fb00ec9c9cca1561fba3611858896fbd7dfe6 · suites: 9 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E11a (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E11b (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E11c (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh), E11d (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh)
