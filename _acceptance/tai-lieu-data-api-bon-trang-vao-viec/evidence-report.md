---
schema_version: 2
feature_slug: tai-lieu-data-api-bon-trang-vao-viec
verdict: REJECT
failed_evals: ["E11","E4"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9726fab328fcf77148f436cd1907f4099fe96db3
human_signoff:
---

# Evidence Report: tai-lieu-data-api-bon-trang-vao-viec

Round 1. Hai eval đỏ: E4 (trang Tra cứu vỡ khung ở 1280 px) và E11 (bộ test data-api đỏ vì bảng đường→lớp và bộ đếm truy vấn của khoá khách chưa theo bốn trang /docs).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | ui-check | FAIL |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | script | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | test | FAIL |
| E12 | AC-10 | judgment | chờ người chốt (hội đồng đề xuất PASS) |

## Evidence

- eval: E1
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E2
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E3
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E4
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E4-r1
  exit_code: 1
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-12T05:47:53Z
  screenshot: evidence/E4-reference.png   # các khung khác: E4-overview.png, E4-quickstart.png, E4-authentication.png
  observed: |
    E4-reference.png: thanh nav 4 mục, 'Tra cứu API' đậm và gạch chân. Dưới là khung Scalar có sidebar liệt 12 thao tác GET đủ (Health check ... Property: one unit by its opaque unitKey) và mục Models. Nội dung chính bị VỠ: tiêu đề 'OneHub Data API' xếp dọc từng chữ cái, mô tả 'Real estate data API' cũng dọc, phần giữa gần như trống, khác Expected (không vỡ khung). E4-overview.png: nav 4 mục, 'Tổng quan' được đánh dấu, tiêu đề Tổng quan, đoạn mô tả, khối địa chỉ gốc, bảng Bốn lớp dữ liệu đủ L0-L3, chữ rõ, không vỡ. E4-quickstart.png: nav giống hệt, 'Bắt đầu nhanh' đánh dấu, ba bước kèm khối curl, chữ rõ, không vỡ. E4-authentication.png: nav giống hệt, 'Xác thực' đánh dấu, các mục Gửi khoá, Giữ khoá bí mật, Lượt gọi mỗi ngày, Mã lỗi, chữ rõ, không vỡ.
  network_observed: clean
  output: |
    PASS N=12 (openapi.json paths: /health, /v1/markets, /v1/markets/{id}, /v1/markets/{id}/submarkets, /v1/listings, /v1/listings/{listingKey}, /v1/price-stats, /v1/coverage, /v1/properties, /v1/properties/lookup, /v1/properties/{upi}, /v1/properties/{upi}/units/{unitKey}).
    PASS M=12 trên /docs/reference (DOM id api-1/GET/<path> đủ 12 path, không path lệch; sidebar không có nhóm tag thu gọn, chỉ mục Models). M = N.
    PASS 0 nút thử gọi (không có button Test Request/Send/Try it; cấu hình hideTestRequestButton, hideClientButton).
    PASS /docs, /docs/quickstart, /docs/authentication, /docs/reference đều HTTP 200; cùng thanh nav 4 mục, mục đang xem có aria-current và gạch chân đậm.
    PASS 3 trang tĩnh chữ đọc được, không vỡ khung, scrollWidth=clientWidth=1280.
    FAIL /docs/reference ở 1280 px: vùng nội dung chính của Scalar vỡ khung. Tiêu đề h1 'OneHub Data API' rộng 21 px, cao 474 px, mỗi ký tự một dòng; mô tả 'Real estate data API...' cũng xếp dọc từng chữ. Đo bằng DOM, rộng 21.3 px, cao 474.6 px. Vi phạm 'chữ đọc được, không vỡ khung'.
    Ghi chú lệch steps: data-api không khởi động được nếu thiếu DATABASE_URL (throw ở db/client.ts), dùng DATABASE_URL giả 127.0.0.1:1 (chỉ env, không sửa tệp, trang không cần DB). Bộ dựng Scalar nạp từ cdn.jsdelivr.net. /docs/ (có dấu / cuối) trả 404, /docs mới đúng.
    Khung đã lưu: evidence/E4-reference.png, E4-overview.png, E4-quickstart.png, E4-authentication.png, E4-network.txt. Server :3471 đã tắt.

- eval: E5
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E6
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E7
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb29_bat_dau
  verified_at: 2026-12-12T05:47:53Z
  output: |
    bash scripts/data-api-docs-bat-dau-nhanh.sh
    ĐẠT không khoá: 401

- eval: E8
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E9
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T05:47:53Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ℹ duration_ms 706.198417

- eval: E10
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb29_ten_nguon
  verified_at: 2026-12-12T05:47:53Z
  output: |
    node scripts/data-api-docs-ten-nguon.mjs
    ĐẠT tên nguồn: 0/41 tên

- eval: E11
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E11-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-12T05:47:53Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    khoa-khach.test.ts:135 deepStrictEqual: actual có thêm 'GET /docs', 'GET /docs/*', 'GET /docs/authentication', 'GET /docs/quickstart', 'GET /docs/reference'; expected không có các dòng này
    ✖ PB14-AC-2 ma trận lớp 6 × 16
    AssertionError: PB14 bộ đếm truy vấn chết: GET /v1/properties (L0: 2, mở: 4) | PB14 bộ đếm truy vấn chết: GET /v1/properties (L0,L1: 2, mở: 4)
    3 !== 0 (khoa-khach.test.ts:219)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T05:47:53Z

### Judgment

- eval: E12
  judged_by: hội đồng judge (3 lens, fresh context)
  proposal: PASS
  rationale: Cả ba lens đề xuất PASS, không có ý kiến khác. Lưu ý của lens spec-alignment ghi bên dưới.
  votes:
    - domain-correctness: PASS — Trang Tổng quan dựng bảng L0–L3 trực tiếp từ DATA_LAYERS và ROUTE_LAYERS. Địa chỉ gốc lấy từ lời gọi, phiên bản là API_VERSION (app.ts truyền vào `ganTrangDocs(app, API_VERSION)`), và trang dẫn tới Bắt đầu nhanh, Xác thực, Tra cứu API. Bắt đầu nhanh nói khoá do OneHub cấp qua người phụ trách tài khoản, không hứa khoá thử hay dữ liệu mẫu (kết quả mẫu ghi rõ là minh hoạ). Xác thực mô tả đúng hai lối của `docKhoa` (Bearer, nếu không có thì X-API-Key). Ba trang viết bằng tiếng Việt, khớp dòng gate1 mới nhất (d-…-11), và không có câu nào hứa thử gọi trên trang, bảng điều khiển hay khách tự cấp khoá.
    - operational-feasibility: PASS — Tổng quan nói đúng API phục vụ gì, bảng bốn lớp dựng từ DATA_LAYERS/ROUTE_LAYERS, địa chỉ gốc lấy từ origin của lời gọi, phiên bản là API_VERSION do app.ts truyền vào, và có link tới ba trang kia. Bắt đầu nhanh nói khoá do OneHub cấp, dùng YOUR_API_KEY, không hứa khoá thử hay dữ liệu mẫu; Xác thực mô tả đúng hai lối Bearer rồi X-API-Key như docKhoa; văn xuôi tiếng Việt khớp dòng gate1 Hỏi-2 và không có câu nào hứa thử gọi, bảng điều khiển hay khách tự cấp khoá.
    - spec-alignment: PASS — Ba trang khớp mã và quyết định ở các tệp được giao. Tổng quan nói đúng API phục vụ gì, in bốn lớp L0–L3 đọc từ DATA_LAYERS/ROUTE_LAYERS, lấy gốc từ lời gọi, dùng API_VERSION qua ganTrangDocs(app, API_VERSION) ở app.ts:37 và dẫn tới ba trang kia. Bắt đầu nhanh nói khoá do OneHub cấp và chỉ dùng YOUR_API_KEY, Xác thực mô tả đúng hai lối của docKhoa (Bearer, nếu không có thì X-API-Key). Ba trang viết bằng tiếng Việt khớp dòng gate1 mới nhất (d-…-11) và không có câu nào hứa thử gọi, bảng điều khiển khách hay khách tự cấp khoá. Lưu ý nhỏ: cột "Mô tả" của bảng bốn lớp giữ chữ tiếng Anh của DATA_LAYERS. Các đầu X-RateLimit-*, Retry-After và giá trị hằng LAYER_NOT_GRANTED, DAILY_QUOTA_EXCEEDED nằm ngoài các tệp được giao nên không kiểm được.
  human_override:  # chi nguoi ghi

Lệnh fail không gắn eval: không có. Hai lệnh đỏ (E11 và ui-check:E4) đều đã gắn eval.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts: bo qua baseline: tep data-api/test/docs.test.ts co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi
- bash scripts/data-api-docs-bat-dau-nhanh.sh: bo qua baseline: tep scripts/data-api-docs-bat-dau-nhanh.sh co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi
- node scripts/data-api-docs-ten-nguon.mjs: bo qua baseline: tep scripts/data-api-docs-ten-nguon.mjs co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E4, E11 failed — E4: nội dung chính của trang Tra cứu (Scalar) vỡ khung ở 1280 px, tiêu đề và mô tả xếp dọc từng chữ; E11: bộ test data-api đỏ vì bảng đường→lớp trong khoa-khach.test.ts chưa có bốn dòng GET /docs… và bộ đếm truy vấn PB14 báo chết. Returned to implementation.
