---
schema_version: 2
feature_slug: bac-b1-chi-khu-cap-phuong
verdict: BLOCKED
failed_evals: ["E6","E7"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (bắt đầu khoảng 22:51, mốc 30 phút khoảng 23:21; tiến trình PID 60037 còn chạy lúc kiểm cuối). Chưa có dòng kết thúc. evals.yaml không khai long_running nên mặc định 30 phút. Không phải bị công cụ giết: lệnh được chuyển sang nền (ID b409x4z35), tệp output còn rỗng. Không chạy lại, không sửa code, không đổi branch."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 567031f3df9eec4612af3e70c1bcf0806198444e
human_signoff:
---

# Evidence Report: bac-b1-chi-khu-cap-phuong

Round 1. Hai eval máy đỏ (E6, E7) và một lệnh suite (pipeline_that) chưa xong sau 30 phút nên vòng này BLOCKED.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | FAIL |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |
| E9 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bac-b1-chi-khu-cap-phuong-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-1
    ℹ duration_ms 151.51

- eval: E2
  run_id: minted-bac-b1-chi-khu-cap-phuong-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-2
    ℹ duration_ms 223.931917

- eval: E3
  run_id: minted-bac-b1-chi-khu-cap-phuong-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-3
    ℹ duration_ms 141.199542

- eval: E4
  run_id: minted-bac-b1-chi-khu-cap-phuong-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-4
    ℹ duration_ms 162.921

- eval: E5
  run_id: minted-bac-b1-chi-khu-cap-phuong-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-5
    ℹ duration_ms 286.376708

- eval: E6
  run_id: minted-bac-b1-chi-khu-cap-phuong-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs
  verified_at: 2026-12-02T15:26:58Z
  output: |
    node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu
    Đo lúc 2026-12-02T15:29:50.724Z, tải 1 phút 7.4, giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút
    Tin đủ lõi: S03 3932 → 3875 · S05 5 → 5 · S06 157851 → 157851 (khớp đếm độc lập)
    Đơn vị về B0: 57 (B0 10286 → 10343; B1 142431 → 142379; B2 19357 → 19352)
    Trung vị ba lần (ms): 610 thân 056 3071, thân 146 3663 (+19.3%); data_level_units 2622 → 3828 (+46.0%); câu đơn vị DO1 2308 → 3795 (+64.4%)
    Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2, sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
    Sau ROLLBACK, offer_core_complete: provolatile 'i'
    KẾT: LỆCH — câu đơn vị DO1 chậm 64.4%, +1487 ms (trần 60% và 1500 ms)

- eval: E7
  run_id: minted-bac-b1-chi-khu-cap-phuong-E7-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh
    ba-ben 146: 171975 tin so, lệch 9514 (vd offer_f06209bddabf85c2, offer_1980ce50d28baf6f, offer_b2c985fd3e5dc47b, offer_c7cd7f1f8c00fe09, offer_e49b58dcb23ea6ce) · đối chứng thân 056: lệch 9570

- eval: E8
  judged_by: hội đồng 3 lens (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS (đề xuất)
  rationale: README xếp thứ tự sao lưu, áp rồi làm tươi, kiểm sau; có điều kiện lùi và lệnh lùi; số chạy thử có giờ đo 2026-12-01T13:55:32Z cùng số đơn vị; README nêu trước DO1 ngày áp theo lối A (khoảng 56 dòng, 51 B1 và 5 B2). Lệch nhỏ: ghi chú mốc trong kiem-sau.sql (S03 3.768 → 3.712, S06 153.004) khác số chạy thử (S03 3819 → 3763, S06 154739), không làm sai tiêu chí.
  human_override:  # chi nguoi ghi

- eval: E9
  run_id: minted-bac-b1-chi-khu-cap-phuong-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T15:26:58Z
  output: |
    bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-8
    ℹ duration_ms 359.994583

### Judge panels (đề xuất)

E8, đề xuất PASS, chờ người chốt ở Cổng 2, human_override để trống:
- domain-correctness: PASS — thứ tự sao lưu, áp, làm tươi, kiểm sau đúng; có điều kiện lùi; số chạy thử có giờ đo và số đơn vị; DO1 ngày áp khớp số chạy thử. Số mốc trong kiem-sau.sql lệch nhỏ so với số chạy thử.
- operational-feasibility: PASS — README đi đúng thứ tự, bước lùi nêu rõ khi nào lùi và bằng 146-lui.sql; so-chay-thu.md có giờ đo 2026-12-01T13:55Z, 56 đơn vị về B0 (51 B1, 5 B2). Chú thích mục 3 của kiem-sau.sql ghi số mốc cũ, nằm ngoài câu hỏi.
- spec-alignment: PASS — đúng thứ tự, có điều kiện lùi kèm lệnh lùi và bản lược đồ làm đường cuối; DO1 lối A khớp số chạy thử. Một lệch nhỏ ở số S03/S06 trong kiem-sau.sql.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_that-r1
  tình trạng: CHƯA XONG, không có mã thoát. Chạy quá 30 phút (30:16 phút lúc kiểm cuối), chuyển nền ID b409x4z35, tệp output 0 byte lúc 23:21:56, tiến trình PID 60037 còn chạy. Không do công cụ giết. Không chạy lại.
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T15:26:58Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không đo được baseline (xem dưới), không có eval nào xanh cả hai phía.

Baseline không đo:
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-1: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-2: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-3: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-4: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-5: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-8: bỏ qua baseline: tệp _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval chạy một lần, không có eval nhiều lượt.

## Iterations

Round 1: E6 đỏ (câu đơn vị DO1 chậm 64.4%, +1487 ms, vượt trần 60%); E7 đỏ (thăm dò ba bên báo lệch 9514 tin, nghi do thăm dò so boolean ba trị, xem review-findings.md); lệnh suite pipeline_that chạy quá 30 phút chưa xong nên BLOCKED. Chưa chạy lại.
