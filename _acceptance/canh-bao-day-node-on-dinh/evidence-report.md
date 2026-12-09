---
schema_version: 2
feature_slug: canh-bao-day-node-on-dinh
verdict: REJECT
failed_evals: ["E6"]
reason: "Vòng 1 ở 7e3acdfda: E6 (AC-6) ghi đỏ theo phán GS 09/12 — probe cay-node đếm cả regex và câu mong đợi của assert là «đỏ gọi tên». E6 thoát 0, nhưng hai trong năm vế («bỏ từ chối», «kiem bỏ xem node») được tính nhờ chữ của chính test (assert.match(chu, /số phiên bản/) ở node-on-dinh.test.mjs:196, :251; /không chạy được/ ở :261, :274; câu mong đợi ở :355), nên nhánh «ĐỎ KHÔNG TÊN» không thể bật và phép đo không chứng được điều AC-6 hứa. E1–E5, E8 xanh; E9 chạy tay trên launchd của M5 xanh cả hai chiều; tám suite xanh. Năm mục ngoài hợp đồng (sáu phát hiện) ở review-findings.md. Không nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7e3acdfdac41ab857d6108edabc4f894f85ca304
human_signoff:
---

# Evidence Report: canh-bao-day-node-on-dinh

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | FAIL (phép đo không chứng được AC-6 — phán GS) |
| E7 | AC-7 | judgment | chờ người (judge đề xuất PASS) |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS (chạy tay trên M5 ngoài kit, hai chiều) |

Round 1: REJECT — E6 đỏ vì phép đo AC-6 không phân biệt đỏ đúng lỗi với đỏ bất kỳ (xem khối E6). Suite app_ui lượt kit không lấy được mã, đã chạy tay một mình: xanh. E7 chờ người.

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-node-on-dinh-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_chon_node
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node --test --test-name-pattern 'VH15-AC-1 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 89.934041

- eval: E2
  run_id: minted-canh-bao-day-node-on-dinh-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_tu_choi
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node --test --test-name-pattern 'VH15-AC-2 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 118.902292

- eval: E3
  run_id: minted-canh-bao-day-node-on-dinh-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_co_node
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node --test --test-name-pattern 'VH15-AC-3 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 53.394958

- eval: E4
  run_id: minted-canh-bao-day-node-on-dinh-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_dien_tap
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node --test --test-name-pattern 'VH15-AC-4 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 343.457166

- eval: E5
  run_id: minted-canh-bao-day-node-on-dinh-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_kiem
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node --test --test-name-pattern 'VH15-AC-5 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 69.570708

- eval: E6
  run_id: minted-canh-bao-day-node-on-dinh-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_cay_node
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs
    cay-node: 5/5 vế đỏ gọi tên, 0 sống
  status: FAIL — phán GS 09/12: phép đo không chứng được điều AC-6 hứa thì không tính xanh. Chạy lại probe ở cùng mã (nhật ký ~/onehub-nhat-ky/vh15-s4-r1/e6-kiem-lai.log, máy M5) thấy vế «bỏ từ chối» được tính nhờ chữ regex của assert, vế «kiem bỏ xem node» nhờ câu mong đợi do test tự viết, không nhờ câu cai.mjs in:
    cay-node: bản không cấy xanh
    vế execPath: đỏ — +   'ProgramArguments[0] «/Users/manhphan/.local/node-v24.21.0/bin/node» mang số phiên bản (đoạn «node-v24.21.0»)',
    vế realpath: đỏ — ve thoát 2: từ chối: node «<tạm>/vh15-cay-4gM4XJ/node-v1.0.0/bin/node» mang số phiên bản — nâng node rồi xoá bản cũ thì job chết; dùng --node ~/.loca
    vế bỏ từ chối: đỏ — The input did not match the regular expression /số phiên bản/. Input:
    vế kiem bỏ xem node: đỏ — thiếu dòng «node: <tạm>/vh15-cay-PpxbNy/local/bin/node — HỎNG: không chạy được»: com.oneinvest.canh-bao-day: đã nạp
    vế PATH đã giải: đỏ — +   'PATH «<tạm>/vh15-cay-OKRROP/node-v1.0.0/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin» mang số phiên bản (đoạn «node-v1.0.0»)'
    cay-node: 5/5 vế đỏ gọi tên, 0 sống

- eval: E8
  run_id: minted-canh-bao-day-node-on-dinh-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_vh1b_khong_lui
  verified_at: 2026-12-09T01:35:30Z
  output: |
    cmd: node _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs
    node --test cai.test.mjs: fail 0

- eval: E9
  run_id: tay-r1-E9-20261209T012901Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T01:34:02Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (cần VH15_CHO_LAUNCHD=1, hợp đồng Mạnh duyệt ở Cổng 1, GS giao 09/12), 301 s, tải trước 2.61 2.80 3.13, tải sau 1.69 2.43 2.87; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.38166, node /private/tmp/vh15-launchd.VQxBUV/local/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: lượt kế ghi log trong 300s (≤ 330)
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (301s)

- eval: E9 (chiều đối chứng --doi-chung-da-giai)
  run_id: tay-r1-E9-doichung-20261209T013402Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T01:39:39Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (cần VH15_CHO_LAUNCHD=1, hợp đồng Mạnh duyệt ở Cổng 1, GS giao 09/12), 337 s, tải trước 1.69 2.43 2.87, tải sau 3.29 3.33 3.13; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.48229, node /private/tmp/vh15-launchd.4fBYMP/node-v1.0.0/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: đối chứng đỏ: không dòng mới sau 330s
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (337s)

