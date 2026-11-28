---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 655376203d98a423e93633085b5aaf6e67480a6d
human_signoff:
---

# Evidence Report: bang-noi-ma-du-an

Round 3. Mọi eval máy xanh. Còn E10 là mục judgment chờ người; cả ba judge đề xuất FAIL, người quyết ở Cổng 2.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | judgment | UNCERTAIN |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bang-noi-ma-du-an-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    rỗng giả S16: {"ten":0,"dia_chi":0}

- eval: E2
  run_id: minted-bang-noi-ma-du-an-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 62.506042

- eval: E3
  run_id: minted-bang-noi-ma-du-an-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 69.653833

- eval: E4
  run_id: minted-bang-noi-ma-du-an-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 39087.605916

- eval: E5
  run_id: minted-bang-noi-ma-du-an-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 39087.605916

- eval: E6
  run_id: minted-bang-noi-ma-du-an-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 85.979334

- eval: E7
  run_id: minted-bang-noi-ma-du-an-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    chiều đỏ phần 2: cho nghỉ một bí danh toà S09 → tóm tắt dung() khác mốc trước

- eval: E8
  run_id: minted-bang-noi-ma-du-an-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 15524.84575

- eval: E9
  run_id: minted-bang-noi-ma-du-an-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 16312.798667

- eval: E11
  run_id: minted-bang-noi-ma-du-an-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 281676.957416

- eval: E12
  run_id: minted-bang-noi-ma-du-an-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 125080.081709

- eval: E13
  run_id: r3-l11-1-20261128150740
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T15:07:40Z
  output: |
    ℹ duration_ms 2610633.076459

### Judgment

Panel đề xuất cho E10 (người chốt ở Cổng 2). Ba judge cùng đề xuất FAIL; để trống human_override.

- lens: domain-correctness — FAIL — Cặp #58 trong e10-cap-noi-S07.md nối S07 "Ocean Park" (chủ đầu tư Tổng Công ty Hàng hải Việt Nam, Số 1 Đào Duy Anh, Đống Đa) vào nút đã xác minh "Vinhomes Ocean Park 1" (VINHOMES, Gia Lâm). Hai dự án khác nhau chỉ trùng tên chung; căn cứ T không so địa chỉ hay chủ đầu tư, nên là kiểu sai lặp lại, sửa được bằng luật. Judge mới đọc dòng 1–246 trong 357 dòng; phần đã đọc, các cặp vào nút ứng viên S08 mới đúc nhìn chung khớp.
- lens: operational-feasibility — FAIL — Cùng cặp #58, chủ đầu tư và địa chỉ lệch hẳn nút kia. Sửa được bằng luật (không nối khi chủ đầu tư hai phía lệch, hoặc khi tên nguồn chỉ là phần rút gọn của tên nút). Các cặp K2, K3 và phần lớn T vào nút S08 mới đúc đã đọc đều khớp. Judge chưa đọc từ dòng 247 trở đi.
- lens: spec-alignment — FAIL — Trong 347 cặp có ít nhất một cặp sai rõ là #58. Ngoài ra #107 The Heritage Láng Hạ (Ngõ 5 Láng Hạ, Ba Đình so với Số 29 Láng Hạ, Đống Đa) và #293 Sunshine River Park (Đông Ngạc so với Phú Thượng) đáng nghi.

- eval: E10
  judged_by: judge panel (3 lens, fresh context)
  verdict: UNCERTAIN
  rationale: Ba lens cùng đề xuất FAIL vì cặp #58 (Ocean Park của Tổng Công ty Hàng hải Việt Nam nối nhầm vào Vinhomes Ocean Park 1) và hai cặp đáng nghi #107, #293; chưa có người xác nhận.
  required_evidence:
    - Sửa cặp #58 trong e10-cap-noi-S07.md (gỡ nối hoặc chuyển chờ duyệt), chạy lại thẻ để cặp rơi khỏi ngả T và băm the-S07.md đổi theo.
    - Luật hoặc cổng mới cho căn cứ T gặp nút đã xác minh, so địa chỉ hoặc chủ đầu tư khi tên chung chung; đoạn luật trong pipeline/sql hoặc mappings kèm kết quả chạy lại, mọi cặp T vào nút đã xác minh có địa chỉ hai phía khớp.
    - Phần còn lại của e10-cap-noi-S07.md (dòng 247–357) kèm kết quả soát không còn cặp mâu thuẫn chủ đầu tư hoặc địa chỉ.
    - Ghi chú xác minh cho #107 The Heritage Láng Hạ và #293 Sunshine River Park (cùng dự án hay gỡ khỏi thẻ), lấy ở evidence/the-S07.md hoặc tệp ghi chú kèm theo.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-28T15:07:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bang-noi-ma-du-an-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-28T15:07:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-28T15:07:40Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bang-noi-ma-du-an-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-28T15:07:40Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-28T15:07:40Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 3 (vòng cuối trong trần) trên 655376203d98a423e93633085b5aaf6e67480a6d bằng kit 2.37.0; soát M5 năm job xanh, app chỉ QV-AC-5. Mọi eval máy E1–E9, E11–E13 thoát 0; E13 là pipeline_that trong vòng (long_running 90), vai máy phát triển bỏ qua có tên ON22-AC-10 (HT33). E10 là phán của người: hội đồng ghi UNCERTAIN, đề xuất FAIL — không chốt hộ. CÒN BA FINDING TRONG HỢP ĐỒNG (AC-4 medium, AC-7 medium, AC-8 low) — hết trần, dừng theo lời GS. Chạy thử đường lùi lại sau bản sửa daoLuat: LUI XANH 15:08:55Z (ho-so-ap mục 4, thay kết quả 13:17Z). Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay.

Không có eval nào được liệt kê là không-phân-biệt. Lệnh suite xanh cả hai phía là regression-guard bình thường.

## Variance

none — mọi eval chạy một lần, không có eval nhiều lượt.

## Iterations

Round 1, Round 2: lịch sử nằm trong run-log.jsonl, không lặp lại ở đây.
Round 3: mọi eval máy xanh (E1–E9, E11–E13); E10 là judgment chờ người, ba lens đề xuất FAIL vì cặp #58 nối nhầm Ocean Park. Verdict PENDING-JUDGMENT, chuyển Cổng 2.
