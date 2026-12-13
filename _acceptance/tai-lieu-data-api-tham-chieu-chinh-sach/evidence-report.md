---
schema_version: 2
feature_slug: tai-lieu-data-api-tham-chieu-chinh-sach
verdict: BLOCKED
failed_evals: []
reason: "Bốn lệnh suite không chạy xong vì thiếu môi trường hoặc quá thời gian, chưa có kết quả đỏ hay xanh: (1) agent npm test chạy khoảng 30 phút từ 09:35 tới 10:05 chưa xong, không có dòng kết thúc, tiến trình còn sống, không bị công cụ giết, không chạy lại; cần khai long_running cho agent trong evals.yaml nếu cần hơn 30 phút. (2) pipeline_a và (3) pipeline_b dừng ngay ở bước dựng DB vì Docker daemon của Colima không chạy (socket /Users/manhphan/.colima/default/docker.sock không tồn tại); cần colima start rồi chạy lại. (4) DC-AC-1 thời gian thật (db-thu oneinvest_suite_dc1) dừng vì container one-invest-db không chạy. Thêm một lệnh suite app_ui đỏ không gắn eval nào (DTD-2, DTD-3 trong tests/doi-chieu-dem-dai.test.tsx báo mất kết nối DB giữa chừng), nhiều khả năng cùng gốc Docker/DB, người cần soát. Mười ba eval máy E1 tới E13 đều xanh."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 584f11ba1767c9c3bed38bdd5a3f8c18bdfe4b2a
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
| E14 | AC-11 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |

## Evidence

- eval: E1
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Lệnh: cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts
    duration_ms 3242.183042

- eval: E2
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1 (một lượt chạy phủ E1 tới E8 và E10).
    duration_ms 3242.183042

- eval: E3
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E4
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E5
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E6
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E7
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E8
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E9
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-13T02:33:43Z
  screenshot: evidence/E9-status.png
  observed: |
    E9-status.png: thanh điều hướng 9 mục (Tổng quan, Bắt đầu nhanh, Xác thực, Tra cứu API, Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi, Điều khoản, Trạng thái), «Trạng thái» đậm và gạch chân; thân trang hiện «Trạng thái: ok · phiên bản 0.2.0 · lúc 09:36:56 13/12/2026», khớp thân /health. E9-status-loi.png: chặn /health, bấm «Thử lại» vẫn hiện «Không hỏi được máy chủ (Failed to fetch).» kèm nút «Thử lại»; nav giữ nguyên. E9-layers.png: cùng nav 9 mục, «Lớp dữ liệu và hạn mức» được đánh dấu; bảng bốn lớp L0–L3 vừa khung. E9-errors.png: «Mã lỗi» được đánh dấu; bảng HTTP/code/Ý nghĩa/Nên làm đọc rõ, không vỡ khung ở 1280 px. E9-changelog.png: «Nhật ký thay đổi» được đánh dấu; phiên bản 0.2.0 trùng /health. E9-terms.png: «Điều khoản» được đánh dấu, văn bản đọc được. Mọi trang vừa khung 1280 px không cuộn ngang, nav có đúng 9 liên kết.
  network_observed: clean
  output: |
    Ghi chú lệch bước 1: chạy đúng lệnh không có DATABASE_URL thì tsx báo thiếu biến này (src/db/client.ts); đã chạy lại với DATABASE_URL trỏ DB local, không sửa tệp nào, trang không dùng DB. Năm trang /docs/status, layers-and-quotas, errors, changelog, terms đều trả 200. Trạng thái và phiên bản trên màn khớp /health. Chặn /health thì hiện lỗi và nút «Thử lại». Nav 9 mục ở cả năm trang, aria-current đúng mục. Bảng mã lỗi không vỡ khung. Đã tắt server :3472 và đóng phiên trình duyệt.

- eval: E10
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb30_docs
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Cùng lệnh với E1.
    duration_ms 3242.183042

- eval: E11
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E11-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.pb29_ten_nguon
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Lệnh: node scripts/data-api-docs-ten-nguon.mjs
    ĐẠT tên nguồn: 0/41 tên

- eval: E12
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E12-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test ... test/*.test.ts'
    duration_ms 452680.73875

- eval: E13
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb30_pham_vi
  verified_at: 2026-12-13T02:33:43Z
  output: |
    Lệnh: bash _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh
    ĐẠT phạm vi (gốc bc04c7ba066848bf4c4dfa67f0a4e4beec497a0c)

### Judgment

- eval: E14
  judged_by: judge-subagent (fresh context) — ba lăng kính domain-correctness, operational-feasibility, spec-alignment
  verdict: PASS
  rationale: |
    - domain-correctness: PASS — lớp, trần, giờ đếm lại, tên đầu và nghĩa mã khớp mã nguồn (quota.ts, lien-he.ts, auth.ts, properties.ts, listings.ts); không câu nào hứa điều mã chưa làm; trang Trạng thái ghi rõ không lịch sử, chỉ hỏi /health. Hai lệch nhỏ: UNAUTHORIZED không nhắc trường hợp khách bị tắt; trang không nói L3 còn cần daily_contact_quota.
    - operational-feasibility: PASS — năm trang khớp mã, thứ tự đếm khớp app.ts, mã lỗi và HTTP khớp chỗ phát, /v1/me khớp me.ts. Hai chỗ nhỏ: câu «mỗi tin rao trả kèm khối liên hệ» còn rộng nhưng đoạn sau nêu đủ điều kiện; mã GONE chưa ghi điều kiện «khi có trần».
    - spec-alignment: PASS — 18 mã lỗi khớp chỗ phát, API_VERSION 0.2.0 khớp mục đầu nhật ký, không bảng điều khiển hay khoá thử trên trang. Lệch nhỏ: HIDDEN_SOURCES_NOT_CONFIGURED ghi «danh sách tin rao» nhưng mã đóng cả đường một tin.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 1
  verified_at: 2026-12-13T02:33:43Z
  ghi chú: không chạy xong sau khoảng 30 phút, tệp đầu ra rỗng, tiến trình còn sống, không bị công cụ giết (BLOCKED)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-13T02:33:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-13T02:33:43Z
  ghi chú: không gắn eval nào; tests/doi-chieu-dem-dai.test.tsx ca DTD-2 và DTD-3 báo mất kết nối DB giữa chừng, ca DTD-1 xanh; cần người soát, chưa kết luận do code

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_a-r3
  exit_code: 1
  verified_at: 2026-12-13T02:33:43Z
  ghi chú: không chạy được, Docker của Colima không chạy, chưa chạy test nào (BLOCKED)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_b-r3
  exit_code: 1
  verified_at: 2026-12-13T02:33:43Z
  ghi chú: không chạy được, Docker của Colima không chạy, chưa chạy test nào (BLOCKED)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-13T02:33:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-13T02:33:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-13T02:33:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tai-lieu-data-api-tham-chieu-chinh-sach-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 3
  verified_at: 2026-12-13T02:33:43Z
  ghi chú: container one-invest-db không chạy, không có chỗ chép DB thử, test không chạy (BLOCKED)

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature chạy được đều không có cặp xanh-cả-hai-phía được liệt kê.

Baseline không đo:
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/docs-tham-chieu.test.ts: bỏ qua baseline: tệp data-api/test/docs-tham-chieu.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base bc04c7ba066848bf4c4dfa67f0a4e4beec497a0c — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh: bỏ qua baseline: tệp _acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/probes/pham-vi.sh có ở cây đang kiểm nhưng chưa có ở merge-base bc04c7ba066848bf4c4dfa67f0a4e4beec497a0c — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lượt đều đồng đều (mọi eval máy chạy một lượt, xác định).

## Iterations

Round 1: sửa sau vòng 1 ghi ở commit 654974124 (MERGED, đầu liên hệ, câu đếm, bộ quét đọc trọn).
Round 2: BLOCKED tại 65497412 (commit 48bfdf485), sau đó sửa ở 584f11ba1 (câu đếm theo câu chuẩn PB35, đầu liên hệ, 5xx tính lượt).
Round 3: E1 tới E13 xanh trên 584f11ba1; BLOCKED vì bốn lệnh suite không chạy xong (agent quá 30 phút, pipeline_a, pipeline_b và DC-AC-1 thiếu Docker/DB) và một suite app_ui đỏ không gắn eval cần người soát. Chạy lại sau khi bật Colima và khai long_running cho agent.
