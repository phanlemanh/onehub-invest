---
schema_version: 2
feature_slug: data-api-han-muc-ngay
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chạy lệnh máy trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, diff)
enforcement_mode: strict
bypass_used: false
verified_commit: 303d91ddcf74c74ce2cad3ecd62fed6b57c8f51c
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: data-api-han-muc-ngay

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E6b | AC-6 | test | PASS |
| E6c | AC-6 | script | PASS |

Vòng 2, chạy trên M5 ở worktree tách riêng, cây sạch, tuần tự, đúng sha ghi ở từng log; ngưỡng tải hạng 2. Giờ, mã thoát, tải lúc
bắt đầu của mọi lệnh: `evidence/s4-m5-r2/thoi-gian-ma-thoat.md`. Tám suite của `feature_loop.suite_keys` đều chạy (bọc
`suite-neu-doi` không bỏ qua suite nào) và mã 0. Không còn DB thử `oneinvest_suite_pb15%` nào sau lượt.

E6 vòng 1 đỏ 7/69 ca vì chạy trên cụm rỗng; vòng này chạy trên cụm có dữ liệu (`cum-co-du-lieu.sh`): 72/72 đạt, 0 bỏ qua.

## Evidence

- eval: E1
  run_id: m5-data-api-han-muc-ngay-pb15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-04T18:33:48Z
  output: |
    ✔ PB15-AC-1 trần 5, lượt 6 → 429
    ℹ tests 8 · pass 8 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15.txt)

- eval: E2
  run_id: m5-data-api-han-muc-ngay-pb15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-04T18:33:48Z
  output: |
    ✔ PB15-AC-2 header hạn mức
    ℹ tests 8 · pass 8 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15.txt)

- eval: E3
  run_id: m5-data-api-han-muc-ngay-pb15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-04T18:33:48Z
  output: |
    ✔ PB15-AC-3 đồng thời và trần theo khách
    ℹ tests 8 · pass 8 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15.txt)

- eval: E4
  run_id: m5-data-api-han-muc-ngay-pb15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-04T18:33:48Z
  output: |
    ✔ PB15-AC-4 ranh ngày giờ VN
    ℹ tests 8 · pass 8 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15.txt)

- eval: E5
  run_id: m5-data-api-han-muc-ngay-pb15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-04T18:33:48Z
  output: |
    ✔ PB15-AC-5 đếm hỏng thì đóng
    ℹ tests 8 · pass 8 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15.txt)

- eval: E6
  run_id: m5-data-api-han-muc-ngay-pb15_all-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb15_all
  verified_at: 2026-12-04T18:48:54Z
  output: |
    mọi test data-api trên cụm có dữ liệu và 141: ℹ tests 72 · pass 72 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb15_all.txt)

- eval: E6b
  run_id: m5-data-api-han-muc-ngay-data_api-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-04T18:33:49Z
  output: |
    tsc -p tsconfig.json --noEmit — mã 0
    (log: evidence/s4-m5-r2/data_api.txt)

- eval: E6c
  run_id: m5-data-api-han-muc-ngay-pb15_pha-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb15_pha
  verified_at: 2026-12-04T18:35:05Z
  output: |
    goc xanh; bo-tran, doc-roi-ghi, bo-khoa-khach, mo-khi-loi, gio-utc, bo-header, dem-ca-429 đều đỏ đúng ca
    pha: đủ 8 ô; cây nguồn không đổi
    (log: evidence/s4-m5-r2/pb15_pha.txt)

## Suites

| Suite | Thoát | Đạt · đỏ · bỏ qua | Log |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | `evidence/s4-m5-r2/agent.txt` |
| app | 0 | tsc + lint 0 lỗi | `evidence/s4-m5-r2/app.txt` |
| app_ui | 0 | 1338 · 0 · 12 | `evidence/s4-m5-r2/app_ui.txt` |
| pipeline_a | 0 | 445 · 0 · 17 | `evidence/s4-m5-r2/pipeline_a.txt` |
| pipeline_b | 0 | 909 · 0 · 2 | `evidence/s4-m5-r2/pipeline_b.txt` |
| pipeline_that | 0 | 37 · 0 · 0 | `evidence/s4-m5-r2/pipeline_that.txt` |
| ui_lint_rules | 0 | 165 · 0 · 0 | `evidence/s4-m5-r2/ui_lint_rules.txt` |
| portal_static | 0 | ĐẠT | `evidence/s4-m5-r2/portal_static.txt` |

## Known limits

- Bốn mục mức thấp trong hợp đồng (phép đo hẹp hơn chữ AC-2, AC-3, AC-4): xem `review-findings.md` mục «Trong hợp đồng». Mục đáng để
  người đọc: chữ AC-2 «mọi phản hồi của lời gọi có khoá hợp lệ» có thể hiểu là cả lời gọi 403 thiếu lớp; mã hiện không gắn header
  hạn mức cho 403 và 503, đúng với thiết kế §2.3.

## Ngoài hợp đồng

Sáu mục, người quyết ở Cổng Bằng chứng: hai medium (một khách gọi dồn chiếm kết nối; thông lượng mỗi khách tuần tự, 503 khi gọi song
song nhiều) và bốn low. Chi tiết, căn cứ, đề xuất: `review-findings.md`.

## Analyst

Baseline không đo ở lượt này.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: REJECT @cc968485b. E6 đỏ 7/69 ca (chạy trên cụm rỗng).
Round 2: PASS @d998784e8. E6 chạy trên cụm có dữ liệu, 72/72; mọi eval và suite mã 0.

### Re-pin lần 1 — 2026-12-06, do hoá cũ do lấy main vào nhánh (GS 06/12, main d7bbf8ab có PB14 và VH1b, #708)
run_id: repin-20261206T060706Z-97486
sha: 303d91ddcf74c74ce2cad3ecd62fed6b57c8f51c · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
