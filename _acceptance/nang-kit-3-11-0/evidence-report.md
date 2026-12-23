---
schema_version: 2
feature_slug: nang-kit-3-11-0
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c6d789ebb62875ae1885d0e25b8982c3eb352d77
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: nang-kit-3-11-0

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Định đoạt 23/12: Mạnh ký kèm giới hạn; mục AC-6 nằm ở Known limits của hợp đồng.

Giờ ở các dòng `verified_at` lấy từ dấu giờ trong `run_id` của E3 (`r1-l3-1-20261223030512`); kết quả máy không ghi múi giờ hay giờ riêng cho từng lệnh.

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
  run_id: minted-nang-kit-3-11-0-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   bản phá phải đỏ, nêu «khác nền ở permissions»: khác nền ở permissions

    __EXIT=0

- eval: E2
  run_id: minted-nang-kit-3-11-0-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: thiếu lib/khoa-mac-dinh.cjs

    __EXIT=0

- eval: E3
  run_id: r1-l3-1-20261223030512
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: NOTE [config]: thiếu lib/khoa-mac-dinh.cjs hay lib/evidence-core.cjs cạnh pre-merge-check.sh (hay thiếu node) — risk_tiers.stale_scope đọc như trước vòng:

    __EXIT=0

- eval: E4
  run_id: minted-nang-kit-3-11-0-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   bản phá phải đỏ, nêu «chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml»: chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml

    __EXIT=0

- eval: E5
  run_id: minted-nang-kit-3-11-0-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   bản phá phải đỏ, nêu «M2-AC-6»: not ok M2-AC-6 không catalog: thoát 1, không ghi tệp, thông điệp ghim

    __EXIT=0

- eval: E6
  run_id: minted-nang-kit-3-11-0-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T03:05:12Z
  output: |
    ok   kiểm · kho khác trỏ chỗ không có thì chỉ cảnh báo 

    __EXIT=0

- eval: E7
  judged_by: judge-panel (fresh context, ba lăng kính)
  verdict: UNCERTAIN
  rationale: Hội đồng đề xuất PASS với hai phiếu đạt và một phiếu không đạt. Hợp đồng hạng T3 nên mục này chờ người quyết trực tiếp.
  panel:
    - domain-correctness: PASS — Tài liệu đi đúng thứ tự câu hỏi nêu (sáu điều kiện trước, rồi ngừng cấp, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, nâng lõi, mở lại phiên, thử một dãy rồi mới cấp lại), các bước ấy đều có lệnh và câu «đạt khi»; chỗ duy nhất phải thay tay (tên hồ sơ, số phút ở bước 8.3) được nói rõ. Mục lùi có lệnh và câu «đạt khi» riêng cho M5 và Mac mini, và mô tả khớp với `lui()` trong kit-may.py: dựng lại 3.10.0 từ sao lưu, khôi phục hoặc hạ bản ghi, dời bản cao hơn khỏi bộ đệm, dừng khi cả hai bản đều hỏng, in dòng «kéo theo» và dòng «ĐẠT kiểm».
    - operational-feasibility: FAIL — Tài liệu đủ các bước đúng thứ tự, mô tả lệnh lùi khớp kit-may.py, nhưng không phải bước nào cũng có câu «đạt khi» cho đúng tệp được giao giám sát: bước 8.1 chỉ rõ việc rút đơn của các dãy bằng lệnh `rut s4` viết lẫn trong câu văn (không phải lệnh chép chạy được, người đọc phải tự thay loại đơn), và nhiều bước 7/8 phải điền tay (`ten-ho-so`, `uoc-phut`). Ngoài ra bước 8.4 cho pha `dang-chay` rồi «đóng lại bằng lệnh của bước 1» nhưng lệnh đóng không được chép tại chỗ, và không có câu «đạt khi» riêng cho việc đóng ngoài «pha đã về tam-dung» mà không có lệnh kiểm pha.
    - spec-alignment: PASS — Tài liệu đi đúng thứ tự: điều kiện trước, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, nâng lõi từ gói 3.11.0, thử một dãy rồi mới mở pha. Các bước đó đều có lệnh chép được và câu «đạt khi», chỉ thao tác mở lại phiên trong app là làm tay. Mục lùi có lệnh và tiêu chí đạt riêng cho M5 và Mac mini, và mô tả khớp hàm lui trong kit-may.py (dựng lại 3.10.0 từ sao lưu, trả bản ghi, dời bản cao hơn mà không xoá, dừng khi cả hai bản hỏng hoặc chưa có sao lưu).
  required_evidence:
    - Bản docs/plan/nang-kit-3-11-0.md có bước 8.1 đặt lệnh `dieu-phoi.mjs rut <loại>` trong khối mã chép chạy được (nêu rõ từng loại đơn hoặc cách lấy loại từ `ls xin`), sửa trực tiếp trong tệp đó.
    - Cùng tệp, bước 8.4 chép lại ngay tại chỗ khối lệnh `pha tam-dung` và khối `jq -r .pha .../dieu-khien.json` để đóng pha và kiểm «đạt khi in tam-dung», thay cho câu «đóng lại bằng lệnh của bước 1».
  human_override: Mạnh 2026-12-23 — Đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nang-kit-3-11-0-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nang-kit-3-11-0-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nang-kit-3-11-0-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l12-1-20261223030512
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nang-kit-3-11-0-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nang-kit-3-11-0-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T03:05:12Z

## Known limits

- 3.11.0 tự bật chấm lại cùng lượt khi sản phẩm không đổi. Bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là «không đổi», nên kết quả cũ được mang sang. Tắt nó phải sửa `_acceptance/config.yaml`, mà vòng này không chạm. Chỗ chặn duy nhất là lời dặn commit trước khi chấm.
- Từ 16:58 ngày 22/12, các lượt `s4` trên Mac mini (GT6, HT69, HT11, BT3) có thể đã ghép feature-loop 3.10.0 với acceptance-gate 3.11.0. Không chấm lại: theo diff, phần acceptance-gate không đổi phán quyết với cấu hình của kho; chưa đối chứng từng lượt.

## Ngoài hợp đồng

Năm mục, chi tiết và đề xuất ở review-findings.md; người quyết ở Cổng 2.

## Analyst

none — không eval nào đạt trên cả HEAD lẫn baseline. Lưu ý: baseline của E1 đến E6 không đo được (n-a), nên báo cáo này không chứng minh chúng đỏ trên code cũ.

Baseline khong do

- node _acceptance/nang-kit-3-11-0/rang/do.mjs E1: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-11-0/rang/do.mjs E2: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-11-0/rang/do.mjs E3: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-11-0/rang/do.mjs E4: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-11-0/rang/do.mjs E5: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/nang-kit-3-11-0/rang/do.mjs E6: bo qua baseline: tep _acceptance/nang-kit-3-11-0/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 10fe98185ec4b7d6aadcce522d576126ad49361c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. E7 chờ người quyết ở Cổng 2.
