---
schema_version: 2
feature_slug: bac-b1-chi-khu-cap-phuong
verdict: BLOCKED
failed_evals: []
reason: "E6 chưa chạy: buộc DB máy thu, N1 chạy riêng trên Mac mini dưới s4 sau GT0 rồi ghép. Mọi eval máy khác (E1–E5, E7, E9, E10) và 8 suite xanh trên M5; E8 đề xuất PASS chờ người. Soát mã: 1 P1 trong hợp đồng (AC-8, khoảng hở CORE_SQL DO1 từ lúc gộp tới lúc áp 146) — xem review-findings.md"
verified_by: phiên chấm M5 (M5.CG12), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS 04/12 (không Workflow); soát mã + phân loại phạm vi bằng tác tử ngữ cảnh mới
enforcement_mode: strict
bypass_used: false
verified_commit: 5ccb937849a9351555eeb6cbb00592df1edd62c4
human_signoff:
---

# Evidence Report: bac-b1-chi-khu-cap-phuong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | BLOCKED (chưa chạy — buộc máy thu, chờ ghép) |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | judgment | PASS (đề xuất của giám khảo, chờ người chốt ở Cổng 2) |
| E9 | AC-8 | script | PASS |
| E10 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-bac-b1-chi-khu-cap-phuong-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:02:10Z
  output: |
    ℹ tests 2
    ℹ suites 0
    ℹ pass 2
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 228.00725

- eval: E2
  run_id: m5-bac-b1-chi-khu-cap-phuong-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:02:20Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 187.955167

- eval: E3
  run_id: m5-bac-b1-chi-khu-cap-phuong-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:02:28Z
  output: |
    ℹ tests 2
    ℹ suites 0
    ℹ pass 2
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 177.983208

- eval: E4
  run_id: m5-bac-b1-chi-khu-cap-phuong-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:02:37Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 183.794084

- eval: E5
  run_id: m5-bac-b1-chi-khu-cap-phuong-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:02:45Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 274.212375

- eval: E6
  run_id: m5-bac-b1-chi-khu-cap-phuong-E6-r3
  status: not-run
  reason: buộc DB máy thu thật (oneinvest :5433 của Mac mini, dưới khoá s4); theo đề N1 và lời GS 04/12, N1 chạy riêng trên Mac mini sau GT0 rồi ghép bằng chứng — lượt M5 này không chạy
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs

- eval: E7
  run_id: m5-bac-b1-chi-khu-cap-phuong-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh
  verified_at: 2026-12-04T16:04:46Z
  output: |
    ba-ben: nguồn chép oneinvest_may_thu
    ba-ben 146: 178784 tin so, lệch 0 · đối chứng thân 056: lệch 71

- eval: E8
  judged_by: cham-doc mở mới, chỉ đọc năm tệp đầu vào ở 5ccb93784
  verdict: PASS (đề xuất)
  verified_at: 2026-12-04T14:08:22Z
  rationale: |
    Bốn vế đều đạt. Thứ tự sao lưu → áp → làm tươi → kiểm sau đúng (README dòng 7, 9, 13–16, 26). Bước «Lùi» đánh số 4 trước «Kiểm sau» nhưng là bước có điều kiện, không phá thứ tự.
    Có điều kiện lùi và cách lùi: README dòng 20 (lệch số chạy thử ngoài biên hay job đêm lỗi ở hàm bậc), dòng 22 lệnh psql -1 < 146-lui.sql, dòng 24 làm tươi lại, dòng 25 bản lược đồ là đường cuối.
    Số chạy thử có ngày giờ và số đơn vị: so-chay-thu.md dòng 6 «Đo lúc 2026-12-02T22:15:57.136Z» (số của vòng trước, E6 vòng này chưa chạy), dòng 25 «Đơn vị về B0: 53».
    Có câu DO1 ngày áp theo Hỏi-1 lối A: README dòng 31–33 «khoảng 56 dòng … tụt về B0».
    Lệch đã ghi: README nêu 56 (51 B1 + 5 B2, đo 01/12), còn so-chay-thu.md 02/12 ghi 53 (48 B1 + 5 B2); kiem-sau.sql dòng 7 còn mốc 01/12. README dẫn sang so-chay-thu.md cho số chính xác nên không hỏng vế.
    Giám khảo cũng lưu ý: so-chay-thu.md sẽ được E6 viết lại khi N1 chạy trên Mac mini; E8 nên chấm lại trên bản đó trước khi người chốt.
  human_override:  # chi nguoi ghi

- eval: E9
  run_id: m5-bac-b1-chi-khu-cap-phuong-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-04T16:04:56Z
  output: |
    ℹ tests 1
    ℹ suites 0
    ℹ pass 1
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 415.82125

