---
schema_version: 2
feature_slug: offer-unit-gom-mot-lan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent (Workflow, Mạnh cho chạy) + M5.chấm-2 chạy lại phần đỏ hạ tầng
enforcement_mode: strict
bypass_used: false
verified_commit: 9738792e6088ea08a6939ee35fcdadd4e31bca76
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: offer-unit-gom-mot-lan

Round 1. Lượt Workflow 12:45Z đỏ E4, E6 và suite pipeline_that, cả ba do hạ tầng (tải 15 trên M5, hết đĩa). Chạy lại một lần theo luật «hạ tầng, không tính vòng»: cả ba xanh. Mọi eval máy đạt; E7 (judgment, T3) chờ người.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | judgment | UNCERTAIN |

## Evidence

- eval: E1
  run_id: db-thu-14862
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/db.sh
  verified_at: 2026-12-04T12:45:44Z
  output: |
    db-view: đạt

- eval: E2
  run_id: minted-offer-unit-gom-mot-lan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/that.sh
  verified_at: 2026-12-04T12:45:44Z
  output: |
    that view: đạt

- eval: E3
  run_id: minted-offer-unit-gom-mot-lan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/that.sh
  verified_at: 2026-12-04T12:45:44Z
  output: |
    that so-600: đạt

- eval: E4
  run_id: offer-unit-gom-mot-lan-E4-20261204-lai3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/that.sh
  verified_at: 2026-12-04T23:21:12Z
  output: |
    chạy lại (lượt đầu 12:45Z: 0/5 vòng hợp lệ, tải 15.02 > 8 — hạ tầng). Lượt 23:13Z–23:21Z, tải 3.2–3.9 ở cả năm vòng:
    ĐẠT 600 đủ với 160 ≤ 70% với 138: 11541 ms và 25030 ms, tỉ lệ 0.461
    ĐẠT 600 đủ − 600 nền (160) ≤ 2000 ms: chênh 302 ms
    ĐẠT 600 đủ − 600 nền (160) ≤ 20% của 600 nền: chênh 302 ms, nền 11303 ms, tỉ lệ 0.027
    ĐẠT gom chạy một lần với 160 (loops=1 ở cả hai câu): loops 1, 1
    ĐẠT mỗi CTE với 138 chậm hơn 160 ít nhất 5 lần: 9843/730 ms (gấp 13.5), 9359/729 ms (gấp 12.8)
    that toc-do: đạt · số thô .acceptance-runs/offer-unit-gom-mot-lan/toc-do.json

- eval: E5
  run_id: minted-offer-unit-gom-mot-lan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/that.sh
  verified_at: 2026-12-04T12:45:44Z
  output: |
    that noi-doc: đạt

- eval: E6
  run_id: offer-unit-gom-mot-lan-E6-20261204-lai2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/offer-unit-gom-mot-lan/probes/db.sh
  verified_at: 2026-12-04T15:15:49Z
  output: |
    chạy lại (lượt đầu 12:45Z: db-ap 5/5 ca đạt, ca thời gian của bộ test 131 vượt trần 15 giây lúc tải 15 — hạ tầng).
    Lượt 15:15Z, 47 giây: db-ap 5/5; bộ test ghép 131 pass 21, fail 0; «db.sh ap: đạt».

- eval: E7
  executor: judgment
  judged_by: judge panel đề xuất (domain-correctness, operational-feasibility, spec-alignment)
  verifier: judgment
  verified_at: 2026-12-04T12:45:44Z
  verdict: UNCERTAIN
  rationale: Cả ba lens cùng một kết luận. Tệp ap-may-thu.md có lệnh áp, sao lưu định nghĩa view cũ, cách lùi và lệnh kiểm sau. Mục «số chạy thử» (bước 3) vẫn toàn ô «chờ lượt M5» nên chưa đủ năm thứ. L600 có DELETE nhưng nằm trong BEGIN và ROLLBACK. Tệp gọi probes/loops-600.mjs và migration 160 mà nằm ngoài input nên chưa xác nhận chạy được từ chính tệp.
  required_evidence:
    - Bảng bước 3 của _acceptance/offer-unit-gom-mot-lan/ap-may-thu.md điền số thật từ .acceptance-runs/offer-unit-gom-mot-lan/toc-do.json và đầu ra that.sh so-600 (trung vị 600 đủ và nền cho bản 138 và 160, loops của gan_can_link và truc_link, unit_linked và stack_linked). Số này phụ thuộc E4, hiện chưa đo được.
    - Xác nhận probes/loops-600.mjs và db/migrations/160_offer_unit_gom_mot_lan.sql tồn tại, khớp cách tệp gọi, migration chỉ chứa CREATE OR REPLACE VIEW, và data_flow_snapshot không đổi sau ROLLBACK.
  human_override: Mạnh 2026-12-05 — Đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-test_that-r1
  kết quả: đỏ ở lượt đầu (hạ tầng đĩa) — thay bằng khối «Chạy lại suite (hạ tầng)» bên dưới
  verified_at: 2026-12-04T12:45:44Z
  ghi chú: thất bại ở scripts/transform-zalo-loai-tin-doi-chieu.test.mjs, Postgres báo «No space left on device» (53100, hint: Check free disk space). Lỗi hạ tầng đĩa của máy chấm, không gắn eval nào; vẫn tính là lệnh suite đỏ chờ chạy lại sau khi dọn đĩa.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-offer-unit-gom-mot-lan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T12:45:44Z

