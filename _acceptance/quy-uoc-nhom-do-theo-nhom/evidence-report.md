---
schema_version: 2
feature_slug: quy-uoc-nhom-do-theo-nhom
verdict: PASS
failed_evals: []
reason:
verified_by: phiên chấm M5 (M5.MS5c), chạy tuần tự trên M5 theo lời GS 02/12 (không qua s4-args/Workflow)
enforcement_mode: strict
bypass_used: false
verified_commit: 73d87fdf5bf5df153be1820c553ddc4cd95aefc0
human_signoff: Mạnh 2026-12-02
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
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T10:28:20Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 76450.729459

- eval: E2
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T10:28:20Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 76450.729459

- eval: E3
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_test
  verified_at: 2026-12-02T10:41:13Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 127.222875

- eval: E4
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T10:28:20Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 76450.729459

- eval: E5
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_test
  verified_at: 2026-12-02T10:41:13Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 127.222875

- eval: E6
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T10:28:20Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 76450.729459

- eval: E7
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_db
  verified_at: 2026-12-02T10:28:20Z
  output: |
    ℹ tests 12
    ℹ suites 0
    ℹ pass 12
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 76450.729459

- eval: E8
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_ranh
  verified_at: 2026-12-02T10:41:13Z
  output: |
    doi-chung tep_cam: ghi_bang_cam=0 tep_cam=1 ten_nguon=0 → đỏ tep_cam
    doi-chung ten_nguon: ghi_bang_cam=0 tep_cam=0 ten_nguon=1 → đỏ ten_nguon
    doi-chung chep_lai: ghi_bang_cam=0 tep_cam=0 ten_nguon=0 → xanh
    KẾT: đối chứng đỏ đúng cả ba luật, bản chép lại xanh
    ghi_bang_cam=0
    tep_cam=0
    ten_nguon=0
    KẾT: trong ranh giới

