---
schema_version: 2
feature_slug: bai-anh-thanh-tin-s03
verdict: REJECT
failed_evals: ["E8"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 00e64ba14af3024f7013b07165a8e3c12a77e366
human_signoff:
---

# Evidence Report: bai-anh-thanh-tin-s03

Vòng 4. Verdict REJECT vì E8 hỏng. Lệnh hỏng không gắn eval nào khác: `bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-8` chỉ thuộc E8.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | judgment | PASS (hội đồng đề xuất, chờ người chốt) |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bai-anh-thanh-tin-s03-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-1 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E2
  run_id: minted-bai-anh-thanh-tin-s03-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-2 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E3
  run_id: minted-bai-anh-thanh-tin-s03-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-3 — 26 ca đạt, 0 ca hỏng (pipeline/lib/bai-anh-thanh-tin.test.mjs + pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E4
  run_id: minted-bai-anh-thanh-tin-s03-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-4 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E5
  run_id: minted-bai-anh-thanh-tin-s03-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-5 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E6
  run_id: minted-bai-anh-thanh-tin-s03-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-6 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E7
  run_id: minted-bai-anh-thanh-tin-s03-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    db.sh: XANH GT9-AC-7 — 5 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E8
  run_id: minted-bai-anh-thanh-tin-s03-E8-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    Ca "GT9-AC-8 sync-cloud: câu đọc thật, bộ lọc do locTinAnh dò view" đỏ (146375 ms).
    Lỗi: GT9: có sổ s03_image_post_reads mà thiếu view s03_image_offer_ids — dừng đồng bộ, không đẩy tin đọc từ ảnh lên cloud
    tại locTinAnh (pipeline/sync-cloud.mjs:312), gọi từ pipeline/tests/bai-anh-thanh-tin.itest.mjs:586.
    Ca "GT9-AC-8 đột biến bộ lọc trên bản sao sync-cloud" đạt (93609 ms).
    Tổng: 2 ca, 1 đạt, 1 hỏng.

- eval: E9
  judged_by: judge panel (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS
  rationale: Cả ba thấu kính đề xuất PASS. AGENTS.md, ADR-0018 và ROADMAP (§1 mục 2, §3 mục 57) đều mở đúng một ngoại lệ cho nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định, kèm lời Mạnh «Tự vào kho» và trần Wilson 95% không quá 10% trên mẫu 100 tin; mọi đường khác của luật 7 giữ nguyên. Điểm yếu nhỏ chỉ ở chênh lệch cách nêu mức sai khoảng 4% giữa các tệp.
  votes:
    - domain-correctness: PASS
    - operational-feasibility: PASS
    - spec-alignment: PASS
  human_override:  # chi nguoi ghi

- eval: E10
  run_id: r4-l9-1-20261201135744
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh
  verified_at: 2026-12-01T13:57:44Z
  output: |
    do-may-thu: XANH

- eval: E11
  run_id: minted-bai-anh-thanh-tin-s03-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs
  verified_at: 2026-12-01T13:57:44Z
  output: |
    do-dung: XANH

- eval: E12
  run_id: minted-bai-anh-thanh-tin-s03-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs
  verified_at: 2026-12-01T13:57:44Z
  output: |
    XANH luật 7: câu gốc trên origin/main còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018

- eval: E13
  run_id: r4-l12-1-20261201135744
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T13:57:44Z
  output: |
    suite pipeline_that xanh, duration_ms 4234683

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-01T13:57:44Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được trên baseline (E13) đều đỏ trên code cũ (có phân biệt).

Baseline không đo
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-1: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-2: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-3: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-4: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-5: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-6: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-7: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-8: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định).

## Iterations

Round 4: E8 hỏng — locTinAnh báo có sổ s03_image_post_reads mà thiếu view s03_image_offer_ids nên ca sync-cloud đọc thật dừng. Trả về phần cài đặt. Lịch sử round 1-3 không có trong dữ liệu vòng này.
