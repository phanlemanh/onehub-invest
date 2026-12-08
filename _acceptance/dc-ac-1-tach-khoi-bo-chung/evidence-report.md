---
schema_version: 2
feature_slug: dc-ac-1-tach-khoi-bo-chung
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và chiều đỏ trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, sổ quyết định, diff; thử cách node 24.21 lọc ca trên tệp nháp)
enforcement_mode: strict
bypass_used: false
verified_commit: 4c55902c5ebf14e8be3851d2e029089905cc5dcd
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: dc-ac-1-tach-khoi-bo-chung

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | script | PASS |

Vòng 1, chạy trên M5 ở worktree tách riêng (cây sạch trước và sau), tuần tự, ngưỡng tải hạng 1 (1′ < 12, 5′ < 14) trước mỗi lệnh.
Lệnh là chuỗi kit giải từ `config:` của `_acceptance/config.yaml` tại 7e805a4c9 (`resolveConfigKey` của kit 2.37.0). Hai phép đo
có thời gian (E5, E2) chỉ mở khi không còn lượt `--test-concurrency=8` nào khác trên máy; E5 chờ 8 phút vì lượt app_ui của phiên
khác. Giờ, mã thoát, tải lúc bắt đầu và lúc xong: `evidence/s4-m5-r1/thoi-gian-ma-thoat.md`. Người chấm không phải tác giả (tác giả
P3, Mac mini) và không sửa mã.

Chứng gốc (AC-4) trên M5: ca DC-AC-1 thời gian thật chạy riêng trên DB lượt riêng đo **lần một 20,5 s, lần hai 19,8 s**, trung vị
19,8 s (tải lúc chạy 7,63 → 4,77 theo `uptime`). Bản ghi 04/12 trong bộ chung: 24,5 · 198,4 · 31,7 s — lần hai xếp hàng ~200 s nay
không còn. Suite `dc1_thoi_gian_that` của làn ghim, chạy lại ngay sau: 19,8 · 19,6 s, cả lệnh 51 s.

Chiều đỏ của người chấm, cùng lệnh kèm `--thu-pha` trên M5: E2 nêu «ca không bị bỏ» khi chạy tệp không cờ (22 ca có mặt); E5 nêu
«gốc sai: lần hai 198.4 s so lần một 24.5 s» trên bản ghi 04/12; E6 nêu tệp ca bị đổi; E7 nêu đúng eval cấy `ho-so-gia EGIA`. Cả bốn
thoát mã 1 đúng thiết kế.

## Evidence

- eval: E1
  run_id: m5-dcac1-scb_bo_ca-r1
  exit_code: 0
  baseline: red — ca SCB-AC-3 tự giữ hai đối chứng đỏ (mẫu đổi một chữ → «khớp 0 ca»; tên ca chép thêm một bản → «khớp 2 ca»), thông điệp ghim nguyên văn
  verifier: config:executors.test.scb_bo_ca
  verified_at: 2026-12-05T01:09:39Z
  output: |
    # sha 7e805a4c9124f328c7d98651436aa5cff33b29f0 · bắt đầu 2026-12-05T01:09:39Z · tải 8.06/7.25
    # SCB-AC-3 mẫu ^DC-AC-1 thời gian thật khớp: dong-chay-cloud.test.tsx · DC-AC-1 thời gian thật — 600 trên DB local thật trong giao dịch ROLLBACK
    ✔ SCB-AC-3 mẫu bỏ qua của bộ chung khớp đúng một ca, là DC-AC-1 thời gian thật
    ℹ tests 5 · pass 5 · fail 0 · skipped 0
    (log: evidence/s4-m5-r1/E1_E3.txt)

