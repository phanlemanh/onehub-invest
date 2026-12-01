---
schema_version: 2
feature_slug: ro-quang-cao-ngoai-so-tin
verdict: BLOCKED
failed_evals: ["E10"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong. Chưa đọc được giá trị khai long_running cho eval pipeline_that trong evals.yaml (không kiểm tra được), nên dùng mặc định vàng 30 phút. Chưa có dòng __EXIT nên không có PASS/FAIL. Không khai killedByTool vì tool không giết lệnh."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d7dcf0ef49ccbfbb7d33f6d2aa7f823592ef50df
human_signoff:
---

# Evidence Report: ro-quang-cao-ngoai-so-tin

Round 1. Báo cáo này thay toàn bộ round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | ui-check | PASS |
| E9 | AC-8 | judgment | UNCERTAIN |
| E10 | AC-9 | script | FAIL |

## Evidence

- eval: E1
  run_id: minted-ro-quang-cao-ngoai-so-tin-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_nhan
  verified_at: 2026-12-01T16:09:30Z
  output: |
    node --test pipeline/scripts/nhan-bai-s03.test.mjs
    ℹ duration_ms 144.478083

- eval: E3
  run_id: minted-ro-quang-cao-ngoai-so-tin-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_nhan
  verified_at: 2026-12-01T16:09:30Z
  output: |
    node --test pipeline/scripts/nhan-bai-s03.test.mjs (cùng lệnh với E1, phủ cả AC-3)
    ℹ duration_ms 144.478083

- eval: E2
  run_id: minted-ro-quang-cao-ngoai-so-tin-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_audit
  verified_at: 2026-12-01T16:09:30Z
  output: |
    tập quảng cáo (báo riêng, không gộp ngưỡng): khớp 27/30 = 90.0%
    {"mot_can→mot_can":15,"khong-thanh-tin→mot_can":2,"khong-thanh-tin→khong-thanh-tin":10,"tim→tim":2,"mot_can→khong-thanh-tin":1}

- eval: E4
  run_id: minted-ro-quang-cao-ngoai-so-tin-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_db
  verified_at: 2026-12-01T16:09:30Z
  output: |
    hiệu nhánh − nền: tin S03 sống -950 · tin rời 950 (ro 820, quang-cao 45, tim 85, không nhãn 0) · bài vào Yêu cầu +708

- eval: E5
  run_id: minted-ro-quang-cao-ngoai-so-tin-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_db
  verified_at: 2026-12-01T16:09:30Z
  output: |
    Cùng lượt E4: số tin rời không nhãn = 0 (không nhãn 0).

- eval: E6
  run_id: minted-ro-quang-cao-ngoai-so-tin-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_nhanh
  verified_at: 2026-12-01T16:09:30Z
  output: |
    node --test scripts/nhanh-ro-quang-cao.itest.mjs (cụm DB trống, --chay-trong)
    ℹ duration_ms 326.043958

- eval: E7
  run_id: minted-ro-quang-cao-ngoai-so-tin-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_app
  verified_at: 2026-12-01T16:09:30Z
  output: |
    node --import tsx --test tests/data-flow-ro-quang-cao.test.tsx
    ℹ duration_ms 156.663541

- eval: E8
  run_id: minted-ro-quang-cao-ngoai-so-tin-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-01T16:09:30Z
  screenshot: evidence/E8-step1.png
  observed: |
    E8-step1.png (sáng, 1280 px, nguồn S03): Đường ống có nút «Đọc thành Yê…» với số 1 và «Rổ hàng, quả…» với số 3 (nhãn bị cắt bên phải) cạnh «Không đọc đu…» 1. Chú giải bên dưới có «Rổ hàng, quảng cáo» màu vàng. Số khớp fixture (inquiry 1, basket+ad 3). E8-step2.png: rê chuột lên nút Rổ hàng, quảng cáo hiện gợi ý «Số lượng 3, So với bài nhận 60,0%, Tỉ lệ bước 60,0%», kèm mô tả PL18 E2. E8-step3.png: rê chuột lên ngày 30/11 ở Chặng theo ngày, chú thích có Bài nhận 5, Đọc được 1, Tin rao mới 0, Gắn căn 0, Rổ hàng, quảng cáo 3, khớp basket+ad = 3. Bảng theo nguồn ghi «Đọc được 1 (20%)», khớp readable+inquiry = 1. E8-step4.png (tối): nền đen, nút Rổ hàng, quảng cáo màu tím với số 3, chú giải «Rổ hàng, quảng cáo» chấm tím, tất cả đọc được.
  network_observed: n-a (driver)

- eval: E9
  judged_by: judge panel (3 lens, fresh context)
  verdict: UNCERTAIN
  rationale: ap.md có đủ năm mục nhưng evidence/chay-thu.md không tồn tại ở đường dẫn đã giao khi judge đọc, nên không đối chiếu được «số chạy thử khớp chay-thu.md».
  human_override:  # chi nguoi ghi

- eval: E10
  run_id: minted-ro-quang-cao-ngoai-so-tin-E10-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gt8_hoi_quy
  verified_at: 2026-12-01T16:09:30Z
  output: |
    ℹ tests 80
    ℹ pass 79
    ℹ cancelled 1
    ✖ SLT-DC-10 lát s03-loai-tin: lần một thêm n, lần hai cùng seed thêm 0, --thu thêm 0 (122045 ms) — 'test timed out after 120000ms'
    Thước: một ca quá hạn 120 giây trong tệp transform-zalo-loai-tin-doi-chieu.test.mjs; 79 ca còn lại xanh.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-01T16:09:30Z
  note: mười tệp test của agent/tests đỏ (judge-run-dong-bang, judge-run, luat-trich-so-phong, model-agent, nhan-bac-s03, parsers, phieu-doc-lap, s03-len-cong, vlm-anh-s03, vocab-enrich), mỗi tệp thất bại trong dưới 70 ms. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T16:09:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-01T16:09:30Z
  note: lỗi ERR_MODULE_NOT_FOUND «Cannot find package 'pg'» từ data-api/src/db/client.ts (CG9-AC-7 /v1/deals); thiếu node_modules trong worktree. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-01T16:09:30Z
  note: ca GTA-AC-8 trong scripts/goi-thang-anthropic.test.mjs đỏ (số lời gọi 0, kỳ vọng 1). Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T16:09:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_that-r1
  exit_code: n-a (chưa có dòng kết thúc, lệnh còn chạy sau 30 phút; xem reason ở frontmatter)
  verified_at: 2026-12-01T16:09:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T16:09:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T16:09:30Z

### Phán đoán (judge) E9

- eval: E9
  judged_by: judge-subagent (fresh context)
  verdict: UNCERTAIN
  rationale: Panel đề xuất UNCERTAIN, cả ba lens cùng kết luận. Chi tiết từng lens ở dưới.
  required_evidence:
    - Tệp evidence/chay-thu.md (tạo bằng lệnh gt8_db kèm --ghi-evidence, E4) có số «tin S03 sống» trước → sau, số tin rời theo nhãn ro, quang-cao, tim, và số bài thêm vào Yêu cầu, để đối chiếu với mục 2 và bảng ô màn của ap.md.
    - Hoặc ap.md ghi thẳng các số trước → sau của ô «Tin S03 công khai» khớp với chay-thu.md.
  human_override:  # chi nguoi ghi

Phiếu từng lens:
- domain-correctness: UNCERTAIN — ap.md có đủ năm mục (lệnh áp từ main, số chạy thử, sao lưu bằng pg_dump, cách lùi qua PL14 `retired_at` về NULL, lệnh kiểm sau) và bảng bốn ô màn gồm «Rổ hàng, quảng cáo» trên /ops/data-flow. evidence/chay-thu.md không tồn tại ở đường dẫn đã giao khi đọc, bảng ô màn chỉ dẫn sang chay-thu.md chứ không tự ghi số trước → sau.
- operational-feasibility: UNCERTAIN — ap.md đủ năm mục, nêu ô «Rổ hàng, quảng cáo» (không có nút → nút có số khác 0) và cách lùi làm tin nghỉ sống lại theo PL14. chay-thu.md không có trong cây lúc đọc; ap.md không chép con số nào nên không xác nhận được «số chạy thử khớp chay-thu.md».
- spec-alignment: UNCERTAIN — ap.md đủ năm mục và có bảng trước → sau; chay-thu.md không có ở đường dẫn liệt kê, ap.md chỉ trỏ sang tệp đó nên không xác nhận được khớp số.

Ghi chú cho người quyết ở Cổng 2: git status hiện liệt kê `evidence/chay-thu.md` là tệp chưa theo dõi (do lệnh E4 ghi sau khi judge đọc). Người quyết nên mở tệp đó và đối chiếu với ap.md trước khi điền human_override.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều chưa có baseline đo được (baseline n-a), nên không có eval nào được xác nhận là xanh ở cả hai phía.

Baseline khong do
- node --test pipeline/scripts/nhan-bai-s03.test.mjs: bo qua baseline: tep pipeline/scripts/nhan-bai-s03.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/do-nhan-bai-audit.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-nhan-bai-audit.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gt8_db --chay node scripts/do-ro-quang-cao-db.mjs --kiem --ghi-evidence: bo qua baseline: tep pipeline/scripts/do-ro-quang-cao-db.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gt8_nhanh --chay-trong node --test scripts/nhanh-ro-quang-cao.itest.mjs: bo qua baseline: tep pipeline/scripts/nhanh-ro-quang-cao.itest.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx --test tests/data-flow-ro-quang-cao.test.tsx: bo qua baseline: tep app/tests/data-flow-ro-quang-cao.test.tsx co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gt8-hoi-quy.sh: bo qua baseline: tep pipeline/scripts/gt8-hoi-quy.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn eval (ghi rõ): `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'`, `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'`, `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'`. Lệnh `bash pipeline/scripts/gt8-hoi-quy.sh` fail và gắn eval E10.

## Variance

none — mọi eval chạy một lần (runs 1), không có eval nhiều lần chạy hay phương sai.

## Iterations

Round 1: E10 đỏ (một ca SLT-DC-10 quá hạn 120 giây trong lúc chạy cả bộ, 79 ca còn lại xanh); lệnh suite pipeline_that chạy quá 30 phút chưa có kết quả nên verdict BLOCKED; E9 chờ người vì chay-thu.md chưa có khi judge đọc.

