---
schema_version: 2
feature_slug: quy-uoc-nhom-do-theo-nhom
verdict: REJECT
failed_evals: [E8]
reason: "E8 thoát 1: bộ rà ranh giới đếm ten_nguon=18 dòng thêm mang tên nguồn thật (1 dòng mã mới ở pipeline/scripts/do-quy-uoc-nhom.mjs viết thẳng tên kênh S03; 17 dòng ở tệp sinh LO-TRINH.html lệch base). Suite 8/8 và E1–E7, E9 xanh. Xem Analyst."
verified_by: phiên chấm M5 (M5.MS5c), chạy tuần tự trên M5 theo lời GS 02/12 (không qua s4-args/Workflow)
enforcement_mode: strict
bypass_used: false
verified_commit: 14dbcaf1a8806570f367b4feaa6702bec8bbcfcb
human_signoff:
---

# Evidence Report: quy-uoc-nhom-do-theo-nhom

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T08:28:03Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 50239.042458

- eval: E2
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T08:28:03Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 50239.042458

- eval: E3
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_test
  verified_at: 2026-12-02T08:29:10Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 105.429292

- eval: E4
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T08:28:03Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 50239.042458

- eval: E5
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_test
  verified_at: 2026-12-02T08:29:10Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 105.429292

- eval: E6
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T08:28:03Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 50239.042458

- eval: E7
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T08:28:03Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 50239.042458

- eval: E8
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gcq1_ranh
  verified_at: 2026-12-02T08:29:10Z
  output: |
    doi-chung ghi_bang_cam: ghi_bang_cam=1 tep_cam=0 ten_nguon=0 → đỏ ghi_bang_cam
    doi-chung tep_cam: ghi_bang_cam=0 tep_cam=1 ten_nguon=0 → đỏ tep_cam
    doi-chung ten_nguon: ghi_bang_cam=0 tep_cam=0 ten_nguon=1 → đỏ ten_nguon
    KẾT: đối chứng đỏ đúng cả ba luật
    ghi_bang_cam=0
    tep_cam=0
    ten_nguon=18
    KẾT: vượt ranh giới

- eval: E9
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_do
  verified_at: 2026-12-02T08:29:11Z
  output: |
    TN-046 v1 building thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (khong-bai-doi · cần thêm 16 bài đúng)
    TN-046 v1 price thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (khong-bai-doi · cần thêm 16 bài đúng)
    TN-046 v1 floor thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (chua-co-bien-dai)
    TN-048 v1 building thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (khong-bai-doi · cần thêm 16 bài đúng)
    TN-048 v1 price thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (khong-bai-doi · cần thêm 16 bài đúng)
    TN-048 v1 floor thieu_mau doi=0 dung=0 lam_sai=0 can_duoi=- (chua-co-bien-dai)
    thẻ đã duyệt 43 (bằng đếm độc lập) · thẻ 0 dự án bỏ bí danh toà 5 · hai lượt cùng số · năm bảng không đổi
    o: dat=1 duoi_nguong=2 thieu_mau=126

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-agent-r1
  exit_code: 0
  verified_at: 2026-12-02T06:51:00Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 5.7′ · tải lúc bắt đầu 9.26
  chon: chạy agent — đổi db/migrations/152_group_writing_conventions.sql (+12 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-app-r1
  exit_code: 0
  verified_at: 2026-12-02T06:56:41Z
  so_ca: không in số ca node:test (xem log) · 0.4′ · tải lúc bắt đầu 8.85
  chon: chạy app — đổi db/migrations/152_group_writing_conventions.sql (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-app_ui-r1
  exit_code: 0
  verified_at: 2026-12-02T06:57:06Z
  so_ca: 1389 ca, qua 1377, đỏ 0, bỏ qua 12 · 11.0′ · tải lúc bắt đầu 9.82
  chon: chạy app_ui — đổi db/migrations/152_group_writing_conventions.sql (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_a-r1
  exit_code: 0
  verified_at: 2026-12-02T07:12:05Z
  so_ca: 463 ca, qua 445, đỏ 0, bỏ qua 18 · 6.1′ · tải lúc bắt đầu 8.97
  chon: chạy pipeline_a — đổi LO-TRINH.html (+12 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_b-r1
  exit_code: 0
  verified_at: 2026-12-02T07:22:11Z
  so_ca: 911 ca, qua 909, đỏ 0, bỏ qua 2 · 2.4′ · tải lúc bắt đầu 9.85
  chon: chạy pipeline_b — đổi LO-TRINH.html (+12 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_that-r1
  exit_code: 0
  verified_at: 2026-12-02T07:24:33Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 60.5′ · tải lúc bắt đầu 9.87
  chon: chạy pipeline_that — đổi db/migrations/152_group_writing_conventions.sql (+4 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-ui_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T08:28:02Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 7.32
  chon: chạy ui_lint_rules — đổi db/migrations/152_group_writing_conventions.sql

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-portal_static-r1
  exit_code: 0
  verified_at: 2026-12-02T08:28:03Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 7.32
  chon: chạy portal_static — đổi db/migrations/152_group_writing_conventions.sql

## Known limits

- Lượt chấm chạy tuần tự trên M5 bằng script node (lời GS 02/12: không gọi s4-args hay Workflow từ Mac mini), nên KHÔNG có hội đồng
  judge và vòng soi lỗi của Workflow `acceptance-verify.js`; hồ sơ không có eval `judgment`/`ui-check`, mọi eval là `test`/`script`.
- Không đo baseline trên merge-base (eval của vòng là tệp mới, chạy trên code cũ không phân biệt gì).
- Mỗi lệnh chờ tải M5 ≤ 10 trước khi chạy; tải lúc bắt đầu ghi ở từng lệnh suite.

## Ngoài hợp đồng

## Analyst

E8 đỏ đúng theo chữ của tiêu chí («tệp kho của vòng không chứa tên nguồn thật → thoát 0»): bộ rà đếm `ten_nguon=18` trên diff
`merge-base(HEAD, origin/main)` = `90cb43827` → HEAD. Đếm theo tệp (tên nguồn che, đọc `source_registry` của M5, chỉ đọc):

| Tệp | Dòng thêm khớp | Mã nguồn | Bản chất |
|---|---:|---|---|
| `pipeline/scripts/do-quy-uoc-nhom.mjs` | 1 | S03 | mã mới của vòng: `loadStgPosts(client, "«tên kênh S03»")` — chuỗi kênh viết thẳng. Cùng lối gọi đã có 9 chỗ trên base (`label-sample.mjs`, `transform-zalo.mjs`, `lib/vlm-anh.mjs`…), nhưng luật E8 không có ngoại lệ cho mã của vòng |
| `LO-TRINH.html` | 17 (khớp S03 15 lần, S02 3 lần; một dòng mang cả hai) | S03, S02 | tệp sinh: nhánh mang bản `LO-TRINH.html` sinh ở `7e527146d`, lệch base 859 dòng; số lần khớp trong cả tệp ở base, HEAD, origin/main đều bằng nhau (S02: 6, S03: 69) → không phải nội dung mới, chỉ là dòng bị diff coi là «thêm» do sinh lại lệch |

Hai lối sửa (thuộc P1, không phải phiên chấm): (1) trong `do-quy-uoc-nhom.mjs` lấy tên kênh từ hằng/đối số đã có thay vì viết chuỗi;
(2) sinh lại `LO-TRINH.html`/`PRODUCT-MAP.md` từ `main` (bản kho, `scripts/product-map.mjs`) để tệp sinh không lệch base — hoặc bộ rà loại
tệp sinh khỏi luật `ten_nguon` (đổi phép đo: cần ghi sổ + GS phán). Đối chứng `--doi-chung` của E8 đỏ đúng cả ba luật, nên bộ rà
phân biệt được.

E9 thêm một kiểm tay cho vế «DB đích không phải oneinvest_* → thoát 2» (log chính không in vế này): `GCQ1_DB=oneinvest` và
`GCQ1_DB=khac_db` đều thoát 2 trước khi chạm DB (`12b-e9-rao-db-dich.log`).

## Variance

none — mỗi lệnh chạy một lần.

## Iterations

Round 1 (M5, sha `14dbcaf1a8806570f367b4feaa6702bec8bbcfcb`): 8/8 suite xanh, có chạy thật (suite-neu-doi chọn cả tám); E1–E7, E9
xanh; E8 đỏ (`ten_nguon=18`: 1 dòng mã mới mang tên kênh S03, 17 dòng tệp sinh `LO-TRINH.html` lệch base). Verdict REJECT, failed_evals [E8].
