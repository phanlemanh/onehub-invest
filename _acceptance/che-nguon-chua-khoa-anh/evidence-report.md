---
schema_version: 2
feature_slug: che-nguon-chua-khoa-anh
verdict: BLOCKED
failed_evals: ["E3"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chưa có kết quả. Nó đang chạy nền (PID 15059, cwd cham1-ac2, bắt đầu khoảng 13:08) và chưa có dòng kết thúc. Đây là trạng thái tạm, không phải kết quả cuối. Cách xử lý là chờ tiến trình xong rồi chạy lại vòng chấm, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9d20922d0570070c616866dcca93e93360102e2b
human_signoff:
---

# Evidence Report: che-nguon-chua-khoa-anh

Round 1. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-che-nguon-chua-khoa-anh-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (chung với E2, E4, E5, E6)
    ℹ duration_ms 99.835791

- eval: E2
  run_id: minted-che-nguon-chua-khoa-anh-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (chung với E1, E4, E5, E6)
    ℹ duration_ms 99.835791

- eval: E3
  run_id: minted-che-nguon-chua-khoa-anh-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_act --chay node --test --test-concurrency=1 pipeline/scripts/anh-cong-khai.itest.mjs
    ✖ ACT-AC-1 tệp lùi về đúng schema trước 157
      ACT-AC-1: áp 157 không thêm sáu dòng ref_lookup, một dòng ref_field_lookup — {"l":6,"f":1}
      (so sánh sâu: có ['media_anh_kiem_public_fk'], mong ['media_anh_kiem_media_fk', 'media_anh_kiem_public_fk'])
    ✖ AC2-AC-3 chiều đỏ: bản sao lệnh dựng không truyền từ điển thì dòng ghi trùng tên nguồn, soát nêu cột
      AC2-AC-3 chiều đỏ: bản sao bỏ từ điển phải để lọt chuỗi trùng ở cả hai cột — có ["media_public.object_key trùng tên nguồn"]

- eval: E4
  run_id: minted-che-nguon-chua-khoa-anh-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (chung với E1, E2, E5, E6)
    ℹ duration_ms 99.835791

- eval: E5
  run_id: minted-che-nguon-chua-khoa-anh-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (chung với E1, E2, E4, E6)
    ℹ duration_ms 99.835791

- eval: E6
  run_id: minted-che-nguon-chua-khoa-anh-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (chung với E1, E2, E4, E5)
    ℹ duration_ms 99.835791

- eval: E7
  run_id: minted-che-nguon-chua-khoa-anh-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung (chung với E9)
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E9
  run_id: minted-che-nguon-chua-khoa-anh-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung (chung với E7)
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E8
  run_id: minted-che-nguon-chua-khoa-anh-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_do
  verified_at: 2026-12-11T05:40:50Z
  output: |
    lệnh: psql đọc source_registry từ oneinvest_may_thu, đưa vào node pipeline/tests/che-chua-khoa-anh-do.mjs --n 200000
    chiều đỏ resource_record_key: 1/1

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-11T05:40:50Z
  ghi chú: lệnh suite không gắn eval nào và chạy ra kết quả đỏ. Ca đỏ là «AC-3 không còn khuôn cũ» ở scripts/entrypoint-symlink.test.mjs:134. Nó báo «AC-3 còn lối vào khuôn cũ: pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs».

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_that-r1
  exit_code: chưa có (lệnh đang chạy nền, PID 15059, chưa kết thúc)
  verified_at: 2026-12-11T05:40:50Z
  ghi chú: BLOCKED. Chưa có kết quả cuối, đây là trạng thái tạm.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-11T05:40:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Mọi eval ghi `baseline: n-a`.

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): []

## Variance

none — không eval nào chạy nhiều lần (mọi eval có một lần chạy, xác định).

## Judgment

Không có judgment item. Cả chín eval đều là test hoặc script chạy máy, và không có panel judge nào được đề xuất.

## Iterations

Round 1: E3 đỏ. Ca «ACT-AC-1 tệp lùi về đúng schema trước 157» và ca «AC2-AC-3 chiều đỏ» đều đỏ. Lệnh suite pipeline_a đỏ ở ca «AC-3 không còn khuôn cũ». Lệnh suite pipeline_that còn đang chạy nền nên verdict là BLOCKED, chờ kết quả rồi chạy lại.
