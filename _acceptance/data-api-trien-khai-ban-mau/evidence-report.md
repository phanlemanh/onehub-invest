---
schema_version: 2
feature_slug: data-api-trien-khai-ban-mau
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b826fbdf860d818f81ceb23366dffbf88ce3f9d8
human_signoff:
---

# Evidence Report: data-api-trien-khai-ban-mau

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-7 | judgment | UNCERTAIN |
| E10 | AC-9 | script | PASS |
| E11 | AC-6 | test | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-data-api-trien-khai-ban-mau-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb38 --chay-trong ... test/ban-mau.test.ts
    ℹ duration_ms 17035.756209

- eval: E2
  run_id: minted-data-api-trien-khai-ban-mau-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    cùng lượt chạy test/ban-mau.test.ts với E1
    ℹ duration_ms 17035.756209

- eval: E3
  run_id: minted-data-api-trien-khai-ban-mau-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    cùng lượt chạy test/ban-mau.test.ts với E1
    ℹ duration_ms 17035.756209

- eval: E4
  run_id: minted-data-api-trien-khai-ban-mau-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    cùng lượt chạy test/ban-mau.test.ts với E1
    ℹ duration_ms 17035.756209

- eval: E5
  run_id: minted-data-api-trien-khai-ban-mau-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    cùng lượt chạy test/ban-mau.test.ts với E1
    ℹ duration_ms 17035.756209

- eval: E6
  run_id: minted-data-api-trien-khai-ban-mau-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_ban_mau
  verified_at: 2026-12-14T09:39:05Z
  output: |
    cùng lượt chạy test/ban-mau.test.ts với E1
    ℹ duration_ms 17035.756209

- eval: E7
  run_id: minted-data-api-trien-khai-ban-mau-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_huong_dan
  verified_at: 2026-12-14T09:39:05Z
  output: |
    node _acceptance/data-api-trien-khai-ban-mau/probes/huong-dan.mjs
    ĐẠT cấy máy chủ DB: PB38 hướng dẫn chứa máy chủ DB

- eval: E10
  run_id: minted-data-api-trien-khai-ban-mau-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_pham_vi
  verified_at: 2026-12-14T09:39:05Z
  output: |
    node _acceptance/data-api-trien-khai-ban-mau/probes/pham-vi.mjs
    ĐẠT cấy data-api/seed.sql: PB38 ngoài phạm vi: data-api/seed.sql

