---
schema_version: 2
feature_slug: tai-lieu-data-api-bon-trang-vao-viec
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 453ed0f33bb1dddc79666e81349ed89b0849b71f
human_signoff: Mạnh 2026-12-12
---

# Evidence Report: tai-lieu-data-api-bon-trang-vao-viec

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | ui-check | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | script | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | test | PASS |
| E12 | AC-10 | judgment | PASS |

## Evidence

- eval: E1
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts
    ca «PB29-AC-1 bốn trang» xanh
    ℹ duration_ms 3423.53325

- eval: E2
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-2 không qua khoá» xanh
    ℹ duration_ms 3423.53325

- eval: E3
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-3 trang tra cứu» xanh
    ℹ duration_ms 3423.53325

- eval: E4
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-12T09:52:57Z
  screenshot: evidence/E4-reference.png
  observed: |
    Tôi đã mở từng frame bằng Read.
    - E4-reference-viewport.png (1280 px): thanh trên cùng có "OneHub Data API — Tài liệu | Tổng quan | Bắt đầu nhanh | Xác thực | Tra cứu API", mục "Tra cứu API" đậm và gạch chân xanh. Bên dưới là bộ dựng Scalar với thanh bên liệt 12 thao tác GET (Health check, List markets, One market, Submarkets, Listings, One listing, Price statistics, Data coverage, 4 thao tác Property) cùng nhóm Models (Error, PropertyBuilding, PropertyUnit...). Phần Health check hiện "GET /health" và khối Request chỉ là lệnh curl tĩnh. Không có nút Test Request hay Send. Chữ đọc được, không vỡ khung.
    - E4-reference.png (toàn trang) là cùng bộ dựng, đủ các path.
    - E4-overview.png: tiêu đề "Tổng quan", mục "Tổng quan" được đánh dấu. Có địa chỉ gốc http://localhost:3471, bảng bốn lớp L0 đến L3 liệt các đường /v1/..., mục "Đọc tiếp" có 3 liên kết. Bảng và khối code nằm gọn trong khung, không vỡ.
    - E4-quickstart.png: mục "Bắt đầu nhanh" được đánh dấu. Có ba bước, khối curl và JSON mẫu, danh sách lỗi 401/403/429. Chữ đọc được, không tràn.
    - E4-authentication.png: mục "Xác thực" được đánh dấu. Có phần gửi khoá, giữ khoá bí mật, lượt gọi mỗi ngày và bảng mã lỗi 401/403/429/503. Không vỡ khung.
    Cả bốn trang dùng chung một thanh điều hướng với mục đang xem được đánh dấu, đúng Expected. Số liệu: N = 12, M = 12.
  network_observed: clean

- eval: E5
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-4 nguồn tra cứu» xanh
    ℹ duration_ms 3423.53325

- eval: E6
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-5 gốc theo lời gọi» xanh
    ℹ duration_ms 3423.53325

- eval: E7
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb29_bat_dau
  verified_at: 2026-12-12T09:52:57Z
  output: |
    bash scripts/data-api-docs-bat-dau-nhanh.sh
    ĐẠT không khoá: 401

- eval: E8
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-7 mã lỗi khớp mã» xanh
    ℹ duration_ms 3423.53325

- eval: E9
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb29_docs
  verified_at: 2026-12-12T09:52:57Z
  output: |
    cùng lệnh docs.test.ts; ca «PB29-AC-8 chữ cấm» xanh
    ℹ duration_ms 3423.53325

- eval: E10
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb29_ten_nguon
  verified_at: 2026-12-12T09:52:57Z
  output: |
    node scripts/data-api-docs-ten-nguon.mjs
    ĐẠT tên nguồn: 0/41 tên

