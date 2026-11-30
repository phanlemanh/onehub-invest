---
schema_version: 2
feature_slug: khoang-gia-m2-suy-ra
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8fd500724714f8b712b261bd58898d4e993ba51a
human_signoff:
---

# Evidence Report: khoang-gia-m2-suy-ra

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | judgment | UNCERTAIN |
| E13 | AC-2 | script | PASS |
| E14 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-khoang-gia-m2-suy-ra-E1-r1
  exit_code: 0
  carried_from_round: 1
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-khoang-gia-m2-suy-ra-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-2
    ℹ duration_ms 56863.758583

- eval: E3
  run_id: minted-khoang-gia-m2-suy-ra-E3-r1
  exit_code: 0
  carried_from_round: 1
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-khoang-gia-m2-suy-ra-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh
    khoang-gia-suy-ra-do: đạt

- eval: E5
  run_id: minted-khoang-gia-m2-suy-ra-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-5
    ℹ duration_ms 16590.851083

- eval: E6
  run_id: minted-khoang-gia-m2-suy-ra-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-6
    ℹ duration_ms 15790.224042

- eval: E7
  run_id: minted-khoang-gia-m2-suy-ra-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-7
    ℹ duration_ms 12576.098875

- eval: E8
  run_id: minted-khoang-gia-m2-suy-ra-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-11-30T10:18:32Z
  screenshot: evidence/E8-step1.png
  observed: |
    Da mo tung file frame bang Read. step1 (1280 sang, tab=thieu page=377): hang dau «Re trong phuong» (Binh Phu, tim); 7 hang ke tiep nhin thay deu badge vien xanh «Gia tot · suy ra» (Vinhomes Grand Park · 83 can · 3 PN, Ocean Park 1 · 502 can · 1 PN...), cot Gia ghi «2,5 ty · 25–31 tr/m2 suy ra», cot Giam so thuoc «−35%» + «Thuoc du an × 3 PN · 48 tr/m2», «Thieu 5»; khac han badge «Gia tot» xanh dac. step2 (Tat ca p1): 9 hang dau deu badge «Gia tot» xanh dac, gia/m2 don (28 tr/m2), khong dong suy ra. step3: sheet «Can ho · 3PN · Long Binh», 2,5 ty 25–31 tr/m2 · suy ra, −35%, khoi «Vi sao gia tot» day du 5 y (cau + Khoang gia/m2, Dai m2 ≈ 81–100 m2 · suy ra · du an × 3 PN, 162 can, Thuoc du an 48 tr/m2 · 83 can × 3 PN, Muc giam o dau dat 35%). step4: trang mot can thue, khoang 137–185 nghin/m2 · suy ra va dai ≈ 27–36 m2, khong badge suy ra. step5: cung khung step1 o che do toi, badge xanh sang doc duoc. step6: 390px bang rut thanh cot Can/Gia, badge «Gia tot · suy ra» duoi ten, khong cat ngang; scrollWidth 390 / clientWidth 390. step7: sheet 390px day du khoi «Vi sao gia tot» 5 y, dialog 389/389, khong cuon ngang. step8: trang mot can sang, khoi «So voi thuoc phuong» dau tien ghi «Nhan suy ra dang tat: kiem nguoc 87% < 90%», khoang + dai van co, khong badge suy ra (header chip 2,5 ty / Chua tinh duoc muc giam / S03). step9: cung trang o che do toi, cung cau, doc ro. step10: trang mot can chi con khoi loi do «Khong tai duoc can nay», ma loi 2393743850, nut «Thu lai», khong render noi dung can. Tat ca khung khop Expected; 3 ghi chu o outputTail (backtest chi bat=false chua du, khoang trong phan trang 70-376, tin roi danh sach khi nhan tat) la quan sat, khong mau thuan Expected. Khong con server nao do minh dung de tat (3461 la cua giam sat, giu nguyen).
  network_observed: n-a (driver)

- eval: E9
  run_id: minted-khoang-gia-m2-suy-ra-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-8
    ℹ duration_ms 2418.856917

- eval: E10
  run_id: minted-khoang-gia-m2-suy-ra-E10-r1
  exit_code: 0
  carried_from_round: 1
  verifier: config:executors.suite.app
  verified_at: 2026-11-30T05:02:01Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E11
  run_id: minted-khoang-gia-m2-suy-ra-E11-r1
  exit_code: 0
  carried_from_round: 1
  verifier: config:executors.design.floor
  verified_at: 2026-11-30T05:02:01Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E13
  run_id: minted-khoang-gia-m2-suy-ra-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: bash _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh
    ℹ duration_ms 241065.436834

- eval: E14
  run_id: r2-l8-1-20261130101832
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T10:18:32Z
  output: |
    lenh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 4220169.839041

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T10:18:32Z

### Judge

Panel giu nguyen tu round 2 — inputs khong doi, khong cham lai; rationale xem round do.

- domain-correctness: PASS (r2)
- operational-feasibility: PASS (r2)
- spec-alignment: FAIL (r2)

- eval: E12
  judged_by: judge panel (carried, r2)
  verdict: UNCERTAIN
  rationale: Panel de xuat PASS nhung lens spec-alignment bat dong thuan (carried tu round 2, xem round do).
  required_evidence:
    - Dòng 276 của app/src/lib/deals-chi-tiet.ts (hàm cauSuyRa) đổi «căn rộng nhất» thành «căn nhỏ nhất» (hoặc diễn đạt khớp «giá ÷ p10»), hoặc CONTEXT.md có câu chứng minh tương ứng nói rõ «căn rộng nhất» là đúng. Lấy ở hai tệp trên rồi chấm lại E12.
    - Một câu trong CONTEXT.md mục «Giá tốt · suy ra» khớp từng chữ với chuỗi cauSuyRa, để hai bên đối chiếu được.
  human_override:  # chi nguoi ghi

## Known limits

## Ngoài hợp đồng

## Analyst

none — khong eval nao xanh ca hai phia: E14 red tren baseline (co phan biet); cac eval con lai la eval moi, khong do duoc baseline (n-a).

Baseline khong do
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-2: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-5: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-6: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-7: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-8: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh: bo qua baseline: tep _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh co o cay dang kiem nhung chua co o merge-base c2365cfd509b6ceb4e9c6457a2716f2783b54410 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — moi eval multi-run deu dong nhat (moi eval chay mot lan, deterministic).

## Iterations

Round 1: E1, E3, E10, E11 xanh (run 2026-11-30T05:02:01Z); cac eval con lai chua hoan tat trong round do.
Round 2: E2, E4, E5, E6, E7, E8, E9, E13, E14 va cac lenh suite xanh tren cay 8fd500724; E1, E3, E10, E11 carry-forward tu round 1; E12 giu nguyen panel tu round 2, cho nguoi quyet o Cong 2 (PENDING-JUDGMENT).