### Judgment

- eval: E7
  judged_by: judge-subagent (fresh context), ba lens domain-correctness, operational-feasibility, spec-alignment
  verdict: PASS
  rationale: |
    Đề xuất PASS. Ba lens cùng thấy runbook mục «Nâng node trên máy thu» có hai ý (chạy `kiem` sau khi nâng; chạy lại `cai` khi dòng node khác «ổn định»). Hồ sơ áp đủ năm thứ: lệnh áp, chạy thử, sao lưu, cách lùi, lệnh kiểm sau. Không câu nào giao việc cần lời riêng cho agent tự làm.
  votes:
    - domain-correctness: PASS — bước 1 chạy `kiem`, bước 3 chạy lại `cai`; ZV làm qua tin GIAO của LL sau lời riêng của Mạnh; năm thứ đủ (lệnh áp mục 1, chạy thử bằng `ve` kèm `plutil` mục 2, sao lưu plist cũ mục 3, cách lùi mục 4, lệnh kiểm sau mục 5); agent không tự nạp launchd, không nâng node, không đọc hay in token.
    - operational-feasibility: PASS — `kiem` sau khi nâng và `cai` lại khi dòng node khác «ổn định»; năm thứ đủ; chờ một dòng log mới trong 5′; agent không làm ba việc cần lời riêng.
    - spec-alignment: PASS — bước 4 chạy `kiem` lần nữa chờ một dòng log mới trong 5′; năm thứ đủ; runbook nói agent không cầm token.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  ghi_chu: lượt kit không lấy được mã (vượt trần 600 s của công cụ, bị ngắt); chạy tay một mình qua cổng tải, run_id tay-r1-app_ui-20261209T020930Z, 632 s, tải trước 3.84 3.70 4.86, tải sau 6.76 8.75 7.40
  output: |
    ℹ pass 1483
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 21
    ℹ todo 0
    ℹ duration_ms 616413.532375
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-09T01:35:30Z

## Bàn đo trên M5

- Chấm ở 7e3acdfdac41ab857d6108edabc4f894f85ca304 (nhánh fix/canh-bao-day-node-on-dinh, nền 83b14f901), lượt kit `wf_18e9a4ac-06a` (vòng 1, --no-carry), mở 01:35Z ngày 09/12 lúc tải 1′ 2,08.
- Lượt kit trước đó `wf_3a516010-fed` (01:29Z) không tính: worktree chấm mới thiếu node_modules nên các suite không dựng được — lỗi dựng bàn đo của phiên chấm, đã nối node_modules và chép app/.env.local như các worktree chấm khác rồi chạy lại trọn.
- E9 chỉ chạy được trên M5 với VH15_CHO_LAUNCHD=1 nên chạy tay ngoài kit, hai chiều nối nhau, song song lượt kit (lệnh chủ yếu ngủ chờ launchd); sau lượt, launchctl không còn nhãn vh15-thu, thư mục tạm đã xoá.
- Suite app_ui chạy tay một mình qua cổng tải sau lượt kit (không app_ui khác cùng lúc).
- Args của lượt kit bỏ khoá thuocChup (ảnh băm 566 tệp) để vừa lời gọi, như các vòng chấm trước trên M5.

## Known limits

## Ngoài hợp đồng

## Analyst

Không eval nào của tính năng đo được baseline (mọi eval là mới, baseline là n-a), nên chưa có eval nào được chứng minh là phân biệt hay không phân biệt trên code cũ.

Baseline khong do
- node --test --test-name-pattern 'VH15-AC-1 ' scripts/canh-bao-day/node-on-dinh.test.mjs: bo qua baseline: tep scripts/canh-bao-day/node-on-dinh.test.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH15-AC-2 ' scripts/canh-bao-day/node-on-dinh.test.mjs: bo qua baseline: tep scripts/canh-bao-day/node-on-dinh.test.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH15-AC-3 ' scripts/canh-bao-day/node-on-dinh.test.mjs: bo qua baseline: tep scripts/canh-bao-day/node-on-dinh.test.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH15-AC-4 ' scripts/canh-bao-day/node-on-dinh.test.mjs: bo qua baseline: tep scripts/canh-bao-day/node-on-dinh.test.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH15-AC-5 ' scripts/canh-bao-day/node-on-dinh.test.mjs: bo qua baseline: tep scripts/canh-bao-day/node-on-dinh.test.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs: bo qua baseline: tep _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs: bo qua baseline: tep _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs co o cay dang kiem nhung chua co o merge-base 83b14f9015fdff23cb107682561702a343afdcbe — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lượt.

## Iterations

Round 1: ở 7e3acdfda — REJECT: E6 (AC-6) đỏ theo phán GS 09/12, probe cay-node đếm cả regex và câu mong đợi của assert là «đỏ gọi tên». E1–E5, E8, E9 xanh; tám suite xanh (app_ui chạy tay sau khi lượt kit bị ngắt ở 600 s); E7 hội đồng đề PASS. Lượt kit wf_3a516010-fed trước đó không tính (worktree chấm thiếu node_modules).
