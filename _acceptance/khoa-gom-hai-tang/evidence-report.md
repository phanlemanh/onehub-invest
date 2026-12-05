---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: REJECT
failed_evals: ["E5"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b51f6ebb308c2c95f4fddab89977e340f584fe90
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: cong-tac

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: ham-gom

- eval: E5
  run_id: minted-khoa-gom-hai-tang-E5-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    DB thử oneinvest_gt5_pk dựng từ oneinvest_may_thu
    phân khu: 124 tin đóng băng (tên 21, viết tắt 103) · tách đúng 78 · đỏ 0 · bài không còn trong tin sống 804 (không tính vào số tin) · không chấm được vì bài mất từ trước lượt nạp 46
    bộ đọc trả rỗng: nhóm tên 0 bài · nhóm viết tắt 0 bài (danh bạ chưa có bí danh: không)
    ĐỎ: tin không chấm được 46/124 vượt trần 20%
    đạt: chiều đỏ ghim <offer_id đã ghim>
    đạt: chiều đỏ 2 ghim <offer_id đã ghim>
    ĐỎ: phan-khu

  Nguyên nhân E5: không có tin nào tách sai (đỏ 0, tách đúng 78), nhưng 46 trên 124 tin đóng băng không chấm được vì bài gốc mất từ trước lượt nạp, vượt trần 20% của lệnh. Hợp đồng khai 172 tin đóng băng (12 theo tên, 160 theo viết tắt); lệnh chạy ra 124 tin (21 theo tên, 103 theo viết tắt), lệch số so với hợp đồng.

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: ham-gom

- eval: E7
  run_id: minted-khoa-gom-hai-tang-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    XANH: ham-gom

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-04T22:28:12Z
  output: |
    bộ test giao diện app xanh; duration_ms 539346

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-04T22:28:12Z
  output: |
    bộ pipeline nửa a xanh; duration_ms 261684

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-04T22:28:12Z
  output: |
    bộ pipeline nửa b xanh; duration_ms 123023

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-04T22:28:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-04T22:28:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-04T22:28:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-04T22:28:12Z

Lệnh fail không gắn eval: không có. Lệnh fail duy nhất là lệnh của E5 ở trên, đã gắn eval.

Judge panels: không có panel nào được đề xuất ở round này, không có mục judgment chờ người.

## Bàn đo trên M5

- Chấm trên M5 ở mã b51f6ebb308c2c95f4fddab89977e340f584fe90, lượt kit `wf_bc8d25d7-f62` (vòng 2), mở 22:28Z ngày 04/12 theo giờ đề, tải lúc mở 7,7 / 9,2 / 9,2, không có tiến trình `--test-concurrency=8` nào khác.
- E5 đỏ vì trần «không chấm được» 20% (46/124, bài mất trước lượt nạp), tách sai 0; hai chiều đỏ đạt. Giám sát (GS) phán 05/12: ghi REJECT đúng như kit ra, trần 20% là tiêu chí đã duyệt, đổi nó là việc của Mạnh; phát hiện AC-9 trong hợp đồng tự nó đủ trả.
- E9, E10 không nằm trong lượt này: U1 chạy trên Mac mini (lời GS).
- Suite pipeline_that không nằm trong lượt kit, chạy tay riêng ở cùng mã (trần 150 phút, mở khi tải 1 phút dưới 9): lệnh `cd pipeline && npm run test:that`, 02:58:03Z–03:44:36Z ngày 05/12, exit 0, tests 37 · pass 37 · fail 0 · skipped 0, duration_ms 2784428. Tải lúc mở 6,85 / 7,17 / 8,42, lúc xong 7,81 / 11,21 / 10,75. DB thử của lượt tự xoá khi lệnh dừng.

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này (evals.yaml không đổi từ lần đo baseline cuối). Field baseline của từng eval ghi n-a.

Eval không-phân-biệt: không có. Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

## Variance

none — mọi eval chạy một lần, xác định, không eval nào có runs lớn hơn 1.

## Iterations

Round 1: lịch sử round 1 nằm ở hồ sơ round trước, không có trong dữ liệu của round này.
Round 2: E5 failed — 46 trên 124 tin đóng băng không chấm được vì bài gốc mất từ trước lượt nạp, vượt trần 20%; số tin đóng băng (124) lệch so với hợp đồng (172). Returned to implementation.
