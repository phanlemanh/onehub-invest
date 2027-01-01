---
schema_version: 2
feature_slug: nang-kit-3-12-0
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 72e7f7d33e8a4c4c8c02bd53e6b56146f63f9393
human_signoff: Mạnh 2027-01-01
---

# Evidence Report: nang-kit-3-12-0

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Lượt chấm để lại 1 mục trong hợp đồng (AC-7, điều kiện 5 trước khoảng ngừng); Mạnh chọn ghi giới hạn đã biết ở Cổng Bằng chứng ngày 01/01/2027, máy sửa dòng lệnh sau chữ ký rồi chạy lại E8 (sổ quyết định).

Các eval chạy bằng máy đều đạt. E7 là mục phán đoán của hồ sơ T3 nên chờ người chốt. Rà soát chéo còn một lỗi trong hợp đồng (AC-7, điều kiện 5 trước khoảng ngừng), cần đọc trước khi ký.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | judgment | UNCERTAIN |
| E8 | AC-8 | script | PASS |

## Evidence

`verified_at` trong các khối dưới là giờ gọi lượt chấm (`invokedAt` trong `s4-args.json`). Giờ riêng của từng lệnh không được ghi lại.

- eval: E1
  run_id: minted-nang-kit-3-12-0-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá phải đỏ, nêu «khác nền ở permissions»: khác nền ở permissions

    __EXIT=0

- eval: E2
  run_id: minted-nang-kit-3-12-0-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: thiếu lib/khoa-mac-dinh.cjs

    __EXIT=0

- eval: E3
  run_id: r1-l3-1-20270101070100
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: NOTE [config]: thiếu lib/khoa-mac-dinh.cjs hay lib/evidence-core.cjs cạnh pre-merge-check.sh (hay thiếu node) — risk_tiers.stale_scope đọc như trước vòng:

    __EXIT=0

- eval: E4
  run_id: minted-nang-kit-3-12-0-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá phải đỏ, nêu «chạm _acceptance/nang-kit-3-11-0/evals.yaml»: chạm _acceptance/nang-kit-3-11-0/evals.yaml

    __EXIT=0

- eval: E5
  run_id: minted-nang-kit-3-12-0-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá phải đỏ, nêu «M2-AC-6»: not ok M2-AC-6 không catalog: thoát 1, không ghi tệp, thông điệp ghim

    __EXIT=0

- eval: E6
  run_id: minted-nang-kit-3-12-0-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   kiểm · kho khác trỏ chỗ không có thì chỉ cảnh báo

    __EXIT=0

- eval: E8
  run_id: minted-nang-kit-3-12-0-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-12-0/rang/do.mjs
  verified_at: 2027-01-01T07:01:00Z
  output: |
    ok   bản phá chết đúng vì vòng nạp của kit 3.10.0, không vì lý do khác

    __EXIT=0

- eval: E7
  judged_by: judge-panel (fresh context, 3 lens)
  verdict: UNCERTAIN
  rationale: Hội đồng đề xuất PASS (3/3), nhưng hồ sơ T3 nên người phải tự chốt. Rà soát chéo còn nêu câu «đạt khi» của điều kiện 5 trước khoảng ngừng không đạt được theo đúng chữ, điều mà cả ba phiếu không nhắc tới.
  required_evidence:
    - Đầu ra của lệnh ở điều kiện 5 trong `docs/plan/nang-kit-3-12-0.md` mà mọi dòng đều kết bằng `không cũ`. Hiện lệnh lọc `grep 'có ghim'` bắt cả dòng tổng `MAIN: …` của `rang/do-ho-so-cu.cjs` (dòng 22), dòng này không kết bằng `không cũ`.
  human_override: Mạnh 2027-01-01 — Đạt

Phiếu của hội đồng:

