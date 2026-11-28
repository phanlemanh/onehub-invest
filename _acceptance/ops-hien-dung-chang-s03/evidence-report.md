---
schema_version: 2
feature_slug: ops-hien-dung-chang-s03
verdict: BLOCKED
failed_evals: []
reason: Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` đã chạy quá 30 phút (ngưỡng long_running mặc định, không đọc được evals.yaml để khai số phút riêng) mà chưa có dòng kết thúc. Tác vụ nền bfsn1j487 (đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/91690639-e385-4255-a5b5-22419acb1dbe/tasks/bfsn1j487.output) vẫn đang chạy; không có công cụ TaskStop để dừng nó. Không chạy bản thứ hai. Kết quả xanh hay đỏ chưa xác định. Khai long_running cho eval pipeline_that trong evals.yaml nếu cần suite này.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bceef44efb5c7ff0b10a388fdfde79c50e2d514f
human_signoff:
---

# Evidence Report: ops-hien-dung-chang-s03

Round 1. Cả tám eval của hợp đồng đều xanh trên máy; verdict BLOCKED vì lệnh suite `pipeline_that` không kết thúc trong ngưỡng thời gian. Ba lệnh suite khác đỏ và không gắn eval nào (xem mục Lệnh suite).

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

## Evidence

- eval: E1
  run_id: minted-ops-hien-dung-chang-s03-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/moc.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    moc.sh ON25-AC-1: đạt 4/4 ca, hỏng 0, mã lệnh 0

- eval: E2
  run_id: minted-ops-hien-dung-chang-s03-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/moc.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    moc.sh ON25-AC-2: đạt 2/2 ca, hỏng 0, mã lệnh 0

- eval: E3
  run_id: minted-ops-hien-dung-chang-s03-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/may-thu.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    2026-11-29 · tin rao mới 0 · tin có bài hôm đó 0

- eval: E4
  run_id: minted-ops-hien-dung-chang-s03-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    luong7.sh ON25-AC-4: đạt 4/4 ca, hỏng 0, mã lệnh 0

- eval: E5
  run_id: minted-ops-hien-dung-chang-s03-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    luong7.sh ON25-AC-5: đạt 2/2 ca, hỏng 0, mã lệnh 0

- eval: E6
  run_id: minted-ops-hien-dung-chang-s03-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh
  verified_at: 2026-11-28T17:58:21Z
  output: |
    luong7.sh ON25-AC-6: đạt 2/2 ca, hỏng 0, mã lệnh 0

- eval: E7
  run_id: minted-ops-hien-dung-chang-s03-E7-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.tu_ngu_collections
  verified_at: 2026-11-28T17:58:21Z
  output: |
    cd app && node --import tsx --test tests/tu-ngu-collections.test.tsx
    ℹ duration_ms 1251.111

- eval: E8
  run_id: minted-ops-hien-dung-chang-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-11-28T17:58:21Z
  screenshot: evidence/E8-step1.png
  observed: |
    E8-step1.png (/ops/collections, Luồng 7 ngày, tab S03 · Cộng đồng, di chuột lên cột 28/11): mỗi ngày 23/11 đến 28/11 có ba cột đứng cạnh nhau, không chồng (tím lớn, xanh dương nhỏ, xanh dương nhỏ); 29/11 trống vì hôm nay chưa có bài trong bản chép. Tooltip hiện đúng ba nhãn kèm ba số: «S03 · Cộng đồng — bài nhận» 10,082 · «S03 · Cộng đồng — tin rao mới» 230 · «S03 · Cộng đồng — tin có bài hôm đó» 823. Email ở thanh bên dưới đã che. Ghi chú: biểu đồ không có khối chú giải riêng; ba nhãn nằm trong tooltip (cấu hình ChartConfig, mã nguồn không có ChartLegend) và trong tiêu đề cột bảng bên dưới. Contract AC-7 gộp «chú giải và cột», nên tooltip được tính là nơi mang nhãn.
    E8-step2.png (/ops/data-flow, «Số mốc S03 theo ngày»): thẻ «Khớp toà» hiện 3.372 (33,8% tin đang rao), +3.372 so với hôm trước, sparkline đi ngang 0 rồi vọt lên 3.372 ở điểm 29/11 (hôm nay), «Thấp nhất 0 · cao nhất 3.372». Các thẻ khác (Có dự án 9.452, Có hạng cấp dự án 7.902, Có hạng cấp toà 0) bình thường. Email đã che.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

Ba lệnh dưới đây ĐỎ và không gắn eval nào của hợp đồng; một lệnh chưa kết thúc.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-11-28T17:58:21Z
  ghi chú: mười tệp test (judge-pair, judge-run-dong-bang, judge-run, luat-trich-so-phong, model-agent, nhan-bac-s03, parsers, s03-len-cong, vlm-anh-s03, vocab-enrich) đỏ ngay ở dòng đầu tệp, chưa đo nguyên nhân.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-28T17:58:21Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-11-28T17:58:21Z
  ghi chú: ca CG9-AC-7 (hang-gia-doc.test.tsx) báo thiếu gói `pg` khi nạp data-api/src/db/client.ts trong worktree ops-chang-s03; lỗi môi trường nạp module, không phải đường mã của feature này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-11-28T17:58:21Z
  ghi chú: ca GTA-AC-8 trong goi-thang-anthropic.test.mjs đỏ (số lời gọi Anthropic đo 0, mong đợi 1); tệp này nằm ngoài vùng sửa của feature.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-28T17:58:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bfsn1j487
  exit_code: NONE (chưa kết thúc, quá 30 phút; xem reason ở frontmatter)
  verified_at: 2026-11-28T17:58:21Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-28T17:58:21Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ops-hien-dung-chang-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-28T17:58:21Z
  output: |
    portal-compliance: ĐẠT

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: chỉ E7 đo được baseline red; E1 đến E6 không đo baseline (xem dưới) và E8 là ui-check không có baseline.

Baseline khong do:
- bash _acceptance/ops-hien-dung-chang-s03/probes/moc.sh ON25-AC-1: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-hien-dung-chang-s03/probes/moc.sh ON25-AC-2: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-hien-dung-chang-s03/probes/may-thu.sh: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh ON25-AC-4: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh ON25-AC-5: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh ON25-AC-6: bo qua baseline: tep _acceptance/ops-hien-dung-chang-s03/probes/luong7.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: tám eval xanh; verdict BLOCKED vì suite pipeline_that chưa kết thúc sau 30 phút (cần khai long_running hoặc chạy lại với thời hạn dài hơn); ba suite agent, app_ui, pipeline_a đỏ ngoài eval, cần người xem có phải lỗi môi trường hay hồi quy.
