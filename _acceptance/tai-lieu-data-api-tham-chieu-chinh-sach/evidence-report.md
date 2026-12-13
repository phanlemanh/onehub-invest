---
schema_version: 2
feature_slug: tai-lieu-data-api-tham-chieu-chinh-sach
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'` chạy trong worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/cham1-pb30 đã qua 30 phút (ps etime 30:52) mà chưa in dòng __EXIT=. Tiến trình vẫn đang chạy (pid 76014, con npm test/tsx tests/*.test.ts trên DB oneinvest_suite_agent), không bị công cụ giết. Không khai long_running cho lệnh này nên dùng trần mặc định 30 phút; cần khai long_running trong evals.yaml cho eval agent nếu muốn chờ lâu hơn. Không sửa code, không git checkout/stash, không chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 654974124f88543298971f98b39899eb40c561e3
human_signoff:
---

# Evidence Report: tai-lieu-data-api-tham-chieu-chinh-sach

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
| E11 | AC-9 | script | PASS |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | script | PASS |
| E14 | AC-11 | judgment | chưa chốt — hội đồng đề xuất FAIL, chờ người ở Cổng 2 |

Round 2 bị BLOCKED: suite `agent` không in xong dòng kết thúc trong trần 30 phút mặc định. Mọi eval máy khác đều xanh.

## Evidence

- eval: E1
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E2
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1-E8, E10)
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E3
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E4
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E5
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E6
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E7
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E8
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E9
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-13T00:04:50Z
  screenshot: evidence/E9-status.png
  observed: |
    E9-status.png: thanh nav 9 muc, 'Trang thai' duoc gach chan xanh va in dam; than trang 'Trang thai: ok · phien ban 0.2.0 · luc 07:08:31 13/12/2026', khop /health. E9-status-loi.png: cung nav (Trang thai duoc danh dau), dong 'Khong hoi duoc may chu (Failed to fetch).' va nut 'Thu lai' ben duoi; dung Expected. E9-layers.png: nav 9 muc, 'Lop du lieu va han muc' duoc danh dau; bang 4 lop L0-L3 vua khung. E9-errors.png: nav 9 muc, 'Ma loi' duoc danh dau; bang 4 cot HTTP/code/Y nghia/Nen lam doc ro, khong vo khung o 1280px. E9-changelog.png: nav 9 muc, 'Nhat ky thay doi' duoc danh dau; muc 0.2.0 va 0.1.0 hien dung. E9-terms.png: nav 9 muc, 'Dieu khoan' duoc danh dau; noi dung dieu khoan doc duoc. Tat ca khop Expected.
  network_observed: n-a (driver)
  output: |
    PASS khong tran ngang: scrollWidth = clientWidth = 1280 o 4 trang; bang ma loi doc duoc, khong vo khung.
    Frame da luu (evidence/): E9-status.png, E9-status-loi.png, E9-layers.png, E9-errors.png, E9-changelog.png, E9-terms.png.

- eval: E10
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T00:04:50Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 2780.826084
    __EXIT=0

- eval: E11
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.pb29_ten_nguon
  verified_at: 2026-12-13T00:04:50Z
  output: |
    node scripts/data-api-docs-ten-nguon.mjs
    ĐẠT tên nguồn: 0/41 tên
    __EXIT=0

- eval: E12
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E12-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-13T00:04:50Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test ... test/*.test.ts'
    ℹ duration_ms 420245.312459
    __EXIT=0

- eval: E13
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb30_pham_vi
  verified_at: 2026-12-13T00:04:50Z
  output: |
    bash _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh
    ĐẠT phạm vi (gốc 049e228b633aea0424439c1f915016456eace86c)
    __EXIT=0

- eval: E14
  judged_by: judge-panel (domain-correctness, operational-feasibility, spec-alignment; fresh context)
  verdict: đề xuất FAIL, chờ người chốt
  rationale: Ba judge cùng chỉ ra tham-chieu.ts:75 viết X-Contact-Limit «có ở mọi lời gọi tin rao của khoá» trong khi mã không đặt đầu này ở các lối trả sớm (listings.ts:309, 311, 324, 369 và các nhánh 400 ở :262-276), vì chỉ ganLienHe (lien-he.ts:102) đặt đầu. Còn các chỗ nói quá về nhóm 503 không bị đếm và «gọi lại sau» cho lỗi cấu hình.
  required_evidence:
    - Sửa tham-chieu.ts:75 thành «có ở mọi lời gọi tin rao thành công có chạy bước gắn liên hệ», hoặc sửa listings.ts đặt X-Contact-Limit ở ba lối trả rỗng sớm; rồi chạy lại bước chấm câu hỏi trên hai tệp đã sửa.
    - Đưa data-api/src/routes/me.ts và data-api/src/middleware/route-layer.ts vào Input để kiểm câu về /v1/me và câu «đường không có (404) cũng được đếm».
    - Đưa data-api/src/app.ts và data-api/src/contract/openapi.ts vào Input để kiểm dòng GONE (tra đường thay thế ở Tra cứu API).
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  verified_at: 2026-12-13T00:04:50Z
  ghi_chu: không chạy xong — hơn 30 phút chưa có dòng kết thúc, tiến trình còn chạy; đây là lý do BLOCKED, không phải lỗi code.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-13T00:04:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature deu red tren baseline (co phan biet) hoặc không đo được baseline (xem dưới); không eval nào xanh ở cả hai phía.

Baseline khong do
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts: bo qua baseline: tep data-api/test/docs-tham-chieu.test.ts co o cay dang kiem nhung chua co o merge-base 049e228b633aea0424439c1f915016456eace86c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh: bo qua baseline: tep _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 049e228b633aea0424439c1f915016456eace86c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, deterministic).

## Iterations

Round 1: S4 vòng 1 bị REJECT tại 7873cb30 (M5 chấm-1); sửa ở 654974124 (MERGED, đầu liên hệ, câu đếm, bộ quét đọc trọn). Returned to implementation.
Round 2: BLOCKED — suite agent chạy quá 30 phút chưa xong; mọi eval máy E1-E13 xanh; E14 hội đồng đề xuất FAIL chờ người. Cần khai long_running cho eval agent rồi chạy lại.
