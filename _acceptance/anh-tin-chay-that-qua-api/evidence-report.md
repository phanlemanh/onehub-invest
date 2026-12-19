---
schema_version: 2
feature_slug: anh-tin-chay-that-qua-api
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bb73561e732a45e6f401420ab2aee79dea2dcf5e
human_signoff: Mạnh 2026-12-19
---

# Evidence Report: anh-tin-chay-that-qua-api

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | script | PASS |
| E13 | AC-2 | test | PASS |
| E7 | AC-8 | script | PASS |
| E14 | AC-6 | test | PASS |
| E15 | AC-3 | test | PASS |
| E16 | AC-5 | test | PASS |
| E12 | AC-5 | judgment | PENDING-JUDGMENT |
| E8 | AC-2 | judgment | UNCERTAIN |
| E9 | AC-4 | judgment | PENDING-JUDGMENT |
| E10 | AC-7 | judgment | PENDING-JUDGMENT |

không chạy theo hồ sơ: E3, E4, E5, E6, E11

## Evidence

- eval: E7
  run_id: minted-anh-tin-chay-that-qua-api-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb40_kiem_ket_qua_api
  verified_at: 2026-12-19T05:57:53Z
  output: |
    kiem-ket-qua: ĐẠT

- eval: E14
  run_id: minted-anh-tin-chay-that-qua-api-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb40_buoc4_thuan
  verified_at: 2026-12-19T05:57:53Z
  output: |
    ℹ duration_ms 46.722083

- eval: E15
  run_id: minted-anh-tin-chay-that-qua-api-E15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb40_buoc2_thuan
  verified_at: 2026-12-19T05:57:53Z
  output: |
    ℹ duration_ms 46.563583

- eval: E16
  run_id: minted-anh-tin-chay-that-qua-api-E16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb40_buoc3_thuan
  verified_at: 2026-12-19T05:57:53Z
  output: |
    ℹ duration_ms 48.699792

- eval: E1
  run_id: minted-anh-tin-chay-that-qua-api-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb40_buoc1_thuan
  verified_at: 2026-12-19T03:36:01Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-anh-tin-chay-that-qua-api-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb40_chay_thu
  verified_at: 2026-12-19T03:36:01Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E13
  run_id: minted-anh-tin-chay-that-qua-api-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb40_buoc1_thuan
  verified_at: 2026-12-19T03:36:01Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

### Judgment (de xuat panel, chua co nguoi chot)

- eval: E12
  judged_by: judge panel (fresh context) — de xuat
  verdict: PASS
  rationale: Tờ ghép đủ 30 ô, không ô nào là giấy tờ hay lộ tên nguồn; ô 25 có số điện thoại người bán đã phủ đen (tầng C, Mạnh đã nhận hạn chế).
  votes:
    - domain-correctness: PASS — đủ 30 ô, không giấy tờ, không logo nguồn; chỉ ô 25 có dải số đã phủ đen.
    - operational-feasibility: PASS — mặt bằng, sơ đồ, nhãn HD, tên dự án không phải tên nguồn.
    - spec-alignment: PASS — đúng 30 ô, không sổ đỏ, hợp đồng, căn cước; ô 25 là hạn chế đã biết.
  human_override: Mạnh 2026-12-19 — Đạt

