---
schema_version: 2
feature_slug: nang-kit-3-11-0
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ecff8579187f10ffd708c8bec54ba536633b0000
human_signoff:
---

# Evidence Report: nang-kit-3-11-0

Vòng 2 bị trả: E1 đến E6 và chín lệnh suite đạt, nhưng còn hai phát hiện trong hợp đồng ở AC-6 (một mức cao, một mức vừa), ghi ở review-findings.md. E7 chờ người quyết.

Giờ ở các dòng `verified_at` lấy từ dấu giờ trong `run_id` của lệnh suite pipeline_that (`r2-l12-1-20261223095656`); kết quả máy không ghi múi giờ hay giờ riêng cho từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | judgment | UNCERTAIN |

## Evidence

- eval: E1
  run_id: minted-nang-kit-3-11-0-E1-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   bản phá phải đỏ, nêu «khác nền ở permissions»: khác nền ở permissions

    __EXIT=0

- eval: E2
  run_id: minted-nang-kit-3-11-0-E2-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: thiếu lib/khoa-mac-dinh.cjs

    __EXIT=0

- eval: E3
  run_id: minted-nang-kit-3-11-0-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: NOTE [config]: thiếu lib/khoa-mac-dinh.cjs hay lib/evidence-core.cjs cạnh pre-merge-check.sh (hay thiếu node) — risk_tiers.stale_scope đọc như trước vòng:

    __EXIT=0

- eval: E4
  run_id: minted-nang-kit-3-11-0-E4-r2
  exit_code: 0
  baseline: red
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   bản phá phải đỏ, nêu «chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml»: chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml

    __EXIT=0

- eval: E5
  run_id: minted-nang-kit-3-11-0-E5-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   bản phá phải đỏ, nêu «M2-AC-6»: not ok M2-AC-6 không catalog: thoát 1, không ghi tệp, thông điệp ghim

    __EXIT=0

- eval: E6
  run_id: minted-nang-kit-3-11-0-E6-r2
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T09:56:56Z
  output: |
    ok   kiểm · kho khác trỏ chỗ không có thì chỉ cảnh báo 

    __EXIT=0

- eval: E7
  judged_by: judge-panel (fresh context, ba lăng kính)
  verdict: UNCERTAIN
  rationale: Hội đồng đề xuất PASS với cả ba phiếu đạt. Hợp đồng hạng T3 nên mục này chờ người quyết trực tiếp.
  panel:
    - domain-correctness: PASS — Tài liệu có đủ sáu điều kiện trước khoảng ngừng, rồi ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, nâng lõi từ gói 3.11.0, thử một dãy rồi mới cấp lại, mỗi bước có lệnh và câu «đạt khi» (mở lại phiên là thao tác tay, kèm lệnh kiểm). Mục lùi nêu lệnh và «đạt khi» cho cả M5 lẫn Mac mini, và mô tả khớp với `lui()` (chợ về v3.10.0, dựng lại bản cũ, lùi sổ cài, dời bản cao khỏi bộ đệm, rồi `kiem`); lưu ý ngoài phán quyết: ghi chú «lượt nâng lại sau 23/12» chỉ sửa bước gộp, chưa nói điều kiện 3, 4 và đường worktree ở bước 3 còn dùng được không.
    - operational-feasibility: PASS — Tài liệu có đủ và đúng thứ tự: sáu điều kiện trước khi ngừng, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, lõi từ gói 3.11.0, thử một dãy rồi mới mở lại; các bước có lệnh chép được và câu «đạt khi» (bước mở lại phiên là thao tác tay, có tiêu chí và lệnh kiểm). Mục lùi nêu cách lùi và câu «đạt khi» cho cả M5 và Mac mini, và bốn việc mô tả (chợ về thẻ v3.10.0, dựng lại từ sao lưu, đưa sổ cài về, dời bản cao hơn khỏi bộ đệm, dừng khi cả hai bản hỏng) khớp với lui(), cho_ve_cu() và kiem() trong kit-may.py.
    - spec-alignment: PASS — Tài liệu có đủ và đúng thứ tự: sáu điều kiện trước, rồi ngừng cấp lượt, xác nhận khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, nâng lõi từ gói 3.11.0, mở lại phiên, thử một dãy trước khi cấp lại; mỗi bước có lệnh chép được và câu «đạt khi» (bước 7 có phần thao tác tay trong app, vẫn nêu điều kiện đạt). Mục lùi nêu lệnh và dòng đạt riêng cho M5 và Mac mini, và mô tả bốn việc (chợ về v3.10.0, dựng lại từ bản sao lưu, đưa bản ghi về, dời bản cao hơn không xoá, đọc lại khi sổ bị ghi) khớp với hàm lui() trong kit-may.py.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nang-kit-3-11-0-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nang-kit-3-11-0-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nang-kit-3-11-0-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l12-1-20261223095656
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nang-kit-3-11-0-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nang-kit-3-11-0-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-23T09:56:56Z

## Known limits

- 3.11.0 tự bật chấm lại cùng lượt khi sản phẩm không đổi. Bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là «không đổi», nên kết quả cũ được mang sang. Tắt nó phải sửa `_acceptance/config.yaml`, mà vòng này không chạm. Chỗ chặn duy nhất là lời dặn commit trước khi chấm.
- Từ 16:58 ngày 22/12, các lượt `s4` trên Mac mini (GT6, HT69, HT11, BT3) có thể đã ghép feature-loop 3.10.0 với acceptance-gate 3.11.0. Không chấm lại: theo diff, phần acceptance-gate không đổi phán quyết với cấu hình của kho; chưa đối chứng từng lượt.
- Các giới hạn AC-6 đã nhận trước đó nằm ở mục Notes của contract.md.

## Ngoài hợp đồng

Ba mục mới của vòng 2 và năm mục mang từ vòng 1, chi tiết và đề xuất ở review-findings.md; người quyết ở Cổng 2.

## Analyst

Eval không phân biệt (đạt trên cả HEAD lẫn baseline); cần viết lại để khẳng định hành vi mới, hoặc người xác nhận đây là lưới chống hồi quy có chủ ý:

- E1 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E1`)
- E2 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E2`)
- E5 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E5`)
- E6 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E6`)

Baseline khong do

- node _acceptance/nang-kit-3-11-0/rang/do.mjs E3: baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E6 và chín lệnh suite đạt, E7 chờ người; báo cáo được Mạnh ký PASS ngày 23/12. Sau đó công cụ nâng được sửa (Mạnh duyệt sửa cả phần nâng và phần lùi) nên chấm lại.
Round 2: E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. Hai phát hiện trong hợp đồng ở AC-6 (`lui` không giữ được khi phiên mới kéo chợ theo ref của kho; `nang` và `lui` không xét `ref` của chợ). Trả lại.
