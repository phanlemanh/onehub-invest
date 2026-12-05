---
schema_version: 2
feature_slug: anh-tin-cong-khai
verdict: REJECT
failed_evals: [E5]
reason: "E5 chưa đạt: expected đòi chiều đỏ «gán bằng media.media_key nêu tên cột» mà test không có, và phép so băm khoá không phân biệt được khoá suy từ URL. E8 chưa chạy (Mac mini dưới s4), E8b chặn vì chưa có evidence/soat-mau.md. Mọi eval máy khác và suite xanh trên M5 (pipeline_that đỏ hạ tầng ở SLT-DC-7/9, chạy lại riêng xanh). Soát mã: 2 P1 + 5 P2 trong hợp đồng, 4 mục ngoài hợp đồng — xem review-findings.md"
verified_by: phiên chấm M5 (M5.MS5c), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS 04/12 (không Workflow); soát mã + phân loại phạm vi bằng tác tử ngữ cảnh mới
enforcement_mode: strict
bypass_used: false
verified_commit: 9fb54a4969151667f6d8570ffbb04432646dbc23
human_signoff:
---

# Evidence Report: anh-tin-cong-khai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | FAIL (exit 0 nhưng thiếu mục expected: chiều đỏ «gán bằng media.media_key nêu tên cột») |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | BLOCKED (chưa chạy — buộc Mac mini dưới khoá s4) |
| E8b | AC-8 | judgment | BLOCKED (thiếu tệp đầu vào evidence/soat-mau.md) |
| E9 | AC-9 | judgment | PASS (đề xuất của giám khảo, chờ người chốt ở Cổng 2) |
| E9b | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-anh-tin-cong-khai-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-04T18:10:58Z
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3174.470375
  chay_lai: lượt đầu 2026-12-04T18:02:55Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 7.81

- eval: E2
  run_id: m5-anh-tin-cong-khai-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-04T18:10:58Z
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3174.470375
  chay_lai: lượt đầu 2026-12-04T18:02:55Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 7.81

- eval: E3
  run_id: m5-anh-tin-cong-khai-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-04T18:10:58Z
  output: |
    ℹ tests 6
    ℹ suites 0
    ℹ pass 6
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 161.526792
  chay_lai: lượt đầu 2026-12-04T18:03:02Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 8.33

- eval: E4
  run_id: m5-anh-tin-cong-khai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-04T18:10:58Z
  output: |
    ℹ tests 6
    ℹ suites 0
    ℹ pass 6
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 161.526792
  chay_lai: lượt đầu 2026-12-04T18:03:02Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 8.33

- eval: E5
  run_id: m5-anh-tin-cong-khai-E5-r2
  exit_code: 0
  verdict: FAIL
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-04T18:10:58Z
  reason: expected đòi ma trận «ACT-AC-5 khoá công khai» kèm chiều đỏ gán bằng media.media_key nêu tên cột; pipeline/scripts/anh-cong-khai.itest.mjs:161-203 chỉ có chiều xanh (r.k !== r.mk), không ca nào tiêm khoá bằng media.media_key. Phép so băm (dòng 193-201) tìm khoá base64url trong chuỗi hex nên không phân biệt được khoá suy từ URL (review-findings P1)
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3174.470375
  chay_lai: lượt đầu 2026-12-04T18:02:55Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 7.81

- eval: E6
  run_id: m5-anh-tin-cong-khai-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_sync
  verified_at: 2026-12-04T18:03:03Z
  output: |
    ℹ tests 32
    ℹ suites 0
    ℹ pass 32
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 72.980291

- eval: E7
  run_id: m5-anh-tin-cong-khai-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-04T18:10:58Z
  output: |
    ℹ tests 7
    ℹ suites 0
    ℹ pass 7
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3174.470375
  chay_lai: lượt đầu 2026-12-04T18:02:55Z đỏ ERR_MODULE_NOT_FOUND sharp (node_modules của worktree chấm là liên kết về checkout chính, chưa có sharp); sau npm ci chạy lại lúc tải 7.81

- eval: E8
  run_id: m5-anh-tin-cong-khai-E8-r2
  status: not-run
  reason: executor act_mau chạy trên Mac mini dưới khoá s4 (bản chép máy thu, ảnh S03 thật trong kho thô, Haiku thật); M5 không có kho thô — lượt M5 này không chạy
  verifier: config:executors.script.act_mau

- eval: E8b
  run_id: m5-anh-tin-cong-khai-E8b-r2
  status: not-run
  reason: tệp đầu vào _acceptance/anh-tin-cong-khai/evidence/soat-mau.md chưa có — người soát viết sau khi E8 sinh trang soát 200 mục; E8 chưa chạy nên không có gì để chấm
  verifier: judgment (chưa gọi giám khảo)

- eval: E9
  run_id: m5-anh-tin-cong-khai-E9-r2
  judged_by: cham-doc mở mới, chỉ đọc hai tệp đầu vào ở 9fb54a496
  verdict: PASS (đề xuất)
  verifier: cham-doc (judgment)
  verified_at: 2026-12-04T18:06:22Z
  rationale: |
    PASS (đề xuất của giám khảo cham-doc ngữ cảnh mới, chỉ đọc hai tệp đầu vào ở 9fb54a496)
    Sáu mã của media_anh_kiem.ket_qua có nhãn tiếng Việt: pipeline/mappings.yaml:786–800 (trục media_check_result trỏ cột media_anh_kiem.ket_qua; cong_khai «Công khai», giay_to «Giấy tờ», lo_nguon «Lộ dấu nguồn», loi_doc «Lỗi đọc tệp», loi_model «Lỗi model», qua_nho «Ảnh quá nhỏ»).
    media_public khai là bảng lên cloud không cột nào mang URL hay tên nguồn: pipeline/mappings.yaml:790 (rationale, khuôn PB4: khoá mờ, mã S0x, offer_id, thứ tự, object_key .webp, cỡ ảnh).
    Hỏi-1..4 chờ lời riêng của Mạnh trước lượt thật lên cloud: design doc :90–91; :94–95 thêm lượt thật chỉ chạy sau Cổng Bằng chứng.
  human_override:  # chi nguoi ghi

