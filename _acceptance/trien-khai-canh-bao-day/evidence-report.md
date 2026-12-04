---
schema_version: 2
feature_slug: trien-khai-canh-bao-day
verdict: REJECT
failed_evals: [E6, E7]
reason: "Máy xanh ở 19c188b25, nhưng soát mã ngữ cảnh mới tìm ba vế tiêu chí không có phép đo phân biệt: AC-7 diễn tập máy thu đo khoảng 30′ bất kể nhịp launchd; AC-6 không đo sổ launchctl sau go; AC-6/AC-7 «lượt xanh ghi log» chỉ đạt nhờ WARN nguồn vắng. Chi tiết review-findings.md."
verified_by: phiên M5.MSA (chạy lệnh máy trên M5) + tác tử đọc ngữ cảnh sạch (E7) + soát mã ngữ cảnh mới (review-findings.md)
enforcement_mode: strict
bypass_used: false
verified_commit: 19c188b25560e4655306f6160eee7d066f5090f9
human_signoff:
---

# Evidence Report: trien-khai-canh-bao-day

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | FAIL |
| E7 | AC-7 | judgment | FAIL |

E6 thoát 0 và E7 người đọc chấm PASS, nhưng soát mã cho thấy phép đo của hai tiêu chí này không phân biệt (mục «Trong hợp đồng»
của `review-findings.md`), nên hai ô ghi FAIL — xanh của chúng chưa chứng được điều hợp đồng hứa. Chạy trên M5, worktree tách
riêng, cây sạch, tuần tự. Giờ, mã thoát, tải của mọi lệnh (kể cả lượt không tính): `evidence/s4-m5/thoi-gian-ma-thoat.md`.

## Evidence

- eval: E1
  run_id: m5-trien-khai-canh-bao-day-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_ve
  verified_at: 2026-12-04T14:21:20Z
  output: |
    ℹ pass 2 · fail 0 (log: evidence/s4-m5/E1.txt)

- eval: E2
  run_id: m5-trien-khai-canh-bao-day-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_cai_go
  verified_at: 2026-12-04T14:21:20Z
  output: |
    ℹ pass 8 · fail 0 (log: evidence/s4-m5/E2.txt)

- eval: E3
  run_id: m5-trien-khai-canh-bao-day-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_boc
  verified_at: 2026-12-04T14:21:21Z
  output: |
    ℹ pass 5 · fail 0 (log: evidence/s4-m5/E3.txt)

- eval: E4
  run_id: m5-trien-khai-canh-bao-day-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_xu_ly
  verified_at: 2026-12-04T14:21:22Z
  output: |
    ℹ pass 21 · fail 0 (log: evidence/s4-m5/E4.txt)

- eval: E5
  run_id: m5-trien-khai-canh-bao-day-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_workflow
  verified_at: 2026-12-04T14:21:22Z
  output: |
    ℹ pass 5 · fail 0 (log: evidence/s4-m5/E5.txt)

- eval: E6
  run_id: m5-trien-khai-canh-bao-day-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_dien_tap
  verified_at: 2026-12-04T14:21:23Z
  output: |
    ℹ pass 2 · fail 0 (log: evidence/s4-m5/E6.txt)
    Ghi FAIL theo soát mã: sổ launchctl sau go không được đo; «lượt xanh ghi log» chỉ đạt nhờ WARN nguồn vắng.

- eval: E7
  run_id: m5-trien-khai-canh-bao-day-E7-r1
  exit_code: n-a
  baseline: n-a
  verifier: judgment — tác tử feature-loop:cham-doc, ngữ cảnh sạch, đầu vào ở 7e321e296 (không đổi ở 19c188b25)
  verified_at: không ghi được giờ chấm (giữa 2026-12-04T13:56Z và 14:11Z)
  human_override:
  output: |
    Người đọc: PASS — đủ năm thứ, bốn bước diễn tập, bootout rồi nạp lại, runbook đủ bốn ý token, không câu nào giao token
    cho agent (evidence/s4-m5/E7-cham-doc.md).
    Ghi FAIL theo soát mã: bước 2 diễn tập đo «giờ issue − giờ DOWN cấy lùi 30′», luôn khoảng 30′ bất kể StartInterval, nên
    ngưỡng ≤ 35′ không đo nhịp thật.

Suite của kho ở 19c188b25 (thoát 0, tuần tự): pipeline_a 474 · 0 · 21, pipeline_b 960 · 0 · 2, agent 431 · 0 · 1,
app_ui 1407 · 0 · 14 (DC-AC-1 trung vị 40.8 s ≤ 45). `pipeline/scripts/entrypoint-symlink.test.mjs` (lỗi vòng 1) 4/4.

## Known limits

## Ngoài hợp đồng

Ba mục ở `review-findings.md`: plist ghi cứng đường node có số phiên bản (đề xuất new-contract); mã thoát 5 hai nghĩa trong
runbook (known-limits); tệp test cần `pipeline/node_modules` (known-limits).

## Analyst

Không đo A/B trên baseline: các eval là ca mới của hàng. Chiều đỏ có trong tệp test (cấy plist lệch, cấy gói lệch khuôn, cấy
DOWN), nhưng soát mã chỉ ra chiều đỏ AC-6 có thể đỏ vì lý do sai (không issue nào mở cũng ném «35′»).

## Variance

none — mỗi eval một lượt tính ở vòng 2.

## Iterations

Round 1: REJECT ở 7e321e296 — suite pipeline_a đỏ thật `entrypoint-symlink.test.mjs` AC-3 (ba lối vào `scripts/canh-bao-day/cai*.mjs`
so đường thô, thiếu realpathSync); app_ui đỏ DC-AC-1 do tải 25–41 (bốn suite chạy cùng lúc) — hạ tầng. P4 sửa ở 19c188b25.
Round 2: REJECT ở 19c188b25 — mọi lệnh máy xanh (chạy tuần tự), nhưng soát mã ngữ cảnh mới tìm ba vế AC-6/AC-7 không có phép đo
phân biệt cùng ba mục low trong hợp đồng (AC-2, AC-3, chiều đỏ AC-6 và tên ca trong evals.yaml).
