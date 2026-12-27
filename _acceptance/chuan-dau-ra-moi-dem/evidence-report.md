---
schema_version: 2
feature_slug: chuan-dau-ra-moi-dem
verdict: REJECT
failed_evals: [E12]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: babe91afa913f3baf6d32dee383155fed9f188f3
human_signoff:
---

# Evidence Report: chuan-dau-ra-moi-dem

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
| E9 | AC-9 | test | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-6 | test | PASS |
| E12 | AC-10 | script | FAIL |

bộ test không chạy: eval đỏ E12

Các lệnh suite sau không chạy ở vòng này, nên không có kết quả hồi quy nào:

- `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'`
- `node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'`
- `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'`
- `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'`
- `node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'`
- `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'`
- `node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'`
- `node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'`
- `cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx`

## Evidence

Ghi chú về giờ: dữ liệu giao cho bước soạn chỉ có ngày, không có giờ chạy của từng eval, nên `verified_at` chỉ ghi ngày. Với E1–E9 và E11, phần đuôi đầu ra chụp được chỉ còn dòng xuất xứ máy phụ; dòng «E{n} đạt» không nằm trong phần đuôi ấy.

- eval: E1
  run_id: minted-chuan-dau-ra-moi-dem-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-chuan-dau-ra-moi-dem-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E3
  run_id: minted-chuan-dau-ra-moi-dem-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E4
  run_id: minted-chuan-dau-ra-moi-dem-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E5
  run_id: minted-chuan-dau-ra-moi-dem-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E6
  run_id: minted-chuan-dau-ra-moi-dem-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E7
  run_id: minted-chuan-dau-ra-moi-dem-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-chuan-dau-ra-moi-dem-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E9
  run_id: minted-chuan-dau-ra-moi-dem-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E10
  run_id: minted-chuan-dau-ra-moi-dem-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    E10 đạt

- eval: E11
  run_id: minted-chuan-dau-ra-moi-dem-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E12
  run_id: minted-chuan-dau-ra-moi-dem-E12-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T00:22:26Z
  output: |
    ĐẠT   thời gian: 27.1 giây, mức 120
    ĐẠT   mỗi nguồn đang thu một dòng: 7 và 7
    ĐẠT   kết luận trùng lệnh chuẩn đầu ra: 28 ô, lệch 0
    HỎNG  số có in khớp chữ ở đúng chỗ của nó, số không in bằng số tính riêng: 80 số, 43 có in, 37 không in
            S06/freshness/newest_age_hours[hcmc].value=0, chữ nói không nói, tính riêng -1
    ĐẠT   cấy sai từng số thì đều bị bắt: 218 trên 218 lần cấy, 80 số
    ĐẠT   tên nguồn thật trong đầu ra: soát 42 tên
    S01 pass · S02 pass · S03 pass · S06 pass · S08 pass · S09 fail · S10 pass
    CHƯA ĐẠT: 1 mục

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Baseline khong do: E1–E12 đều ghi `n-a` vì vòng này không đo lại baseline. Đây là vòng 1 và dữ liệu được giao không kèm số baseline nào của lần trước.

Eval không phân biệt: danh sách được giao rỗng. Vì chưa đo, báo cáo không khẳng định eval nào đỏ trên bản cũ.

## Variance

none — không eval nào khai chạy nhiều lần, không có tín hiệu phương sai.

## Iterations

Round 1: E12 failed — một số đo không khớp đường tính riêng (S06, độ tươi, thành phố hcmc: bước đo ghi 0 giờ, câu SQL riêng ra -1 giờ); mọi mục còn lại của E12 đạt. Returned to implementation.

Giả thuyết về nguyên nhân, CHƯA kiểm chứng: trong `rang/do-that.mjs`, giờ mốc được cố định lúc script bắt đầu, còn câu SQL tính tuổi lấy `max(collected_at)` không chặn trên theo giờ mốc. Một bản S06 của hcmc mang giờ sau giờ mốc sẽ cho ra -1. Nếu đúng thì lỗi ở đường đối chiếu của phép đo trên DB đang được ghi, không phải ở số bước đo ghi ra.
