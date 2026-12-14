---
schema_version: 2
feature_slug: s01-bat-lich-can-da-roi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 61a97ef433fb12426eaaf54c90c8bae83d270563
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: s01-bat-lich-can-da-roi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9a | AC-9 | test | PASS |

không chạy theo hồ sơ: E7, E9b, E9c (E9b, E9c thay bằng soát M5 — mục «Suite pipeline trên M5» dưới)

## Evidence

- eval: E1
  run_id: minted-s01-bat-lich-can-da-roi-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cd collector && npm run check && npm test
    ℹ duration_ms 75394.585833

- eval: E3
  run_id: minted-s01-bat-lich-can-da-roi-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E5
  run_id: minted-s01-bat-lich-can-da-roi-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E9a
  run_id: minted-s01-bat-lich-can-da-roi-E9a-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_collector
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy collector với E1 (npm run check && npm test)
    ℹ duration_ms 75394.585833

- eval: E2
  run_id: minted-s01-bat-lich-can-da-roi-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_nap_lich
  verified_at: 2026-12-08T08:33:44Z
  output: |
    node --test pipeline/tests/import-s01-lich.test.mjs
    ℹ duration_ms 85.620917

- eval: E2b
  run_id: minted-s01-bat-lich-can-da-roi-E2b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T08:33:44Z
  output: |
    BAN-THO OK

- eval: E4
  run_id: minted-s01-bat-lich-can-da-roi-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_ban_tho
  verified_at: 2026-12-08T08:33:44Z
  output: |
    cùng lượt chạy probe ban-tho.mjs với E2b
    BAN-THO OK

- eval: E6
  run_id: minted-s01-bat-lich-can-da-roi-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_dot_bien
  verified_at: 2026-12-08T08:33:44Z
  output: |
    DOT-BIEN-ZC28 OK

- eval: E8
  run_id: minted-s01-bat-lich-can-da-roi-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc28_pham_vi
  verified_at: 2026-12-08T08:33:44Z
  output: |
    PHAM-VI OK



### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-bat-lich-can-da-roi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T08:33:44Z

Lệnh fail không gắn riêng một eval: không có. Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` trên DB máy thu (lượt 2) huỷ một ca SLT-DC-7/9 quá 900 s — đỏ y vậy trên main, không ca nào chạm tệp ZC28; thay bằng soát M5 dưới (GS phán 08/12, sổ d-20261208T105439Z-7).

### Suite pipeline trên M5 (vòng 2b)

E9b (`cd pipeline && npm test`) và E9c (suite pipeline_that) khai `status: not-run` ở máy thu, thay bằng soát M5 job pipeline (`soat-m5`, bản clone sạch, DB lượt) trên đúng `verified_commit`, đối chứng cùng lệnh trên main. Khuôn đạt giữ nguyên: tập ca trượt trên nhánh bằng tập ca trượt trên main.

| Bản | Commit | run_id | Kết quả |
|---|---|---|---|
| nhánh | 61a97ef433fb12426eaaf54c90c8bae83d270563 | 61a97ef43-20261208T173710 | xanh · pass 1410/1520 · fail 0 · bỏ qua 110 · huỷ 0 |
| main (đối chứng) | b60a472c4228c2cffb166b76205891cbd07d6950 | b60a472c4-20261208T173711 | xanh · pass 1406/1515 · fail 0 · bỏ qua 109 · huỷ 0 |

Tập ca trượt: nhánh rỗng, main rỗng — bằng nhau. Nhánh thêm 5 ca: 4 ca nạp lịch S01 (pipeline/tests/import-s01-lich.test.mjs) và 1 ca bỏ qua có điều kiện «nhánh không sửa bộ đọc hay transform của S03, S05 — cần DATABASE_URL trỏ DB của lượt». Giới hạn: ca SLT-DC chỉ chạy trên DB máy thu nên bị bỏ qua ở M5.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), ngoại trừ các eval không đo được baseline ở dưới.

Baseline không đo:
- cd collector && npm run check && npm test: exit 127 — lệnh/script không tồn tại ở chỗ đúng (command not found) — HẠ TẦNG CHẬM, không phải sản phẩm đo
- node --test pipeline/tests/import-s01-lich.test.mjs: bỏ qua baseline: tệp pipeline/tests/import-s01-lich.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/dot-bien.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs: bỏ qua baseline: tệp _acceptance/s01-bat-lich-can-da-roi/probes/pham-vi.mjs có ở cây đang kiểm nhưng chưa có ở merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lượt đều đồng nhất (không eval nào chạy nhiều hơn một lượt)

## Iterations

Round 1: E9c (lệnh trùng chuỗi suite pipeline_that) chạy quá 30 phút, BLOCKED; thêm eval E9c để khai long_running.
Round 2: E9c vẫn trượt — ca SLT-DC-7/SLT-DC-9 quá hạn 900 giây trên DB máy thu và một ca bị huỷ; E9b (cd pipeline && npm test) vượt thời lượng khai nên BLOCKED. Các eval AC-1 đến AC-8 và E9a xanh. Trả về để đối chứng tập ca trượt với origin/main cùng DB lượt, rồi chạy lại với thời gian chờ dài hơn.
Round 2b (08/12, GS phán): E9b, E9c khai không chạy trên máy thu, thay bằng soát M5 job pipeline trên 61a97ef43 đối chứng main b60a472c4 — cả hai fail 0, tập ca trượt bằng nhau (rỗng). Lượt 2 không tính vòng (đỏ do hạ tầng, main đỏ y vậy).
