---
schema_version: 2
feature_slug: nhip-song-tach-slo
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 18f75b55c2c614fb1cace8512b06517ebb48ebe9
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: nhip-song-tach-slo

Vòng 2, ghép từ hai lượt chấm trên M5 cùng mã b80ea562a, cộng phần máy thu (Mac mini). Lượt 2 (`wf_52f52b99-be7`): sáu eval của hợp đồng (E1, E2, E3, E6, E8, E10) xanh, bảy lệnh suite xanh, suite app_ui đỏ một ca vì tải máy. Lượt 3 (`wf_12522fc2-64f`, chạy lại app_ui lần ba theo lời GS, là lần cuối): E1, E2, E3, E8 xanh và suite app_ui xanh 1407/1421, 0 đỏ. Kit tính lượt 3 là PASS; ghép với lượt 2 và phần máy thu, verdict vòng 2 là PASS. Không ghi PASS tay cho ca nào.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E6 | AC-6 | test | PASS |
| E8 | AC-8 | test | PASS |
| E10 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-nhip-song-tach-slo-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/nhip-song.test.mjs
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: node --test --test-name-pattern '^VH2-AC-1 ' scripts/nhip-song.test.mjs
    duration_ms 164.0125
    runs: 1, passes: 1

- eval: E2
  run_id: minted-nhip-song-tach-slo-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/nhip-song.test.mjs
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: node --test --test-name-pattern '^VH2-AC-2 ' scripts/nhip-song.test.mjs
    duration_ms 54.746833
    runs: 1, passes: 1

- eval: E3
  run_id: minted-nhip-song-tach-slo-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/nhip-song.test.mjs
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: node --test --test-name-pattern '^VH2-AC-3 ' scripts/nhip-song.test.mjs
    duration_ms 825.365375
    runs: 1, passes: 1

- eval: E6
  run_id: minted-nhip-song-tach-slo-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nhip-song-tach-slo/probes/app.sh
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: bash _acceptance/nhip-song-tach-slo/probes/app.sh VH2-AC-6
    duration_ms 4415.480458
    runs: 1, passes: 1

- eval: E8
  run_id: minted-nhip-song-tach-slo-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/nhip-song.test.mjs
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: node --test --test-name-pattern '^VH2-AC-8 ' scripts/nhip-song.test.mjs
    duration_ms 125.873166
    runs: 1, passes: 1

- eval: E10
  run_id: minted-nhip-song-tach-slo-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    duration_ms 3864002.592542
    runs: 1, passes: 1

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-tach-slo-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-tach-slo-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-tach-slo-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z
  output: |
    lượt 3 (wf_12522fc2-64f, mở 20:08:39Z, tải 7,95 / 11,83 / 13,81): tests 1421, pass 1407, fail 0, skipped 14, 547,5 giây
    lượt 2 trước đó (wf_52f52b99-be7) đỏ vì tải máy, ghi ở mục «Ba lượt đo app_ui»; lượt 2 ghi: tests 1421, pass 1406, fail 1, skipped 14
    ca đỏ duy nhất: tests/dong-chay-cloud.test.tsx — DC-AC-1 thời gian thật, 600 chạy trên DB local thật trong giao dịch ROLLBACK
    600 chạy trung vị 47.9 giây, trần 45 (lần đo: 47.9, 347.2)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-tach-slo-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-tach-slo-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-tach-slo-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-tach-slo-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-04T15:08:17Z


## Eval chạy ở máy thu (Mac mini)

Bốn eval cần dữ liệu máy thu, N1 chạy ở Mac mini dưới khoá s4, không chạy trên M5:

| Eval | Criterion | Mã | Lúc chạy | Mã nguồn | Bằng chứng |
|---|---|---|---|---|---|
| E4 | AC-4 | 0 | 17:16:34Z–17:16:52Z ngày 04/12 | b80ea562a | `evidence/mac-mini-s4/vong-2/E4.txt` |
| E5 | AC-5 | 0 | 17:16:52Z–17:17:11Z | b80ea562a | `evidence/mac-mini-s4/vong-2/E5.txt` |
| E7 | AC-7 | 0 | 17:17:11Z–17:17:26Z | b80ea562a | `evidence/mac-mini-s4/vong-2/E7.txt` |
| E9 | AC-8 | 0 | 13:44:04Z–13:44:41Z | b11498c41 (tệp E9 đo không đổi tới b80ea562a) | `evidence/mac-mini-s4/thoi-gian-ma-thoat.md` |

Bảng lỗi cấy của N1 (`evidence/mac-mini-s4/vong-2/cay-loi.txt`, mã 0): mọi lỗi cấy bị bắt, đối chứng xanh.

## Suite: đã chạy hay bị bỏ qua

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | chạy, đạt (lượt 2) | xem khối suite |
| app | chạy, đạt (lượt 2) | không đếm ca |
| app_ui | lượt 2 đỏ 1 ca vì tải; lượt 3 chạy, đạt | lượt 3: 1421, 1407 đạt, 14 bỏ qua, 0 đỏ |
| pipeline_a | chạy, đạt (lượt 2) | xem khối suite |
| pipeline_b | chạy, đạt (lượt 2) | xem khối suite |
| ui_lint_rules | mã 0 (lượt 2) | xem khối suite |
| portal_static | mã 0 (lượt 2) | xem khối suite |

