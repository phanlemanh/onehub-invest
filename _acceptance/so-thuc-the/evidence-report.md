---
schema_version: 2
feature_slug: so-thuc-the
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bee31a22a9156cfed2a82529f048e31f00ae053b
human_signoff:
---

# Evidence Report: so-thuc-the

Vòng 3. Mọi eval gắn AC đều được mang sang từ vòng trước (delta không chạm paths của chúng). Verdict REJECT vì hai lệnh suite hồi quy không gắn eval nào đỏ trong vòng này (xem mục Lệnh suite). failed_evals để trống vì không eval nào đỏ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, giữ từ r2; chờ người) |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-so-thuc-the-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-so-thuc-the-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-so-thuc-the-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-so-thuc-the-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-so-thuc-the-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5b
  run_id: minted-so-thuc-the-E5b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_tinh
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-so-thuc-the-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-so-thuc-the-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_chia_nua
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E7b
  run_id: minted-so-thuc-the-E7b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-so-thuc-the-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_context
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8b
  run_id: minted-so-thuc-the-E8b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_vocab
  verified_at: 2026-12-16T02:55:48Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E10
  run_id: minted-so-thuc-the-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_pham_vi
  verified_at: 2026-12-16T03:59:05Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

### Judgment

Panel đề xuất cho E9 giữ nguyên từ round 2 — inputs không đổi, không chấm lại; rationale xem round đó. Lưu ý: đầu vào của hội đồng là câu hỏi đã bị cắt cụt (xem review-findings.md), người quyết ở Cổng 2 nên đọc lại 12 định nghĩa trước khi ký.

- domain-correctness: PASS (r2)
- operational-feasibility: PASS (r2)
- spec-alignment: PASS (r2)

- eval: E9
  judged_by: hội đồng ba góc nhìn (giữ từ round 2)
  proposal: PASS
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__7b7d28-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-thuc-the-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__756254-r3
  exit_code: 1
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a
  note: lệnh suite ĐỎ, không gắn eval nào. Ca ca-doi-chieu trong tests/tin-rao-doi-chieu.test.tsx dừng ở lỗi khoá ngoại sale_offers_area_id_fkey (area_id vn-hanoi chưa có trong bảng areas của DB lượt dựng từ migration). Tệp test này không thuộc phạm vi sổ thực thể; chưa xác định nguyên nhân là do nhánh này hay do DB lượt thiếu dữ liệu nền.

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-thuc-the-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-thuc-the-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-thuc-the-SUITE-test_that-r3
  exit_code: 1
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a
  note: lệnh suite ĐỎ, không gắn eval nào. Các ca trong scripts/transform-zalo-loai-tin-doi-chieu.test.mjs và scripts/test-posts.test.mjs dừng ở «writeOffers: lượt nạp rỗng — không đối soát» và ca SLT-DC-10 thêm 0 thay vì 30. Các tệp này thuộc làn transform zalo, không thuộc sổ thực thể; chưa xác định nguyên nhân là do nhánh này hay do DB lượt không có dữ liệu thu.

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-thuc-the-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__349b12-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a
  note: bộ chạy tự bỏ qua vì không đổi tệp thuộc vùng của lệnh.

- cmd: export DB_THU_NGUON=oneinvest_tu_migration CI=true && cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-thuc-the-SUITE-export_DB_THU_NGUON_oneinvest_tu_migrati__d54643-r3
  exit_code: 0
  verified_at: 2026-12-16T04:58:04Z
  baseline: n-a

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E5b, E8b chạy xanh; các eval còn lại chưa xanh hết, trả về triển khai.
Round 2: E2, E3, E4, E5, E6, E7, E7b, E8, E10 chạy xanh; E9 được hội đồng đề xuất PASS trên câu hỏi bị cắt cụt.
Round 3: mọi eval gắn AC mang sang nguyên (delta không chạm paths). Hai lệnh suite hồi quy không gắn eval (app_ui, pipeline_that) đỏ nên verdict REJECT; cần xác định hai lỗi đó do nhánh này hay do DB lượt thiếu dữ liệu nền trước khi chấm lại.

### Môi trường chấm lượt 3 (chốt cách làm của điều phối)