- eval: E11
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-12T09:52:57Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test ... test/*.test.ts'
    ℹ duration_ms 493666.097708

- eval: E12
  judged_by: judge panel (fresh context, ba góc nhìn)
  verdict: PASS
  rationale: Ba góc nhìn đều thấy ba trang đúng với mã, viết tiếng Việt đúng dòng gate1 -11 và không có câu hứa điều mã chưa làm. Chi tiết ở mục Judge dưới đây.
  human_override:  # chi nguoi ghi

### Judge

Panel đề xuất cho E12, đề xuất chung PASS, human_override để trống cho người quyết ở Cổng 2.

- domain-correctness: PASS — Trang Tổng quan mô tả đúng API (dữ liệu BĐS Việt Nam dạng JSON). Bảng L0–L3 được sinh từ DATA_LAYERS và ROUTE_LAYERS, địa chỉ gốc lấy từ chính lời gọi, và phiên bản là API_VERSION do app.ts truyền vào. Trang này dẫn tới đủ ba trang kia. Bắt đầu nhanh nói khoá do OneHub cấp cho tổ chức qua người phụ trách, không hứa khoá thử hay dữ liệu mẫu; kết quả mẫu được ghi rõ là minh hoạ. Xác thực mô tả đúng hai lối của docKhoa (Bearer, nếu không có thì X-API-Key) và các mã 401/503 khớp auth.ts. Ba trang viết bằng tiếng Việt, khớp dòng gate1 d-…-11 (Hỏi-2). Không có câu nào hứa thử gọi trên trang, bảng điều khiển khách hay khách tự cấp khoá.
- operational-feasibility: PASS — Tổng quan nói đúng API phục vụ gì, bảng L0–L3 dựng từ DATA_LAYERS/ROUTE_LAYERS (L3 là khối listAgent), địa chỉ gốc lấy từ lời gọi, phiên bản là API_VERSION của app.ts, và có link tới ba trang kia. Bắt đầu nhanh nói khoá do OneHub cấp, không hứa khoá thử hay dữ liệu mẫu. Xác thực mô tả đúng hai lối Bearer rồi X-API-Key như docKhoa đọc. Ba trang viết tiếng Việt đúng dòng gate1 -11, tên trường, mã lỗi, lệnh giữ tiếng Anh. Không có câu nào hứa thử gọi trên trang, bảng điều khiển khách hay khách tự cấp khoá.
- spec-alignment: PASS — Trang Tổng quan mô tả đúng API (dữ liệu BĐS Việt Nam dạng JSON). Bảng L0–L3 dựng từ DATA_LAYERS và ROUTE_LAYERS, địa chỉ gốc lấy từ origin của lời gọi. Phiên bản là API_VERSION do app.ts truyền vào (dòng 35), và trang có link tới quickstart, authentication, reference. Bắt đầu nhanh nói khoá do OneHub cấp và không hứa khoá thử hay dữ liệu mẫu. Xác thực mô tả đúng hai lối của docKhoa (Bearer, nếu không có thì X-API-Key). Ba trang viết bằng tiếng Việt, khớp dòng gate1 d-…-11, và không có câu nào hứa thử gọi trên trang, bảng điều khiển hay khách tự cấp khoá. Một điểm nhỏ: cột mô tả lớp lấy nguyên chuỗi tiếng Anh từ DATA_LAYERS, nhưng đó là nội dung hợp đồng, không phải lời văn của trang.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tai-lieu-data-api-bon-trang-vao-viec-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-12T09:52:57Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: hai lệnh suite pipeline_that và portal_static kết thúc thành công nhưng suite-neu-doi bỏ qua vì không có thay đổi trong vùng của chúng; đó là bỏ qua, không phải kết quả đã đo.

Baseline khong do:
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs.test.ts: bo qua baseline: tep data-api/test/docs.test.ts co o cay dang kiem nhung chua co o merge-base ce862c4794811a29cdfb3b89ef0d4fb8fd5cfaf2 — eval moi, chay tren code cu khong phan biet gi
- bash scripts/data-api-docs-bat-dau-nhanh.sh: bo qua baseline: tep scripts/data-api-docs-bat-dau-nhanh.sh co o cay dang kiem nhung chua co o merge-base ce862c4794811a29cdfb3b89ef0d4fb8fd5cfaf2 — eval moi, chay tren code cu khong phan biet gi
- node scripts/data-api-docs-ten-nguon.mjs: bo qua baseline: tep scripts/data-api-docs-ten-nguon.mjs co o cay dang kiem nhung chua co o merge-base ce862c4794811a29cdfb3b89ef0d4fb8fd5cfaf2 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lịch sử round trước nằm ở các lần ghi trước của hồ sơ này.
Round 2: toàn bộ eval máy, ui-check và judgment đều đạt; verdict PASS trên commit 453ed0f33bb1dddc79666e81349ed89b0849b71f.
