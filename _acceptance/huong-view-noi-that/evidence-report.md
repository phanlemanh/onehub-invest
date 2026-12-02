---
schema_version: 2
feature_slug: huong-view-noi-that
verdict: REJECT
failed_evals: [E8]
reason: "E8 FAIL: số phủ không nằm trong từng ô, số cạnh lựa chọn khác số căn lọc ra, sheet không hiện bốn đặc điểm; SUITE:app_ui thoát 1 (bốn ca CG19, thiếu bảng trên DB mẫu M5, chưa chạy lại) — xem Iterations"
verified_by: phiên chấm M5 (M5.MS5c), chạy tuần tự trên M5 theo lời GS 02/12 (không qua s4-args/Workflow); E8, E10 do tác tử chấm mở mới
enforcement_mode: strict
bypass_used: false
verified_commit: 8c138374aca0a2a5cd34408cb783c748d8da093e
human_signoff:
---

# Evidence Report: huong-view-noi-that

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | FAIL |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | judgment | PASS |
| E10b | AC-10 | script | PASS |
| E10c | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-huong-view-noi-that-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-02T19:09:27Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 400714.284167

- eval: E2
  run_id: m5-huong-view-noi-that-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-02T19:16:18Z
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 55.787667

- eval: E3
  run_id: m5-huong-view-noi-that-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-02T19:16:18Z
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 55.787667

- eval: E4
  run_id: m5-huong-view-noi-that-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-02T19:09:27Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 400714.284167

- eval: E5
  run_id: m5-huong-view-noi-that-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-02T19:16:18Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 14580.978583

- eval: E6
  run_id: m5-huong-view-noi-that-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-02T19:16:18Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 14580.978583

- eval: E7
  run_id: m5-huong-view-noi-that-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-02T19:16:18Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 14580.978583

- eval: E7b
  run_id: m5-huong-view-noi-that-E7b-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_sync
  verified_at: 2026-12-02T19:16:43Z
  output: |
    ℹ tests 32
    ℹ suites 0
    ℹ pass 32
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 85.754583

- eval: E8
  run_id: m5-huong-view-noi-that-E8-r3
  verdict: FAIL
  baseline: n-a
  verifier: cham-ui mở mới, ego lite qua e8.localhost (đường hầm tới dev server chỉ nghe ở địa chỉ cầu M5), sha 8c138374a
  verified_at: 2026-12-02T19:45:00Z
  output: |
    Sáu ảnh evidence/E8-step1..6.png; bước 4, 6 PASS; bước 1, 2, 3, 5 FAIL.
    Lệch 1: bốn số phủ nằm chung một dòng dưới các ô, trái design dòng 93, 111 («Trong mỗi ô») và chữ E8.
    Lệch 2: số cạnh lựa chọn khác số căn lọc ra — Đủ nội thất 1.068/1.095, Nhà trống 22/23, Hồ 20/23, Thành phố 23/27, Sông 51/59, Đông 53/55.
    Lệch 3: sheet không hiện View, Hướng, Nội thất, Pháp lý nên bước 3 không kiểm được từng dòng.
    Lệch 4 (nghi, chưa chứng): một dòng có «Lake View» trong tên dự án.
    390 px: scrollWidth 390 ≤ 390; các ô xếp ba dòng; cả thanh cao 208 px; chữ không cắt.

- eval: E9
  run_id: m5-huong-view-noi-that-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_do
  verified_at: 2026-12-02T19:16:43Z
  output: |
    ℹ tests 1
    ℹ suites 0
    ℹ pass 1
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 2608.471041

- eval: E10
  run_id: m5-huong-view-noi-that-E10-r3
  verdict: PASS
  baseline: n-a
  verifier: cham-doc mở mới, chỉ đọc ba tệp đầu vào ở 8c138374a
  verified_at: 2026-12-02T19:28:00Z
  output: |
    Sáu điều kiện ADR-0011 đủ; năm mã khớp mục 4 của design §3; «Pháp lý» ở CONTEXT.md đủ năm phần.
    Băm đầu vào sha256: aee1644bfb7ed51ee92315f753443989b010d17a1a20ab1b5a56614349bd47f0 pipeline/mappings.yaml; 540d7f625941247abf1922ba191fd9722833e6816e6f927599f28b42bffb2c8e CONTEXT.md; d0ab31d59573f4d1d80ec871e3251c6b2d10f38de41024f2b221e3dedc8fd9b7 docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md

- eval: E10b
  run_id: m5-huong-view-noi-that-E10b-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vocab_check
  verified_at: 2026-12-02T19:26:15Z
  output: |
    vocab --check: 5/5 đích khớp sổ

