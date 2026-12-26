---
schema_version: 2
feature_slug: do-s10-tren-stg
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3edf50b8cde241163a59563df860ac6d7df1e23d
human_signoff: Mạnh 2026-12-26
---

# Evidence Report: do-s10-tren-stg

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | test | PASS |

## Evidence

Ghi chú chung: `verified_at` là mốc khởi động lượt chấm 2 (`invokedAt` trong `.acceptance-runs/do-s10-tren-stg/s4-args-r2.json`), không phải giờ chạy riêng của từng lệnh. Dòng tên ca trong `output` được trích từ nhật ký lượt 2 ở `.acceptance-runs/do-s10-tren-stg/s4-lenh-dai/` (bỏ phần thời lượng). E1–E6 dùng chung một lượt chạy của cùng một lệnh (148/148 ca đạt, không ca nào bỏ qua).

- eval: E1
  run_id: minted-do-s10-tren-stg-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ FR1-AC-1 lượt 0 căn không làm mới tuổi: 193 giờ stale, 168 giờ fresh — CLI và app
    ✔ chiều đỏ FR1-AC-1: bản trước vòng ra fresh 1 giờ ở cả hai ô
    ℹ tests 148 · pass 148 · fail 0 · skipped 0
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-do-s10-tren-stg-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ FR1-AC-2 bản thu mới, bảng căn rỗng: S10 none, lệnh thoát 1
    ✔ đối chứng FR1-AC-2: thêm một dòng căn thì cùng lệnh thoát 0
    ✔ chiều đỏ FR1-AC-2: bản trước vòng ra S10 fresh trên cùng dữ liệu
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-do-s10-tren-stg-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ FR1-AC-3 bản thu chỉ có tên dự án không tính: none, và stale 193 giờ khi có bản thu cũ có căn — CLI và app
    ✔ chiều đỏ FR1-AC-3: bản phá bỏ câu riêng của S10 để đo theo stg_tables thì S10 ra fresh
    ✔ FR1-AC-3 qua bộ nạp thật: bản thu có tên dự án và 0 căn thì none, thêm bản thu có căn thì fresh
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-do-s10-tren-stg-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ GT-AC-4 S10 tuổi = SLO → fresh
    ✔ GT-AC-4 S10 tuổi = SLO+1 → stale
    ✔ FR1-AC-4 một lượt có dự án 0 căn và dự án có căn: fresh 2 giờ
    ✔ FR1-AC-4 nạp lại hôm nay bản thu 193 giờ vẫn stale
    ✔ chiều đỏ FR1-AC-4: bản phá lấy max(loaded_at) thì ca nạp lại ra fresh
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-do-s10-tren-stg-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ FR1-AC-5 mọi mã trừ S10 trùng bản trước vòng từng hàng
    ✔ chiều đỏ FR1-AC-5: bản phá đổi câu đo S11 theo S10 thì ca nêu S11
    ✔ FR1-AC-5 dữ liệu thật: mã khác trùng bản trước vòng, tuổi S10 bằng số tính độc lập
    ℹ tests 148 · pass 148 · fail 0 · skipped 0
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-do-s10-tren-stg-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ SL-AC-1 hằng + SQL hai bản bằng nhau
    ✔ FR1-AC-6 ba trạng thái S10: CLI và app cùng hàng, tóm tắt /ops đếm S10 đạt đúng ở trạng thái đầu
    ✔ chiều đỏ FR1-AC-6: bản app giữ câu đo cũ thì ca nêu S10
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-do-s10-tren-stg-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-26T03:38:24Z
  output: |
    ✔ ON22-AC-2 khối freshness bằng từng hàng check-freshness --json cùng now
    ✔ ON22-AC-2 bản sao đổi SLO một mã → phép so bắt đúng mã
    ✔ FR1-AC-6 khối ops-facts: ba trạng thái S10 đúng tuổi và trạng thái viết trước
    ✔ chiều đỏ FR1-AC-6: khối dùng câu đo cũ thì ca nêu S10
    ℹ tests 4 · pass 4 · fail 0 · skipped 0
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

Đoạn đầu ra mà bước chạy lệnh trả về cho các suite chỉ có dấu máy chạy và mã thoát, nên từ đó không đọc được số ca của từng suite hay suite nào được `suite-neu-doi` bỏ qua. Riêng `pipeline_that` có nhật ký lượt 2: 37/37 ca đạt, không ca nào bỏ qua.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-do-s10-tren-stg-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-do-s10-tren-stg-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-do-s10-tren-stg-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l8-1-20261226033824
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-do-s10-tren-stg-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-do-s10-tren-stg-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-26T03:38:24Z

## Known limits

## Ngoài hợp đồng

Có 6 mục ngoài hợp đồng chờ người quyết ở Gate 2, xem `review-findings.md`.

## Analyst

Không chạy bước đối chứng trên bản trước vòng, ở cả hai lượt chấm.

Baseline khong do: vòng 1 cũng không chạy bước đối chứng trên bản trước vòng (sổ quyết định của hồ sơ: bước ấy dựng DB thử ở Mac mini khi lượt chấm không giữ khoá máy). Vì vậy mọi eval E1–E7 ghi `n-a`. Chiều đỏ của từng tiêu chí nằm trong chính các ca «chiều đỏ FR1-AC-n» của E1–E7.

Eval không phân biệt (xanh cả HEAD lẫn baseline): không có mục nào được liệt kê. Baseline chưa từng được đo, nên danh sách rỗng không tự chứng minh các eval có phân biệt.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1–E7 đạt; lệnh suite `app_ui` (`cd app && npm test`) đỏ, verdict REJECT. Trả về bước hiện thực.

Round 2: nguyên nhân ghi ở sổ quyết định là ca AU12-AC-6 của app thiếu bảng `stg_s10_stock` trong lược đồ tạm; ca đã dựng thêm bảng. E1–E7 và chín lệnh suite đạt tại `3edf50b8cde241163a59563df860ac6d7df1e23d`. Sổ quyết định còn ghi một ca chập chờn (DTD-2, lệch 1 tin) thấy ở lượt chạy trọn bộ test app trước lượt chấm này, không sửa trong hàng này.