- **Nguồn chép:** mọi bộ test hồi quy chép từ DB `oneinvest_tu_migration`, dựng trống từ migration bằng `scripts/ci-db-init.mjs` (158 bảng public), chạy với `DB_THU_NGUON=oneinvest_tu_migration CI=true` (sổ quyết định `d-20261216T045755Z-16`). Không dùng bản chép DB chung cũ. DB nguồn chỉ được đọc, không sửa, không xoá.
- **Khác job CI ở hai chỗ:** job CI còn nạp danh sách ca bỏ qua (`scripts/ci-bo-qua.json`, qua `NODE_OPTIONS`) và chạy thẳng trên DB trống, không qua `db-thu.sh --chay`. Lượt này chỉ có `CI=true`, nên hai loại ca vẫn chạy trên DB không có dữ liệu: các ca trong danh sách bỏ qua, và các ca chỉ chạy trên DB thử. Hai bộ đỏ của lượt là các ca loại ấy.
- **Ca cần dữ liệu thật, chưa máy nào chấm ở lượt này:**
  - Bộ dữ liệu thật của pipeline (`pipeline_that`), chạy đúng 34 ca pipeline của danh sách bỏ qua: 7 đạt, 13 đỏ, 14 bỏ qua.
    - 13 ca đỏ: test-posts AC-3, AC-4, AC-5, AC-6, AC-8, AC-9 (lượt nạp rỗng trên DB trống) · SLT-DC-7/SLT-DC-9, SLT-DC-10 và khối SLT-DC đối chiếu (cần bài S03 thật) · PL20-E7 và chiều đỏ của nó · DO1-AC-6, DO1-AC-9 · ON22-AC-10 (máy thu thật).
    - 14 ca bỏ qua: AU9-AC-1 … AU9-AC-10 (cần ranh giới phường Hà Nội thật).
  - Bộ giao diện và API (`app_ui`): 1577 ca, 1492 đạt, 46 đỏ, 39 bỏ qua; bộ đối chiếu dài: 3 ca, 1 đạt, 2 bỏ qua.
    - Ca đỏ theo nhóm: CG8, CG9, CG10 (giá tốt theo thước phường) · BN-AC-8 (ô danh bạ theo nguồn) · PB16-AC-1…AC-7 (khách API) · SL1-AC-8 (tin cấp thị trường) · DO1-AC-8, DO3-AC-7 (khối đo hằng ngày, làm giàu) · ON12-AC-5, ON12-AC-6 (bảng kiểm trên DB local) · CS-AC-3 (ảnh khu vực) · offers-public AC-4 (hai ca che tên người bán) · ca-doi-chieu (gieo tin vào khu vn-hanoi mà DB trống không có khu nào) · tệp gia-tot-du-an-doc.
    - Ca bỏ qua có tên: AGM-DC · ANH-CHUP · AU9-AC-8 · CG19-AC-2 (hai ca) · CGT-DC · DBN-DC · DTD-2 · DTD-3 · E4B-AC-3, E4B-AC-4, E4B-AC-7, E4b đối chiếu · E8 quyết thẻ gom · GC3-AC-3, AC-4, AC-5, AC-7, AC-8 · GS-AC-6 · HVN-AC-9 · HVN-SO-2 (hai ca) · ND-AC-8 · OD1-AC-5-DB · SCB-AC-2 · SD-AC-6 · SHS-DC · TCT-AC-2-doc, TCT-AC-3, TCT-AC-3/4/5 qua HTTP, TCT-AC-5, TCT-AC-7 · TD-AC-2, TD-AC-3, TD-AC-4 · TRMA-AC-1, AC-2, AC-3.
- **Đối chứng trên bản gốc của main** (`143168fb4e`, trước nhánh), cùng nguồn chép, cùng `CI=true`, chạy 16/12:
  - Bộ dữ liệu thật của pipeline: 34 ca, 7 đạt, 13 đỏ, 14 bỏ qua; tập ca đỏ trùng khớp từng tên với nhánh.
  - Ca ca-doi-chieu: đỏ cùng lỗi khoá ngoại khu vực trên cả bản gốc lẫn nhánh.
  - Bộ giao diện và API: 1577 ca, 1492 đạt, 46 đỏ, 39 bỏ qua (bộ đối chiếu dài 3 ca, 1 đạt, 2 bỏ qua); tập ca đỏ và tập ca bỏ qua trùng khớp từng tên với nhánh.
  - Kết luận: hai bộ đỏ do DB lượt không có dữ liệu, không do nhánh này. Nhánh không đổi tệp nào dưới `app/` và không đổi danh sách bỏ qua.
