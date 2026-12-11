---
schema_version: 2
feature_slug: che-nguon-chua-khoa-anh
verdict: BLOCKED
failed_evals: ["E3"]
reason: |
  Hai lệnh suite hồi quy không chạy xong nên không có kết quả để chấm.
  (1) `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'`: lệnh chạy nguyên văn bị công cụ chuyển sang nền sau 600s (task br3nqbqlg), chưa có dòng kết thúc. Các lần kiểm sau bị chặn bởi quy tắc sleep trong Bash nên chưa theo dõi được tới khi xong. Cần chạy lại, hoặc đợi kết quả từ tệp /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/a23ea68e-a4c8-4c13-bbfe-5d0145c682bb/tasks/br3nqbqlg.output.
  (2) `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'`: lệnh chạy quá 30 phút chưa xong (đang chạy 37:55 phút ở lần kiểm cuối); evals.yaml không có khai báo long_running cụ thể cho lệnh này (mặc định vàng). Không phải bị công cụ giết: lệnh được chuyển sang nền, tiến trình vẫn sống (pid 52902). Không kill, không chạy lại. Lưu ý: lệnh được ghim cham1-ac2 trong khi cwd của phiên là cham1-da13b/app; đã chạy đúng nguyên văn như yêu cầu.
  Ngoài ra E3 đỏ (xem bảng), và suite app_ui đỏ ngoài eval (xem Lệnh suite).
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1ad935cd6befc2380f18dd029679adcb8f4215c7
human_signoff:
---

# Evidence Report: che-nguon-chua-khoa-anh

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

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
  run_id: minted-che-nguon-chua-khoa-anh-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (một lần chạy, đạt)
    ℹ duration_ms 210.096917

- eval: E2
  run_id: minted-che-nguon-chua-khoa-anh-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (cùng lần chạy với E1)
    ℹ duration_ms 210.096917

- eval: E3
  run_id: minted-che-nguon-chua-khoa-anh-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_act --chay node --test --test-concurrency=1 pipeline/scripts/anh-cong-khai.itest.mjs
    ✔ AC2-AC-3 lệnh dựng sinh lại theo từ điển của DB: chuỗi trúng tên nguồn bị bỏ, dòng ghi khoá và tên tệp sạch
    ✔ AC2-AC-3 chiều đỏ: bản sao lệnh dựng không truyền từ điển thì dòng ghi trùng tên nguồn, soát nêu cột
    ✔ AC2-AC-3 đi trọn vòng: từ điển lớn dần sau khi sinh — câu đọc của đồng bộ, bước che và bộ chặn giữ hai ô từng byte
    ℹ tests 22 · pass 21 · fail 1 · skipped 0
    ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau
      AssertionError: ACT-AC-1: thước mù — 157 không đổi dấu (tệp pipeline/scripts/anh-cong-khai.itest.mjs dòng 116, operator notStrictEqual)
    Ca ACT-AC-1 là ca của AC1 trong cùng tệp; expected của E3 đòi mọi ca ACT-AC-* vẫn ok, nên E3 đỏ.

- eval: E4
  run_id: minted-che-nguon-chua-khoa-anh-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (cùng lần chạy với E1)
    ℹ duration_ms 210.096917

- eval: E5
  run_id: minted-che-nguon-chua-khoa-anh-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (cùng lần chạy với E1)
    ℹ duration_ms 210.096917

- eval: E6
  run_id: minted-che-nguon-chua-khoa-anh-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node --test pipeline/tests/che-chua-khoa-anh.test.mjs (cùng lần chạy với E1)
    ℹ duration_ms 210.096917

- eval: E7
  run_id: minted-che-nguon-chua-khoa-anh-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E8
  run_id: minted-che-nguon-chua-khoa-anh-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_do
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: đọc source_registry của DB máy thu, đưa vào node pipeline/tests/che-chua-khoa-anh-do.mjs --n 200000
    chiều đỏ resource_record_key: 1/1

- eval: E9
  run_id: minted-che-nguon-chua-khoa-anh-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T06:29:16Z
  output: |
    Lệnh: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung (cùng lần chạy với E7)
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-11T06:29:16Z
  # Đỏ, không gắn eval. Ca PB22-AC-2 (tests/trang-tin-nhieu-ten.test.tsx) lỗi hạ tầng của Postgres: «could not resize shared memory segment ... No space left on device» (mã 53100, dsm_impl.c).

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_a-r2
  exit_code: 1
  verified_at: 2026-12-11T06:29:16Z
  # Không chạy xong (BLOCKED): bị chuyển sang nền sau 600s, chưa có kết quả. Giá trị exit_code là bản ghi của máy, không phải kết quả của bộ test.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_that-r2
  exit_code: 1
  verified_at: 2026-12-11T06:29:16Z
  # Không chạy xong (BLOCKED): quá 30 phút, tiến trình còn sống (pid 52902), không kill, không chạy lại. Giá trị exit_code là bản ghi của máy, không phải kết quả của bộ test.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-11T06:29:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này (evals.yaml không đổi từ lần baseline cuối). Field baseline của từng eval ghi n-a.

Eval không phân biệt (xanh cả hai phía): không có.

## Variance

none — mọi eval chạy một lần, không eval nào có pass_rate lẫn.

## Iterations

Round 1: lịch sử round cũ được thay trọn bằng round này, đầu vào round 2 không mang chi tiết.
Round 2: E3 đỏ — ca ACT-AC-1 của AC1 trong cùng tệp itest không đạt («thước mù — 157 không đổi dấu»); suite app_ui đỏ do cạn đĩa của Postgres (ngoài eval); pipeline_a và pipeline_that không chạy xong nên BLOCKED. Cần chạy lại hai suite dài với timeout công cụ lớn hơn và xử lý ca ACT-AC-1.
