---
schema_version: 2
feature_slug: ro-quang-cao-ngoai-so-tin
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b42f18644eb585a6305cadf637f066fb1be869c6
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: ro-quang-cao-ngoai-so-tin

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
| E9 | AC-8 | judgment | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-ro-quang-cao-ngoai-so-tin-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_nhan
  verified_at: 2026-12-01T21:48:35Z
  output: |
    node --test pipeline/scripts/nhan-bai-s03.test.mjs
    ℹ duration_ms 129.625417

- eval: E2
  run_id: minted-ro-quang-cao-ngoai-so-tin-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_audit
  verified_at: 2026-12-01T21:48:35Z
  output: |
    tập quảng cáo (báo riêng, không gộp ngưỡng): khớp 27/30 = 90.0%
    {"mot_can→mot_can":15,"khong-thanh-tin→mot_can":2,"khong-thanh-tin→khong-thanh-tin":10,"tim→tim":2,"mot_can→khong-thanh-tin":1}

- eval: E3
  run_id: minted-ro-quang-cao-ngoai-so-tin-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt8_nhan
  verified_at: 2026-12-01T21:48:35Z
  output: |
    node --test pipeline/scripts/nhan-bai-s03.test.mjs (cùng lệnh với E1)
    ℹ duration_ms 129.625417

- eval: E4
  run_id: minted-ro-quang-cao-ngoai-so-tin-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_db
  verified_at: 2026-12-01T21:48:35Z
  output: |
    hiệu nhánh − nền: tin S03 sống -961 · tin rời 961 (ro 831, quang-cao 45, tim 85, không nhãn 0) · bài vào Yêu cầu +710

- eval: E5
  run_id: minted-ro-quang-cao-ngoai-so-tin-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_db
  verified_at: 2026-12-01T21:48:35Z
  output: |
    cùng lượt E4: tin rời không nhãn 0
    hiệu nhánh − nền: tin S03 sống -961 · tin rời 961 (ro 831, quang-cao 45, tim 85, không nhãn 0)

- eval: E6
  run_id: minted-ro-quang-cao-ngoai-so-tin-E6-r1
  exit_code: 0
  verifier: config:executors.test.gt8_nhanh
  verified_at: 2026-12-01T16:09:30Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-ro-quang-cao-ngoai-so-tin-E7-r1
  exit_code: 0
  verifier: config:executors.test.gt8_app
  verified_at: 2026-12-01T16:09:30Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-ro-quang-cao-ngoai-so-tin-E8-r1
  exit_code: 0
  verifier: db/db-thu.sh   # bản chạy E8 :3460 (db-thu --chay-trong + gt8-ui-seed + npm run dev); sửa nhãn lúc ký vì kho không có khoá executors.ui-check
  verified_at: 2026-12-01T16:09:30Z
  carried_from_round: 1
  screenshot: evidence/E8-step1.png
  observed: |
    E8-step1.png (sáng, 1280 px, nguồn S03): Đường ống có nút «Đọc thành Yê…» với số 1 và «Rổ hàng, quả…» với số 3 (nhãn bị cắt bên phải) cạnh «Không đọc đu…» 1. Chú giải bên dưới có «Rổ hàng, quảng cáo» màu vàng. Số khớp fixture (inquiry 1, basket+ad 3). E8-step2.png: rê chuột lên nút Rổ hàng, quảng cáo hiện gợi ý «Số lượng 3, So với bài nhận 60,0%, Tỉ lệ bước 60,0%», kèm mô tả PL18 E2. E8-step3.png: rê chuột lên ngày 30/11 ở Chặng theo ngày, chú thích có Bài nhận 5, Đọc được 1, Tin rao mới 0, Gắn căn 0, Rổ hàng, quảng cáo 3, khớp basket+ad = 3. Bảng theo nguồn ghi «Đọc được 1 (20%)», khớp readable+inquiry = 1. E8-step4.png (tối): nền đen, nút Rổ hàng, quảng cáo màu tím với số 3, chú giải «Rổ hàng, quảng cáo» chấm tím, tất cả đọc được.
  network_observed: n-a (driver)
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9
  judged_by: judge panel (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS
  rationale: ap.md có đủ năm mục (lệnh áp từ main, số chạy thử khớp chay-thu.md, pg_dump trước, cách lùi, lệnh kiểm sau) kèm bảng trước và sau cho tin S03 công khai và nút «Rổ hàng, quảng cáo».
  panel_proposal: PASS
  votes:
    - domain-correctness: PASS — năm mục đủ, số lấy từ chay-thu.md (nền 2fedfce9e), cách lùi làm tin nghỉ sống lại theo PL14.
    - operational-feasibility: PASS — lệnh áp, pg_dump, cách lùi bằng revert rồi transform lại, ngưỡng ±10% khớp số trong chay-thu.md.
    - spec-alignment: PASS — §1 đến §5 đủ, §2 trỏ tới chay-thu.md, bảng §5 có ô trước và sau.
  human_override:  # chi nguoi ghi

- eval: E10
  run_id: minted-ro-quang-cao-ngoai-so-tin-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gt8_hoi_quy
  verified_at: 2026-12-01T21:48:35Z
  output: |
    bash pipeline/scripts/gt8-hoi-quy.sh
    ℹ duration_ms 224.255916

- eval: E11
  run_id: minted-ro-quang-cao-ngoai-so-tin-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T21:48:35Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3272922.276875

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ro-quang-cao-ngoai-so-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T21:48:35Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Lưu ý: chỉ E11 có baseline red; các eval còn lại không đo được trên baseline (xem bên dưới), nên chưa chứng minh được phân biệt bằng A/B.

Baseline khong do
- node --test pipeline/scripts/nhan-bai-s03.test.mjs: bo qua baseline: tep pipeline/scripts/nhan-bai-s03.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/do-nhan-bai-audit.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-nhan-bai-audit.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gt8_db --chay node scripts/do-ro-quang-cao-db.mjs --kiem --ghi-evidence: bo qua baseline: tep pipeline/scripts/do-ro-quang-cao-db.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gt8-hoi-quy.sh: bo qua baseline: tep pipeline/scripts/gt8-hoi-quy.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: S4 vòng 1 BLOCKED — suite đối chiếu SLT-DC vượt trần 30′ của lượt chấm; GS phán 01/12 chuyển E11 sang long_running 90 và cho gt8-hoi-quy chỉ chạy năm tệp thuần.
Round 2: toàn bộ eval PASS ở commit 69dfa3de7; E6, E7, E8 mang từ round 1 (delta không chạm paths).


### Re-pin lần 1 — 2026-12-02, do hoá cũ do gộp main + E4 ghi ra .acceptance-runs (lời Mạnh 02/12)
run_id: repin-20261202T074250Z-46992
sha: 74d41724130bca26dec258f9633f3a6c95970d26 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8, E9 (E9 không khai paths) · AC không có chốt máy: AC-7, AC-8 · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 3/8

### Re-pin lần 2 — 2026-12-02, do hoá cũ do gộp main (#643, #655, #657, #659) sau ghim 74d41724
run_id: repin-20261202T112439Z-95718
sha: b42f18644eb585a6305cadf637f066fb1be869c6 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8, E9 (E9 không khai paths) · AC không có chốt máy: AC-7, AC-8
