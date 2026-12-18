---
schema_version: 2
feature_slug: ho-so-360-nguoi
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 97b703732d739a91436bef5ce0732ab2352cf0fc
human_signoff:
---

# Evidence Report: ho-so-360-nguoi

Round 1. Mọi eval của tính năng (E1–E14) đều đạt. Verdict là REJECT vì hai lệnh suite hồi quy không gắn eval nào đã thất bại (app_ui và pipeline_b), xem mục Lệnh suite và Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-4 | test | PASS |
| E14 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ho-so-360-nguoi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_ng2 --chay node --import tsx --test --test-concurrency=1 tests/ho-so-360-nguoi.test.tsx

- eval: E2
  run_id: minted-ho-so-360-nguoi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E3
  run_id: minted-ho-so-360-nguoi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E4
  run_id: minted-ho-so-360-nguoi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E5
  run_id: minted-ho-so-360-nguoi-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E6
  run_id: minted-ho-so-360-nguoi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E7
  run_id: minted-ho-so-360-nguoi-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E8
  run_id: minted-ho-so-360-nguoi-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 2772.479209
    cùng lệnh với E1

- eval: E9
  run_id: minted-ho-so-360-nguoi-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T02:19:33Z
  output: |
    HS-AC-9 đạt
    lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_ng2that --chay sh -c 'node --import tsx tests/ho-so-360-nguoi-ng1-luot.ts && node --import tsx tests/ho-so-360-nguoi-that.ts'

- eval: E14
  run_id: minted-ho-so-360-nguoi-E14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T02:19:33Z
  output: |
    HS-AC-9 đạt
    cùng lệnh với E9

- eval: E10
  run_id: minted-ho-so-360-nguoi-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-18T02:19:33Z
  screenshot: evidence/E10-step1.png
  observed: |
    E10-step1.png (1280 sáng, S03 391 tin): breadcrumb, «Hồ sơ người» + nhãn S03, tám ô số (367, 305, 24, 355, 12, 1, 1, 8/13), bản đồ Vùng hoạt động kèm bảng phường và dự án (Gia Lâm 366, Vinhomes Ocean Park 1 366, «1 tin chưa biết phường»), thẻ Liên hệ (tên, nguồn, SĐT, tài khoản, lần đầu và lần cuối thấy, điểm tiềm năng), thẻ Chân dung (bán/thuê, giá p25–p75, khu chính, dự án chính, loại nhà, gợi ý mở lời), bảng Danh sách tin 50 dòng với tab Tất cả, Đang rao, Đã nghị và không có cột khoá, tiêu đề Lịch sử hoạt động ở cuối ảnh. Không ô trống câm.
    E10-step2.png (S06): tám ô số, «Số dự án» là «chưa biết». Vùng hoạt động có bảng 254 phường; ô dự án ghi «Chưa có tin đang rao nào gắn được dự án.» Liên hệ có Tên chính, Tên khác, SĐT «chưa biết», Chân dung «Dự án chính chưa biết». Ảnh bị cắt trong bảng phường.
    E10-step3.png (tối, 1280): Danh sách tin S06 trên nền tối, tab Tất cả 11.435, Đang rao 11.435, Đã nghị 0. Cột Dự án ghi «chưa biết» chữ xám, huy hiệu «Đang rao» xanh, tương phản đọc được, không có cột khoá. E10-step3-deal.png: trang /ops/deals/offer_<che-ma-tin> mở được căn, nền tối đọc được.
    E10-step4.png (390 sáng, S05): thẻ Liên hệ (<tên che>, SĐT «chưa biết», tài khoản, ngày) và Chân dung xếp một cột, không có nội dung tràn ngang. «Dự án chính chưa biết».
    E10-step5.png (viewer, S06): Tên chính, Tên khác, Số điện thoại, Tài khoản đều «Ẩn với vai Người xem»; Nguồn S06, ngày thấy và các ô số (11.435, 6.295, 0, 8.703, 2.732, 254, 12/13) vẫn hiện. Khớp Expected.
  network_observed: n-a (driver)

