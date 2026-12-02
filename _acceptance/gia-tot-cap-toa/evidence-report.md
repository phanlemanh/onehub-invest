---
schema_version: 2
feature_slug: gia-tot-cap-toa
verdict: BLOCKED
failed_evals: []
reason: "Suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') chạy quá 30 phút vẫn chưa xong dù eval khai long_running: 30. Lệnh được chuyển nền sau 600s (tác vụ bcv2lf7h5); tiến trình của lượt chấm (PID 90537, cwd cham1-cg11) vẫn chạy ở khoảng 29 phút khi hết hạn chờ. Dấu ra không có dòng kết thúc nên không có mã thoát. Còn 3 tiến trình pipeline_that khác (PID 60325, 84231, 97237) từ phiên khác chạy song song, dùng cùng tên DB oneinvest_suite_pipeline_that nên có thể tranh chấp. Không kill tiến trình nào, không chạy lại. Cách xử lý là chạy lại với trần chờ dài hơn khi không còn tiến trình tranh DB, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f0145ba6cbdf91a3cc5cfcb5d059df5294074cab
human_signoff:
---

# Evidence Report: gia-tot-cap-toa

Round 3. Nội dung thay trọn báo cáo round cũ; lịch sử các round nằm ở mục Iterations. Round này chỉ chạy lại E6, E7, E10 cùng các lệnh suite; E1-E5, E8, E9, E11 mang từ round 2 sang vì delta không chạm paths của chúng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (carry-forward r2) |
| E2 | AC-2 | script | PASS (carry-forward r2) |
| E3 | AC-3 | script | PASS (carry-forward r2) |
| E4 | AC-4 | script | PASS (carry-forward r2) |
| E5 | AC-5 | script | PASS (carry-forward r2) |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS (carry-forward r2) |
| E9 | AC-9 | script | PASS (carry-forward r2) |
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-8 | test | PASS (carry-forward r2; suite pipeline_that của round này BLOCKED, xem Lệnh suite) |

## Evidence

- eval: E6
  run_id: minted-gia-tot-cap-toa-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T09:53:06Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx
    ℹ duration_ms 37674.238875

- eval: E7
  run_id: minted-gia-tot-cap-toa-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T09:53:06Z
  output: |
    cùng lệnh với E6 (một lần chạy phủ cả E6 và E7)
    ℹ duration_ms 37674.238875

- eval: E10
  run_id: minted-gia-tot-cap-toa-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-02T09:53:06Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở từng ảnh bằng Read. step1 (sáng): tiêu đề «Toà PR6 · Vinhomes Ocean Park 1», nhãn tím «Hạng cấp toà», ô «Dải tầng», bảng Tất cả 163, mỗi căn một dòng, SĐT che ███, email sidebar che ███@███. step2 (sáng): 3 dòng, «157 căn ẩn vì chưa rõ tầng», nút «Bỏ lọc tầng». step3 (tối): thẻ «Hạng cấp toà» với câu «So với 70 căn cùng toà PR6 (Vinhomes Ocean Park 1), cùng loại (căn hộ), cùng 1PN», badge xanh «Giá tốt», nút «Xem căn giá tốt của toà PR6»; chữ sáng trên nền tối đọc rõ. step4 (tối): thẻ «Hạng cấp phân khu», câu «Toà chưa đủ 10 căn — so với 17 căn cùng phân khu R1», «Giá tốt». step5 (sáng): trạng thái trống «Không tìm thấy toà» với nút «Bỏ lọc toà». step6 (tối): «Toà chưa đủ căn để xếp hạng» cho S1.07, hai nút «Xem phân khu The Rainbow» và «Xem dự án Vinhomes Grand Park». step7 (sáng): trống «Không căn nào biết tầng trong dải 90-95», «157 căn ẩn vì chưa rõ tầng», nút «Bỏ lọc tầng». step8 (sáng): khung vàng «Dải tầng không hợp lệ» và bên dưới danh sách không lọc, Tất cả 163. step9 (tối): «Phân khu The Rainbow · Vinhomes Grand Park», nhãn «Hạng cấp phân khu», Tất cả 252, mỗi căn một dòng. step10 (sáng): thẻ «Hạng cấp toà chưa có — Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án». Tất cả khớp Expected; CSS thật, đọc được ở cả sáng và tối; con số khớp bảng offer_price_rank_toa. Ảnh thẻ thu nhỏ bị ẩn khi che mặt người nên một số ô ảnh trống.
  network_observed: clean

- eval: E1
  run_id: minted-gia-tot-cap-toa-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-gia-tot-cap-toa-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-gia-tot-cap-toa-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-gia-tot-cap-toa-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-gia-tot-cap-toa-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-gia-tot-cap-toa-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_ranh
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-gia-tot-cap-toa-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_do
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E11
  run_id: minted-gia-tot-cap-toa-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T07:32:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

Các lệnh dưới đây không gắn AC nào. Hai lệnh cuối cùng nhóm (app_ui và pipeline_that) không xanh trong round này, ghi trung thực ở từng khối.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-tot-cap-toa-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-tot-cap-toa-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-cap-toa-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-cap-toa-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  ket_qua: ĐỎ, không gắn eval nào. Dấu ra cuối liệt kê hàng loạt tệp test không chạy nổi ngay từ dòng đầu (tests/quyen-bon-vai.test.tsx, registry-chi-doc, registry-quy-can, registry-s08-luat, registry-toa-hieu-luc, review-card, review-dong-bang, review-media, review-nguoi, review-photos), mỗi tệp chỉ ghi «test failed» sau khoảng 40-75ms. Dạng lỗi này thường là môi trường hay import của cả suite, chưa phân biệt được với lỗi do feature; chưa điều tra nguyên nhân gốc trong lượt chấm này.
  verified_at: 2026-12-02T09:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-gia-tot-cap-toa-SUITE-test_that-r3
  ket_qua: CHƯA XONG, BLOCKED. Chờ khoảng 30 phút theo long_running: 30, không có dòng kết thúc nên không có mã thoát. Ba tiến trình pipeline_that của phiên khác dùng cùng DB oneinvest_suite_pipeline_that có thể tranh chấp. Không kill, không chạy lại.
  verified_at: 2026-12-02T09:53:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay. Field baseline cua moi eval ghi n-a vi round nay khong do. Khong co eval khong-phan-biet de liet ke. Lenh suite xanh ca hai phia la regression-guard binh thuong, khong liet ke.

Judge panels: khong co panel nao duoc de xuat o round nay (mang rong); khong co judgment item, khong co human_override can dien.

## Variance

none — moi eval deu chay mot lan (runs: 1), khong eval nao co pass_rate hon hop va khong eval deterministic nao flaky.

## Iterations

Round 1: lịch sử round 1 nằm trong run-log.jsonl của hồ sơ, không chép lại ở đây.
Round 2: toàn bộ 13 kết quả trả về, verdict PASS lúc 2026-12-02T07:32:39Z; E1-E5, E8, E9, E11 mang sang round 3.
Round 3: E6, E7, E10 chạy lại và PASS; suite pipeline_that quá 30 phút chưa xong nên verdict BLOCKED; suite app_ui đỏ không gắn eval nào, cần điều tra.