- eval: E2
  run_id: m5-dcac1-dc1_bo_trong_chung-r1
  exit_code: 0
  baseline: red — `--thu-pha` (tệp chạy không cờ bỏ qua) nêu «ca không bị bỏ», mã 1 (evidence/s4-m5-r1/E2_pha.txt)
  verifier: config:executors.script.dc1_bo_trong_chung
  verified_at: 2026-12-05T01:28:38Z
  output: |
    # sha 7e805a4c9124f328c7d98651436aa5cff33b29f0 · bắt đầu 2026-12-05T01:28:38Z · tải 8.17/9.82
    # lượt riêng không cờ: thoát 0, 22 ca trong dong-chay-cloud.test.tsx
    # bộ chung: thoát 0; ca của tệp chạy 21/22 (tổng − 1 = 21)
    ℹ tests 1432 · pass 1418 · fail 0 · skipped 14
    # bo-trong-chung: đúng một ca bị bỏ, là DC-AC-1 thời gian thật
    # xong 2026-12-05T01:38:23Z · tải lúc xong 12.33/11.31 (phép đo không có ngưỡng giây; kết quả xanh, nhận theo phán GS 05/12)
    (log: evidence/s4-m5-r1/E2.txt; đo «bị bỏ» bằng vắng mặt + phép đếm, không bằng dòng # SKIP — sổ d-20261205T010711Z-8)

- eval: E3
  run_id: m5-dcac1-scb_bo_ca-r1
  exit_code: 0
  baseline: red — ca SCB-AC-4 tự giữ đối chứng «mẫu lệch» (mẫu executor đổi một chữ so package.json)
  verifier: config:executors.test.scb_bo_ca
  verified_at: 2026-12-05T01:09:39Z
  output: |
    ✔ SCB-AC-4 executor riêng chạy đúng ca bằng cùng mẫu, trên DB lượt riêng, có trong suite_keys
    ℹ tests 5 · pass 5 · fail 0 · skipped 0
    (log: evidence/s4-m5-r1/E1_E3.txt)

- eval: E4
  run_id: m5-dcac1-snd_test-r1
  exit_code: 0
  baseline: red — S4V-AC-6 giữ đối chứng cũ (lệnh bọc app lệch → nêu app) và hai đối chứng mới (thiếu key thứ chín, thừa key lạ → nêu suite_keys)
  verifier: config:executors.script.snd_test
  verified_at: 2026-12-05T01:09:40Z
  output: |
    ✔ S4V-AC-6 — executors.suite.* bọc nguyên văn lệnh hiện hành, suite_keys trỏ đúng chín key; thêm key test mới vẫn xanh
    ℹ tests 1 · pass 1 · fail 0
    # diff-s4v: khối S4V-AC-6 dòng 336–377; dòng đổi 17; ngoài khối 0
    (log: evidence/s4-m5-r1/E4.txt)

- eval: E5
  run_id: m5-dcac1-dc1_chung_goc-r1
  exit_code: 0
  baseline: red — `--thu-pha` trên bản ghi 04/12 (24.5, 198.4, 31.7) nêu «gốc sai: lần hai 198.4 s so lần một 24.5 s» dù trung vị 31,7 ≤ 45, mã 1 (evidence/s4-m5-r1/E5_pha.txt)
  verifier: config:executors.script.dc1_chung_goc
  verified_at: 2026-12-05T01:17:42Z
  output: |
    # tải máy trước:  8:17  up 11 days, 13:21, 2 users, load averages: 7.63 10.46 8.93
    # tải máy sau:  8:18  up 11 days, 13:22, 2 users, load averages: 4.77 9.19 8.55
    # DC-AC-1 thời gian thật: trung vị 19.847 giây (lần đo: 20.471, 19.847) · 3 dòng · khoá trên 90 quan hệ public: AccessShareLock, RowExclusiveLock
    ℹ tests 1 · pass 1 · fail 0 · skipped 0
    # chung-goc: lần đo 20.471, 19.847 · trung vị 19.847 · gốc đúng
    (log: evidence/s4-m5-r1/E5.txt; không lượt app_ui nào khác chạy lúc đo; hai lần đo vì tệp ca dừng sớm khi đủ hai lần cùng phía trần — luật 01/12)

- eval: E6
  run_id: m5-dcac1-dc1_khong_doi-r1
  exit_code: 0
  baseline: red — `--thu-pha` giả một dòng diff tệp ca, nêu «tệp cấm bị đổi: app/tests/dong-chay-cloud.test.tsx», mã 1
  verifier: config:executors.script.dc1_khong_doi
  verified_at: 2026-12-05T01:09:40Z
  output: |
    # khong-doi: 21 tệp đổi so origin/main; vi phạm 0
    (log: evidence/s4-m5-r1/E6.txt; chiều đỏ: E6_pha.txt)

- eval: E7
  run_id: m5-dcac1-dc1_bang_phu-r1
  exit_code: 0
  baseline: red — `--thu-pha` cấy eval giả trỏ executors.suite.app_ui, nêu «eval đo ca thời gian thật qua npm test của app: ho-so-gia EGIA», mã 1
  verifier: config:executors.script.dc1_bang_phu
  verified_at: 2026-12-05T01:09:41Z
  output: |
    # bang-phu: 9 hồ sơ, 24 eval (trừ hồ sơ này: 8 hồ sơ, 19 eval); vi phạm 0
    # cảnh báo: ba hồ sơ có evals.yaml không đọc được, không nhắc ca (người chấm grep: 0 dòng nhắc DC-AC-1 hay dong-chay-cloud ở cả ba)
    (log: evidence/s4-m5-r1/E7.txt; chiều đỏ: E7_pha.txt)

## Suites

Chín key của `feature_loop.suite_keys` tại 7e805a4c9, chạy đúng lệnh kit giải (tám key bọc `suite-neu-doi`, key mới chạy trần).
Nhánh chạm `app/package.json` nên `suite-neu-doi` chạy mọi suite, không bỏ suite nào theo vùng.

| Suite | Thoát | Đạt · đỏ · bỏ qua | Giây | Log |
|---|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | 287 | `evidence/s4-m5-r1/agent.txt` |
| app | 0 | tsc + lint 0 lỗi | 20 | `evidence/s4-m5-r1/app.txt` |
| app_ui | 0 | 1418 · 0 · 14 (1432 ca; không dòng ca nào mang tên DC-AC-1 thời gian thật) | 555 | `evidence/s4-m5-r1/app_ui.txt` |
| pipeline_a | 0 | 474 · 0 · 21 | 294 | `evidence/s4-m5-r1/pipeline_a.txt` |
| pipeline_b | 0 | 960 · 0 · 2 | 129 | `evidence/s4-m5-r1/pipeline_b.txt` |
| pipeline_that | 0 | 37 · 0 · 0 | 2517 | `evidence/s4-m5-r1/pipeline_that.txt` |
| ui_lint_rules | 0 | 165 · 0 · 0 | 0 | `evidence/s4-m5-r1/ui_lint_rules.txt` |
| portal_static | 0 | kiểm cổng xanh | 0 | `evidence/s4-m5-r1/portal_static.txt` |
| dc1_thoi_gian_that | 0 | 1 · 0 · 0 (lần đo 19.775, 19.626 s) | 51 | `evidence/s4-m5-r1/suite_dc1_thoi_gian_that.txt` |

app_ui chạy lúc tải 4,74/4,54 khi bắt đầu, 12,64/13,13 khi xong (chồng làn ghim GC2 của phiên khác ở nửa sau); kết quả xanh.

## Known limits

- E5 đo chạy riêng trên M5, không đo trong lượt ghim thật cùng app_ui (khai ở Cổng Phạm vi). Lượt ghim đầu sau gộp in lần đo của
  suite `dc1_thoi_gian_that`; GS theo dõi số ấy.

## Ngoài hợp đồng

Không có mục nào. Soát mã không thấy lỗi nằm ngoài phạm vi đã duyệt; mọi phát hiện đều gắn một AC: `review-findings.md`.

## Analyst

none — every feature eval is red on baseline (discriminates): E1, E3, E4 bằng đối chứng đột biến trong chính ca; E2, E5, E6, E7 bằng
`--thu-pha` trên M5. Sáu mục trong hợp đồng (một medium, năm low), hành vi hôm nay đúng nên không làm vòng này REJECT; mục medium:
bộ đếm của E1 chỉ nhận dạng `test("…")`/`it("…")` nháy kép, trong khi `--test-skip-pattern` của node 24.21 còn lọc cả describe cùng
tên, ca tên backtick và ca con `t.test` — hôm nay không ca nào như vậy (grep «thời gian thật» trong `app/tests` ra đúng một ca), nhưng
thêm một ca kiểu đó ở tệp khác thì bộ chung lặng lẽ bỏ nó mà E1, E2 vẫn xanh. Chi tiết: `review-findings.md`.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: PASS @7e805a4c9 — E1–E7 mã 0, bốn chiều đỏ đỏ đúng thông điệp; chín suite xanh; chứng gốc lần hai 19,8 s so lần một 20,5 s.

### Re-pin lần 1 — 2026-12-08, do sửa tích hợp: ngoại lệ _acceptance S4V-AC-5 + E4 (Mạnh 06/12)
run_id: repin-20261208T015454Z-16213
sha: 4c55902c5ebf14e8be3851d2e029089905cc5dcd · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng
