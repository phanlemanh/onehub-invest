---
schema_version: 2
feature_slug: chi-so-muc-gan
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dc83ba6f0d0856674d74a6c1500fd631df730a49
human_signoff:
---

# Evidence Report: chi-so-muc-gan

Round 2. REJECT vì bốn finding trong hợp đồng (AC-1, AC-2, AC-5, AC-6) chỉ ra phép kiểm chưa chứng được điều hợp đồng hứa; mọi eval máy đều xanh. Chi tiết ở review-findings.md.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | ui-check | PASS |
| E12 | AC-6 | script | PASS |
| E13 | AC-2 | script | PASS |
| E14 | AC-5 | script | PASS |
| E15 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-chi-so-muc-gan-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-1
    runs: 1, passes: 1
    duration_ms 393.239042

- eval: E2
  run_id: minted-chi-so-muc-gan-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-2
    runs: 1, passes: 1
    duration_ms 53.041375

- eval: E3
  run_id: minted-chi-so-muc-gan-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-3
    runs: 1, passes: 1
    duration_ms 53.10025

- eval: E4
  run_id: minted-chi-so-muc-gan-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-4
    runs: 1, passes: 1
    duration_ms 50.255375

- eval: E5
  run_id: minted-chi-so-muc-gan-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5
    runs: 1, passes: 1
    duration_ms 683.413958

- eval: E6
  run_id: minted-chi-so-muc-gan-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/pham-vi.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    pham-vi: sạch — 51 tệp đổi từ fb0f05c73, không tệp nào thuộc đường cloud hay migration

- eval: E7
  run_id: minted-chi-so-muc-gan-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-6
    runs: 1, passes: 1
    duration_ms 2504.42275

- eval: E8
  run_id: minted-chi-so-muc-gan-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-7
    runs: 1, passes: 1
    duration_ms 452.842667

- eval: E9
  run_id: minted-chi-so-muc-gan-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-7
    runs: 1, passes: 1
    duration_ms 711.437666

- eval: E10
  run_id: minted-chi-so-muc-gan-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/may-thu.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    KẾT: KHỚP

- eval: E11
  run_id: E11-chi-so-muc-gan-dc83ba6f0
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-03T02:05:52Z
  screenshot: evidence/E11-step1.png
  observed: |
    step1 (1440 sang, S03): khung "Muc gan", tabs S03/S05/S06 + Tat ca loai; Alert info "Canh bao bat khi co du 3 ngay so (dang co 0)"; bang 10 cot, dong "Moi vung" 10.265 | 0,6% 62 | 5,9% 604 | 29,2% 2.993 | 16,5% 1.698 | 43,0% 4.409 | 0,1% 8 | 0,9% 91 | 3,9% 400. Chu ro, doc duoc, khong cat. step2 (1440 toi): cung so, nen toi, chu sang tuong phan tot, bang va tabs doc ro. step3 (1440 toi, S06): Moi vung 162.503, Du an 9,6% 15.612, Phuong 88,6% 143.920, Chua co khu vuc 1,8% 2.971, cac o con lai "—"; dong Ho Chi Minh 130.383, Ha Noi 14.948. step4 (375 sang): khung vua man hinh, tabs va Alert gon (tieu de Alert bi cat "(dang..."), bang bi cat o cot Toa va cuon ngang ben trong khung (so do 741>309), cot Vung/Tin/Can/Truc/Toa dau doc duoc. step5 (1440 sang, S06 + Can ho): Alert vang "1 o tut so voi trung binh 7 ngay" kem dong S06 · Ho Chi Minh · Can ho — Du an tro xuong 39,5% (trung binh 7 ngay 50,0%, -10,5 diem); Badge "1 o tut" tren dong Moi vung va Ho Chi Minh; Tabs chon S06 va Can ho. Tat ca khop Expected.
  network_observed: clean

- eval: E12
  run_id: minted-chi-so-muc-gan-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/design-gate.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    design-gate run_id: design-gate-b054b1a5de, design-gate-a35d2d6e46
    runs: 1, passes: 1

- eval: E13
  run_id: minted-chi-so-muc-gan-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2
    runs: 1, passes: 1
    duration_ms 737.722333

- eval: E14
  run_id: minted-chi-so-muc-gan-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5-CLOUD
    runs: 1, passes: 1
    duration_ms 179.048583

- eval: E15
  run_id: minted-chi-so-muc-gan-E15-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-03T02:05:52Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    runs: 1, passes: 1
    duration_ms 4223367.357292

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chi-so-muc-gan-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chi-so-muc-gan-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chi-so-muc-gan-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chi-so-muc-gan-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-03T02:05:52Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: chỉ E15 đo được baseline (red). Các eval còn lại không đo được baseline vì là eval mới.

Baseline khong do:
- bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-1: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/db.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-2: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/unit.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-3: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/unit.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-4: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/unit.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/db.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/pham-vi.sh: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-6: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/app.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-7: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/db.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-7: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/app.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/may-thu.sh: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/db.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5-CLOUD: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/db.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chi-so-muc-gan/probes/design-gate.sh: bo qua baseline: tep _acceptance/chi-so-muc-gan/probes/design-gate.sh co o cay dang kiem nhung chua co o merge-base fb0f05c7357ce33f347c290356262010c5fa77b6 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 2: không eval máy nào đỏ; REJECT do bốn finding trong hợp đồng (AC-1 fixture xung đột có dạng bên ghi không sinh ra, AC-2 không ca nào kiểm status pass, AC-5 chỉ kiểm một dòng do1-* khác, AC-6 phần trăm không buộc đúng ô). Trả về bước triển khai để siết phép kiểm.
