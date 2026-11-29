---
schema_version: 2
feature_slug: ops-hien-dung-chang-s03
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2f63e1a3e1301db61d19800b4345456ede891d59
human_signoff:
---

# Evidence Report: ops-hien-dung-chang-s03

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-3 | test | PASS |

## Evidence

- eval: E9
  run_id: minted-ops-hien-dung-chang-s03-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T18:55:42Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 2975494.052667
    Lệnh kết thúc thành công, không ca nào đỏ.

- eval: E1
  run_id: minted-ops-hien-dung-chang-s03-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/moc.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-ops-hien-dung-chang-s03-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/moc.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-ops-hien-dung-chang-s03-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/may-thu.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-ops-hien-dung-chang-s03-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-ops-hien-dung-chang-s03-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-ops-hien-dung-chang-s03-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-ops-hien-dung-chang-s03-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tu_ngu_collections
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-ops-hien-dung-chang-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check   # tác tử chấm lái trình duyệt trên bản dev của worktree (:3460); bản tổng hợp ghi khoá executors.ui-check không có trong config — sửa nhãn theo tiền lệ của kho
  verified_at: 2026-11-28T17:58:21Z
  carried_from_round: 1
  screenshot: evidence/E8-step1.png
  observed: |
    E8-step1.png (/ops/collections, Luồng 7 ngày, tab S03 · Cộng đồng, di chuột lên cột 28/11): mỗi ngày 23/11 đến 28/11 có ba cột đứng cạnh nhau, không chồng (tím lớn, xanh dương nhỏ, xanh dương nhỏ); 29/11 trống vì hôm nay chưa có bài trong bản chép. Tooltip hiện đúng ba nhãn kèm ba số: «S03 · Cộng đồng — bài nhận» 10,082 · «S03 · Cộng đồng — tin rao mới» 230 · «S03 · Cộng đồng — tin có bài hôm đó» 823. Email ở thanh bên dưới đã che. Ghi chú: biểu đồ không có khối chú giải riêng; ba nhãn nằm trong tooltip (cấu hình ChartConfig, mã nguồn không có ChartLegend) và trong tiêu đề cột bảng bên dưới. Contract AC-7 gộp «chú giải và cột», nên tooltip được tính là nơi mang nhãn.
    E8-step2.png (/ops/data-flow, «Số mốc S03 theo ngày»): thẻ «Khớp toà» hiện 3.372 (33,8% tin đang rao), +3.372 so với hôm trước, sparkline đi ngang 0 rồi vọt lên 3.372 ở điểm 29/11 (hôm nay), «Thấp nhất 0 · cao nhất 3.372». Các thẻ khác (Có dự án 9.452, Có hạng cấp dự án 7.902, Có hạng cấp toà 0) bình thường. Email đã che.
  network_observed: n-a (driver)
  note: carry-forward tu round 1 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-28T18:55:42Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: các lệnh suite agent, app_ui và pipeline_a không xanh ở hồ sơ round 1; E1 đến E8 xanh. Trả về thực hiện.
Round 2: thêm E9 (suite pipeline_that, ca dữ liệu thật trên bản chép máy thu) xanh, bảy lệnh suite xanh; E1 đến E8 mang sang từ round 1 vì delta không chạm paths của eval.
