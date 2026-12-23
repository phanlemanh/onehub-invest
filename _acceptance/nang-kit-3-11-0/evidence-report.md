---
schema_version: 2
feature_slug: nang-kit-3-11-0
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2a1d5e077c357794e557b0242ab083cc726e2b49
human_signoff:
---

# Evidence Report: nang-kit-3-11-0

Vòng 3 bị trả: E1 đến E6 và chín lệnh suite đạt, nhưng còn hai phát hiện mức cao trong hợp đồng ở AC-6, ghi ở review-findings.md. Cả hai cùng một gốc: sau khi lùi, nơi gọi bộ dò không kèm `--require` vẫn chọn thư mục giữ chỗ 3.11.0 rỗng. E7 chờ người quyết. Đây là vòng thứ ba, việc chuyển lên người quyết.

Giờ ở các dòng `verified_at` lấy từ dấu giờ trong `run_id` của lệnh suite pipeline_that (`r3-l12-1-20261223104128`); kết quả máy không ghi giờ riêng cho từng lệnh.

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
  run_id: minted-nang-kit-3-11-0-E1-r3
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   bản phá phải đỏ, nêu «khác nền ở permissions»: khác nền ở permissions

    __EXIT=0

- eval: E2
  run_id: minted-nang-kit-3-11-0-E2-r3
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: thiếu lib/khoa-mac-dinh.cjs

    __EXIT=0

- eval: E3
  run_id: minted-nang-kit-3-11-0-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: NOTE [config]: thiếu lib/khoa-mac-dinh.cjs hay lib/evidence-core.cjs cạnh pre-merge-check.sh (hay thiếu node) — risk_tiers.stale_scope đọc như trước vòng:

    __EXIT=0

- eval: E4
  run_id: minted-nang-kit-3-11-0-E4-r3
  exit_code: 0
  baseline: red
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   bản phá phải đỏ, nêu «chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml»: chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml

    __EXIT=0

- eval: E5
  run_id: minted-nang-kit-3-11-0-E5-r3
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   bản phá phải đỏ, nêu «M2-AC-6»: not ok M2-AC-6 không catalog: thoát 1, không ghi tệp, thông điệp ghim

    __EXIT=0

- eval: E6
  run_id: minted-nang-kit-3-11-0-E6-r3
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T10:41:28Z
  output: |
    ok   kiểm · kho khác trỏ chỗ không có thì chỉ cảnh báo 

    __EXIT=0

- eval: E7
  judged_by: judge-panel (fresh context, ba lăng kính)
  verdict: UNCERTAIN
  rationale: Hội đồng đề xuất PASS với cả ba phiếu đạt. Hợp đồng hạng T3 nên mục này chờ người quyết trực tiếp.
  panel:
    - domain-correctness: PASS — Tài liệu đi đúng thứ tự: sáu điều kiện trước, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR 836, nâng M5 rồi Mac mini, nâng lõi từ gói 3.11.0, thử một dãy rồi mới mở pha; bước nào cũng có lệnh chép chạy được (riêng mở lại phiên là thao tác tay) và câu «đạt khi». Mục lùi nêu lệnh và «đạt khi» cho từng máy, và mô tả bốn việc (chợ về v3.10.0, dựng lại 3.10.0 từ sao lưu, đưa sổ cài về, dời bản cao hơn và để thư mục giữ chỗ) khớp thứ tự và điều kiện của hàm `lui`; điểm nhỏ ngoài tiêu chí: điều kiện 3–4 chưa ghi cách áp dụng cho lượt nâng lại sau khi PR 836 đã gộp.
    - operational-feasibility: PASS — Tài liệu đi đúng thứ tự: sáu điều kiện trước, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, nâng lõi, mở lại phiên, thử một dãy rồi mới mở pha, và mỗi bước có lệnh cùng câu «đạt khi» (bước mở lại phiên là thao tác tay, được nói rõ). Mục lùi có lệnh và «đạt khi» riêng cho M5 và Mac mini, mô tả bốn việc khớp với `lui` (chợ về v3.10.0, dựng lại từ sao lưu, đưa sổ cài về, dời bản mới và giữ chỗ 3.11.0). Lưu ý nhỏ không đổi phán quyết: ghi chú «Lượt nâng lại sau 23/12» chỉ có ở bước 3 và 4 (phải tự sửa đường dẫn), còn điều kiện trước 3 và 4 vẫn viết cho lần nâng đầu với PR 836 chưa gộp.
    - spec-alignment: PASS — Tài liệu đi đúng thứ tự câu hỏi nêu (điều kiện, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp, nâng M5 rồi Mac mini, lõi 3.11.0, thử một dãy), các bước có lệnh và câu «đạt khi»; riêng mở lại phiên là thao tác tay trong app, đã nói rõ và có tiêu chí đạt. Mục lùi cho M5 và Mac mini có lệnh và «đạt khi», và mô tả (đưa chợ về v3.10.0, dựng lại từ sao lưu, trả sổ cài, dời bản cao hơn và để thư mục giữ chỗ, các điểm dừng) khớp với lui() trong kit-may.py.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nang-kit-3-11-0-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nang-kit-3-11-0-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nang-kit-3-11-0-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r3-l12-1-20261223104128
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nang-kit-3-11-0-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nang-kit-3-11-0-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-23T10:41:28Z

## Known limits

- 3.11.0 tự bật chấm lại cùng lượt khi sản phẩm không đổi. Bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là «không đổi», nên kết quả cũ được mang sang. Tắt nó phải sửa `_acceptance/config.yaml`, mà vòng này không chạm. Chỗ chặn duy nhất là lời dặn commit trước khi chấm.
- Từ 16:58 ngày 22/12, các lượt `s4` trên Mac mini (GT6, HT69, HT11, BT3) có thể đã ghép feature-loop 3.10.0 với acceptance-gate 3.11.0. Không chấm lại: theo diff, phần acceptance-gate không đổi phán quyết với cấu hình của kho; chưa đối chứng từng lượt.
- Các giới hạn AC-6 đã nhận, và giới hạn về thư mục giữ chỗ đang chờ Mạnh nhận, nằm ở mục Notes của contract.md. Hai phát hiện trong hợp đồng của vòng này không nằm trong các giới hạn đó.

## Ngoài hợp đồng

Năm mục mới của vòng 3 và tám mục mang từ các vòng trước, chi tiết và đề xuất ở review-findings.md; người quyết ở Cổng 2. Trong năm mục mới có một mục mức cao đề xuất làm thành hợp đồng riêng: sau khi lùi, phiên đang mở nạp lại kit có thể nạp thư mục giữ chỗ rỗng và mất lệnh, hook mà không báo lỗi.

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
Round 3: E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. Hai phát hiện mức cao trong hợp đồng ở AC-6 (nơi gọi bộ dò không kèm `--require` vẫn chọn thư mục giữ chỗ 3.11.0, trong khi `lui` và `kiem 3.10.0` báo đạt). Đã hết ba vòng, chuyển người quyết.