- eval: E10
  run_id: m5-bac-b1-chi-khu-cap-phuong-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T16:01:52Z
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 4175623.276625

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-agent-r3
  exit_code: 0
  verified_at: 2026-12-04T14:27:11Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 5.5′ · tải lúc bắt đầu 8.40
  chon: chạy agent — đổi db/migrations/146_bac_b1_chi_khu_cap_phuong.sql (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-app-r3
  exit_code: 0
  verified_at: 2026-12-04T14:29:32Z
  so_ca: không in số ca node:test (xem log) · 0.4′ · tải lúc bắt đầu 7.10
  chon: chạy app — đổi CONTEXT.md (+31 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-app_ui-r3
  exit_code: 0
  verified_at: 2026-12-04T14:39:12Z
  so_ca: 1436 ca, qua 1422, đỏ 0, bỏ qua 14 · 9.7′ · tải lúc bắt đầu 7.30
  chon: chạy app_ui — đổi CONTEXT.md (+31 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_a-r3
  exit_code: 0
  verified_at: 2026-12-04T14:47:50Z
  so_ca: 495 ca, qua 474, đỏ 0, bỏ qua 21 · 5.6′ · tải lúc bắt đầu 9.28
  chon: chạy pipeline_a — đổi CONTEXT.md (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_b-r3
  exit_code: 0
  verified_at: 2026-12-04T14:51:07Z
  so_ca: 983 ca, qua 981, đỏ 0, bỏ qua 2 · 2.3′ · tải lúc bắt đầu 9.34
  chon: chạy pipeline_b — đổi CONTEXT.md (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_that-r3
  exit_code: 0
  verified_at: 2026-12-04T16:01:52Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 69.7′ · tải lúc bắt đầu 9.99
  chon: chạy pipeline_that — đổi db/migrations/146_bac_b1_chi_khu_cap_phuong.sql (+4 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-ui_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-04T16:02:01Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 19.63
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-portal_static-r3
  exit_code: 0
  verified_at: 2026-12-04T16:02:01Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 19.63
  chon: chạy portal_static — đổi app/src/app/ops/quality/page.tsx (+10 tệp trong vùng)

## Known limits

## Ngoài hợp đồng

Sáu mục, chi tiết và đề xuất ở review-findings.md (vòng 3): 1 «nâng phạm vi sửa ngay» (chú thích đầu tệp 146 còn nhắc property_data_level), 5 «ghi Known limits» (biên trần AC-6 mỏng, điều kiện VISIBLE của cổng Invest chưa theo luật B1 mới, kiem-sau.sql lọc theo current_date của DB, mốc số ghi sẵn lệch so-chay-thu.md, E6 đếm trong READ COMMITTED).

## Analyst

none — eval nào cũng là thăm dò mới của hồ sơ, baseline không đo (tệp thăm dò chưa có ở merge-base); E1–E5, E7, E9 mang đối chứng luật cũ ngay trong lệnh (thân 056 / tệp lùi) và đối chứng đều đỏ đúng hướng (E7: lệch 0 trên luật 146, lệch 71 trên thân 056).

## Variance

none — mọi eval chạy một lần, xác định.

## Iterations

Round 1: BLOCKED — lịch sử ở run-log.jsonl.
Round 2: PENDING-JUDGMENT — mọi eval máy xanh, E8 đề xuất PASS; số đo câu DO1 thật vượt trần 1,5 s, Mạnh nới riêng câu này lên 2,5 s (sổ dòng 19).
Round 3 (sha 5ccb937849a9351555eeb6cbb00592df1edd62c4, M5, 04/12 14:21–16:05Z): E1–E5, E7, E9, E10 và 8 suite xanh; E8 đề xuất PASS. E6 buộc DB máy thu nên chưa chạy ở lượt M5 — N1 chạy trên Mac mini dưới s4 sau GT0 rồi ghép, nên verdict BLOCKED tới khi có E6. Soát mã có 1 P1 trong hợp đồng (AC-8: từ lúc gộp main tới lúc áp 146, DO1 chạy CORE_SQL luật mới trong khi DB còn thân 056, nên dòng tụt ngày áp mang lý do «khac» thay vì «thieu-phuong») và 5 P2 trong hợp đồng — cần vòng sửa trước khi trình Cổng Bằng chứng.
Ghi chú hạ tầng: lượt chạy theo ngưỡng tải 10 tới hết pipeline_that, rồi theo ngưỡng 20 (GS nâng 15:15Z) cho chín lệnh còn lại; không lệnh nào đỏ nên không có ca phải chạy lại.
