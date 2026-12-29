---
schema_version: 2
feature_slug: duong-theo-tung-tin
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0cdbd69d261c76ac6929da45119dd09471ca6ec6
human_signoff: Mạnh 2026-12-29
---

# Evidence Report: duong-theo-tung-tin

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-2 | script | PASS |
| E5 | AC-3 | script | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-6 | script | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-duong-theo-tung-tin-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-duong-theo-tung-tin-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/may-thu.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-duong-theo-tung-tin-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/may-thu.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-duong-theo-tung-tin-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-duong-theo-tung-tin-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/may-thu.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-duong-theo-tung-tin-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-duong-theo-tung-tin-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-duong-theo-tung-tin-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-duong-theo-tung-tin-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/lich.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E10
  run_id: minted-duong-theo-tung-tin-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/db.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E11
  run_id: minted-duong-theo-tung-tin-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/thuoc.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E12
  run_id: minted-duong-theo-tung-tin-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/duong-theo-tung-tin/probes/tai-lieu.sh
  verified_at: 2026-12-29T04:38:50Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-duong-theo-tung-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-duong-theo-tung-tin-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-duong-theo-tung-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-duong-theo-tung-tin-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-duong-theo-tung-tin-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l18-1-20261229043850
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-duong-theo-tung-tin-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-duong-theo-tung-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-duong-theo-tung-tin-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-29T04:38:50Z

## Số đo và giờ thật của vòng 2

Phiên giữ hồ sơ thêm mục này sau lượt chấm, chép từ nhật ký tác tử chạy lệnh; bản trích ở `evidence/so-do-vong-2.txt`. Dấu giờ ở các khối trên là giờ mở lượt, dùng chung.

| Phép đo | Bắt đầu (UTC) | Xong (UTC) | Mã thoát |
|---|---|---|---|
| E1 | 06:08:00 | 06:08:26 | 0 |
| E2 | 06:08:27 | 06:30:54 | 0 |
| E3 | 06:30:55 | 06:35:43 | 0 |
| E4 | 06:35:43 | 06:36:09 | 0 |
| E5 | 06:36:09 | 07:09:21 | 0 |
| E6 | 07:09:21 | 07:09:58 | 0 |
| E7 | 07:09:58 | 07:10:47 | 0 |
| E8 | 07:10:47 | 07:12:02 | 0 |
| E9 | 07:12:03 | 07:13:03 | 0 |
| E10 | 07:13:03 | 07:13:32 | 0 |
| E11 | 07:13:32 | 07:14:10 | 0 |
| E12 | 07:14:11 | 07:14:22 | 0 |

- E2: thả lại bài thật theo khoảng 5 phút, 15 phút, 2 giờ; 25.854 tin, 607.034 phát biểu (gồm hai đầu dải diện tích), 268.501 dòng lịch sử giá: 0 khác so với mã trước vòng.
- E3: 590.007 bài S03 trên bản chép lúc 04:33 UTC; dò phường, gắn phường trọn đường, đọc phân khu: 0 lệch.
- E5: ba lượt khoảng 200 bài, tới lúc sẵn sàng 92,6 · 92,4 · 92,7 giây (trần 120), cả lượt gồm đẩy và soát trung vị 101,2 giây (trần 180); mã trước vòng 228,3 giây. Tải M5 một phút 1,8 tới 3,9 trong lúc thả ba lô, không dãy khác giữ khe.
- Lần đo trước ở `5d4db48b2`: 106,2 và 116,6 giây. Lần trước nữa, máy có bốn làn: 125,3 giây, quá trần. Giữ cả ba số.
- Chưa đo ở vòng này: trần 240 giây trên máy thu (AC-3), đo ở lượt áp đầu của bậc 2.
- Ca PX1-AC-10 (phường của tin theo danh bạ xã) đỏ do dữ liệu ở lần thử 28/12. Các bộ test của vòng chạy ca ấy trên DB trống nên lượt xanh này KHÔNG chứng nó; giám sát lập hàng riêng.
- Hồ sơ VH5 cảnh báo đẩy ra ngoài: phần cảnh báo dùng chung đã đổi, ca canh-bao-job 65/65 đạt ở `11aa08ec3`, hồ sơ VH5 chưa ghim lại; lưới trước gộp không xét.
- Hồ sơ HT93 bỏ lịch S16 khỏi cảnh báo: bằng chứng cũ vì bảng ngưỡng đổi, chưa ghim lại. Ghim sau khi có lời Mạnh cho việc sửa bảng.

## Known limits

## Ngoài hợp đồng

Ba mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, ghi trong review-findings.md.

## Analyst

carried tù round 1 — baseline không đo lại round này

- Eval không phân biệt: danh sách rỗng. Danh sách rỗng này KHÔNG chứng rằng eval nào cũng đỏ trên mã cũ: run-log vòng 1 ghi làn đối chứng trên mã cũ không đo được 12 lệnh. Vì vậy chưa có số đối chứng A/B cho E1–E12.
- Baseline khong do: E1–E12 ghi n-a vì vòng này không đo lại và vòng 1 không đo được.
- Đầu ra được chuyển về cho báo cáo chỉ gồm dòng nhãn máy và dòng kết thúc. Các số mà E2, E3, E5 hứa in (số tin đổi, số bài so, giây từng bước, tải máy) không có trong báo cáo này; người ký cần số thì xem nhật ký lượt chấm trên M5.
- Giờ ở các dòng verified_at lấy từ dấu giờ trong run_id của lệnh pipeline_that, dùng chung cho mọi khối. Đây không phải giờ đo riêng của từng eval.

## Variance

none — mọi eval chạy một lần, không có kết quả lẫn.

## Iterations

Round 1: BLOCKED — mất kết nối, 12 eval không trả kết quả. Vòng ấy cũng để lại 11 mục tìm lỗi chưa phân loại và chưa phản bác, còn nằm trong run-log.jsonl; vòng 2 không mang chúng sang. Commit đỉnh được chấm ở vòng 2 là commit ghi nhật ký vòng 1 (theo thông điệp commit).

Round 2: E1–E12 và các lệnh suite đạt tại 0cdbd69d261c76ac6929da45119dd09471ca6ec6.
