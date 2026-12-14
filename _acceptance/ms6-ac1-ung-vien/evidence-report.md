---
schema_version: 2
feature_slug: ms6-ac1-ung-vien
verdict: PASS
failed_evals: []
reason:
verified_by: phiên chấm M5 (M5.MSA), chạy tuần tự trên M5 bằng bộ chạy cham-tuan-tu.mjs theo lời GS; soát mã và phân loại phạm vi do hai tác tử ngữ cảnh mới
enforcement_mode: strict
bypass_used: false
verified_commit: 7b22d4d83ca4a761caa6c36be66b28372f6786be
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: ms6-ac1-ung-vien

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-ms6-ac1-ung-vien-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ms6_db
  verified_at: 2026-12-04T08:52:37Z
  output: |
    cd pipeline && bash ../db/db-thu.sh oneinvest_suite_ms6 --chay node --test --test-concurrency=1 tests/noi-du-an-s06.itest.mjs
    ✔ MS6-AC-1 migration 100: chạy hai lần, lược đồ không đổi, khoá nút, CHECK và rào chỉ-thêm (648.924ms)
    ℹ nút ứng viên theo nguồn: S06=324 S08=146 S09=170
    ℹ tests 10
    ℹ pass 10
    ℹ fail 0
    ℹ skipped 0

- eval: E2
  run_id: m5-ms6-ac1-ung-vien-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ms6_db
  verified_at: 2026-12-04T08:52:37Z
  output: |
    (cùng lượt chạy với E1: hai ca cấy nút nằm trong ca MS6-AC-1, giao dịch BEGIN … ROLLBACK trong finally)
    ✔ MS6-AC-1 migration 100: chạy hai lần, lược đồ không đổi, khoá nút, CHECK và rào chỉ-thêm (648.924ms)
    ℹ pass 10
    ℹ fail 0

- eval: E3
  run_id: m5-ms6-ac1-ung-vien-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ms6_db
  verified_at: 2026-12-04T08:52:37Z
  output: |
    (cùng lượt chạy với E1)
    ✔ MS6-AC-1 migration 100: chạy hai lần, lược đồ không đổi, khoá nút, CHECK và rào chỉ-thêm (648.924ms)
    ✔ MS6-AC-3 dựng thẻ: tổng khớp đếm độc lập, mẫu đủ tầng, không mã nguồn, băm kết cục, không ghi DB (504.732583ms)
    ✔ MS6-AC-5 ba câu kiểm bất biến = 0 sau áp, đỏ đúng tên khi phá (560.09675ms)
    ℹ pass 10
    ℹ fail 0

