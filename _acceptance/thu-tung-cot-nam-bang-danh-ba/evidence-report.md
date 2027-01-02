---
schema_version: 2
feature_slug: thu-tung-cot-nam-bang-danh-ba
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8afd38695b5b36c9eddee3d338c44ca9426db1fc
human_signoff:
---

# Evidence Report: thu-tung-cot-nam-bang-danh-ba

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-6 | test | PASS (mang từ vòng 1) |
| E8 | AC-5 | script | PASS |
| E9 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/tu-choi.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    sửa pipeline/lib/so-bam-cloud.mjs: từ chối, thoát 2, không gọi mạng

    __EXIT=0

- eval: E6
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/ci.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/chia-nua.test.mjs
  verified_at: 2026-12-30T01:30:58Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E9
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh
  verified_at: 2027-01-01T14:34:17Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-lint-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: b57rr505d
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thu-tung-cot-nam-bang-danh-ba-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2027-01-01T14:34:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

- Eval không phân biệt được ghi nhận: không có. Vì round này không có số đo baseline, danh sách rỗng không chứng rằng các eval phân biệt được mã cũ với mã mới.
- Baseline khong do: mọi eval ghi n-a vì round này không chạy lại baseline (evals.yaml không đổi từ lần đo trước).
- Trường output của mỗi khối là đoạn cuối mà bước chạy giữ lại. Phần lớn chỉ có dòng xuất xứ máy, không có các câu đếm nêu trong expected của eval.
- Trường verified_at của các khối chạy ở round 3 chỉ ghi ngày: kết quả chạy không kèm giờ.
- Mã run_id của lệnh suite app_ui có dạng khác các mã còn lại; chép nguyên văn từ bản đồ mã của lượt chạy.

## Variance

none — không eval nào chạy nhiều lần và không eval nào cho kết quả lẫn lộn.

## Iterations

Round 1: không eval nào thất bại. Verdict PENDING-JUDGMENT; soát mã thấy 1 lỗi trong hợp đồng (AC-4, bảng không so được vẫn bị coi là đã có mốc).
Round 2: E1–E6, E8, E9 chạy lại và đạt, E7 mang sang từ round 1; một lệnh suite của agent không đạt (một ca ở tests/goi-model.test.ts), thêm 1 lỗi trong hợp đồng (AC-4, báo «bỏ sót» oan qua nhiều lượt). Verdict REJECT, trả về phần hiện thực.
Round 3: E1–E6, E8, E9 chạy lại và đạt, E7 mang sang từ round 1; mọi lệnh suite đạt; không còn lỗi trong hợp đồng. Mục ngoài hợp đồng ghi ở review-findings.md cho người quyết. Verdict PASS.

### Re-pin lần 1 — 2027-01-02, do lấy main có ZC40, pipeline/test-nua.json gộp hai phần
run_id: repin-20270102T003511Z-15414
sha: 8afd38695b5b36c9eddee3d338c44ca9426db1fc · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · giữ theo phần đổi từ 88bbc58 (paths không giao phần đổi, không chạy lại): E1←minted-thu-tung-cot-nam-bang-danh-ba-E1-r3, E2←minted-thu-tung-cot-nam-bang-danh-ba-E2-r3, E3←minted-thu-tung-cot-nam-bang-danh-ba-E3-r3, E4←minted-thu-tung-cot-nam-bang-danh-ba-E4-r3, E5←minted-thu-tung-cot-nam-bang-danh-ba-E5-r3, E8←minted-thu-tung-cot-nam-bang-danh-ba-E8-r3, E9←minted-thu-tung-cot-nam-bang-danh-ba-E9-r3 · chạy lại theo phần đổi: E6 (vùng bị chạm: pipeline/test-nua.json), E7 (vùng bị chạm: pipeline/test-nua.json)
