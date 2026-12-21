---
schema_version: 2
feature_slug: danh-ba-nguoi-len-cloud
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 67ed28caf09de9054be694572532c56fb45d4315
human_signoff:
---

# Evidence Report: danh-ba-nguoi-len-cloud

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Round 2. Mọi eval gắn AC đều xanh, nhưng ba lệnh suite hồi quy không gắn eval nào đỏ (pipeline_a, pipeline_b, pipeline_that) nên verdict tổng là REJECT. Chi tiết ở mục «Lệnh suite (hồi quy)».

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-2 | test | PASS |
| E10 | AC-6 | ui-check | PASS |
| E11 | AC-6 | script | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-danh-ba-nguoi-len-cloud-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_view
  verified_at: 2026-12-20T21:46:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs
    ℹ duration_ms 5945.774667

- eval: E2
  run_id: minted-danh-ba-nguoi-len-cloud-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T21:46:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 4078.623292

- eval: E3
  run_id: minted-danh-ba-nguoi-len-cloud-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T21:46:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 4078.623292

- eval: E4
  run_id: minted-danh-ba-nguoi-len-cloud-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T21:46:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 4078.623292

- eval: E5
  run_id: minted-danh-ba-nguoi-len-cloud-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_ddl
  verified_at: 2026-12-20T21:46:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs
    ℹ duration_ms 300.445792

- eval: E6
  run_id: minted-danh-ba-nguoi-len-cloud-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_app
  verified_at: 2026-12-20T21:46:08Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx
    ℹ duration_ms 3921.519958

- eval: E7
  run_id: minted-danh-ba-nguoi-len-cloud-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_kho
  verified_at: 2026-12-20T21:46:08Z
  output: |
    khớp: payload sáu bảng Người = đếm thẳng; 0 tên nguồn; 0 cột cấm; tăng dần 0 → hai dòng đổi + một khoá xoá → 0

- eval: E8
  run_id: minted-danh-ba-nguoi-len-cloud-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_ca_cu
  verified_at: 2026-12-20T21:46:08Z
  output: |
    node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs
    ℹ duration_ms 62015.676541

- eval: E10
  run_id: 20261220214608
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-20T21:46:08Z
  screenshot: evidence/E10-step1.png
  observed: |
    E10-step1.png (ops, 1280 sáng): Trang «Danh bạ người» hiện dữ liệu thật ở chế độ cloud, không có «Chỉ ở máy thu». Tiêu đề phụ ghi «50.892 người đang dùng · 236.455 vai Người đăng · S03 2.293 · S05 37 · S06 48.562». Có 5 ô KPI (Môi giới 8.005, Đang hoạt động 6.457, Sẵn sàng gọi số xác minh 6.907, số suy ra 423, Chưa có số 675). Bảng Người có hàng đầu «Chính Chủ» pty_01M65VVSV3MH5F7PEX7RK91FCS, hiện tên, SĐT và nhãn số xác minh. Thanh bên ghi «Vận hành» và email đã che thành ████████. Không có ngày sinh, giới tính hay mã Zalo.
    E10-step2.png: Bấm mã hàng đầu mở sheet hồ sơ «Chính Chủ · S06 · pty_01M65VVSV3MH5F7PEX7RK91FCS», 1/100, cùng các ô số hoạt động (48 tin đang rao, 20 mới 30 ngày…) và khối Liên hệ. Nền mờ, email thanh bên che. Không có «Chỉ ở máy thu».
    E10-step2b-trang-ho-so.png: Trang đầy đủ /ops/people/pty_… «Hồ sơ người · S06», đủ số hoạt động, bản đồ, khối Liên hệ với Tên chính Chính Chủ, SĐT 0943 402 258, Tài khoản 26472117, lần đầu/cuối thấy, điểm tiềm năng. Không có «Chỉ ở máy thu». Không có ngày sinh, giới tính hay mã Zalo.
    E10-step3.png (viewer, thanh bên «Người xem»): Cùng số tổng 50.892 / 236.455. Cột Người hiện mã pty_… (ví dụ pty_01M65VVSV3QCACATNQBJ5GS5YV), mỗi hàng ghi «Ẩn với vai Người xem». Cột Số chính cũng ghi «Ẩn với vai Người xem». Bảng không có ô tìm theo tên hay SĐT và không có nút lọc liên hệ. Email che.
    E10-step4.png và E10-step4-sheet.png (viewer): Hồ sơ pty_01M65VVSV3QCACATNQBJ5GS5YV hiện mã pty_ làm tiêu đề, số hoạt động và nguồn S06. Khối Liên hệ ghi «Ẩn với vai Người xem» ở Tên chính, Tên khác, Số điện thoại, Tài khoản. Không có thông tin cá nhân nào lộ ra. Đúng Hỏi-2 bản nháp.
    Tất cả khung sạch: email thanh bên đã che, không có ngày sinh, giới tính hay mã Zalo.
  network_observed: n-a (driver)
  output: |
    DỌN DẸP
    - Server dev đã tắt, không còn tiến trình nghe cổng 3456.
    - DB thử oneinvest_ng5_e10 còn giữ lại.