- eval: E9b
  run_id: m5-anh-tin-cong-khai-E9b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vocab_check
  verified_at: 2026-12-04T18:03:03Z
  output: |
    vocab --check: 5/5 đích khớp sổ

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-anh-tin-cong-khai-SUITE-agent-r2
  exit_code: 0
  verified_at: 2026-12-04T16:12:18Z
  so_ca: 432 ca, qua 431, đỏ 0, huỷ 0, bỏ qua 1 · 4.8′ · tải lúc bắt đầu 12.39
  chon: chạy agent — đổi agent/scripts/cong-anh-run.ts (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-anh-tin-cong-khai-SUITE-app-r2
  exit_code: 0
  verified_at: 2026-12-04T16:12:40Z
  so_ca: không in số ca node:test (xem log) · 0.4′ · tải lúc bắt đầu 7.31
  chon: chạy app — đổi CONTEXT.md (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-anh-tin-cong-khai-SUITE-app_ui-r2
  exit_code: 0
  verified_at: 2026-12-04T16:24:56Z
  so_ca: 1400 ca, qua 1386, đỏ 0, huỷ 0, bỏ qua 14 · 12.3′ · tải lúc bắt đầu 8.05
  chon: chạy app_ui — đổi CONTEXT.md (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_a-r2
  exit_code: 0
  verified_at: 2026-12-04T16:42:53Z
  so_ca: 495 ca, qua 474, đỏ 0, huỷ 0, bỏ qua 21 · 7.9′ · tải lúc bắt đầu 13.32
  chon: chạy pipeline_a — đổi CONTEXT.md (+23 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_b-r2
  exit_code: 0
  verified_at: 2026-12-04T16:45:06Z
  so_ca: 914 ca, qua 912, đỏ 0, huỷ 0, bỏ qua 2 · 2.2′ · tải lúc bắt đầu 12.30
  chon: chạy pipeline_b — đổi CONTEXT.md (+23 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_that-r2
  exit_code: 1
  verified_at: 2026-12-04T17:57:53Z
  so_ca: 36 ca, qua 35, đỏ 0, huỷ 1, bỏ qua 0 · 72.8′ · tải lúc bắt đầu 10.69
  chon: chạy pipeline_that — đổi db/migrations/157_media_public.sql (+9 tệp trong vùng)
  ha_tang: ca SLT-DC-7/9 hết trần 900 s (test timed out after 900000ms), 35 qua, 1 huỷ; tải M5 lúc đó 20–22; vùng không chạm (transform-zalo-loai-tin-doi-chieu)
  chay_lai_rieng: run_id m5-anh-tin-cong-khai-SLT-DC-r2b · cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pipeline_that --chay node --test --test-name-pattern=SLT-DC scripts/transform-zalo-loai-tin-doi-chieu.test.mjs · exit 0 · xong 2026-12-04T18:20:08Z · 11 ca, qua 11, đỏ 0, huỷ 0

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-anh-tin-cong-khai-SUITE-ui_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-04T18:01:54Z
  so_ca: 165 ca, qua 165, đỏ 0, huỷ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 12.44
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+2 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-anh-tin-cong-khai-SUITE-portal_static-r2
  exit_code: 0
  verified_at: 2026-12-04T18:02:55Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 10.78
  chon: chạy portal_static — đổi app/src/lib/vocab.generated.ts (+1 tệp trong vùng)

## Known limits

## Ngoài hợp đồng

Bốn mục, chi tiết và đề xuất ở review-findings.md (vòng 2): 3 «nâng phạm vi sửa ngay» (khoá ngoại media_anh_kiem → media làm gãy transform-media sau lượt thật đầu; tệp DDL cloud của media_public thiếu REVOKE anon/authenticated và quyền sync_swap; media_public chưa có trong CHILD_OF_LIVE), 1 «ghi Known limits» (cả lượt dựng một giao dịch, lỗi giữa chừng để lại tệp mồ côi ở thùng).

## Analyst

none — eval nào cũng là ca mới của hồ sơ (tiền tố ACT-AC-n), baseline không đo (tệp test chưa có ở merge-base 640d2f66a).

## Variance

Hạ tầng, không tính vòng: (1) act_db và act_thuan đỏ ở lượt đầu vì worktree chấm trên M5 có pipeline/node_modules là liên kết về checkout chính chưa có sharp (ERR_MODULE_NOT_FOUND); sau npm ci trong worktree chấm, chạy lại khi tải 1 phút < 9 và 5 phút < 12 thì xanh (7/7 và 6/6 ca). (2) pipeline_that đỏ một ca SLT-DC-7/9 hết trần 900 s khi tải M5 20–22 (vùng không chạm); chạy lại riêng nhóm SLT-DC: exit 0, xong 2026-12-04T18:20:08Z.

## Iterations

Round 1 (sha 1b85c499326092feaeca30da1f6f1d4266028bf9, M5, 02/12 16:01–17:19Z): REJECT — pipeline_a, pipeline_b và act_db đỏ; nhật ký ở worktree chấm cham-ac1 trên M5, chưa ghi vào hồ sơ.
Round 2 (sha 9fb54a4969151667f6d8570ffbb04432646dbc23, M5, 04/12 16:07Z–2026-12-04T18:20:08Z): REJECT — E5 thiếu chiều đỏ trong expected; E8 chưa chạy (Mac mini, s4), E8b chặn (chưa có soat-mau.md); E9 đề xuất PASS; soát mã 2 P1 (AC-5: đẩy lỗi nhảy sang ảnh kế nên ảnh lỗi không bao giờ đẩy lại; ma trận khoá công khai không phân biệt ca sai) + 5 P2 trong hợp đồng — cần vòng sửa.