### Chạy lại suite (hạ tầng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: offer-unit-gom-mot-lan-SUITE-pipeline_that-20261204-lai2
  exit_code: 0
  verified_at: 2026-12-04T15:02:39Z
  output: |
    lượt đầu đỏ do hết dung lượng đĩa; chạy lại 13:55Z–15:02Z: tests 37 · pass 37 · fail 0.

### Bằng chứng E7 đòi (cho người chấm E7)

- Bảng bước 3 của ap-may-thu.md, số thật trên bản chép M5 (oneinvest_suite_oug0412), từ toc-do.json lượt 23:21Z và so-600 lượt 12:48Z:
  - Trung vị 600 đủ (5 vòng): bản 138 25030 ms · bản 160 11541 ms.
  - Trung vị 600 nền: bản 138 17548 ms · bản 160 11127 ms.
  - Aggregate dưới gom, loops (gan_can_link, truc_link): bản 138 1, 1 · bản 160 1, 1; CTE chạy 9843/9359 ms (138) và 730/729 ms (160).
  - Số mốc S03 ngày 2026-12-04: unit_linked 65 · stack_linked 701 — bản 160 bằng bản 138 (so-600: facts 7d/30d/all và detail s03-moc-ngay bằng nhau).
- probes/loops-600.mjs và db/migrations/160_offer_unit_gom_mot_lan.sql có mặt; 160 chỉ có một câu DDL: CREATE OR REPLACE VIEW offer_unit.
- Ô «chờ lượt M5» trong ap-may-thu.md chưa điền: phiên chấm không sửa hồ sơ của bên làm; số ở trên để bên làm chép vào.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Ghi chú trung thực: baseline của cả sáu eval máy là n-a (không đo), nên mục này không chứng minh được eval có phân biệt hay không. Lý do ở «Baseline không đo» bên dưới.

Lượt đầu: pipeline_that đỏ do hết dung lượng đĩa; E4, E6 đỏ do tải 15. Cả ba chạy lại xanh (khối «Chạy lại suite» và E4, E6).

Baseline không đo
(chuỗi kết nối DB thử rút gọn theo CHUNG.md điểm 11; lệnh nguyên văn ở evals.yaml)
- bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh view: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì
- DATABASE_URL=localhost:5433/oneinvest_suite_oug0412 bash _acceptance/offer-unit-gom-mot-lan/probes/that.sh view: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/that.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì
- DATABASE_URL=localhost:5433/oneinvest_suite_oug0412 bash _acceptance/offer-unit-gom-mot-lan/probes/that.sh so-600: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/that.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì
- DATABASE_URL=localhost:5433/oneinvest_suite_oug0412 bash _acceptance/offer-unit-gom-mot-lan/probes/that.sh toc-do: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/that.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì
- DATABASE_URL=localhost:5433/oneinvest_suite_oug0412 bash _acceptance/offer-unit-gom-mot-lan/probes/that.sh noi-doc: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/that.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì
- DATABASE_URL=localhost:5433/oneinvest_suite_oug0412 bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh ap: bỏ qua baseline: tệp _acceptance/offer-unit-gom-mot-lan/probes/db.sh có ở cây đang kiểm nhưng chưa có ở merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (không eval nào có runs lớn hơn 1)

## Iterations

Round 1 (Workflow 12:45Z): E4, E6 và pipeline_that đỏ do hạ tầng (tải 15.02, hết đĩa) — không tính vòng. Chạy lại một lần: pipeline_that 37/37 (15:02Z), E6 đạt (15:15Z), E4 đạt (23:21Z; lượt 19:21Z và 22:58Z thoát 2 vì tải vượt 8 giữa chừng). Verdict round 1: PENDING-JUDGMENT, chờ người chấm E7 (T3).
