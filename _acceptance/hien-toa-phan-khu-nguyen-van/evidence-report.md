---
schema_version: 2
feature_slug: hien-toa-phan-khu-nguyen-van
verdict: BLOCKED
failed_evals: ["E1","E2","E3"]
reason: "E9 (probes/do-may-thu.mts) vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT. Bộ pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that) chạy quá 30 phút chưa xong (bắt đầu khoảng 20:15, hết mốc 20:45 giờ VN, pid 61074), chưa có dòng __EXIT nên không kết luận được; evals.yaml chỉ khai long_running: 20 cho E9, bộ pipeline_that chịu trần mặc định 30 phút, cần khai long_running cho eval chạy pipeline_that. Cách gỡ là chạy lại với thời lượng dài hơn, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c39e751b040cc992d6b06917f51b22d0f49d632e
human_signoff:
---

# Evidence Report: hien-toa-phan-khu-nguyen-van

Round 3. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | BLOCKED |
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-hien-toa-phan-khu-nguyen-van-E1-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Lệnh chung E1, E2, E3: bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs
    tests 11, pass 10, fail 1.
    Ca đỏ: PL37-AC-3 tin gắn mức toà, mức vùng giữ NULL; xung đột và chưa gắn được điền (pipeline/tests/nguyen-van-theo-tin.itest.mjs:149).
    Lỗi: SAVEPOINT can only be used in transaction blocks (mã 25P01, tại itest.mjs:178).
    Ca đối chứng đỏ PL37-AC-3 (bản sao điền cả tin đã gắn bị bắt) xanh.

- eval: E2
  run_id: minted-hien-toa-phan-khu-nguyen-van-E2-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Cùng lệnh với E1 (một lệnh phủ E1, E2, E3). Lệnh trả mã lỗi vì ca AC-3 đỏ, nên cả ba eval của lệnh bị tính đỏ.

- eval: E3
  run_id: minted-hien-toa-phan-khu-nguyen-van-E3-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Cùng lệnh với E1. Ca AC-3 đỏ do SAVEPOINT ngoài khối giao dịch (25P01) ở itest.mjs:178 sau 152 giây; phần băm trước và sau và block_raw của ca chưa được kết luận.

- eval: E4
  run_id: minted-hien-toa-phan-khu-nguyen-van-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_sync
  verified_at: 2026-12-02T12:48:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs
    duration_ms 294.174292
    __EXIT=0

- eval: E5
  run_id: minted-hien-toa-phan-khu-nguyen-van-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Lệnh chung E5 đến E8: cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx
    duration_ms 2058.10925
    __EXIT=0

- eval: E6
  run_id: minted-hien-toa-phan-khu-nguyen-van-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Cùng lệnh với E5, __EXIT=0.

- eval: E7
  run_id: minted-hien-toa-phan-khu-nguyen-van-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Cùng lệnh với E5, __EXIT=0.

- eval: E8
  run_id: minted-hien-toa-phan-khu-nguyen-van-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T12:48:43Z
  output: |
    Cùng lệnh với E5, __EXIT=0.

- eval: E9
  run_id: minted-hien-toa-phan-khu-nguyen-van-E9-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pl37_dem_may_thu
  verified_at: 2026-12-02T12:48:43Z
  output: |
    cd app && node --import tsx ../_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts
    Lệnh vượt thời lượng khai (long_running), chờ trả __QUA_HAN, chưa có dòng __EXIT; không kết luận PASS hay FAIL.
    Dòng cuối thấy được: điền: toà 1375 · phân khu 458 · luật hỏng (bỏ giá-trị-trong-trích) toà ≥ 1480

- eval: E10
  run_id: minted-hien-toa-phan-khu-nguyen-van-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-02T12:48:43Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (1280 sáng, offer_4d29...): Thông số có "Toà · theo tin đăng" = S1, không dòng Phân khu, Dự án Vinhomes Smart City, Phường Tây Mỗ; đúng. step2 (1280, offer_073c...): "Phân khu · theo tin đăng" = Sapphire 3, không dòng Toà; đúng. step3 (390 tối, offer_403d...): cả "Toà · theo tin đăng" L311 và "Phân khu · theo tin đăng" Lumiere Orient Pearl, mỗi dòng một lần, một cột, không tràn ngang (390/390); đúng. step4 (1280, offer_c810...): Thông số chỉ Loại hình, Diện tích, Phòng ngủ, Thị trường; không dòng Toà hay Phân khu; đúng. step5 (1280, offer_324b...): dòng "Toà" = ZR1 (tên Danh bạ, không hậu tố "theo tin đăng"), Dự án Vinhomes Ocean Park 1, Phường Gia Lâm; đúng. Chip "1 Insight" của dev overlay hiện trên ảnh, không thuộc app.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-hien-toa-phan-khu-nguyen-van-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T12:48:43Z
  output: |
    node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-02T12:48:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-02T12:48:43Z
  # Lệnh không gắn eval nào. Ca đỏ: CGB-AC-3 (tests/can-gia-tot-biet-can.test.tsx), lỗi cột building_name_post không tồn tại (mã 42703) ở dungCloud, dòng 140.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-02T12:48:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-02T12:48:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_that-r3
  exit_code: 1
  verified_at: 2026-12-02T12:48:43Z
  # Chưa có dòng __EXIT; lệnh chạy quá 30 phút, không kết luận PASS hay FAIL (xem reason ở frontmatter).

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-02T12:48:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-02T12:48:43Z

## Judge panels

Không có panel đề xuất cho round này.

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này. Mọi block eval ghi baseline: n-a (round này không đo).

Eval không phân biệt (xanh cả trên HEAD lẫn baseline, chứng minh harness chứ không chứng minh feature): E11 (lệnh typecheck và lint của app). Viết lại để assert hành vi mới, hoặc xác nhận là regression-guard có chủ ý.

Baseline không đo: toàn bộ round 3 (evals.yaml không đổi từ lần đo baseline cuối ở round 1).

## Variance

none — mọi eval chạy một lần, deterministic.

## Iterations

Round 1: BLOCKED. E1 đến E11 xanh; pipeline_a và pipeline_b đỏ lỗi 42P16 trên view sale_offers; app_ui và pipeline_that chưa xong.
Round 2: BLOCKED. E1 đến E4 đỏ (AC-3 tin xung đột không được điền; AC-4 bắt DROP trong nap-070); app_ui đỏ; pipeline_that chưa xong. Trả về triển khai (commit c39e751b0).
Round 3: BLOCKED. E4 đến E8, E10, E11 xanh. E1, E2, E3 đỏ chung một lệnh (ca AC-3 lỗi SAVEPOINT ngoài giao dịch, 25P01). E9 vượt thời lượng khai. pipeline_that chạy quá 30 phút chưa xong. app_ui đỏ ở CGB-AC-3 (thiếu cột building_name_post trên lược đồ test cũ).
