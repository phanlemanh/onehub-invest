---
schema_version: 2
feature_slug: phuong-khong-trai-du-an
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9a734b41c43bce0a4158c62f04e8eff81c02b1bc
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: phuong-khong-trai-du-an

Round 2 (thay trọn round 1; lịch sử ở mục Iterations).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | judgment | PENDING (hội đồng đề xuất PASS, chờ người) |
| E9 | AC-7 | script | PASS |

## Evidence

Lệnh chung cho E1 đến E7: `bash _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh` (một lần chạy, mọi ca PKT-AC-1 đến PKT-AC-7 trong cùng lượt).

- eval: E1
  run_id: minted-phuong-khong-trai-du-an-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E2
  run_id: minted-phuong-khong-trai-du-an-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E3
  run_id: minted-phuong-khong-trai-du-an-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E4
  run_id: minted-phuong-khong-trai-du-an-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E5
  run_id: minted-phuong-khong-trai-du-an-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E6
  run_id: minted-phuong-khong-trai-du-an-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E7
  run_id: minted-phuong-khong-trai-du-an-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 52790.501458
    __EXIT=0

- eval: E9
  run_id: r2-l2-1-20261130104327
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T10:43:27Z
  output: |
    ℹ duration_ms 3189831.580041
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phuong-khong-trai-du-an-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T10:43:27Z

### Mục judgment (đề xuất, chờ người)

- eval: E8
  judged_by: hội đồng ba lăng kính (panel giữ nguyên từ round 2, inputs không đổi, không chấm lại; rationale xem round đó)
  panel_proposal: PASS
  votes:
    - domain-correctness: PASS (r2)
    - operational-feasibility: PASS (r2)
    - spec-alignment: PASS (r2)
  human_override: Mạnh 2026-11-30 — Đạt

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature có baseline đều red trên baseline (có phân biệt): E9 red.

Baseline không đo:
- bash _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh: bo qua baseline: tep _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate hỗn hợp.

## Notes

- Lượt THỬ LẠI CÙNG round 2 (s4-args: «round 2 BLOCKED vì hạ tầng (mu) — thử lại CÙNG round, không đếm vào trần»; một lần duy nhất). Chấm 2 trên M5, kit acceptance-gate/feature-loop 2.37.0 (gọi tường minh), workflow `wf_f5f19a6e-ffa`, đỉnh chấm `818496083b8d665e1efb3bb8caf55bf1d12e9122`, carry-anchor `301ebf059` (mang sang: panel E8 và 4 finding vòng 1; không eval máy nào carry — E9 chạy với `long_running: 75`, lệnh trùng nguyên văn suite `pipeline_that`). Mở lúc tải 1 phút 5.48, không lượt chấm nào khác chạy `pipeline_that` trên M5 (kiểm bằng ps); đỉnh tải 17.74 lúc 11:44Z.
- Kết quả: E1–E7 PASS (`probes/test-hang.sh`, thoát 0, 52,8 s), E9 PASS (`pipeline_that` thoát 0, 3.189,8 s ≈ 53′, dưới trần 75′), 7 suite còn lại thoát 0, E8 hội đồng đề xuất PASS (mang sang từ round 2) → PENDING-JUDGMENT chờ người ở Cổng Bằng chứng (T3: mọi judgment item).
- Chạy thử ngoài vòng trước khi mở (GS giao): `bash _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh` tại `818496083` → 32/32 ca, 0 bỏ qua, thoát 0, 115 s (tải lúc mở 27.99 do lượt PB13 của chấm-1 còn chạy). Ca «PKT-AC-8 goc của nhãn đã bị dọn khỏi areas» có assert dương cột = W1 (phân xử lại bước 4 nhận phường kế thừa duy nhất) và xanh khi chạy thật. Kiểm độc lập trước đó của chấm 2 (tin không có phường kế thừa) ra cột NULL — hai kết quả nhất quán: cột sau lùi là kết quả luật 102 trên dữ liệu của tin.
- Kiểm độc lập ở các vòng trước vẫn giữ: 143 → 145 trạng thái cuối, áp lại, lùi 145-lui → 143-lui (13 điểm, vòng 1); ca goc bị dọn với tệp lùi thật, chiều đỏ vỡ khoá ngoại thật, đối chứng goc còn (7 điểm, vòng 2).
- Phát hiện của chấm 2 (kiểm độc lập ngoài workflow ở 301ebf059, GS xếp NGOÀI hợp đồng → hàng riêng, không chặn vòng): **chiều tiến của 143 vỡ khoá ngoại khi goc của nhãn đã bị dọn khỏi `areas`**; bản vá chỉ phủ đường lùi (`143-lui.sql`). Tái hiện trên DB thử dựng đủ migration: P, Q (market), W1 ∈ P, G ∈ Q; tin S03 `T1` cột W1 mang nhãn `{method registry_inherit, tier inferred, nguon du-an-trai-tinh, goc G, v W1, ly_do trai-tinh-du-an}`; `DELETE FROM areas WHERE id = G`; `SELECT resolve_offer_fields(NULL)` (trong giao dịch, ROLLBACK) → `insert or update on table "sale_offer_records" violates foreign key constraint "sale_offers_area_id_fkey"`. Nguyên nhân: trong `resolve_offer_area_trai_tinh`, G không còn trong `areas` thì `trai` = false nhưng dòng vẫn vào `muc` vì `la_nhan`, `cot_moi` = goc đã xoá. Bên viết đã chứng minh trong kho không có đường tự xoá khu vực có admin_code (reassign-areas bước 4/5); vá thuộc hàng riêng (migration mới, 143 đã commit).

## Iterations

Round 1: E1 đến E7 BLOCKED — suite `cd pipeline && npm test` vượt trần chờ 30 phút trên M5; chuyển E1 đến E7 sang lệnh hẹp test-hang.sh, thêm E9 khai long_running cho suite pipeline_that.
Round 2: E1 đến E7 và E9 đạt, mọi lệnh suite hồi quy xanh; còn E8 chờ người ký (PENDING-JUDGMENT).

### Re-pin lần 1 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T173154Z-88723
sha: 21342b17c5699a645a0c88c9a6d7e52f7a740525 · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · AC không có chốt máy: AC-8

### Re-pin lần 2 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T202345Z-28107
sha: 9a734b41c43bce0a4158c62f04e8eff81c02b1bc · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · AC không có chốt máy: AC-8