- eval: E4
  run_id: m5-ms6-ac1-ung-vien-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ms6_db
  verified_at: 2026-12-04T08:52:37Z
  output: |
    (cùng lượt chạy với E1)
    ✔ MS6-AC-1 migration 100: chạy hai lần, lược đồ không đổi, khoá nút, CHECK và rào chỉ-thêm (648.924ms)
    ℹ registry_aliases trước/sau đối chứng: 208270/208270
    ℹ pass 10
    ℹ fail 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-ms6-ac1-ung-vien-SUITE-agent-r1
  exit_code: 0
  verified_at: 2026-12-04T08:30:16Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 4.7′ · tải lúc bắt đầu 4.26
  chon: chạy agent — đổi pipeline/tests/noi-du-an-s06.itest.mjs

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-ms6-ac1-ung-vien-SUITE-app-r1
  exit_code: 0
  verified_at: 2026-12-04T08:34:58Z
  so_ca: lint 0 lỗi, 5 cảnh báo · 0.4′ · tải lúc bắt đầu 4.43
  chon: chạy app — đổi pipeline/tests/noi-du-an-s06.itest.mjs

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-ms6-ac1-ung-vien-SUITE-app_ui-r1
  exit_code: 0
  verified_at: 2026-12-04T08:35:19Z
  so_ca: 1406 ca, qua 1392, đỏ 0, bỏ qua 14 · 9.4′ · tải lúc bắt đầu 4.78
  chon: chạy app_ui — đổi pipeline/tests/noi-du-an-s06.itest.mjs

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-ms6-ac1-ung-vien-SUITE-pipeline_a-r1
  exit_code: 0
  verified_at: 2026-12-04T08:45:45Z
  so_ca: 495 ca, qua 474, đỏ 0, bỏ qua 21 · 4.7′ · tải lúc bắt đầu 6.87 (chờ 1′ vì tải 12.76)
  chon: chạy pipeline_a — đổi LO-TRINH.html (+1 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-ms6-ac1-ung-vien-SUITE-pipeline_b-r1
  exit_code: 0
  verified_at: 2026-12-04T08:50:27Z
  so_ca: 962 ca, qua 960, đỏ 0, bỏ qua 2 · 2.1′ · tải lúc bắt đầu 4.65
  chon: chạy pipeline_b — đổi LO-TRINH.html (+1 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-ms6-ac1-ung-vien-SUITE-pipeline_that-r1
  exit_code: 0
  verified_at: 2026-12-04T08:52:36Z
  so_ca: KHÔNG CHẠY — «ca dữ liệu thật: không kích — chưa có lần xanh nào trên main». Không tính là xanh.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-ms6-ac1-ung-vien-SUITE-ui_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T08:52:36Z
  so_ca: KHÔNG CHẠY — suite-neu-doi bỏ qua: hàng không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**. Không tính là xanh.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-ms6-ac1-ung-vien-SUITE-portal_static-r1
  exit_code: 0
  verified_at: 2026-12-04T08:52:36Z
  so_ca: KHÔNG CHẠY — suite-neu-doi bỏ qua: hàng không đổi app/**, db/**, scripts/check-portal-compliance.mjs và các tệp cùng vùng. Không tính là xanh.

## Known limits

- Lượt chấm chạy tuần tự trên M5 bằng bộ chạy `cham-tuan-tu.mjs` (lời GS: không gọi s4-args hay Workflow từ Mac mini, vì `ms6_db`
  cần bản chép DB máy thu). Không có hội đồng judge của Workflow; hồ sơ không có eval `judgment` hay `ui-check`. Soát mã và phân loại
  phạm vi do hai tác tử ngữ cảnh mới làm (một tác tử chạy lệnh chỉ-đọc, một tác tử chỉ đọc), không phải phiên viết mã.
- Ba suite exit 0 mà KHÔNG chạy, không tính là xanh: `pipeline_that` (main chưa có lần xanh nào), `ui_lint_rules` và `portal_static`
  (hàng không đổi tệp trong vùng của chúng).
- Không đo baseline trên merge-base: ca MS6-AC-1 cũ đỏ sẵn ở main trên bản chép DB máy thu, nên chạy trên code cũ chỉ cho đỏ đã biết.
- (Soát mã, mức thấp, phân loại «Known limits») Chiều «nhận nút ứng viên hợp lệ» chỉ được chứng nhờ dữ liệu thật: không có ca cấy một
  nút ứng viên hợp lệ rồi đòi số đếm giữ 0, cũng không có assert đòi số nút ứng viên lớn hơn 0. Trên một DB không có nút ứng viên, câu
  đếm sửa sai thành «đếm mọi nút khác xac_minh» vẫn xanh. Trên bản chép máy thu (640 nút, dòng chẩn đoán S06=324 S08=146 S09=170 ở E1)
  thì đỏ. Người chấm phải đọc dòng chẩn đoán và thấy ba số khác 0.
- (Soát mã, mức thấp) AC-2 hứa «giao dịch lùi trọn» nhưng sau ROLLBACK không đếm lại. ROLLBACK nằm trong `finally` nên luôn chạy, và
  DB của lượt là DB dùng một lần.
- (Soát mã, mức thấp) Số dòng `registry_aliases` trước/sau ở AC-4 (208270/208270) gần như luôn bằng nhau: trong khối bản phá không câu
  INSERT nào thêm dòng được mà ca vẫn xanh. Khối có thể thêm dòng (khối AC-3, dòng 73–91) nằm ngoài khoảng đếm. Con số đúng theo chữ của
  AC-4 nhưng sức bắt lỗi yếu; muốn mạnh hơn thì lấy số trước từ trước dòng 73 (việc riêng nếu cần).

## Ngoài hợp đồng

## Analyst

Soát mã (tác tử ngữ cảnh mới, chỉ đọc) không thấy lỗi đúng-sai nào làm ca MS6-AC-1 xanh sai. Đã soát: câu đếm nút sai bắt được nút
không nguồn, nguồn rỗng, chữ thường, khoảng trắng, nguồn lạ, giá trị số hay mảng, và nút có nguồn mà tier khác `mot_loi_khai`; thứ tự
đọc `meta.nguon` rồi `meta.nguon_ung_vien` khớp `pipeline/noi-du-an-s08-luat.mjs`; hằng nguồn khớp ba lệnh đúc. Phép thay chuỗi của bản
phá 100 khớp đúng hai chỗ (migration 100 dòng 19 và 22); không khớp thì ca đỏ; câu INSERT chỉ có thể rơi ở đúng
`registry_aliases_object_key_check`; migration 100 không có `BEGIN`/`COMMIT` nên ROLLBACK lùi trọn.

Phân loại phạm vi (tác tử ngữ cảnh mới khác): cả ba phát hiện trong hợp đồng, không lời hứa nào của AC-1, AC-2, AC-4 bị bỏ không chứng,
nên ghi Known limits; kết luận PASS.

Đầu ra thô của lượt: `_acceptance/ms6-ac1-ung-vien/evidence/s4-m5/` (log `ms6_db` nguyên văn, mã thoát và giờ từng lệnh, tổng kết suite).

## Variance

none — mỗi lệnh chạy một lần; số nút ứng viên (324/146/170) và số bí danh (208270/208270) bằng lượt thử trước khi trình Cổng 1.

## Iterations

Round 1 (M5, `f38971d37`): E1–E4 xanh (ms6_db 10/10), tám suite exit 0 (ba suite không chạy, xem Known limits). PASS.

### Re-pin lần 1 — 2026-12-09, do hoá cũ sau lấy main (tụt 1135 commit, merge sạch), ghim lại trên M5 (GS 09/12)
run_id: repin-20261209T140004Z-83853
sha: 7b22d4d83ca4a761caa6c36be66b28372f6786be · suites: 9 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
