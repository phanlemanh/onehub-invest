---
schema_version: 2
feature_slug: s03-chu-in-dam-unicode-doc-nham-thue
verdict: REJECT
failed_evals: ["E8","E11"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a7fdd145e205c7c329d79b9ae6bf998e968cfbb6
human_signoff:
---

# Evidence Report: s03-chu-in-dam-unicode-doc-nham-thue

Round 2. Hai eval đỏ: E8 và E11, cùng một nguyên nhân là ca SLT-DC-7 («nhóm gộp không lẫn bài khác PN hay khác DT»): 5 nhóm gộp lẫn bài khác PN hoặc DT, kỳ vọng 0. Mười eval còn lại xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | REJECT |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | test | REJECT |
| E12 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 193.236

- eval: E2
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 193.236

- eval: E3
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 193.236

- eval: E4
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 193.236

- eval: E5
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_ac5
  verified_at: 2026-11-30T02:26:18Z
  output: |
    ca PL46-AC-5 trên DB oneinvest_suite_pl46 (pass ≥ 1, fail 0, skipped 0)
    ℹ duration_ms 61235.184791

- eval: E6
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 193.236

- eval: E7
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl46_do_that
  verified_at: 2026-11-30T02:26:18Z
  output: |
    do-chu-in-dam.test.mjs xanh, rồi do-chu-in-dam.mjs --kiem trên bản chép
    KẾT: đạt

- eval: E8
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E8-r2
  exit_code: 1
  baseline: red
  verifier: config:executors.test.pl46_hoi_quy
  verified_at: 2026-11-30T02:26:18Z
  output: |
    ℹ tests 170 · pass 168 · fail 2
    ✖ SLT-DC-7 nhóm gộp không lẫn bài khác PN hay khác DT
      AssertionError: SLT-DC-7 có 5 nhóm gộp lẫn bài khác PN/DT (5 !== 0)
      tại transform-zalo-loai-tin-doi-chieu.test.mjs:331
    Lệnh gộp phép kiểm «diff chỉ thêm dòng» với mười tệp test hồi quy; phần node --test đỏ ở ca trên.

- eval: E9
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_a
    ℹ duration_ms 227237.211042

- eval: E10
  run_id: r2-l6-1-20261130022618
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_b
    ℹ duration_ms 123217.4545

- eval: E11
  run_id: r2-l7-1-20261130022618
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T02:26:18Z
  output: |
    ℹ tests 37 · pass 35 · fail 2
    SLT-DC-7 nhóm ≥ 2 bài 7349 · lệch 5
    ✖ SLT-DC-7 nhóm gộp không lẫn bài khác PN hay khác DT (5 !== 0)
    ✖ SLT-DC đối chiếu trên DB máy thu (ROLLBACK)
    SLT-DC-9 và SLT-DC-10 trong cùng bộ đều xanh.

- eval: E12
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_nhanh
  verified_at: 2026-11-30T02:26:18Z
  output: |
    node --test --test-name-pattern 'PL46-AC-9' pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 117.14975

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T02:26:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T02:26:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T02:26:18Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T02:26:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T02:26:18Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), hoặc là eval mới chưa đo được baseline (xem dưới).

Baseline không đo:
- node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- set -o pipefail; cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl46 --chay node --test --test-name-pattern 'PL46-AC-5' scripts/s03-chu-in-dam-unicode.itest.mjs 2>&1 | awk '{print > "/dev/stderr"} /^ℹ pass /{p=$3} /^ℹ fail /{f=$3} /^ℹ skipped /{s=$3} END{exit !(p>=1 && f==0 && s==0)}': bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/do-chu-in-dam.test.mjs && bash ../db/db-thu.sh oneinvest_suite_pl46_that --chay node scripts/do-chu-in-dam.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-chu-in-dam.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node --test --test-name-pattern 'PL46-AC-9' pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval multi-run đều đồng nhất (mọi eval chạy một lần, xác định).

## Notes