- eval: E9
  run_id: m5-quy-uoc-nhom-do-theo-nhom-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq1_do
  verified_at: 2026-12-02T10:41:16Z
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
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-agent-r2
  exit_code: 0
  verified_at: 2026-12-02T08:52:41Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 5.3′ · tải lúc bắt đầu 8.05
  chon: chạy agent — đổi db/migrations/152_group_writing_conventions.sql (+13 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-app-r2
  exit_code: 0
  verified_at: 2026-12-02T08:57:59Z
  so_ca: không in số ca node:test (xem log) · 0.3′ · tải lúc bắt đầu 9.55
  chon: chạy app — đổi db/migrations/152_group_writing_conventions.sql (+12 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-app_ui-r2
  exit_code: 0
  verified_at: 2026-12-02T08:58:16Z
  so_ca: 1389 ca, qua 1377, đỏ 0, bỏ qua 12 · 10.9′ · tải lúc bắt đầu 9.57
  chon: chạy app_ui — đổi db/migrations/152_group_writing_conventions.sql (+12 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_a-r2
  exit_code: 0
  verified_at: 2026-12-02T09:10:10Z
  so_ca: 468 ca, qua 450, đỏ 0, bỏ qua 18 · 6.1′ · tải lúc bắt đầu 9.27
  chon: chạy pipeline_a — đổi LO-TRINH.html (+13 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_b-r2
  exit_code: 0
  verified_at: 2026-12-02T09:16:19Z
  so_ca: 911 ca, qua 909, đỏ 0, bỏ qua 2 · 2.3′ · tải lúc bắt đầu 8.22
  chon: chạy pipeline_b — đổi LO-TRINH.html (+13 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-pipeline_that-r2
  exit_code: 0
  verified_at: 2026-12-02T09:22:34Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 65.8′ · tải lúc bắt đầu 8.48
  chon: chạy pipeline_that — đổi db/migrations/152_group_writing_conventions.sql (+5 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-ui_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T10:28:19Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 7.46
  chon: chạy ui_lint_rules — đổi db/migrations/152_group_writing_conventions.sql

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-quy-uoc-nhom-do-theo-nhom-SUITE-portal_static-r2
  exit_code: 0
  verified_at: 2026-12-02T10:28:19Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 7.46
  chon: chạy portal_static — đổi db/migrations/152_group_writing_conventions.sql

## Known limits

- Lượt chấm chạy tuần tự trên M5 bằng script node (lời GS 02/12: không gọi s4-args hay Workflow từ Mac mini), nên KHÔNG có hội đồng
  judge và vòng soi lỗi của Workflow `acceptance-verify.js`; hồ sơ không có eval `judgment`/`ui-check`, mọi eval là `test`/`script`.
- Vòng 2 chạy trọn (không carry-forward): vòng 1 REJECT nên không có mốc PASS để mang kết quả sang; nhánh cũng vừa lấy main vào.
- E8 đo theo luật GS phán 02/12 (sổ quyết định GCQ1): `ten_nguon` = tên nguồn MỚI theo từng tệp so với merge-base (số lần sau − trước,
  phần tăng cộng dồn), nên tên có sẵn trên main mà tệp sinh chép lại không tính. Chữ `expected` của E8 trong `evals.yaml` vẫn ghi
  «tệp kho của vòng không chứa tên nguồn thật» — chưa sửa theo phép đo mới. Giới hạn của phép đo theo tệp: trong CÙNG một tệp, bớt một
  lần tên ở chỗ này và thêm một lần ở chỗ khác thì bù nhau. Kiểm độc lập ở Analyst khép lỗ đó cho lượt này.
- Không đo baseline trên merge-base (eval của vòng là tệp mới, chạy trên code cũ không phân biệt gì).
- Mỗi lệnh chờ tải M5 ≤ 10 trước khi chạy; tải lúc bắt đầu ghi ở từng lệnh suite.
- (P1 thêm, theo lời GS gỡ phụ thuộc PL18 — sổ quyết định) Trạng thái quy ước (E9: `dat=1 duoi_nguong=2 thieu_mau=126`) đo trên bộ
  đọc `parser` TRƯỚC PL18. PL18 gộp thì bộ đọc đổi; quy ước đã bật không tự đổi, phải đo lại (`doQuyUoc`) mới bật hay tắt theo bộ đọc mới.
- (P1 thêm) Ba chỗ lệch kế hoạch, đều đã ghi sổ ở S3: (1) `apQuyUoc` khớp toà theo TÊN chuẩn hoá, không theo `building_key` —
  đổi tên sang UPI là việc của GCQ2; (2) mỗi thẻ một lát mẫu (`label-sample` theo thẻ), không gom nhiều thẻ một lát; (3) bộ rà ranh
  giới không xét luật `ghi_bang_cam` trên tệp thước (tests/, *.test.mjs, *.itest.mjs, *-fixture.mjs) vì fixture phải chèn thẻ, nhãn
  trong BEGIN … ROLLBACK.

## Ngoài hợp đồng

## Analyst

E8 (vòng 1 đỏ) nay xanh: `--doi-chung` đỏ đúng cả ba luật và bản «chép lại» xanh; `--base origin/main` cho `ghi_bang_cam=0 tep_cam=0
ten_nguon=0`. Kiểm độc lập theo DÒNG (phép đếm của vòng 1, đọc `source_registry` của M5, không in tên; `11b-dem-doc-lap-theo-dong.log`)
trên diff merge-base `eede2d776` → HEAD: chỉ còn 3 dòng khớp, cả ba ở tệp sinh `LO-TRINH.html` (S03 ×2, S02 ×1) — tên có sẵn trên main;
0 dòng ở tệp mã. Dòng `loadStgPosts(client, "<tên kênh>")` của `pipeline/scripts/do-quy-uoc-nhom.mjs` đã đổi sang gọi theo mã S03.

E9 thêm một kiểm tay cho vế «DB đích không phải oneinvest_* → thoát 2» (log chính không in vế này): `GCQ1_DB=oneinvest` và
`GCQ1_DB=khac_db` đều thoát 2 trước khi chạm DB (`12b-e9-rao-db-dich.log`). Số E9 bằng vòng 1: 43 thẻ, 5 thẻ 0 dự án bỏ bí danh toà,
`dat=1 duoi_nguong=2 thieu_mau=126`.

## Variance

none — mỗi lệnh chạy một lần trong vòng; E1–E7, E9 cho cùng số với vòng 1 (12/12 itest, 12/12 test thuần, cùng bảng E9).

## Iterations

Round 1 (M5, `14dbcaf1a`): suite 8/8, E1–E7, E9 xanh; E8 đỏ (`ten_nguon=18`: 1 dòng mã mới viết tên kênh S03, 17 dòng tệp sinh
`LO-TRINH.html` lệch base). REJECT, failed_evals [E8].

Round 2 (M5, `7a701044da56c09eba7cfe1408ab26f17c320843`): P1 đổi `do-quy-uoc-nhom.mjs` sang mã S03, lấy main và sinh lại tệp sinh,
bộ rà E8 đếm tên mới theo tệp (GS phán). Chạy trọn: suite 8/8 xanh, có chạy thật; E1–E9 xanh. PASS.

### Re-pin lần 1 — 2026-12-02, do lấy main sau GT8 (#648) đổi pipeline/**
run_id: repin-20261202T133128Z-23615
sha: 02b8131f2e2c623c5a6b4ea19c9522561959e253 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-03, do evidence cũ sau khi gộp main
run_id: repin-20261203T133934Z-86547
sha: cf0232b3985c8b658b4963d66daccac69b8a7e29 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-03, do evidence cũ sau khi gộp main
run_id: repin-20261203T222638Z-46741
sha: 73d87fdf5bf5df153be1820c553ddc4cd95aefc0 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng
