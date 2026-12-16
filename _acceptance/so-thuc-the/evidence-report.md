---
schema_version: 2
feature_slug: so-thuc-the
verdict: BLOCKED
failed_evals: []
reason: "node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' — lệnh chạy quá 30 phút chưa xong (khai long_running: 30 mặc định cho eval app_ui trong evals.yaml, không tìm thấy khai báo riêng cho so-thuc-the). Lệnh vẫn đang chạy nền (background ID bfgxek7w0, pid 43150), chưa có dòng __EXIT=, nên không có PASS hay FAIL. Không phải bị công cụ giết. Cần chạy lại với timeout dài hơn."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 27e128a85b777ab4e7afe11b53ae5e7c05bea8a9
human_signoff:
---

# Evidence Report: so-thuc-the

Vòng 2. Verdict BLOCKED: một lệnh suite hồi quy (`app_ui`) chưa kết thúc trong hạn 30 phút. Lệnh này không gắn eval nào; các eval của hàng đều có kết quả (xem bảng).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 1) |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS (mang từ vòng 1) |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS (mang từ vòng 1) |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người) |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E2
  run_id: minted-so-thuc-the-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 7498.9045

- eval: E3
  run_id: minted-so-thuc-the-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 7498.9045

- eval: E4
  run_id: minted-so-thuc-the-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 7498.9045

- eval: E5
  run_id: minted-so-thuc-the-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 7498.9045

- eval: E6
  run_id: minted-so-thuc-the-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
    ℹ duration_ms 7498.9045

- eval: E7
  run_id: minted-so-thuc-the-E7-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.so_thuc_the_chia_nua
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: node --test pipeline/scripts/chia-nua.test.mjs
    ℹ duration_ms 42.742417

- eval: E7b
  run_id: minted-so-thuc-the-E7b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-16T03:59:05Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    ℹ duration_ms 783766.018166

- eval: E8
  run_id: minted-so-thuc-the-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_context
  verified_at: 2026-12-16T03:59:05Z
  output: |
    kiem-khoi-to-chuc: CONTEXT.md chỉ thêm khối «Tổ chức» (4 dòng thêm, 0 dòng xoá)

- eval: E10
  run_id: minted-so-thuc-the-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_pham_vi
  verified_at: 2026-12-16T03:59:05Z
  output: |
    kiem-khoi-to-chuc: 31 tệp đổi đều trong phạm vi, 0 migration, 0 tệp kiểu hay mã sinh

### Eval mang từ vòng trước (carry-forward)

- eval: E1
  run_id: minted-so-thuc-the-E1-r1
  exit_code: 0
  verifier: config:executors.script.so_thuc_the
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  ghi chú: carry-forward từ round 1 — delta không chạm paths của eval

- eval: E5b
  run_id: minted-so-thuc-the-E5b-r1
  exit_code: 0
  verifier: config:executors.script.so_thuc_the_tinh
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  ghi chú: carry-forward từ round 1 — delta không chạm paths của eval

- eval: E8b
  run_id: minted-so-thuc-the-E8b-r1
  exit_code: 0
  verifier: config:executors.script.so_thuc_the_vocab
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  ghi chú: carry-forward từ round 1 — delta không chạm paths của eval

### Judgment

- eval: E9
  judged_by: hội đồng ba góc nhìn (fresh context); đề xuất PASS
  rationale: ba góc nhìn đều cho PASS; 12 định nghĩa khớp tài liệu căn cứ (mo-hinh §3.2, ADR-0013, ADR-0016).
  panel đề xuất:
  - domain-correctness: PASS — Định nghĩa của 12 thực thể khớp ba tài liệu căn cứ, chỗ trọng tâm nhất là Tòa nhà. Toà là một công trình, gồm nhà nguyên căn thấp tầng không có trục, còn khu, dãy, lô không phải toà. Điều này khớp L4 (mo-hinh §3.2) và ADR-0016 §2 sửa 02/12. Căn, Phân khu, Dự án, Tin rao, Phát biểu và Tổ chức đều khớp L2, L3, L4, L11, ADR-0013 §2 và §6, ADR-0016 §8. Hai điểm lệch nhẹ nhưng không mâu thuẫn: «thuộc đúng một nguồn» của Danh bạ người, và cấp «tỉnh» trong Khu vực (ADR-0016 §1 chỉ ghi quốc gia, thị trường, phường).
  - operational-feasibility: PASS — Định nghĩa toà (một công trình, kể cả nhà nguyên căn thấp tầng không có trục; khu, dãy, lô không phải toà) khớp L4, L12 và ADR-0016 §2. Phân khu, dự án, căn khớp L2/L3/L11 và ADR-0016. Tên RESO của toà, tin và phát biểu khớp ADR-0013. Chỉ có chi tiết nhỏ «có địa chỉ» không nằm trong tài liệu căn cứ, không làm lệch nghĩa. Câu hỏi bị cắt cụt sau «nhà nguyên», nên tôi đọc nó theo ý rõ nhất.
  - spec-alignment: PASS — Định nghĩa «toà» (một công trình có địa chỉ, gồm nhà nguyên căn thấp tầng không trục; khu, dãy, lô không phải toà) khớp ADR-0016 §2 (mỗi nhà nguyên căn là một toà, UPI không SubId, khu thấp tầng là phân khu) và L4. «Phân khu» khớp L2 (cùng chủ đầu tư là phân khu, khác thì dự án con) và ComplexName của ADR-0013. «Dự án» khớp SubdivisionName, «Tin» khớp Property, «Nguồn» khớp OriginatingSystemName, «Người» khớp Member, «Ảnh» khớp Media, «Phát biểu» khớp FieldAssertion, và «Tổ chức» khớp ADR-0016 §8 (BuilderName). Không thấy mâu thuẫn nào.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-thuc-the-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T03:59:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-thuc-the-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-16T03:59:05Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-thuc-the-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T03:59:05Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-thuc-the-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T03:59:05Z
  ghi chú: suite-neu-doi bỏ qua portal_static vì không đổi app/**, db/** … (14 tệp đổi ngoài vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-thuc-the-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  verified_at: 2026-12-16T03:59:05Z
  ket_qua: CHƯA XONG (BLOCKED) — chạy quá 30 phút (bắt đầu 11:15, hết chờ 11:45 giờ VN), file output bfgxek7w0.output còn 0 byte, chưa có dòng __EXIT=. Tiến trình vẫn sống (pid 43150, npm test pid 43201). Không phải bị công cụ giết.

### Lệnh suite đỏ, không gắn eval nào

Ba lệnh dưới đây đỏ ở vòng này và không gắn eval của hàng. Cả ba cùng dạng: bảng hay hàm của dữ liệu máy thu không có trong DB dùng một lần của lượt (thiếu `resolve_offer_fields(text[])`, thiếu `sale_offers`, thiếu `stg_zalo_posts`). Chưa kết luận lỗi do hàng này hay do hạ tầng DB lượt; người quyết ở Cổng 2.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-thuc-the-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  verified_at: 2026-12-16T03:59:05Z
  ket_qua: đỏ — ca «SL1-AC-12 đỏ trên bản đọc cột thô» (tests/s03-len-cong.test.ts): MOC-069 không có hàm resolve_offer_fields(text[]).

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-thuc-the-SUITE-test_that-r2
  verified_at: 2026-12-16T03:59:05Z
  ket_qua: đỏ — ca «SLT-DC-10 lát s03-loai-tin» (scripts/transform-zalo-loai-tin-doi-chieu.test.mjs): relation public.sale_offers không tồn tại.

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-thuc-the-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  verified_at: 2026-12-16T03:59:05Z
  ket_qua: đỏ — ca «DC-AC-1 thời gian thật — 600 trên DB local thật» (tests/dong-chay-cloud.test.tsx): relation stg_zalo_posts không tồn tại.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):

- node --test pipeline/scripts/chia-nua.test.mjs (E7)

Baseline không đo:

- bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs: bo qua baseline: tep pipeline/so-thuc-the/kiem.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --context: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --pham-vi: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (không eval nào có runs lớn hơn 1).

## Iterations

Round 1: E1, E5b, E8b chạy lần đầu (hợp đồng AC-1, AC-5 tĩnh, AC-8 từ vựng); các eval này mang sang vòng 2 vì delta không chạm paths của chúng.
Round 2: BLOCKED — lệnh suite app_ui (npm test của app) chạy quá 30 phút, chưa có kết quả; ba lệnh suite khác đỏ không gắn eval. Cần chạy lại app_ui với timeout dài hơn.