- Chấm trên M5 (chấm 2), lượt S4 vòng 2, `--no-carry` (thước đổi ở vòng 1 nên không mang eval cũ), 12 eval và 8 suite chạy tươi. Workflow wf_b2cdaa29-ab3, 25 tác tử, khoảng 69 phút. Tải lúc mở 4.64, cao nhất 10.33 lúc 03:32:25Z (lúc chấm 1 cùng chạy HT53). Không ca nào đỏ vì quá thời gian.
- Khoảng Yêu cầu của AC-7 lệch giữa các tệp: `contract.md` (dòng 73 và ô DB ba dòng 111), `card-plain.json` và expected của E7 trong `evals.yaml` vẫn ghi 250–330. Còn thước `pipeline/scripts/do-chu-in-dam.mjs` (NGUONG.yeuCauTu/yeuCauDen = 283/373, dòng 39) và sổ quyết định d-20261130T005413Z-16 (S3) thì đã dời sang 283–373. Lý do dời: số đo 347 trên luật PL43 + PL44 vượt trần 330. Theo dặn GS, E7 chấm theo bản trên nhánh và đạt. Độ lệch này ghi ở đây để Mạnh thấy ở Cổng Bằng chứng. Người soát cũng nêu nó thành phát hiện t2 (medium, AC-7).
- E8 và E11 đỏ ở ca SLT-DC-7 của `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs:331` (ca chạy trên DB máy thu), nguyên văn: «SLT-DC-7 có 5 nhóm gộp lẫn bài khác PN/DT (5 !== 0)», «SLT-DC-7 nhóm ≥ 2 bài 7349 · lệch 5». Ca «SLT-DC đối chiếu trên DB máy thu (ROLLBACK)» đỏ theo. SLT-DC-9 và SLT-DC-10 nay xanh: bản sửa `tangLoai` của vòng 1 có hiệu lực. Ở vòng 1, ca «liền trước» SLT-DC-9 cũng ra đúng 5 !== 0, nên con số 5 này có từ vòng 1. Baseline của E8 trên merge-base c308f1276 cũng đỏ trên M5, nhưng nhật ký không ghi baseline đỏ ở ca nào. DB của M5 có 271.623 dòng stg_zalo_posts, khác bản Mac mini (hợp đồng đếm 276.219 bài thường), nên ca này có thể phụ thuộc dữ liệu máy thu. Cần đo lại trên Mac mini. Không chạy lại trên M5.
- Phép phá thử Task 3 bước 3 (`repostKey` băm chữ NFKC thì AC-5 phải đỏ): E5 xanh. Người soát vẫn chứng minh được đột biến không làm ca đỏ, xem phát hiện t5 (high, trong hợp đồng, AC-5). Lý do: offer_id đi qua assignStickyIds (`lib/offer-key.mjs`) nên thừa kế theo post, không theo khoá gom. Chốt mới ở dòng 61 chỉ chứng minh chuỗi khoá khác đi, không chứng minh offer_id đổi. Vòng 1 mới sửa một trong hai nguyên nhân (bài «…» bị `normText` xoá). Đây là lý do REJECT độc lập với E8/E11.
- Hai phát hiện ngoài hợp đồng, đề xuất ghi known-limits: t1 (test AC-6 ghim git diff vào sha cố định trong suite thường trực) và t4 (dòng thông tin «tangLoai lệch transform» đếm sai).
- Một DB thừa từ lượt PB20 bị dừng giữa chừng trước đây vẫn còn (`oneinvest_suite_pipeline_that_73987`). Để nguyên, chưa dọn.

## Iterations

Round 1: E8, E11 failed — SLT-DC-9 đỏ trên M5 (tangLoai chưa đọc NFKC như transform); đã sửa ở vòng 1, trả về implementation.
Round 2: E8, E11 failed — SLT-DC-7: 5 nhóm gộp lẫn bài khác PN hoặc DT (kỳ vọng 0). Trả về implementation.
