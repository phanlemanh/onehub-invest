---
schema_version: 2
feature_slug: kiem-luat-cau-truc-hang-dem
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fea90a7dc91469f30a06bb47d71e48327186878a
human_signoff:
---

# Evidence Report: kiem-luat-cau-truc-hang-dem

Mọi eval đã chạy đều đạt. Vòng này bị REJECT vì một lệnh suite hồi quy không gắn eval nào không đạt: `pipeline_b` (`cd pipeline && npm run test:b`). Ca đỏ là `VL-AC-5` trong `pipeline/scripts/vocab-lint.test.mjs`: `pipeline/lib/luat-danh-ba.mjs:201` còn một danh sách `assertion_field` viết tay (`project_node_id,subzone_node_id`) chưa có trong sổ ngoại lệ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E7b | AC-7 | ui-check | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E9b | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |

không chạy theo hồ sơ: E10b

## Evidence

- eval: E1
  run_id: minted-kiem-luat-cau-truc-hang-dem-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-kiem-luat-cau-truc-hang-dem-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-kiem-luat-cau-truc-hang-dem-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-kiem-luat-cau-truc-hang-dem-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/thuan.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    thuan.sh: 14 ca đạt

    __EXIT=0

- eval: E5
  run_id: minted-kiem-luat-cau-truc-hang-dem-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-kiem-luat-cau-truc-hang-dem-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-kiem-luat-cau-truc-hang-dem-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/app.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    app.sh: 15 ca đạt

    __EXIT=0

- eval: E7b
  run_id: minted-kiem-luat-cau-truc-hang-dem-E7b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T01:44:11Z
  screenshot: evidence/E7b-step1.png
  observed: |
    Đã mở cả năm khung bằng Read.

    step1 (1280 sáng): khối «Luật cấu trúc danh bạ», dòng tóm tắt «8 luật: 1 không đạt, 5 còn vi phạm cũ, 1 không đo được, 1 đạt · đo ngày 02/01», một dòng giải thích vạch đứt và chỗ hở. Tám ô xếp 2 hàng x 4. L6 đứng đầu với nhãn chữ đỏ «Không đạt», số 20 toà, «1 mới, 19 cũ», ví dụ có dấu «· mới». L1 (3), L2 (26), L3 (4), L4 (41), L5 (5) nhãn «Còn vi phạm cũ». L7 nhãn «Không đo được», số «—», «Vì: hết giờ». L8 nhãn «Đạt», số 0. Mỗi đường hở ở giữa (ngày 24/12); L4 hở thêm một chỗ (27/12); L7 thiếu điểm cuối (hôm nay). Không thấy chữ đè nhau.

    step2 (1280 tối): cùng nội dung, cùng thứ tự và cùng chỗ hở; nền tối, nhãn kết quả vẫn đọc được bằng chữ.

    step3 (375 sáng): tám ô xếp một cột, L6 trên cùng, rồi L1, L2, L3, L4, L5, L7, L8; số, nhãn và ví dụ trùng step1; chữ xuống dòng gọn, không tràn, không đè; chỗ hở thấy rõ.

    step4 (375 tối): cùng nội dung như step3 trên nền tối, đọc được.

    step5 (ô L6, đã đi bằng Tab rồi mũi tên): nhãn nổi hiện «23/12» và «19 toà». Nhãn nổi che đoạn đường quanh ngày 24/12 nên chỗ hở không nhìn thấy trong riêng khung này; chỗ hở đã thấy ở step1 tới step4.
  network_observed: clean

- eval: E8
  run_id: minted-kiem-luat-cau-truc-hang-dem-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9
  run_id: minted-kiem-luat-cau-truc-hang-dem-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E9b
  run_id: minted-kiem-luat-cau-truc-hang-dem-E9b-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    pham-vi: từ c6bdddee2673be0f6801fd19abfc3496f0bee43e tới fea90a7dc91469f30a06bb47d71e48327186878a không chạm sáu đường

    __EXIT=0

- eval: E10
  run_id: minted-kiem-luat-cau-truc-hang-dem-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.sh
  verified_at: 2027-01-02T01:44:11Z
  output: |
    ap: đủ năm mục, tám số trùng lượt chạy thử; bỏ từng mục hay sửa một số đều bị gọi tên

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2027-01-02T01:44:11Z
  output: |
    ℹ tests 1417
    ℹ pass 1414
    ℹ fail 1
    ℹ skipped 2
    test at scripts/vocab-lint.test.mjs:173:1
    ✖ VL-AC-5 ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim
      AssertionError [ERR_ASSERTION]: cây thật còn chỗ viết tay ngoài sổ
      'pipeline/lib/luat-danh-ba.mjs:201 · assertion_field · project_node_id,subzone_node_id'
    may-phu-xuat-xu: M5 phu
    __EXIT=1

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-02T01:44:11Z

## Known limits

## Ngoài hợp đồng

Năm phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`.

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên vòng này chưa đo được eval nào có phân biệt với code cũ hay không.

Baseline khong do

- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.sh LC3-AC-1: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-2: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-3: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/thuan.sh LC3-AC-4: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-5: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-6: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/app.sh LC3-AC-7: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/app.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-8: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-9: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.sh: bo qua baseline: tep _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lượt.

## Iterations

Round 1: không eval nào hỏng; lệnh suite `pipeline_b` không đạt ở ca `VL-AC-5` (chỗ viết tay `assertion_field` tại `pipeline/lib/luat-danh-ba.mjs:201` ngoài sổ ngoại lệ). Trả về bước làm mã.

Ghi chú giờ: `verified_at` là giờ khởi vòng chấm (`invokedAt` trong `s4-args.json`); giờ riêng của từng lệnh không ghi được.
