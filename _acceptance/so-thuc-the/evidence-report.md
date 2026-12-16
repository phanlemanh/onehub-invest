---
schema_version: 2
feature_slug: so-thuc-the
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fb75a4d37513b8f53fec5edabf7b959ae8beee22
human_signoff: Manh Phan 2026-12-16
---

# Evidence Report: so-thuc-the

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người) |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-so-thuc-the-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the
  verified_at: 2026-12-16T07:35:22Z
  output: |
    so-thuc-the: 12 thực thể có định nghĩa máy đọc · 19 quan hệ (2 chỉ kiểm tới bảng) · 0 lệch

- eval: E2
  run_id: minted-so-thuc-the-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T07:35:22Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 5904.218042

- eval: E3
  run_id: minted-so-thuc-the-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T07:35:22Z
  output: |
    cùng lệnh với E2 (một lượt chạy bao các ca AC-2 đến AC-6)
    ℹ duration_ms 5904.218042

- eval: E4
  run_id: minted-so-thuc-the-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T07:35:22Z
  output: |
    cùng lệnh với E2 (một lượt chạy bao các ca AC-2 đến AC-6)
    ℹ duration_ms 5904.218042

- eval: E5
  run_id: minted-so-thuc-the-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T07:35:22Z
  output: |
    cùng lệnh với E2 (một lượt chạy bao các ca AC-2 đến AC-6)
    ℹ duration_ms 5904.218042

- eval: E5b
  run_id: minted-so-thuc-the-E5b-r1
  exit_code: 0
  verifier: config:executors.script.so_thuc_the_tinh
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-so-thuc-the-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T07:35:22Z
  output: |
    cùng lệnh với E2 (một lượt chạy bao các ca AC-2 đến AC-6)
    ℹ duration_ms 5904.218042

- eval: E7
  run_id: minted-so-thuc-the-E7-r4
  exit_code: 0
  baseline: green
  verifier: config:executors.script.so_thuc_the_chia_nua
  verified_at: 2026-12-16T07:35:22Z
  output: |
    lệnh: node --test pipeline/scripts/chia-nua.test.mjs
    ℹ duration_ms 43.330666

- eval: E7b
  run_id: minted-so-thuc-the-E7b-r2
  exit_code: 0
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-so-thuc-the-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_context
  verified_at: 2026-12-16T07:35:22Z
  output: |
    kiem-khoi-to-chuc: CONTEXT.md chỉ thêm khối «Tổ chức» (4 dòng thêm, 0 dòng xoá)

- eval: E8b
  run_id: minted-so-thuc-the-E8b-r1
  exit_code: 0
  verifier: config:executors.script.so_thuc_the_vocab
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E10
  run_id: minted-so-thuc-the-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_pham_vi
  verified_at: 2026-12-16T07:35:22Z
  output: |
    kiem-khoi-to-chuc: 34 tệp đổi đều trong phạm vi, 0 migration, 0 tệp kiểu hay mã sinh

### Judgment (đề xuất panel, người quyết ở Cổng 2)

- eval: E9
  judged_by: judge panel (fresh context, 3 lens)
  verdict: PASS
  rationale: Ba lens cùng thấy 12 định nghĩa khớp nghĩa tài liệu căn cứ. Hai chỗ nhẹ còn ghi nhận, không phải lệch nghĩa: định nghĩa «tin» chỉ nêu bán và thuê dài hạn trong khi ADR-0013 §1 gồm cả thuê ngắn hạn; «thuộc đúng một nguồn» của người là hiện trạng, vì ADR hoãn gộp liên nguồn.
  votes:
    - domain-correctness: PASS — Năm điểm đề bài nêu đều khớp: toà là một công trình, nhà nguyên căn thấp tầng là toà, khu là phân khu (L4, ADR-0016 §2); phân khu cùng chủ đầu tư, khác chủ đầu tư là dự án con (L2); tin gắn ở mức sâu nhất biết được (ADR-0016 §5); người theo từng nguồn khớp §10 và §8; tổ chức chưa có khoá riêng khớp §8.
    - operational-feasibility: PASS — Cả 12 định nghĩa khớp ba tài liệu căn cứ. Chỗ yếu nhất: «thuộc đúng một nguồn» là hiện trạng suy từ việc chưa gộp liên nguồn và không ghi «hôm nay» như mục tổ chức; đây là mức chặt của câu chữ, không lệch nghĩa.
    - spec-alignment: PASS — Năm điểm khớp ADR-0016 và ADR-0013; lệch nhẹ ở chữ «thuê ngắn hạn» của định nghĩa tin và chữ «tỉnh» trong định nghĩa khu vực so với ADR-0016 §1, không đổi nghĩa lõi.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__7b7d28-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-thuc-the-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs app_ui -- 'node scripts/ci-test-local.mjs --job app'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__90e0b4-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-thuc-the-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-thuc-the-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_that -- 'node scripts/ci-test-local.mjs --job pipeline'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__5b9a9e-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-thuc-the-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__349b12-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__d54643-r4
  exit_code: 0
  verified_at: 2026-12-16T07:35:22Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline), cần viết lại hoặc xác nhận là regression-guard có chủ ý:
- E7: `node --test pipeline/scripts/chia-nua.test.mjs`

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs: bo qua baseline: tep pipeline/so-thuc-the/kiem.mjs co o cay dang kiem nhung chua co o merge-base 0c1199a34dae8185a0daac67786a98c14583e7c9 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs: bo qua baseline: tep pipeline/so-thuc-the/kiem.test.mjs co o cay dang kiem nhung chua co o merge-base 0c1199a34dae8185a0daac67786a98c14583e7c9 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --context: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 0c1199a34dae8185a0daac67786a98c14583e7c9 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --pham-vi: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 0c1199a34dae8185a0daac67786a98c14583e7c9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E5b và E8b chạy lần đầu (sổ ghi 02:55Z), đưa vào các vòng sau như eval mang sang.
Round 2: E7b chạy (sổ ghi 03:59Z), mang sang từ vòng 3.
Round 3: hồ sơ lượt chấm vòng 3, E5b, E7b, E8b mang sang.
Round 4: E1 đến E8 và E10 chạy lại ở commit 9a268e4e25; E5b, E7b, E8b mang sang vì delta không chạm đường dẫn của chúng; tám lệnh suite chạy; E9 giữ đề xuất PASS của hội đồng.

### Môi trường chấm lượt 4 (ngoài trần 3 lượt, có lời của Mạnh)

- **Lời người:** Mạnh chọn lối 2 ở thẻ lượt 3, nguyên văn «Chấm thêm lượt» (phiên điều phối) và «lối 2» (phiên này), ngày 16/12. Sổ chạy có dòng `loi-nguoi` của lượt 4; sổ quyết định `d-20261216T073237Z-17`, `d-20261216T073237Z-18`.
- **Cách chạy (điều phối phán):** bộ giao diện (`app_ui`) và bộ dữ liệu thật (`pipeline_that`) chạy lại chính job app và job pipeline của `.github/workflows/ci-test.yml` bằng `scripts/ci-test-local.mjs`. Lệnh ấy chạy trong docker, trên bản clone sạch của HEAD, với DB dựng trống từ migration như CI, `CI=true` và danh sách bỏ qua `scripts/ci-bo-qua.json`. Các bộ khác giữ nguồn chép `oneinvest_tu_migration`. Tiền tố môi trường áp bằng script lên tệp args do `s4-args` sinh, như lượt 3.
- **Kết quả hai bộ:** job app 1558 ca, 1482 đạt, 0 đỏ, 76 tự bỏ qua; bộ đối chiếu dài 3 ca, 1 đạt, 2 bỏ qua. Job pipeline 1738 ca, 1573 đạt, 0 đỏ, 165 tự bỏ qua.
- **Ca chưa máy nào chấm trên dữ liệu thật:** 34 ca pipeline và 21 ca giao diện của danh sách bỏ qua CI, cộng các ca tự bỏ qua vì CI không có DB thử hay dữ liệu máy thu. Tên từng ca và lý do ở `evidence/r4-ca-chua-cham.md`.
- **Tệp tiêu chí:** mười chuỗi dài viết lại thành khối, chữ giữ nguyên (`fa370d96a0`). Hội đồng chấm lại E9 với câu hỏi đủ 497 ký tự.

### Re-pin lần 1 — 2026-12-16, do BT2 sổ thực thể ghim lại trên đầu nhánh fb75a4d3 sau khi lấy main (sửa main đỏ)
run_id: repin-20261216T142132Z-52426
sha: fb75a4d37513b8f53fec5edabf7b959ae8beee22 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E9 · AC không có chốt máy: AC-9
