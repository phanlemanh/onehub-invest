---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 799474ba396e639c622499da51a3d87bef45f35c
human_signoff:
---

# Evidence Report: bang-noi-ma-du-an

Round 2. Các eval máy đều xanh. E10 (judgment) chưa người chốt: hội đồng đề xuất FAIL vì cặp #58, nên verdict là PENDING-JUDGMENT để người quyết ở Cổng 2.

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
  run_id: minted-bang-noi-ma-du-an-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    rỗng giả S16: {"ten":0,"dia_chi":0}

- eval: E2
  run_id: minted-bang-noi-ma-du-an-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 68.904708

- eval: E3
  run_id: minted-bang-noi-ma-du-an-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 71.072083

- eval: E4
  run_id: minted-bang-noi-ma-du-an-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 28808.14675

- eval: E5
  run_id: minted-bang-noi-ma-du-an-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 28808.14675

- eval: E6
  run_id: minted-bang-noi-ma-du-an-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 63.336334

- eval: E7
  run_id: minted-bang-noi-ma-du-an-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    chiều đỏ phần 2: cho nghỉ một bí danh toà S09 → tóm tắt dung() khác mốc trước

- eval: E8
  run_id: minted-bang-noi-ma-du-an-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 18649.825375

- eval: E9
  run_id: minted-bang-noi-ma-du-an-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 20147.934625

- eval: E11
  run_id: r2-l9-1-20261128131624
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 287434.339083

- eval: E12
  run_id: minted-bang-noi-ma-du-an-E12-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 128029.198417

- eval: E13
  run_id: minted-bang-noi-ma-du-an-E13-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T13:16:24Z
  output: |
    ℹ duration_ms 2854982.939625

### Judgment

Đề xuất panel cho E10: FAIL. Mục này để human_override trống cho người quyết ở Cổng 2 (T3: mọi judgment cần người).