- domain-correctness: PASS — Tài liệu đi đúng thứ tự được hỏi, các bước có câu «đạt khi» kèm lệnh hoặc ghi thao tác tay, và bước 2, 3, 4 có lối thoát mở lại pha cùng tự gộp. Mô tả lệnh lui (bốn việc, điều kiện dừng, câu ĐẠT cho từng máy) khớp với lui() và kiem() trong kit-may.py; phần B nêu đúng thứ tự đổi ghim, lấy main và ghim tạm, dọn, kiểm, kèm người làm.
- operational-feasibility: PASS — Tài liệu đủ các bước đúng thứ tự (điều kiện trước, tắt tự gộp rồi tạm dừng, khe trống, sao lưu, gộp, nâng, lõi, thử một dãy rồi bật lại tự gộp), mỗi bước có "đạt khi" kèm lệnh hoặc ghi rõ thao tác tay, và bước 2-4 có lối mở lại đợt. Mục lùi có "đạt khi" cho cả M5 và Mac mini, mô tả bốn việc của `lui` khớp mã `lui()` (đưa chợ về v3.10.0, dựng lại từ sao lưu, đưa bản ghi về, dời bản cao hơn không xoá), và phần B nêu các bước đổi ghim, ghim các nơi khác, dọn, kiểm cùng người làm.
- spec-alignment: PASS — Tài liệu đi đúng thứ tự được hỏi; các bước có «đạt khi» kèm lệnh hoặc ghi là thao tác tay (lệnh `xem` chỉ đọc không có câu riêng, nhưng bước 3 có câu đạt cho sao lưu và kiểm thẻ), và bước 2, 3, 4 có lối mở lại đợt. Mô tả lùi khớp hàm `lui` (đưa chợ về v3.10.0, dựng lại 3.10.0 từ sao lưu, sửa sổ cài, dời bản cao hơn khỏi bộ đệm), có câu đạt cho từng máy, và phần B nêu đủ bốn bước lùi hẳn theo thứ tự kèm người làm.

### Lệnh suite (hồi quy)

Đầu ra của `pipeline_that`, `ui_lint_rules` và `portal_static` cho thấy `suite-neu-doi` bỏ qua vì nhánh không đổi tệp trong vùng của chúng, nên ba lệnh này không chạy test nào.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nang-kit-3-12-0-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nang-kit-3-12-0-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nang-kit-3-12-0-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nang-kit-3-12-0-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nang-kit-3-12-0-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l13-1-20270101070100
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nang-kit-3-12-0-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nang-kit-3-12-0-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nang-kit-3-12-0-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-01T07:01:00Z

## Known limits

- Các hạn chế đã khai ở mục «Known limits» của `contract.md` giữ nguyên, trong đó có: bộ phát lịch chết ở nhịp đầu nếu khởi lại sai trình tự; nâng và lùi chưa diễn trên M5; `rang/do-ho-so-cu.cjs` không có phép đo riêng; E1 và E4 chỉ có nghĩa trước khi gộp.
- E6 dùng lệnh `claude` giả.

## Ngoài hợp đồng

Tám mục, chi tiết ở `review-findings.md`; người quyết ở Cổng Bằng chứng.

- `paths` của E5 bỏ sót `app/src` và `app/eslint.config.mjs` (đề xuất known-limits).
- `card.html` chưa vẽ lại sau khi `card-plain.json` đổi (đề xuất known-limits).
- Chữ trên thẻ gọi việc bằng mã trơn (đề xuất wont-fix).
- E8 chỉ soát chuỗi «đã dừng hẳn», không đo việc chờ bộ phát lịch cũ tắt (đề xuất known-limits).
- Đối chứng E5 gộp tổng ba tệp test (đề xuất known-limits).
- `dungMoi` không thấy bản ghi của kho khác bị mất (đề xuất known-limits).
- E4 không có ca đỏ cho mẫu workflow (đề xuất wont-fix).
- Đối chứng `check-lo-trinh` ở nhà 3.11.0 chỉ đòi chữ «FAIL» (đề xuất wont-fix).

## Analyst

none — không có eval nào được ghi là xanh trên cả nhánh lẫn baseline. Baseline không đo cho eval nào, nên điều này chưa chứng minh được các eval phân biệt giữa code cũ và code mới.

### Baseline khong do

- node _acceptance/nang-kit-3-12-0/rang/do.mjs E1: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E2: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E3: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E4: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E5: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E6: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-12-0/rang/do.mjs E8: bo qua baseline: tep _acceptance/nang-kit-3-12-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 1150e1a869726886e53c61b709e1d31ac76ccb5e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval máy đạt; E7 chờ người chốt; rà soát chéo nêu một lỗi trong hợp đồng (AC-7) và tám mục ngoài hợp đồng.