## Ba lượt đo app_ui

Hai ca đỏ ở lượt trước là ca đo thời gian thật, đỏ vì tải máy chứ không vì VH2:
DC-AC-1 (`app/tests/dong-chay-cloud.test.tsx`, trần trung vị 45 giây) và SL1-AC-8 (`tests/s03-len-cong.test.tsx`, trần 120 giây).

| Lượt | Lúc mở | Tải lúc mở (1′/5′) | Kết quả |
|---|---|---|---|
| Lượt 2 (wf_52f52b99-be7) | khoảng 15:10Z | không ghi | 1406/1421, đỏ DC-AC-1: 47,9 và 347,2 giây |
| Chạy lẻ DC-AC-1 | 16:45Z | 13,9 | 2/2 xanh, trung vị 34,6 giây (35,4 và 34,6) |
| Lượt app_ui (wf_5daaca90-194) | 16:51Z | 12,8, lên 20 trong lượt | 1405/1407 chạy, đỏ DC-AC-1 (28,8 / 374,2 / 61,6 giây) và SL1-AC-8 (quá 120 giây) |
| Lượt 3 (wf_12522fc2-64f) | 20:08:39Z | 7,95 / 11,83 | 1407/1421, 0 đỏ, 547,5 giây |

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1. Các dòng `verified_at: 2026-12-04T15:08:17Z` là giờ dựng đề bài, không phải giờ chạy.
Đề vòng 2 dựng bằng `--no-carry` (vòng 1 không ghi bằng chứng). Đề gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup) và bỏ E4, E5, E7, E9 (chạy ở máy thu); bản đủ ở `s4-args-r2.json`.
Lượt 3 chỉ gồm E1, E2, E3, E8 và suite app_ui, không đo baseline, mở theo ngưỡng hạng 1 của GS (tải 1 phút dưới 12, 5 phút dưới 14, không app_ui nào khác đang chạy).

## Known limits

## Ngoài hợp đồng

Bốn mục, người quyết ở Cổng Bằng chứng; chi tiết ở `review-findings.md`.
Ngoài-1: chú thích ON4 đứng sai chỗ ở `pipeline/push-ops-facts.mjs:267` (đề xuất wont-fix).
Ngoài-2: ma trận AC-1/AC-2 không có số đếm viết trước, `scripts/nhip-song.test.mjs:79` (đề xuất known-limits).
Ngoài-3: đột biến «22:00 hôm nay sau 0 giờ» bị bắt ở ô khác, không ở ô 00:10 đã khai, `scripts/nhip-song.test.mjs:44` (đề xuất known-limits).
Ngoài-4: ma trận AC-3 khai 153 ô nhưng 9 ô trùng ở 07:00:00, `scripts/nhip-song.test.mjs:148` (đề xuất wont-fix).

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), trừ các eval mà baseline không đo được liệt kê dưới đây.

Baseline không đo:
- node --test --test-name-pattern '^VH2-AC-1 ' scripts/nhip-song.test.mjs: bo qua baseline: tep scripts/nhip-song.test.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH2-AC-2 ' scripts/nhip-song.test.mjs: bo qua baseline: tep scripts/nhip-song.test.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH2-AC-3 ' scripts/nhip-song.test.mjs: bo qua baseline: tep scripts/nhip-song.test.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/nhip-song-tach-slo/probes/app.sh VH2-AC-6: bo qua baseline: tep _acceptance/nhip-song-tach-slo/probes/app.sh co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH2-AC-8 ' scripts/nhip-song.test.mjs: bo qua baseline: tep scripts/nhip-song.test.mjs co o cay dang kiem nhung chua co o merge-base 73d009f85782d89c83cac6784ea4121f2320e424 — eval moi, chay tren code cu khong phan biet gi

## Judge

Không có judgment item nào ở vòng này; không có panel đề xuất. Mọi eval đều là executor test.

## Variance

none — mọi eval multi-run đều đồng nhất (mọi eval chạy 1 lần, tất định).

## Iterations

Round 1: xem run-log.jsonl của hồ sơ (vòng trước, không chép lại ở đây).
Round 2: lượt 2 sáu eval xanh, suite app_ui đỏ DC-AC-1 vì tải; GS cho chạy lại app_ui (hạ tầng, không tính vòng). Lượt 3: E1, E2, E3, E8 và app_ui xanh. Cộng E4, E5, E7, E9 xanh ở máy thu. Verdict PASS.

### Re-pin lần 1 — 2026-12-05, do làn trước chữ ký kiêm ghim sau khi bỏ nháy kép cmd (GS 05/12)
run_id: repin-20261205T080221Z-22631
sha: d64df308c3086cb1db87909351d5e01e015aefda · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-09, do ghim lại VH2 nhịp sống S03 tách khỏi SLO (#685) sau khi lấy main (tụt 1135 commit) — Mac mini dưới s4 vì E9 chỉ chạy ở máy thu; lời GS 09/12
run_id: repin-20261209T204132Z-44152
sha: 18f75b55c2c614fb1cace8512b06517ebb48ebe9 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng
