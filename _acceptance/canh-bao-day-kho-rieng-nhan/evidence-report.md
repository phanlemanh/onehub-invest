---
schema_version: 2
feature_slug: canh-bao-day-kho-rieng-nhan
verdict: BLOCKED
failed_evals: []
reason: 'E7 — lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- ''cd pipeline && npm run test:that''` vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT. Cách xử lý là chạy lại với thời lượng chờ dài hơn, không phải sửa mã.'
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0f23d8a8644f46b21f96552397665664e2a960e4
human_signoff:
---

# Evidence Report: canh-bao-day-kho-rieng-nhan

Vòng 2. E1 đến E5 mang từ vòng 1 (delta không chạm paths của chúng). E7 là eval mới khai ở vòng này và bị chặn vì quá thời lượng chờ. E6 là judgment, chờ người.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (carry-forward từ round 1) |
| E2 | AC-2 | test | PASS (carry-forward từ round 1) |
| E3 | AC-3 | test | PASS (carry-forward từ round 1) |
| E4 | AC-4 | test | PASS (carry-forward từ round 1) |
| E5 | AC-5 | test | PASS (carry-forward từ round 1) |
| E6 | AC-6 | judgment | đề xuất PASS, chờ người điền human_override |
| E7 | AC-1 | test | BLOCKED |

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-kho-rieng-nhan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_dich
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-canh-bao-day-kho-rieng-nhan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_cam
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-canh-bao-day-kho-rieng-nhan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_kiem_quyen
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-canh-bao-day-kho-rieng-nhan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_boc
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-canh-bao-day-kho-rieng-nhan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_quet
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-canh-bao-day-kho-rieng-nhan-E7-r2
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-06T12:52:25Z
  output: |
    Lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT (vượt long_running đã khai).
    Dòng cuối trước khi hết hạn: test scripts/transform-zalo-loai-tin-doi-chieu.test.mjs
    báo «Promise resolution is still pending but the event loop has already resolved».
    Trạng thái: BLOCKED, chưa có kết luận về mã.

### Judgment

- eval: E6
  judged_by: judge-subagent (fresh context), ba lăng kính
  verdict: PASS (đề xuất)
  rationale: Ba lăng kính cùng đề xuất PASS, xem phiếu bên dưới. Chưa có human_override.
  human_override:  # chi nguoi ghi

Phiếu panel E6 (đề xuất, người quyết ở Cổng 2):