- eval: E11
  run_id: minted-data-api-trien-khai-ban-mau-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb38_dapi_all
  verified_at: 2026-12-14T09:39:05Z
  output: |
    npm run typecheck và test/*.test.ts của data-api trên DB lượt
    ℹ duration_ms 618965.145792

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-trien-khai-ban-mau-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-14T09:39:05Z

### Judgment

Panel đề xuất cho E8 (ba lens, hội đồng không chốt được):

- eval: E8
  judged_by: judge-subagent (fresh context)
  verdict: UNCERTAIN
  rationale: Hướng dẫn có thứ tự, lệnh kiểm và cách lùi từng bước, bốn bước cloud đều ghi cần lời riêng của Mạnh. Còn chỗ người chưa từng làm phải đoán, gồm thư mục chạy lệnh ở bước 6, điều kiện tiên quyết (npm install, psql), ai giữ quyền DNS và giao diện Vercel ở bước 3 và 4, cách đưa bí mật vào phiên.
  required_evidence:
    - Sửa bước 6 của docs/ops/ban-mau-data-api.md để thư mục chạy lệnh thống nhất, ví dụ dùng `(cd data-api && npm run khoa:tao ...)` hoặc `npm --prefix data-api run khoa:tao`.
    - Thêm vào mục «Trước khi bắt đầu» điều kiện chạy lệnh: npm install trong data-api, bản Node tối thiểu, psql cho cách lùi bước 6.
    - Bước 3 và 4 ghi rõ ai bấm giao diện Vercel và ai sửa DNS của vnre.io; thêm dòng về Vercel Deployment Protection.
    - Một đoạn nói rõ Mạnh hay Claude gõ `read -rs`, và dùng lại chuỗi ở bước 6 trong phiên terminal mới.
    - Một dòng «nếu lệnh kiểm đỏ thì» cho các bước 1 đến 4, giống bước 5.
    - Biên bản chạy thử khô của người chưa từng làm, ghi mọi chỗ phải đoán; không còn chỗ nào thì đổi thành PASS.
  human_override:  # chi nguoi ghi

Phiếu từng lens:

- domain-correctness: UNCERTAIN — thứ tự 1 đến 6, có điều kiện đạt và cách lùi, bốn bước cloud ghi cần lời riêng của Mạnh; còn ba chỗ phải đoán (ai thao tác Vercel và DNS, cách đưa bí mật `read -rs` vào phiên, điều kiện tiên quyết không nêu).
- operational-feasibility: UNCERTAIN — bước 6 chạy `cd data-api` rồi các lệnh sau dùng đường dẫn tính từ gốc kho nên sai thư mục; không nói tới npm install, Node, psql; bước 4 không nêu ai giữ DNS của vnre.io.
- spec-alignment: UNCERTAIN — thư mục chạy lệnh bước 6, điều kiện chạy lệnh, nơi quản lý DNS và lối xử lý khi lệnh kiểm đỏ ở bước 1 đến 4 còn mơ hồ.

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval feature nào pass trên cả HEAD lẫn baseline; toàn bộ baseline của eval feature là n-a (xem mục dưới), lệnh suite xanh hai phía là regression-guard bình thường.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_pb38 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ban-mau.test.ts': bo qua baseline: tep data-api/test/ban-mau.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-trien-khai-ban-mau/probes/huong-dan.mjs: bo qua baseline: tep _acceptance/data-api-trien-khai-ban-mau/probes/huong-dan.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-trien-khai-ban-mau/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-trien-khai-ban-mau/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb38all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: mọi eval máy xanh; E8 (judgment) còn UNCERTAIN chờ người quyết ở Cổng 2, nên verdict là PENDING-JUDGMENT.

## Ghi chú người chạy lượt (vòng 1, M5)

- **Máy và cây:** M5, worktree `.claude/worktrees/pb38-cham-r1` ở `b826fbdf860d818f81ceb23366dffbf88ce3f9d8` (nhánh cục bộ `cham/pb38-r1` theo dõi `origin/claude/pb38-trien-khai-ban-mau-f79d1b`); `npm ci` riêng cho `data-api/`, `app/`, `agent/`, `pipeline/`, không symlink `node_modules`. DB thử của E11 và các suite chép từ bản DB máy thu trên M5 qua `db/db-thu.sh` (nguồn đọc từ tệp vai máy); E1–E6 chạy trên cụm PostGIS dùng một lần (`--chay-trong`).
- **pipeline_that:** chạy thử riêng trước lượt (09:38:54Z), `suite-neu-doi.mjs` bỏ qua vì nhánh không đổi vùng ca dữ liệu thật; trong Workflow cũng thoát 0 cùng lý do. Không có suite nào phải tách khỏi Workflow.
- **Script Workflow:** công cụ Workflow không nạp được `scriptPath` trong thư mục cache plugin, nên chép nguyên byte `acceptance-verify.js` của feature-loop 2.37.0 sang `.acceptance-runs/` của worktree (shasum `159df50e4f6e3a5c73114f1b5c01632e84dfebd9` khớp bản gốc). Args lấy nguyên từ `s4-args-r1.json`; hai trường `thuocChup`, `cayChup` (và ba trường metadata `generated_*`, `mainBranchInfo`) không gửi vào Workflow vì script không đọc chúng; bước sau lượt (`thuoc-vat`) đọc chúng từ tệp.
- **Hai lệch chữ đã ghi sổ, cần người phán ở Cổng Bằng chứng:** (1) E6, sổ dòng 19: ca bản Node soát stderr chứa `DATASET_MISMATCH_MESSAGE` nhập từ `src/middleware/auth.ts`, không phải chữ trần `DATASET_MISMATCH`/`data_api_dataset`. (2) AC-2, sổ dòng 20: chiều đỏ dùng một DB cùng lớp «có bảng, không dấu», không phải bản chép DB lượt; chiều xanh vẫn trên DB lượt.
- **Finding trong hợp đồng (AC-7, nhẹ):** bước 6 của `docs/ops/ban-mau-data-api.md` chạy `cd data-api` rồi khối kế dùng đường tính từ gốc kho; cùng điều E8 nêu đầu tiên trong `required_evidence`. Vòng này không sửa (lượt chấm không ghi vật).
