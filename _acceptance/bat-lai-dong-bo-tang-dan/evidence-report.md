---
schema_version: 2
feature_slug: bat-lai-dong-bo-tang-dan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cd4d411c3ab4f5fe97952f80b19b424952610e53
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: bat-lai-dong-bo-tang-dan

Nguồn giờ: kết quả máy không mang giờ riêng của từng lệnh. `verified_at` ở mọi khối lấy từ mốc in trong mã lượt của lệnh `pipeline_that` (`r1-l19-1-20261226055306`), đọc là UTC.

Phần `output` chỉ có đuôi đầu ra mà bước chạy giữ lại. Đuôi ấy không in số đo của từng ca (kể cả thời gian và bộ nhớ của E7), và không cho biết lệnh suite đã chạy hay tự bỏ qua.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-2 | script | PASS |
| E12 | AC-11 | script | PASS |
| E13 | AC-11 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bat-lai-dong-bo-tang-dan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-bat-lai-dong-bo-tang-dan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-bat-lai-dong-bo-tang-dan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-bat-lai-dong-bo-tang-dan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-bat-lai-dong-bo-tang-dan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-bat-lai-dong-bo-tang-dan-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-bat-lai-dong-bo-tang-dan-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-bat-lai-dong-bo-tang-dan-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/cot-cam.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-bat-lai-dong-bo-tang-dan-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/do-nhip-cloud-sync.test.mjs
  verified_at: 2026-12-26T05:53:06Z
  output: |
    ℹ duration_ms 7966.81775
    __EXIT=0

- eval: E10
  run_id: minted-bat-lai-dong-bo-tang-dan-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/tai-lieu.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    tên nguồn: 0 lần khớp
    __EXIT=0

- eval: E11
  run_id: minted-bat-lai-dong-bo-tang-dan-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E12
  run_id: minted-bat-lai-dong-bo-tang-dan-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E13
  run_id: minted-bat-lai-dong-bo-tang-dan-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-26T05:53:06Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l19-1-20261226055306
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bat-lai-dong-bo-tang-dan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T05:53:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Baseline khong do: evals.yaml không đổi từ lần baseline cuối nên round này không đo lại; mọi eval ghi n-a. Không eval nào được xác định là xanh trên cả HEAD lẫn baseline (danh sách không phân biệt: rỗng). Vì không đo, báo cáo này cũng không chứng minh eval nào đỏ trên mã cũ.

Ghi chú của phiên chính: đây là round 1, không có lần đối chứng nào trước đó. Bước đối chứng trên commit gốc do phiên tắt (`runBaseline: false`) theo lời giám sát, vì bước ấy chạy ở Mac mini mà hồ sơ không giữ khoá máy đó (sổ quyết định, dòng 24). Câu «evals.yaml không đổi từ lần baseline cuối» ở trên là câu khuôn, không phải lý do thật.

## Variance

none — không eval nào chạy nhiều lần có kết quả lẫn.

## Iterations

Round 1: không eval nào hỏng; E1–E13 và chín lệnh suite đạt.

### Re-pin lần 1 — 2026-12-26, do lấy main mới; sửa ca thử của hai hồ sơ khác theo sổ băm rỗng; git tắt bảo trì nền trong làn
run_id: repin-20261226T200655Z-22560
sha: cd4d411c3ab4f5fe97952f80b19b424952610e53 · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E12 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs), E13 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs)
