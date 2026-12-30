---
schema_version: 2
feature_slug: lich-do-va-sao-luu-vao-so
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dc2eef6739a7c153a24090464babc7a806428b8f
human_signoff:
---

# Evidence Report: lich-do-va-sao-luu-vao-so

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-4 | test | PASS |
| E8 | AC-4 | test | PASS |
| E9 | AC-4 | ui-check | PASS |
| E10 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-lich-do-va-sao-luu-vao-so-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-do-va-sao-luu-vao-so/probes/truoc-sau.mjs
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-lich-do-va-sao-luu-vao-so-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/do-chi-tieu-thu.test.mjs
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-lich-do-va-sao-luu-vao-so-E3-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-lich-do-va-sao-luu-vao-so-E4-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-lich-do-va-sao-luu-vao-so-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-do-va-sao-luu-vao-so/probes/vao-so.sh
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-lich-do-va-sao-luu-vao-so-E6-r1
  exit_code: 0
  baseline: red
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-lich-do-va-sao-luu-vao-so-E7-r1
  exit_code: 0
  baseline: red
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: minted-lich-do-va-sao-luu-vao-so-E8-r1
  exit_code: 0
  baseline: red
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: 20261230013233
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-30T01:32:33Z
  screenshot: evidence/E9-step1.png
  observed: |
    Đã mở cả bốn tệp bằng Read.
    step1 (1280 sáng): ngăn «Sao lưu ổ ngoài» mở bên phải, ghi «Hệ thống · 6 lượt trong 7 ngày · 5 bước khi chạy đủ», tab Tất cả 6 / Xong 5 / Hỏng 1. Lượt 06:31 · 30/12 gắn «Hỏng», «Ở bước 3/5 «Chép bản phụ», mã thoát 1», 1 phút 40 giây. Năm lượt còn lại (29/12 đến 25/12) đều «Xong». Nền mờ phía sau thấy tab «Có lượt hỏng 4» đang chọn và hàng Sao lưu ổ ngoài.
    step2: tab «Không hỏng, không dừng 12» đang chọn. Có hàng «Đo chỉ tiêu thu» (6 lượt, Xong 03:31 · 30/12), «Kiểm bản sao lưu» (1 lượt, 08:31 · 27/12) và «Kiểm bản sao lưu cơ sở dữ liệu» (1 lượt, 09:31 · 27/12), cả ba ghi «Không có» lượt hỏng hay dừng.
    step3: tab «Chưa đo», số trên tab là 6. Đúng sáu hàng: Kiểm nhịp kênh, Bộ canh, Cổng nhận tin, Cảnh báo dây, Bật cơ sở dữ liệu khi khởi động, Áp lệnh Ops; đều «Chưa đo» kèm lý do. Không có hàng nào của bốn lịch sao lưu và đo chỉ tiêu.
    step4 (375 tối): thẻ «Lượt chạy 7 ngày» nền tối, bảng 10/25 hàng, có hàng «Sao lưu ổ ngoài» với ô đỏ ở ngày cuối. Bảng cuộn ngang bên trong khung, trang không tràn: scrollWidth 375 = clientWidth 375.
    Không frame nào lộ khoá bước thô (ban-phu, kiem-o...). Khớp Expected.
  network_observed: n-a (driver)
  output: |
    PASS 375 px: scrollWidth=375, clientWidth=375 (1280 px: 1280/1280).
    Ghi nhận: loiMang=[] (chỉ ghi đáp ứng cùng origin có mã >= 400) và pageerror=[] ở cả hai khổ. Số liệu chữ, kích thước và mạng lấy từ ban-chay.json do man-chup.mjs ghi; tôi không tự mở trình duyệt, không khởi động máy chủ hay DB nào, nên networkObserved = n-a (driver).
    Frame đã lưu trong /Users/manhphan/dev/onehub-invest/.claude/worktrees/bt31-lich-do-sao-luu/_acceptance/lich-do-va-sao-luu-vao-so/evidence/: E9-step1.png, E9-step2.png, E9-step3.png, E9-step4.png.

- eval: E10
  run_id: minted-lich-do-va-sao-luu-vao-so-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lich-do-va-sao-luu-vao-so/probes/pham-vi.sh
  verified_at: 2026-12-30T01:32:33Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-lich-do-va-sao-luu-vao-so-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-30T01:32:33Z

## Known limits

## Ngoài hợp đồng

- Ca kiểm «không nối được DB, hai thước thật» vẫn xanh khi thước trễ vỡ lúc nạp (đề xuất: known-limits).
- Soát tên nguồn thật chỉ dò S01 tới S06, trong khi AC-5 hứa không mang tên nguồn thật nào (đề xuất: known-limits).
- noi-ghi.json quyết định hai luồng gộp hay tách mà không phép đo nào đối chiếu với tệp lịch (đề xuất: known-limits).

## Analyst

none — moi eval feature deu red tren baseline (co phan biet). Câu này chỉ tính các eval đo được baseline; eval mang n-a xem dòng trên khối của nó và mục dưới.

Baseline khong do

- node _acceptance/lich-do-va-sao-luu-vao-so/probes/truoc-sau.mjs: bo qua baseline: tep _acceptance/lich-do-va-sao-luu-vao-so/probes/truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/do-chi-tieu-thu.test.mjs: bo qua baseline: tep scripts/do-chi-tieu-thu.test.mjs co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-do-va-sao-luu-vao-so/probes/vao-so.sh: bo qua baseline: tep _acceptance/lich-do-va-sao-luu-vao-so/probes/vao-so.sh co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lich-do-va-sao-luu-vao-so/probes/pham-vi.sh: bo qua baseline: tep _acceptance/lich-do-va-sao-luu-vao-so/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi

## Variance

none — moi eval chay mot luot, khong co phuong sai.

## Iterations

Round 1: mọi eval máy, eval ui-check và lệnh suite đều đạt. Soát mã để lại một finding trong hợp đồng (AC-2: bước do-tuoi nuốt lỗi của câu đo S09 và của nhịp S03) và ba finding ngoài hợp đồng, xem review-findings.md. Kết luận của vòng: PENDING-JUDGMENT, chờ người.

Ghi chú về giờ: kết quả máy không kèm giờ riêng từng eval; verified_at là mốc của vòng chấm, lấy từ run_id của eval E9 (bản chụp màn ghi lúc 2026-12-30T01:32:16Z).