- eval: E11
  run_id: design-gate-f5c26ee02c
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ng5_gate
  verified_at: 2026-12-20T21:46:08Z
  output: |
    design-gate (a11y/slop, jsdom) chạy lần lượt trên app/src/app/ops/people/page.tsx, trang hồ sơ [partyKey] và app/src/components/ops/people/*.tsx; kết thúc xanh.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_a-r2
  exit_code: 1
  verified_at: 2026-12-20T21:46:08Z
  output: |
    907 ca, 888 qua, 1 hỏng, 18 bỏ qua.
    Ca hỏng: scripts/chia-nua.test.mjs «CN-1 hợp hai nửa bằng đúng tập tệp npm test chạy, không sót, không trùng».
    Lý do: tệp scripts/do-danh-ba-nguoi-cloud.test.mjs chạy trong npm test nhưng chưa xếp vào nửa nào của test-nua.json.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_b-r2
  exit_code: 1
  verified_at: 2026-12-20T21:46:08Z
  output: |
    1092 ca, 1089 qua, 1 hỏng, 2 bỏ qua.
    Ca hỏng: scripts/danh-ba-nguoi.test.mjs «AC-9 chỉ local, không suy, không tầng A», thông điệp «AC-9 sync-cloud đẩy bảng danh bạ», thực tế [parties, party_roles], mong đợi rỗng.
    Lý do: ca cũ của NG0 khẳng định sync-cloud không đẩy bảng danh bạ; NG5 cố ý đổi điều đó nên ca cũ chưa được cập nhật.

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_that-r2
  exit_code: 1
  verified_at: 2026-12-20T21:46:08Z
  output: |
    38 ca, 37 qua, 1 bị huỷ do quá hạn.
    Ca hỏng: scripts/transform-zalo-loai-tin-doi-chieu.test.mjs «SLT-DC-10 lát s03-loai-tin» quá hạn 120000 ms (bước khoá lưới máy chủ trần 120 s) sau khi cả bộ chạy gần 6,76 triệu ms.
    Ca này thuộc đối chiếu S03 trên DB máy thu, không chạm bảng Người; nghi do thời gian chứ chưa rõ liên quan tính năng.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-20T21:46:08Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval không-phân-biệt (xanh trên cả HEAD lẫn baseline): không có.

Baseline không đo ở round này (evals.yaml không đổi từ lần đo cuối ở round 1); mọi block eval ghi baseline n-a.

Lệnh fail không gắn eval (ghi để người quyết): pipeline_a (chia-nua CN-1 cần xếp do-danh-ba-nguoi-cloud.test.mjs vào test-nua.json), pipeline_b (ca AC-9 cũ của danh-ba-nguoi.test.mjs mâu thuẫn với việc NG5 đẩy parties và party_roles lên cloud), pipeline_that (SLT-DC-10 quá hạn 120 s). Cả ba là đường sửa trong phạm vi tính năng hoặc nhiễu thời gian; chưa có eval nào đỏ.

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate hỗn hợp.

## Iterations

Round 1: baseline đã đo, các eval gắn AC xanh.
Round 2: E1–E8, E10, E11 xanh (E9 không chạy theo hồ sơ); ba lệnh suite pipeline_a, pipeline_b, pipeline_that đỏ, không gắn eval. Trả về triển khai: xếp tệp test mới vào test-nua.json, cập nhật ca AC-9 cũ cho khớp NG5, chạy lại pipeline_that.
