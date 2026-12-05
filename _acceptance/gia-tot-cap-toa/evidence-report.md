---
schema_version: 2
feature_slug: gia-tot-cap-toa
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4e3d88676872f347def2541cf15049f97481411b
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: gia-tot-cap-toa

Round 4. Nội dung thay trọn báo cáo các round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-tot-cap-toa-E1-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-gia-tot-cap-toa-E2-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-gia-tot-cap-toa-E3-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-gia-tot-cap-toa-E4-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-gia-tot-cap-toa-E5-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-gia-tot-cap-toa-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T11:22:49Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx
    ℹ duration_ms 25779.700292

- eval: E7
  run_id: minted-gia-tot-cap-toa-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T11:22:49Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx
    ℹ duration_ms 25779.700292

- eval: E8
  run_id: minted-gia-tot-cap-toa-E8-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_ranh
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-gia-tot-cap-toa-E9-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: config:executors.script.cg11_do
  verified_at: 2026-12-02T07:32:39Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E10
  run_id: minted-gia-tot-cap-toa-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-02T11:22:49Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (sáng): tiêu đề «Căn giá tốt · Toà PR6 · Vinhomes Ocean Park 1», nhãn «Hạng cấp toà» tím, ô Dải tầng, tab Tất cả 163 / Đủ để gọi 100 / Cần xác minh 0 / Còn thiếu 63, mỗi căn một dòng; cột Gọi ai đã che xám. step2 (sáng): floor 10-20, 3 căn, «157 căn ẩn vì chưa rõ tầng», nút «Bỏ lọc tầng». step3 (tối): thẻ «Hạng cấp toà — So với 38 căn cùng toà BE2 (Vinhomes Ocean Park 1), cùng loại (căn hộ)», nhãn «Giá tốt», nút «Xem căn giá tốt của toà BE2». step4 (tối): «Hạng cấp phân khu — Toà chưa đủ 10 căn — so với 38 căn cùng phân khu The Pavilion», nút xem phân khu. step5 (sáng): khung đứt nét «Không tìm thấy toà», nút «Bỏ lọc toà». step6 (tối): «Toà chưa đủ căn để xếp hạng», S1.11 chưa có nhóm đủ 10 căn, nút «Xem phân khu S1» và «Xem dự án Vinhomes Ocean Park 1». step7 (sáng): «Không căn nào biết tầng trong dải 50-60», «157 căn ẩn vì chưa rõ tầng», «Bỏ lọc tầng» (cả cạnh ô lọc). step8 (sáng): cảnh báo vàng «Dải tầng không hợp lệ», danh sách 163 không lọc. step9 (tối): «Phân khu The Rainbow · Vinhomes Grand Park», nhãn «Hạng cấp phân khu», tab Tất cả 252. step10 (sáng): «Hạng cấp toà chưa có — Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án». Con số khớp offer_price_rank_toa; đọc rõ ở sáng và tối; thumbnail ảnh hỏng ở vài dòng (zalo-media 404/500).
  network_observed: n-a (driver)
  output: |
    Khung đã lưu (ghi đè bản cũ): evidence/E10-step1.png … E10-step10.png.

- eval: E11
  run_id: minted-gia-tot-cap-toa-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T11:22:49Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3591481.636667

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-tot-cap-toa-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-tot-cap-toa-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-cap-toa-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-cap-toa-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-02T11:22:49Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay. Không có eval nào bị đánh dấu không-phân-biệt. Mọi trường baseline của round này ghi n-a.

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 2: E1–E5, E8, E9 chạy và đạt; đây là lượt gốc của các eval được mang sang.
Round 3: BLOCKED — suite pipeline_that (E11) vượt trần chờ 30 phút trên M5.
Round 4: E6, E7, E10, E11 chạy lại và đạt; E1–E5, E8, E9 mang sang từ round 2 (delta không chạm paths của chúng). Toàn bộ suite hồi quy xanh.

### Re-pin lần 1 — 2026-12-02, do ghim sau S4 vòng 4 PASS (sửa AC-6), theo lời GS
run_id: repin-20261202T130835Z-92733
sha: d4c2be5ba731621ca86e8f45fcb11ce998f4476c · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E10 · AC không có chốt máy: AC-10

### Re-pin lần 2 — 2026-12-05, do gộp main f181dc3ed (HG1) và sửa test mười khoá sau GT8, ghim lại trên M5
run_id: repin-20261204T234721Z-74043
sha: 4e3d88676872f347def2541cf15049f97481411b · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E10 · diff chạm vật đo ngoài làn máy: E10 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-10