- eval: E11
  run_id: design-gate-15e6b8f3bf
  exit_code: 0
  baseline: red
  verifier: config:executors.design.hs360_gate
  verified_at: 2026-12-18T02:19:33Z
  output: |
    design-gate (a11y/slop) chạy trên từng tệp person-* và trang [partyKey], xanh.

- eval: E12
  run_id: minted-ho-so-360-nguoi-E12-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T02:19:33Z
  output: |
    design-floor-s4 --root . không báo hex thô mới.

- eval: E13
  run_id: minted-ho-so-360-nguoi-E13-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T02:19:33Z
  output: |
    ℹ duration_ms 4504.6085
    lệnh: cd app && node --import tsx --test tests/danh-ba-nguoi-tren-ops.test.tsx

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ho-so-360-nguoi-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  ket_qua: THẤT BẠI (mã thoát khác không; 1 ca đỏ)
  verified_at: 2026-12-18T02:19:33Z
  ghi_chu: |
    Ca đỏ nằm ở app/tests/ops-nhan-theo-context.test.tsx dòng 69: phép so deepStrictEqual đòi danh sách tệp dùng nhãn chỉ gồm src/components/ops/review-content.tsx, nhưng cây thật có thêm các tệp mới src/components/ops/people/person-ban-do.tsx, person-bang-chung.tsx, person-body.tsx, person-chan-dung.tsx, person-luoi.tsx, person-skeleton.tsx, person-tin-bang.tsx, person-tin.tsx, person-tuan-chart.tsx, person-vung-hoat-dong.tsx, person-vung-loi.tsx, person-vung.tsx (và các tệp person-* khác). Nguyên nhân: tệp giao diện mới của tính năng chưa được đăng ký vào danh sách ngoại lệ của ca này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ho-so-360-nguoi-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ho-so-360-nguoi-SUITE-test_b-r1
  ket_qua: THẤT BẠI (mã thoát khác không; 1 ca đỏ trên 1088)
  verified_at: 2026-12-18T02:19:33Z
  ghi_chu: |
    Ca đỏ VL-AC-5 ở pipeline/scripts/vocab-lint.test.mjs dòng 173 («ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim»): cây thật còn chỗ viết tay ngoài sổ, gồm app/src/components/ops/people/person-lich-su.tsx:11 (registry_event_kind: gop,tach,nghi), app/src/lib/ops/people-ho-so.ts:203 (contact_rule: so_tren_tin,so_trong_bai,s03_ho_so_theo_tai_khoan) và app/src/lib/ops/people-ho-so.ts:453 (registry_event_kind: gop,tach,nghi). 1085 ca đạt, 2 bỏ qua.

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ho-so-360-nguoi-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ho-so-360-nguoi-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ho-so-360-nguoi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-18T02:19:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):
- E12: design-floor-s4 xanh trên cả code cũ, là regression-guard có chủ ý hoặc cần viết lại để assert hành vi mới.

Baseline không đo:
- cd app && bash ../db/db-thu.sh oneinvest_suite_ng2 --chay node --import tsx --test --test-concurrency=1 tests/ho-so-360-nguoi.test.tsx: bo qua baseline: tep app/tests/ho-so-360-nguoi.test.tsx co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_ng2that --chay sh -c 'node --import tsx tests/ho-so-360-nguoi-ng1-luot.ts && node --import tsx tests/ho-so-360-nguoi-that.ts': bo qua baseline: tep app/tests/ho-so-360-nguoi-ng1-luot.ts co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

Lệnh thất bại không gắn eval (hai lệnh, đều là suite hồi quy):
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': ca ops-nhan-theo-context chưa biết các tệp person-* mới.
- node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b': ca VL-AC-5 chưa biết ba chỗ viết tay mới ở person-lich-su.tsx và people-ho-so.ts.

Hội đồng judge: không có eval judgment trong hợp đồng này nên không có panel nào chấm và không có mục judgment chờ người.

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: mọi eval E1–E14 đạt, nhưng hai lệnh suite hồi quy thất bại (app_ui: ca ops-nhan-theo-context chưa đăng ký tệp person-* mới; pipeline_b: ca VL-AC-5 vocab-lint chưa ghi sổ ba chỗ viết tay mới). Trả về triển khai: đăng ký các tệp mới vào danh sách ngoại lệ của hai ca rồi chạy lại.