- domain-correctness: PASS — Mục 3 của hồ sơ áp có đủ mười bước đúng thứ tự đề bài, kèm trạng thái trước (mục 1), số chạy thử (mục 2), cách lùi (mục 4) và lệnh kiểm sau (mục 5). Bước 4–5 có đoạn «Khoảng hở» nói lượt gửi lỗi thoát 4 và cảnh báo trễ chứ không mất. Runbook nêu đích gửi là kho nhận, token chỉ chọn kho nhận với Contents đọc-ghi, Issues và Metadata chỉ đọc. Cả hai tệp đều ghi agent và ZV không tạo, không đọc, không in, không cầm token. Lệnh chỉ trỏ đường tệp qua `CANH_BAO_TOKEN_TEP`. Phần «số giả lập» ở mục 2 còn ghi «điền ở S4», nhưng đó là chỗ chờ điền theo thiết kế, còn ngưỡng và mã mong đợi đã ghi rõ.
- operational-feasibility: PASS — Hồ sơ áp có đủ năm mục (§1 trạng thái trước, §2 số chạy thử, §3 lệnh áp, §4 cách lùi, §5 lệnh kiểm sau). Mười bước ở §3 đi đúng thứ tự đề bài, gồm số kho token mới phải bằng 1, tệp token cũ 0600, `--kiem-thu-hoi` trả 401 rồi xoá tệp, và `--kiem-quyen` lần hai. Bước 5 có câu «Khoảng hở». Runbook nêu đích gửi là kho nhận, token chỉ chọn kho nhận với Contents đọc-ghi, Issues và Metadata chỉ đọc, và cả hai tệp đều ghi agent không tạo, đọc, in hay cầm token. Hai số ở §2 còn ghi «điền ở S4»; hồ sơ nêu rõ đo ở đâu, nhưng giá trị thật chưa có trong tệp.
- spec-alignment: PASS — Mục 3 của hồ sơ áp có đủ 10 bước đúng thứ tự đề bài, kèm trạng thái trước (mục 1), số chạy thử (mục 2), cách lùi (mục 4) và lệnh kiểm sau (mục 5). Bước 5 có đoạn «Khoảng hở» nói lượt gửi lỗi thoát 4 và cảnh báo trễ chứ không mất. Runbook nêu đích là kho nhận và token chỉ chọn kho này với Contents đọc-ghi, Issues và Metadata chỉ đọc. Cả hai tệp đều nói agent không tạo, đọc, in hay cầm token, và không có câu nào bảo làm ngược lại. Mục 2 còn chỗ «điền ở S4» cho số đo thật, nhưng ngưỡng và mã mong đợi đã ghi rõ.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z
  note: suite-neu-doi đã bỏ qua suite này (không chạy npm run test:lint-rules) vì 18 tệp đổi nằm ngoài app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**. Mã thoát 0 không phải bằng chứng suite lint đã chạy và qua.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-06T12:52:25Z
  note: suite-neu-doi đã bỏ qua suite này vì 18 tệp đổi nằm ngoài vùng của nó. Mã thoát 0 không phải bằng chứng suite đã chạy.

## Đối chứng và số đo (ghi theo lời GS, ngoài lượt chấm)

Số đo `pipeline_that` vòng 2 trên Mac mini, đọc từ `.acceptance-runs/canh-bao-day-kho-rieng-nhan/s4-lenh-dai/r2-l1-1-20261206125225.log`:
- Bộ chạy node đã chạy 4480,5 giây (74,7′) khi kit ngắt ở trần 75′, mã thoát 143.
- Đã báo 33 ca, 32 đạt. Ca thứ 33, tệp `scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`, bị ngắt giữa chừng sau 474,7 giây («Promise resolution is still pending»): đó là dấu bị dừng, không phải ca đỏ thật.
- Ca dài nhất: DO1-AC-6, 1464 giây (24,4′).
- Không còn tiến trình sót và không còn DB lượt sau lượt chấm (đã soát lúc 2026-12-06T14:44:39Z).

Đối chứng soát M5 (container ci-test-local):
- pipeline 1396/1492, 0 ca đỏ, ở `c2dff7cdfa043c21b7023547f4d2a4526f924c5e`. Từ `c2dff7cdf` tới `0f23d8a86` chỉ đổi tệp hồ sơ `_acceptance/`.
- app 1422/1478 và agent 421/432 ở `21ad80dc1`.
- scripts có 43 ca đỏ do mawk của container, có từ #696, ngoài vòng này. GS đề nghị ghi Known limits khi ký.

GTA-AC-8 (đỏ ở vòng 1): chạy riêng `pipeline/scripts/goi-thang-anthropic.test.mjs` thì xanh ở worktree và ở main `da5e9f40e`. Ở vòng 2, `pipeline_a` xanh trọn.

## Known limits

## Ngoài hợp đồng

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (không eval nào có runs lớn hơn 1)

## Iterations

Round 1: BLOCKED — suite pipeline_that vượt trần chờ 30′; GS phán khai E7 với long_running 75 (số đo 49–59′ cộng 25%).
Round 2: E1 đến E5 mang từ round 1; E7 chạy lại nhưng vượt thời lượng khai (lệnh chờ trả quá hạn, chưa có dòng kết thúc), BLOCKED. Cần chạy lại E7 với thời lượng chờ dài hơn.