- eval: E10c
  run_id: m5-huong-view-noi-that-E10c-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-02T19:09:27Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 400714.284167

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-huong-view-noi-that-SUITE-agent-r3
  exit_code: 0
  verified_at: 2026-12-02T17:56:25Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 5.0′ · tải lúc bắt đầu 6.59
  chon: chạy agent — đổi agent/src/vocab.generated.ts (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-huong-view-noi-that-SUITE-app-r3
  exit_code: 0
  verified_at: 2026-12-02T18:01:26Z
  so_ca: không in số ca node:test (xem log) · 0.3′ · tải lúc bắt đầu 6.72
  chon: chạy app — đổi CONTEXT.md (+28 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-huong-view-noi-that-SUITE-app_ui-r3
  exit_code: 1
  verified_at: 2026-12-02T18:01:43Z
  so_ca: 1410 ca, qua 1391, đỏ 4, bỏ qua 15 · 10.3′ · tải lúc bắt đầu 6.72
  chon: chạy app_ui — đổi CONTEXT.md (+28 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_a-r3
  exit_code: 0
  verified_at: 2026-12-02T18:13:01Z
  so_ca: 495 ca, qua 474, đỏ 0, bỏ qua 21 · 4.9′ · tải lúc bắt đầu 8.44
  chon: chạy pipeline_a — đổi CONTEXT.md (+29 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_b-r3
  exit_code: 0
  verified_at: 2026-12-02T18:17:56Z
  so_ca: 914 ca, qua 912, đỏ 0, bỏ qua 2 · 2.2′ · tải lúc bắt đầu 6.23
  chon: chạy pipeline_b — đổi CONTEXT.md (+29 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_that-r3
  exit_code: 0
  verified_at: 2026-12-02T18:20:11Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 49.2′ · tải lúc bắt đầu 7.06
  chon: chạy pipeline_that — đổi db/migrations/156_huong_view_noi_that.sql (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-huong-view-noi-that-SUITE-ui_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-02T19:09:26Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 7.54
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+9 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-huong-view-noi-that-SUITE-portal_static-r3
  exit_code: 0
  verified_at: 2026-12-02T19:09:26Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 7.54
  chon: chạy portal_static — đổi app/src/components/ops/deals-grid.tsx (+8 tệp trong vùng)

## Known limits

- Lượt chấm chạy tuần tự trên M5 bằng script node (lời GS 02/12: không gọi s4-args hay Workflow từ Mac mini). Hội đồng (E10) và lượt
  soát giao diện (E8) là tác tử mở mới, dựng tay; vòng soi lỗi của Workflow `acceptance-verify.js` không chạy.
- Hướng và pháp lý của tin bán S03 (4,0% và 13,1%) dưới 20%: giới hạn đã biết, Mạnh chọn lối (a) 02/12; đọc bằng model là hàng CG12m.
- Chưa chứng trên M5: ba ca AC-2 của `nhan-bai-s03` (chạy lẻ, thiếu tập audit ở research-local); các ca PX1 của `pipeline_a` bỏ qua
  vì DB của lượt không có 34 thị trường thật.
- `cham-tuan-tu.mjs` thoát 0 kể cả khi có lệnh đỏ: kết quả lấy từ mã từng lệnh trong `ket-qua.json`, đã đối chiếu `__EXIT` và số fail
  trong log của cả 14 lệnh. Số E9 đo ở tải 9,7 trước vòng 3 chỉ để tham khảo, không nằm trong báo cáo này.

## Ngoài hợp đồng

## Analyst

App_ui thoát 1: bốn ca của `deals-cloud-tai-cham.test.tsx` (CG19-AC-1 hai ca, CG19-AC-2 hai ca), cùng thông điệp «cụm không dựng từ
migration của nhánh: thiếu offer_inferred_price_range». DB mẫu `oneinvest` trên M5 thiếu ba bảng (truy vấn chỉ đọc, GS và phiên này cùng
thấy). Cùng tệp test ấy chạy riêng trên cụm dùng một lần: 6/6, bỏ qua 0. Chưa chạy lại app_ui sau khi M5 có bảng. Log đỏ đầu giữ ở M5.
E8 là lệch của sản phẩm so với thiết kế, không phải lỗi môi trường. `reuse-plan.md` có ghi «một dòng text-xs dưới thanh lọc», nhưng tệp
đó viết bổ sung ở S3, sau khi thiết kế đã duyệt, nên không thay được thiết kế.
E8 bị chặn ba lần trước khi chấm đủ (phiên đăng nhập có sẵn ở localhost và 127.0.0.1; dev server webpack mất kiểu giao diện) — sổ
quyết định d-20261202T194723Z-29.

## Variance

none — mỗi lệnh chạy một lần trong vòng.

## Iterations

Round 1 (M5, `2ff248c961e98754388a7869f3699856992d68d1`): dừng sau năm suite; app_ui, pipeline_a, pipeline_b đỏ; eval chưa chạy. REJECT.

Round 2 (M5, `2610ac09d05c55a71ca9ff5b972e05a2533c22a7`): app_ui, pipeline_a, hvn_db (E1, E4, E10c), hvn_app (E5, E6, E7) thoát 1,
hvn_do (E9) thoát 2. REJECT.

Lượt bị dừng (`6a56b4383`, 17:20:55Z–17:21:31Z 02/12): chưa lệnh chấm nào chạy; GS phán không tính là một lượt chấm.

Round 3 (M5, `8c138374aca0a2a5cd34408cb783c748d8da093e`, đã có main): 13/14 lệnh máy thoát 0; app_ui đỏ bốn ca thiếu bảng, chưa chạy
lại; E10 PASS; E8 FAIL. REJECT, failed_evals [E8].
