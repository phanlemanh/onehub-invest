---
schema_version: 2
feature_slug: tai-lieu-data-api-tham-chieu-chinh-sach
verdict: REJECT
failed_evals: ["E11"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7873cb30828ea5656dcd9b30ebf6264c087e27d1
human_signoff:
---

# Evidence Report: tai-lieu-data-api-tham-chieu-chinh-sach

Round 1. E11 đỏ: bộ quét tên nguồn không đọc được đầu ra dựng trang. Hội đồng E14 đề xuất FAIL, người quyết ở Cổng 2.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-8 | ui-check | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-9 | script | FAIL |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | script | PASS |
| E14 | AC-11 | judgment | FAIL (đề xuất của hội đồng, chờ người) |

## Evidence

- eval: E1
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts
    duration_ms 926.586875 (chạy chung một lượt cho E1-E8 và E10)

- eval: E2
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-2 xanh.

- eval: E3
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-3 xanh.

- eval: E4
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-4 xanh.

- eval: E5
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-5 xanh.

- eval: E6
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-6 xanh.

- eval: E7
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-7 xanh.

- eval: E8
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-8 xanh.

- eval: E9
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-12T23:21:42Z
  screenshot: evidence/E9-status.png
  observed: |
    E9-status.png (1280): thanh nav chín mục, «Trạng thái» in đậm có gạch chân. Nội dung ghi «Trạng thái: ok · phiên bản 0.2.0 · lúc 06:24:48 13/12/2026», khớp thân /health. Không có nút «Thử lại».
    E9-status-loi.png: sau khi chặn /health, màn hiện «Không hỏi được máy chủ (mã 503).» và nút «Thử lại». Khớp Expected.
    E9-status-loi-thulai.png: bấm «Thử lại» khi vẫn chặn, vẫn hiện thông báo lỗi và nút.
    E9-layers.png: nav chín mục, «Lớp dữ liệu và hạn mức» được đánh dấu. Bảng bốn lớp L0–L3 và các đường nằm trọn khung, đọc được.
    E9-errors.png: «Mã lỗi» được đánh dấu. Bảng HTTP / code / Ý nghĩa / Nên làm đọc rõ, không vỡ khung (scrollWidth 1280).
    E9-changelog.png: «Nhật ký thay đổi» được đánh dấu. Hiện mục 0.2.0 và 0.1.0.
    E9-terms.png: «Điều khoản» được đánh dấu. Có năm đoạn điều khoản.
    Cả năm trang cùng một thanh điều hướng chín mục.
  network_observed: app-fail
  output: |
    Đã tắt server :3472 do verifier khởi động. Giá trị app-fail do hai yêu cầu /health bị chặn ở app-origin, chính bước 4 cố ý gây ra; expected của eval khai đúng tình huống lỗi này nên không làm eval đỏ.

- eval: E10
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-12T23:21:42Z
  output: |
    Cùng lượt chạy test/docs-tham-chieu.test.ts với E1, ca PB30-AC-9 xanh.

- eval: E11
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E11-r1
  exit_code: 2
  baseline: red
  verifier: config:executors.script.pb29_ten_nguon
  verified_at: 2026-12-12T23:21:42Z
  output: |
    node scripts/data-api-docs-ten-nguon.mjs
    data-api-docs-ten-nguon: đầu ra dựng trang không đọc được

- eval: E12
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E12-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-12T23:21:42Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    duration_ms 543328.328917

- eval: E13
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb30_pham_vi
  verified_at: 2026-12-12T23:21:42Z
  output: |
    ĐẠT phạm vi (gốc 049e228b633aea0424439c1f915016456eace86c)

### Judgment (đề xuất, chờ người)

- eval: E14
  judged_by: hội đồng ba góc nhìn (fresh context)
  judge_proposal: FAIL
  rationale: Cả ba góc nhìn thấy trang Mã lỗi thiếu mã MERGED (HTTP 404) mà properties.ts trả, trong khi trang hứa «danh sách đầy đủ mọi mã lỗi». Việc nên làm của AMBIGUOUS_UNIT bảo dùng unitKey mà khách không lấy được từ lỗi đó.
  votes:
    - domain-correctness: FAIL — Lớp, trần theo tổ chức, giờ đếm lại 0 giờ UTC+7, năm tên đầu và /v1/me không bị đếm đều khớp mã. Trang Mã lỗi thiếu MERGED (properties.ts:340 và :359) dù pages.ts:165 hứa danh sách đầy đủ. Mục «nên làm» của AMBIGUOUS_UNIT (tham-chieu.ts:102) bảo dùng unitKey nhưng khách không có cách lấy khoá ấy khi lookup đã mơ hồ. Tiếng Việt đúng giọng pages.ts, không câu nào hứa bảng điều khiển, khoá tự cấp, khoá thử, lịch sử trạng thái, thử gọi hay mức sẵn sàng.
    - operational-feasibility: FAIL — MA_LOI_DAY_DU (tham-chieu.ts:97-116) không có MERGED (404), trong khi tham-chieu.ts:94 khẳng định bảng chứa «mọi mã lỗi». Nghĩa của NOT_FOUND không dạy khách xử lý bản ghi đã gộp. Các mục còn lại khớp mã (quota.ts, lien-he.ts, route-layers.ts). Không câu nào hứa bảng điều khiển, khoá tự cấp, lịch sử trạng thái hay thử gọi.
    - spec-alignment: FAIL — MERGED thiếu; AMBIGUOUS_UNIT khuyên dùng unitKey không làm theo được (properties.ts:329 chỉ trả 400 không kèm khoá); SOURCE_CODE_NOT_ACCEPTED (tham-chieu.ts:99) chỉ nhắc dự án trong khi properties.ts:299-300 cũng chặn ở building và unitNumber. Hai điểm chưa ghi rõ: X-Contact-Remaining không phải lúc nào cũng có (lien-he.ts:103), và lời khuyên của LISTING_KEY_NOT_CONFIGURED không áp cho GET /v1/listings/:listingKey (listings.ts:362). Cột «Mô tả» vẫn tiếng Anh vì lấy từ DATA_LAYERS.
  required_evidence:
    - Dòng MERGED (HTTP 404, có trường mergedInto) trong MA_LOI_DAY_DU ở data-api/src/docs/tham-chieu.ts, ý nghĩa và việc nên làm khớp properties.ts:340 và :359; hoặc đoạn trong tệp đầu vào nói rõ lý do không ghi và sửa câu «danh sách đầy đủ» ở pages.ts:165.
    - Mục «nên làm» của AMBIGUOUS_UNIT ở tham-chieu.ts:102 sửa thành điều khách làm được, và viec của SOURCE_CODE_NOT_ACCEPTED (dòng 99) nhắc cả building và unitNumber.
    - Kết quả quét mọi chuỗi code trong data-api/src/** (gồm loi(c, status, "CODE") trong properties.ts và listings.ts) đối chiếu MA_LOI_DAY_DU, không còn mã thiếu.
    - Đọc data-api/src/middleware/route-layer.ts, app.ts và data-api/src/routes/me.ts để chốt các câu về đường không có, GONE và /v1/me mà năm tệp đầu vào không phủ.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T23:21:42Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature deu red tren baseline (co phan biet), trừ các eval mới không đo được baseline ở mục dưới.

Baseline khong do:
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts: bo qua baseline: tep data-api/test/docs-tham-chieu.test.ts co o cay dang kiem nhung chua co o merge-base 049e228b633aea0424439c1f915016456eace86c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh: bo qua baseline: tep _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 049e228b633aea0424439c1f915016456eace86c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: E11 failed — bộ quét tên nguồn (node scripts/data-api-docs-ten-nguon.mjs) báo «đầu ra dựng trang không đọc được» nên không quét được chín trang và /openapi.json; hội đồng E14 đề xuất FAIL vì trang Mã lỗi thiếu MERGED và lời khuyên AMBIGUOUS_UNIT không làm theo được. Returned to implementation.
