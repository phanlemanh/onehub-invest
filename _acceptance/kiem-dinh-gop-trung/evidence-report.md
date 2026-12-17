---
schema_version: 2
feature_slug: kiem-dinh-gop-trung
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2a0a4e4a3dc70a0a1e3a4e9bfd28dbd9cb0192f7
human_signoff: Mạnh 2026-12-14
---

# Evidence Report: kiem-dinh-gop-trung

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E1b | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | test | PASS |
| E14 | AC-7 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | ui-check | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | ui-check | PASS |

## Evidence

- eval: E14
  run_id: minted-kiem-dinh-gop-trung-E14-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-14T09:15:06Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 5794391.569

- eval: E10
  run_id: minted-kiem-dinh-gop-trung-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T09:15:06Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_gt4_app --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-khoi.test.tsx tests/gom-mu-s03-the.test.tsx
    ℹ duration_ms 12190.412417

- eval: E11
  run_id: minted-kiem-dinh-gop-trung-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-14T09:15:06Z
  screenshot: evidence/E11-step1.png
  observed: |
    Đã mở bằng Read cả hai khung (chụp 1280x2600 để thấy hết trang). Khung 1 (sáng, E11-step1.png): trang /ops/quality, đã đăng nhập ops-test@local.test. Có khối «Gom tin S03 — thước tuần» với 3 dòng, mới nhất trên đầu. W49: Gộp nhầm 4/31 · 13% [3–28], Tách nhầm 1/29 · 3% [0–18], Thẻ lệch 5, Đã duyệt cùng căn 1/2. W48: 5/28 · 18% [8–33], 2/27 · 7% [0–22], 0, 0/0. W47: 6/30 · 20% [10–35], 3/25 · 12% [2–27], 0, 0/0. Đối chiếu seed: k/n và cận khớp (ví dụ W49 4/31=12,9% cận 2,9–27,9%; W48 5/28 cận 7,9–32,9%), 5 thẻ gom tuần W49, hai thẻ đã quyết (một approved, một rejected) nên 1/2. Khung 2 (tối, E11-step2.png): cùng khối, cùng số, nền tối, chữ sáng rõ, tiêu đề, tên cột và số đọc được, không chữ chìm. Các khối khác ở trạng thái trống đúng kỳ vọng vì DB thử chỉ có seed gt4.
  network_observed: n-a (driver)

- eval: E1
  run_id: minted-kiem-dinh-gop-trung-E1-r3
  exit_code: 0
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E1b
  run_id: minted-kiem-dinh-gop-trung-E1b-r3
  exit_code: 0
  verifier: config:executors.script.gt4_nen
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-kiem-dinh-gop-trung-E2-r3
  exit_code: 0
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-kiem-dinh-gop-trung-E3-r3
  exit_code: 0
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-kiem-dinh-gop-trung-E4-r3
  exit_code: 0
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-kiem-dinh-gop-trung-E5-r3
  exit_code: 0
  verifier: config:executors.test.gt4_agent
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-kiem-dinh-gop-trung-E6-r3
  exit_code: 0
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-kiem-dinh-gop-trung-E7-r3
  exit_code: 0
  verifier: config:executors.test.gt4_db
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-kiem-dinh-gop-trung-E8-r3
  exit_code: 0
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-kiem-dinh-gop-trung-E9-r3
  exit_code: 0
  verifier: config:executors.test.gt4_lich
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E12
  run_id: minted-kiem-dinh-gop-trung-E12-r3
  exit_code: 0
  verifier: config:executors.test.gt4_app
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E13
  run_id: minted-kiem-dinh-gop-trung-E13-r3
  exit_code: 0
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-14T03:00:54Z
  carried_from_round: 3
  note: carry-forward tu round 3 — delta khong cham paths cua eval
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (thẻ #3 mở ở ?card=3, 1280 sáng): tiêu đề «Gom tin S03: luật gộp, máy tách», badge Gom tin + Chờ duyệt; hàng «Cùng căn?» chip «Luật gộp, máy tách» Tuần 2026-W49; hai cột Bản A («studio pavilion 6tr ở ngay», đăng 5 lần 2026-11-30→2026-12-02, Tin luật: offer_gt4_ui_a) và Bản B («studio s2.09 6tr ở ngay», offer_gt4_ui_b); không SĐT; ô dưới là ô Lý do và ba nút Cùng căn / Khác căn / Không biết.
    E13-step2-dien-ly-do.png: thẻ #4 «Máy gộp, luật tách», Bản A «GH2 2pn 62m² 3,85 tỷ» / Bản B «GH 2pn 3,85 tỷ», ô Lý do đã điền «Hai bản khác tầng, khác căn (kiểm giao diện E13)» 48/1.000.
    E13-step2.png: sau bấm Khác căn có toast «Đã ghi #4 · Khác căn» + Hoàn tác, panel nhảy sang thẻ #5 (2/2). E13-step3-hang-cho.png: /ops/review sau reload, «Chờ duyệt 2», danh sách chỉ #5 và #3 (thẻ #4 rời hàng chờ), mục Quyết định gần đây có #4 Khác căn kèm lý do. E13-step0-danh-sach.png: danh sách ban đầu 3 thẻ chờ (#5, #4, #3). Khớp Expected.
  network_observed: clean

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-dinh-gop-trung-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: bty0m7dxf
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-dinh-gop-trung-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-dinh-gop-trung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-dinh-gop-trung-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-14T09:15:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt).

Baseline khong do
- cd app && bash ../db/db-thu.sh oneinvest_suite_gt4_app --chay-trong node --import tsx --test --test-concurrency=1 tests/gom-mu-s03-khoi.test.tsx tests/gom-mu-s03-the.test.tsx: bo qua baseline: tep app/tests/gom-mu-s03-khoi.test.tsx co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định).

## Iterations

Round 1: E10 xanh sau khi thiếu ca bộ đọc ném lỗi bị bắt; các vòng 1–2 trả về hiện thực rồi chạy lại.
Round 3: E14 không chạy xong vì vượt thời lượng khai (long_running), BLOCKED; nâng long_running 90→140 và thêm thẻ Lối ra.
Round 4: E14, E10, E11 chạy lại trên 2a0a4e4a3, tất cả xanh; E1–E9, E12, E13 mang từ round 3 vì delta không chạm paths.