- eval: E10
  judged_by: judge panel (3 lens, fresh context)
  verdict: UNCERTAIN
  rationale: Panel đề xuất FAIL vì cặp #58 (S07 «Ocean Park», chủ đầu tư Tổng Công ty Hàng hải Việt Nam, Số 1 Đào Duy Anh, Đống Đa) bị nối căn cứ T vào nút đã xác minh «Vinhomes Ocean Park 1» (Gia Lâm), hai dự án khác nhau chỉ trùng tên chung chung. Các cặp vào nút ứng viên S08 mới đúc khớp địa chỉ và chủ đầu tư. Người chấm cần quyết căn cứ T đủ tin để duyệt mẫu hay cần siết.
  votes:
    - domain-correctness: FAIL — Cặp #58 là hai dự án khác nhau chỉ trùng tên chung chung. Chính hai phía của cặp đã mâu thuẫn về chủ đầu tư và địa chỉ, và cặp nằm sẵn trong mẫu căn cứ T đã xác minh của the-S07.md. Các cặp vào nút ứng viên S08 mới đúc (K2, K3, phần lớn T) khớp hai phía; không thấy kiểu sai lặp lại trên 347 cặp.
    - operational-feasibility: UNCERTAIN — Các cặp vào nút ứng viên S08 (K2 11/11, K3 14, T 65) khớp địa chỉ và chủ đầu tư. Dòng #58 là nối sai. Nút S06 và nút đã xác minh không có địa chỉ hay chủ đầu tư phía nút nên khoảng 198 cặp T/K3 vào S06 (như «The Mansion», «Sky Center», «Star Hill», «Central Garden») không kiểm chứng được.
    - spec-alignment: FAIL — Cặp #58 nối sai ngay trong mẫu T đã xác minh và trong danh sách đủ E10; kiểu sai này sửa được bằng luật chặn khi chủ đầu tư hoặc địa chỉ hai phía mâu thuẫn. Đọc đủ 347 cặp vào nút ứng viên S08, không thấy cặp sai chắc chắn, chỉ ba cặp nghi ngờ (#293, #345, #99).
  required_evidence:
    - Cặp #58 bị gỡ khỏi nút «Vinhomes Ocean Park 1», hoặc có chứng cứ trong kho cho thấy S07 «Ocean Park» đúng là Vinhomes Ocean Park 1; the-S07.md và e10-cap-noi-S07.md sinh lại sau khi sửa luật, hoặc tra bản ghi S07 gốc.
    - Luật căn cứ T có kiểm đối chiếu chủ đầu tư hoặc huyện khi nút đích đã có chủ đầu tư và địa chỉ, kèm một ca test đỏ khi phá nhánh đó; số cặp T sang nút đã xác minh còn 11 hoặc ít hơn và không còn cặp mâu thuẫn chủ đầu tư rõ ràng.
    - Bảng kết quả chạy lại luật trên toàn bộ 274 cặp T kèm lý do từng cặp bị loại, chứng tỏ không loại nhầm Vinhomes Riverside, Vinhomes Ocean Park 2 và 3, Masteri Thảo Điền.
    - Bảng đối chiếu thêm cột địa chỉ hoặc chủ đầu tư phía nút cho các cặp T/K3 vào nút ứng viên S06 và nút đã xác minh có tên chung chung, hoặc mẫu người chấm soi tay ít nhất 30 cặp S06 chung chung kèm kết quả đúng/sai.
    - Phán quyết của người chấm về ba cặp còn nghi: #293 Sunshine River Park (S07 ở Đông Ngạc, nút ở Phú Thượng), #345 D'. Diamant Bleu (S07 chủ đầu tư Việt Tiến, nút chủ đầu tư Tân Hoàng Minh), #99 The Cityon (S07 ở Nghĩa Trụ, nút ghi Vinhomes Ocean Park 3, Văn Lâm, MIK).
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-28T13:16:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bang-noi-ma-du-an-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-28T13:16:24Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-28T13:16:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bang-noi-ma-du-an-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-28T13:16:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-28T13:16:24Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 2 trên 799474ba396e639c622499da51a3d87bef45f35c bằng kit 2.37.0 (soát ở sha mã 81f635cca xanh, app chỉ QV-AC-5; khác đầu nhánh chỉ ở LO-TRINH.html và contract.md). Mọi eval máy E1–E9, E11–E13 thoát 0; E13 là pipeline_that trong vòng (long_running 90, CHUNG điểm 16), suite trùng bỏ khỏi suiteCommands, vai máy phát triển bỏ qua có tên ON22-AC-10 (HT33). E10 là phán của người: hội đồng ghi UNCERTAIN, ba góc nhìn đề xuất FAIL/UNCERTAIN/FAIL quanh cặp #58 — không chốt hộ, Mạnh quyết. Chạy thử đường lùi (ho-so-ap mục 4) trên DB thử chép từ bản 08:58Z: LUI XANH 13:17:36Z. Không finding trong hợp đồng; ngoài hợp đồng gồm một mục high (daoLuat đảo được luật của nguồn khác). Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline (E11, E12, E13) đều red trên baseline (có phân biệt). Không eval nào xanh cả hai phía.

Baseline khong do
- bash _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/the.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/the.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/ap.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/ap.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/noi-san.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/noi-san.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/o-man.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/o-man.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh: bo qua baseline: tep _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh co o cay dang kiem nhung chua co o merge-base 64f487cc7f64c9806e9128dde94eee742f5519f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lần với tỉ lệ pass lẫn.

## Iterations

Round 1: đã sửa lỗi đường mất dữ liệu của hàng khác ở apThe (cuaHangKhac) và ghi các hạn chế đã biết vào known-limits. Trả về triển khai.
Round 2: mọi eval máy xanh (E1 đến E9, E11 đến E13) và năm lệnh suite xanh; E10 chưa người chốt, panel đề xuất FAIL do cặp #58 (Ocean Park). Verdict PENDING-JUDGMENT, chuyển Cổng 2.
