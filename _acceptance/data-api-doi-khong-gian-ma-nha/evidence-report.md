---
schema_version: 2
feature_slug: data-api-doi-khong-gian-ma-nha
verdict: BLOCKED
failed_evals: ["E6"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 42 phút chưa xong (bắt đầu 18:19, kiểm lúc 19:01 Asia/Ho_Chi_Minh) — vượt trần 30 phút mặc định cho long_running; chưa có dòng kết thúc. Lệnh đã được chuyển nền (task b081y8oqe, tệp đầu ra rỗng từ 18:19 tới 19:01). Không báo PASS hay FAIL. Khai long_running: <phút> cho eval trong evals.yaml để chạy lại hợp lệ. Không chạy lại lần 2 theo yêu cầu."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 013ce086e893094f9125f485b14af28b8495fb23
human_signoff:
---

# Evidence Report: data-api-doi-khong-gian-ma-nha

Vòng 3. Nội dung thay trọn vòng cũ; lịch sử các vòng nằm ở mục Iterations. Lệnh suite pipeline_that chưa kết thúc nên vòng này BLOCKED, và E6 (rào kho) đỏ thật ở cây HEAD.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (carry-forward từ vòng 1) |
| E2 | AC-2 | test | PASS (carry-forward từ vòng 1) |
| E3 | AC-3 | test | PASS (carry-forward từ vòng 1) |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | FAIL |
| E8 | AC-8 | judgment | Chờ người quyết (hội đồng đề xuất PASS) |
| E9 | AC-1 | test | PASS (carry-forward từ vòng 2) |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-khong-gian-ma-nha-E1-r1
  exit_code: 0
  verifier: config:executors.test.pb37_duc
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-data-api-doi-khong-gian-ma-nha-E2-r1
  exit_code: 0
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-data-api-doi-khong-gian-ma-nha-E3-r1
  exit_code: 0
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-data-api-doi-khong-gian-ma-nha-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_api
  verified_at: 2026-12-14T10:51:56Z
  output: |
    ℹ duration_ms 1461.167959

- eval: E5
  run_id: minted-data-api-doi-khong-gian-ma-nha-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T10:51:56Z
  output: |
    ℹ duration_ms 3237.4045

- eval: E6
  run_id: minted-data-api-doi-khong-gian-ma-nha-E6-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pb37_rao
  verified_at: 2026-12-14T10:51:56Z
  output: |
    ✖ PB37-AC-6 rào kho (3469.070584ms)
    ℹ tests 1
    ℹ pass 0
    ℹ fail 1
    AssertionError: Expected values to be strictly deep-equal:
    + actual:   [ 'PB37 mã cũ ngoài vùng lịch sử: docs/ops/cap-khoa-doi-tac.md:24' ]
    - expected: []
    at pipeline/tests/khong-gian-upi-rao.test.mjs:136

- eval: E9
  run_id: minted-data-api-doi-khong-gian-ma-nha-E9-r2
  exit_code: 0
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-14T07:06:01Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  judged_by: hội đồng ba lăng kính (đề xuất, chưa có người chốt)
  verdict: PASS
  rationale: Hồ sơ ap-may-thu.md có đủ năm thứ (lệnh áp, số chạy thử, sao lưu, cách lùi, lệnh kiểm sau); bước ghi cloud cần lời riêng của Mạnh.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override:  # chi nguoi ghi

Hội đồng E8 đề xuất PASS, ba lăng kính:
- domain-correctness: PASS — Hồ sơ có đủ năm thứ. Lệnh áp gồm migration 172 và một lượt sync-cloud, từ main sau gộp, trong khung 22:15–23:55 ngoài khung chạy đêm, và nêu sync định kỳ tự mang giá trị mới lên cloud. Bảng số chạy thử khớp `chay-thu.json`; có sao lưu (lệnh, nơi lưu, `shasum`); `lui.sql` đảo đúng ba UPDATE (substr 16 và 14, replace ngược, cùng điều kiện field) và dựng lại hai CHECK cũ; lệnh kiểm sau đếm tiền tố cũ bằng 0 và số dòng bằng trước trên máy thu và hai bảng cloud. Hồ sơ cũng ghi bước ghi cloud cần lời riêng của Mạnh.
- operational-feasibility: PASS — ap-may-thu.md có đủ năm thứ và ghi rõ bước ghi cloud cần lời riêng của Mạnh. Lệnh áp gồm migration 172 và một lượt sync-cloud, áp từ origin/main sau gộp, trong khung 22:15–23:55 ngoài chạy đêm. Bảng số chạy thử khớp từng ô với chay-thu.json (938, 77.775, 77.775, 5.377, các view 7.253/30.745/938, 363 bảng, 11.702.525 dòng, 3,9 s và 3,4 s). Sao lưu có lệnh pg_dump và csv, thư mục `~/.local/share/onehub/sao-luu/pb37-<ngày>/` và `SHA256SUMS`. lui.sql đảo đúng ba UPDATE của 172 và dựng lại hai CHECK cũ; cloud lùi bằng một lượt sync. Lệnh kiểm sau có đếm tiền tố cũ bằng 0, số dòng view, số dòng cloud so với cloud-truoc.json. Chưa đối chiếu được chữ gốc của hai CHECK cũ trong migration 082 và 088 vì chúng không thuộc danh sách input.
- spec-alignment: PASS — Hồ sơ ap-may-thu.md có đủ năm thứ. Khung áp gồm migration 172 và một lượt sync-cloud, áp từ main sau gộp, trong khung 22:15–23:55 ngoài chạy đêm, và ghi lượt sync định kỳ kế tiếp tự mang giá trị mới lên cloud. Bảng số chạy thử khớp từng ô với probes/chay-thu.json. Mục 3 có lệnh sao lưu, nơi lưu và băm bằng SHA256SUMS. Mỗi câu UPDATE trong lui.sql đảo đúng câu của 172, cùng hai trigger; hai CHECK cũ được dựng lại và lùi cloud bằng một lượt sync. Mục 5 đếm tiền tố cũ bằng 0 và số dòng bằng trước trên máy thu cùng hai bảng cloud qua CLOUD_DEM. Hạn chế duy nhất: không đối chiếu được chữ của hai CHECK cũ với 082/088 vì hai tệp đó nằm ngoài danh sách input.

human_override của E8 để TRỐNG cho người quyết ở Cổng Bằng chứng.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_that-r3
  trạng thái: BLOCKED — lệnh nền chạy quá 42 phút, chưa có dòng kết thúc, không báo PASS hay FAIL
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-14T10:51:56Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh ở cả hai phía baseline (mọi baseline của vòng này đều là n-a, không có cơ sở kết luận eval không phân biệt).

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts test/khong-gian-upi.test.ts': bo qua baseline: tep data-api/test/khong-gian-upi.test.ts co o cay dang kiem nhung chua co o merge-base 5ab10e7c09732f107eba09d190276ed48530d265 — eval moi, chay tren code cu khong phan biet gi
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts: bo qua baseline: tep data-api/test/ten-vnre.test.ts co o cay dang kiem nhung chua co o merge-base 5ab10e7c09732f107eba09d190276ed48530d265 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs: bo qua baseline: tep pipeline/tests/khong-gian-upi-rao.test.mjs co o cay dang kiem nhung chua co o merge-base 5ab10e7c09732f107eba09d190276ed48530d265 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: suite pipeline_that chạy quá trần mặc định 30 phút của tác tử chấm (BLOCKED hạ tầng); E9 được khai sau đó để suite có long_running 90.
Round 2: REJECT chỉ vì E7 — lệnh chạy thử bản chép M5 từ chối đích trên Mac mini; E4, E5, E6, E9 xanh (E9: 30 ca dữ liệu thật, không ca nào đỏ), E1, E2, E3 giữ từ vòng 1. Sau vòng này Mạnh ký lại Cổng Phạm vi (10:33:55Z): AC-7 ra Known limits, E7 bỏ.
Round 3: E6 đỏ ở HEAD 013ce086e vì docs/ops/cap-khoa-doi-tac.md dòng 24 (kéo về từ PB36 qua lần lấy main) còn chuỗi tiền tố cũ ngoài VUNG_LICH_SU; suite pipeline_that chạy quá 42 phút chưa xong nên vòng BLOCKED. Cần sửa tài liệu hoặc VUNG_LICH_SU, và khai long_running cho eval pipeline_that rồi chấm lại.