- eval: E8
  judged_by: judge panel (fresh context) — de xuat
  verdict: UNCERTAIN
  rationale: Bước 1, 2, 3b, 5, 6 đủ năm thứ và lời riêng có trước giờ áp; bước 3a chỉ có kế hoạch và số thật, không có sao lưu trước, cách lùi, lệnh kiểm sau; bước 4 dựa vào lời 3b. Chưa rõ AC-2 có áp cho hai bước này.
  votes:
    - domain-correctness: PASS — sáu bước đủ năm thứ, bước 4 được lời 3b phủ, mọi giờ gõ đứng trước giờ áp.
    - operational-feasibility: UNCERTAIN — bước 3a thiếu ba khoản, bước 4 không có lời riêng; README chỉ đòi năm thứ cho «bước cloud».
    - spec-alignment: FAIL — bước 3a thiếu sao lưu trước, cách lùi và lệnh kiểm sau, tức thiếu ba trong năm thứ.
  required_evidence:
    - Một câu trong contract.md (AC-2) nói rõ AC-2 chỉ áp cho bước ghi cloud hoặc DB chung; nếu loại 3a và 4 thì kết quả thành PASS.
    - Nếu AC-2 áp cho mọi bước đã tới, README.md của ap-cloud cần thêm mục «Sao lưu trước», «Cách lùi», «Lệnh kiểm sau» riêng cho bước 3a (hoặc câu nói rõ không có gì để sao lưu).
  human_override: Mạnh 2026-12-19 — Đạt

- eval: E9
  judged_by: judge panel (fresh context) — de xuat
  verdict: PASS
  rationale: Lô thử 200 tin, 226 lời gọi, 0,018 USD; công thức 0,00009 × 10.484 × 1,25 = 1,18 USD đúng; lời Mạnh duyệt trần 1,5 USD gõ trước khe đầu; chi phí lượt đủ 0,8164 USD không vượt trần.
  votes:
    - domain-correctness: PASS — đủ số liệu, trần duyệt trước lượt, chi phí thật không vượt trần.
    - operational-feasibility: PASS — tỉ lệ công khai thuê 81,4% và bán 67,8%, phân bố lý do loại đủ.
    - spec-alignment: PASS — mọi số câu hỏi đòi đều có trong README bước 3.
  human_override: Mạnh 2026-12-19 — Đạt

- eval: E10
  judged_by: judge panel (fresh context) — de xuat
  verdict: PASS
  rationale: Mục bước 5 có lời Mạnh nguyên văn kèm giờ, ảnh chụp tên biến trước khi đặt, giá trị là gốc https của thùng anh-tin qua goc(), có hai đường lùi, không in giá trị bí mật.
  votes:
    - domain-correctness: PASS — giá trị khớp quy tắc goc(), không in khoá.
    - operational-feasibility: PASS — giá trị đi qua stdin, có vercel rollback hoặc env rm rồi triển khai lại.
    - spec-alignment: PASS — đủ các ý câu hỏi đòi, khớp anh-kho-rieng.ts.
  human_override: Mạnh 2026-12-19 — Đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-anh-tin-chay-that-qua-api-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-19T05:57:53Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-6.test.mjs && node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-6.mjs kiem-ket-qua: bo qua baseline: tep _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-6.test.mjs co o cay dang kiem nhung chua co o merge-base 5f7b371edae0920108fb8c88f28f753709684d22 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs: bo qua baseline: tep _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs co o cay dang kiem nhung chua co o merge-base 5f7b371edae0920108fb8c88f28f753709684d22 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.test.mjs: bo qua baseline: tep _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.test.mjs co o cay dang kiem nhung chua co o merge-base 5f7b371edae0920108fb8c88f28f753709684d22 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs: bo qua baseline: tep _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs co o cay dang kiem nhung chua co o merge-base 5f7b371edae0920108fb8c88f28f753709684d22 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: các eval máy E1, E2, E7, E13 xanh; S4 nêu phát hiện, chuyển sang sửa.
Round 2: E7, E14, E15, E16 chạy lại xanh; E1, E2, E13 mang từ round 1; còn E8 chưa chốt, chờ người ở Cổng 2.

### Re-pin lần 1 — 2026-12-19, do hoá cũ do lấy main c0a0d90de (bốn eval judgment không khai paths); GS phán 19/12
run_id: repin-20261219T131920Z-29731
sha: bb73561e732a45e6f401420ab2aee79dea2dcf5e · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E3, E4, E5, E6, E11 · ngoài làn máy: E12 (E12 không khai paths), E8 (E8 không khai paths), E9 (E9 không khai paths), E10 (E10 không khai paths) · AC không có chốt máy: AC-4, AC-7
