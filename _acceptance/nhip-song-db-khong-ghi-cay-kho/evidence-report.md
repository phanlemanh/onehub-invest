---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 44f27b29d70dbcddb8249a9dc2ba8d123ff8a817
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

Kết luận REJECT do hai lệnh suite hồi quy không gắn eval nào thoát khác 0 (pipeline_a và pipeline_that, xem mục Lệnh suite). Cả năm eval của hợp đồng (E1 đến E5) đều đạt; không eval nào nằm trong failed_evals.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 2) |
| E2 | AC-2 | script | PASS (mang từ vòng 3) |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E1-r2
  exit_code: 0
  carried_from_round: 2
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: r3-l1-1-20261220214521
  exit_code: 0
  carried_from_round: 3
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T21:45:21Z
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T02:51:46Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    10 lượt chạy chồng liền, ca đo AC-3 thoát bình thường

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r4
  exit_code: 0
  baseline: green
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-21T02:51:46Z
  output: |
    node --test pipeline/lib/ai-calls.test.mjs
    duration_ms 51.436875

- eval: E5
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T02:51:46Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    pipeline/lib/ops-facts-moc.test.mjs xanh trên DB lượt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r4
  exit_code: 1
  verified_at: 2026-12-21T02:51:46Z
  output: |
    Hai ca của scripts/gia-tot-toa.test.mjs (CG11-AC-2 dòng 129, CG11-AC-4 dòng 189) đỏ.
    Nguyên nhân gần nhất: scripts/ci-db-init.mjs dựng DB lượt thất bại, báo lỗi ở 139_sync_swap_role.sql
    (tuple concurrently updated) và 031_property_master.sql còn lỗi đã khai.
    Lệnh không gắn eval nào của hợp đồng.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r4-l9-1-20261221025146
  exit_code: 1
  verified_at: 2026-12-21T02:51:46Z
  output: |
    37 ca, 36 đạt, 1 bị huỷ. Ca SLT-DC-10 lát s03-loai-tin của
    scripts/transform-zalo-loai-tin-doi-chieu.test.mjs hết hạn 120000 ms rồi kéo cả khối
    «SLT-DC đối chiếu trên DB máy thu» đỏ. Lệnh không gắn eval nào của hợp đồng.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-21T02:51:46Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline): E4 (node --test pipeline/lib/ai-calls.test.mjs) — cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay node --test pipeline/lib/ops-facts-moc.test.mjs: bo qua baseline: tep pipeline/lib/ops-facts-moc.test.mjs co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lượt đầu, E1 và E2 dựng bộ dò; chi tiết xem run-log.jsonl.
Round 2: E1 đạt (2026-12-20T16:41:58Z), sau đó được mang sang các vòng sau.
Round 3: E2 đạt (2026-12-20T21:45:21Z); E3 đỏ 9/10 vì readRecords24h đếm theo now() của DB, dẫn tới sửa bằng mốc cố định.
Round 4: năm eval hợp đồng đạt (E1, E2 mang sang; E3, E4, E5 chạy mới). Hai lệnh suite không gắn eval là pipeline_a (dựng DB lượt lỗi ở bước migration) và pipeline_that (ca SLT-DC-10 hết hạn 120 giây) thoát khác 0, nên verdict là REJECT; cần xác định hai lỗi này là hạ tầng hay do nhánh rồi chạy lại.
