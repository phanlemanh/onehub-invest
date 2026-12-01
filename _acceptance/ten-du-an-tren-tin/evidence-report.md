---
schema_version: 2
feature_slug: ten-du-an-tren-tin
verdict: REJECT
failed_evals: [E13, E7]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cafbaa034726643c2931c33fd662a711637d0511
human_signoff:
---

# Evidence Report: ten-du-an-tren-tin

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | FAIL |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-9 | script | PASS |
| E13 | AC-6 | test | FAIL |

không chạy theo hồ sơ: E12

Lệnh fail không gắn eval: không có. Hai lệnh fail đều gắn eval (E13 và E7).

## Evidence

- eval: E1
  run_id: minted-ten-du-an-tren-tin-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_vt0 --chay node --import tsx --test --test-concurrency=1 tests/ten-du-an-tren-tin.test.tsx
    ℹ duration_ms 2354.275875

- eval: E2
  run_id: minted-ten-du-an-tren-tin-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E6)
    ℹ duration_ms 2354.275875

- eval: E3
  run_id: minted-ten-du-an-tren-tin-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E6)
    ℹ duration_ms 2354.275875

- eval: E4
  run_id: minted-ten-du-an-tren-tin-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E6)
    ℹ duration_ms 2354.275875

- eval: E5
  run_id: minted-ten-du-an-tren-tin-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E6)
    ℹ duration_ms 2354.275875

- eval: E6
  run_id: minted-ten-du-an-tren-tin-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E6)
    ℹ duration_ms 2354.275875

- eval: E7
  run_id: minted-ten-du-an-tren-tin-E7-r1
  exit_code: 1
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-01T17:27:13Z
  screenshot: evidence/E7-step1.png
  observed: |
    E7-step1.png (1280 light, 3-column grid): the cards with a project show the location line as «Vinhomes Smart City · Tây Mỗ, Hà ...», ending in an ellipsis. «Hà Nội» is cut and the street is not visible. Cards without a project show «Tây Mỗ, Hà Nội · Đường Hữu Hưng» in full.
    E7-step2.png (390 dark, single column): the line is cut earlier, to «Vinhomes Smart City · Tây ...» and «Tây Mỗ, Hà Nội · Đường Hữu ...». The page has no horizontal scroll (390 and 390).
    E7-step3.png: Thông số shows Loại hình Căn hộ, Diện tích 28 m², Phòng ngủ 1, «Toà · theo tin đăng S105», Đường Đại Mỗ, Dự án Vinhomes Smart City, Phường Tây Mỗ, Thị trường Thành phố Hà Nội. The word «Block» does not appear.
    E7-step4.png: Thông số has Loại hình Nhà riêng, Diện tích 114 m² and a single row «Thị trường Tỉnh Hưng Yên».
    Result: the card line fails «đọc được» and «thị trường không bị cắt trước đường». The Trang tin frames match.
  network_observed: n-a (driver)
  output: |
    PASS 1280 px: dòng vị trí có trong DOM «Vinhomes Smart City · Tây Mỗ, Hà Nội · Đại Mỗ».
    FAIL 1280 px: trên màn dòng đó thành «Vinhomes Smart City · Tây Mỗ, Hà ...»; span scrollWidth 294 so với clientWidth 229 trong thẻ 3 cột, đường «Đại Mỗ» bị cắt; cả 8 thẻ có tên dự án đều bị cắt.
    FAIL 390 px dark: không cuộn ngang, nhưng dòng dự án đo 294 so với 187; tên thị trường bị cắt, đường không hiện.
    PASS Trang tin offer_56946fa5abda1f91 và Trang tin cấp thị trường offer_f67c7a2749dec532 đủ dòng, không còn chữ «Block».

- eval: E8
  run_id: minted-ten-du-an-tren-tin-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt0_dem_may_thu
  verified_at: 2026-12-01T17:27:13Z
  output: |
    cd app && node --import tsx ../_acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts
    KHỚP: lệch 0 ở mọi ô

- eval: E9
  run_id: minted-ten-du-an-tren-tin-E9-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-01T17:27:13Z
  output: |
    node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    typecheck và lint sạch

- eval: E10
  run_id: design-gate-265bc7f6b6
  exit_code: 0
  baseline: green
  verifier: config:executors.design.vt0_gate
  verified_at: 2026-12-01T17:27:13Z
  output: |
    design gate chạy trên offer-card.tsx và offer-body.tsx, mỗi lần PASS, không P0

- eval: E11
  run_id: minted-ten-du-an-tren-tin-E11-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-01T17:27:13Z
  output: |
    design-floor-s4 --root . không báo hex thô mới

- eval: E13
  run_id: minted-ten-du-an-tren-tin-E13-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T17:27:13Z
  output: |
    node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ skipped 12, duration_ms 636695
    Ca đỏ: tests/trang-chi-tiet-tin.test.tsx, TCT-AC-2-ve «ma trận thông số của thân trang», Căn hộ sale đủ: nhãn và giá trị sai.
    Thực tế có thêm 'Thị trường': 'Hà Nội' và 'Toà · theo tin đăng': 'B2'; test cũ còn kỳ vọng nhãn Block: 'B2' và không có dòng Thị trường.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ten-du-an-tren-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ten-du-an-tren-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T17:27:13Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, chứng minh harness chứ không chứng minh feature; cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý):
- E9 (typecheck và lint app)
- E10 (design gate hai tệp giao diện)
- E11 (sàn thiết kế M1)

Baseline khong do:
- cd app && bash ../db/db-thu.sh oneinvest_suite_vt0 --chay node --import tsx --test --test-concurrency=1 tests/ten-du-an-tren-tin.test.tsx: bo qua baseline: tep app/tests/ten-du-an-tren-tin.test.tsx co o cay dang kiem nhung chua co o merge-base 16a587f492b7bf63f15c12ee46fe8eb3ad11e414 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 16a587f492b7bf63f15c12ee46fe8eb3ad11e414 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Judge

Không có judgment item và không có hội đồng chấm trong vòng này.

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định)

## Iterations

Round 1: E7 và E13 failed. E7: dòng vị trí của thẻ có dự án bị cắt (294 so với 229 ở 1280 px; 294 so với 187 ở 390 px), thị trường bị cắt trước đường. E13: test cũ TCT-AC-2-ve trong trang-chi-tiet-tin.test.tsx còn kỳ vọng nhãn Block và chưa có dòng Thị trường, nên đỏ sau khi đổi nhãn và thêm dòng. Returned to implementation.
