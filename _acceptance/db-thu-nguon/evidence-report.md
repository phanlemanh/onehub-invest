---
schema_version: 2
feature_slug: db-thu-nguon
verdict: REJECT
failed_evals: [E5]
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay theo phán của GS)
enforcement_mode: strict
bypass_used: false
verified_commit: 00bd88fc9b8482b1ced71f06afbbf6c7fd42db51
human_signoff:
---

# Evidence — db-thu-nguon, vòng 1 (S4-r1)

Chấm tại `00bd88fc9b8482b1ced71f06afbbf6c7fd42db51` trên M5, 2026-12-04 21:30Z–22:51Z. GS phán REJECT vòng 1,
`failed_evals: [E5]`. Bằng chứng xanh của E1–E4, E6 và 8 suite giữ làm bằng chứng vòng 1.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | xem evals.yaml | test (dn_mot) | PASS |
| E2 | xem evals.yaml | test (dn_mot) | PASS |
| E3 | xem evals.yaml | test (dn_mot) | PASS |
| E4 | xem evals.yaml | test (dn_mot) | PASS |
| E5 | xem evals.yaml | script (dn_that) | FAIL |
| E6 | xem evals.yaml | test (tsdt_mot) | PASS |

## Evidence

- eval: E1
  run_id: db-thu-nguon-E1-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T21:34:09Z
  output: |
    tests 39 · pass 39 (một lệnh dn_mot phủ E1–E4), 18 giây

- eval: E2
  run_id: db-thu-nguon-E2-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T21:34:09Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E3
  run_id: db-thu-nguon-E3-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T21:34:09Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E4
  run_id: db-thu-nguon-E4-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T21:34:09Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E5
  run_id: db-thu-nguon-E5-20261204
  exit_code: 3
  baseline: n-a
  verifier: config:executors.script.dn_that
  verified_at: 2026-12-04T22:51:11Z
  output: |
    lượt 1 (21:58:47Z): mã 3 sau 0 giây
    lượt chạy lại sau khi chuẩn bị bàn đo (22:51:10Z): mã 3 sau 1 giây
    «E5 thước hỏng: chính nguồn oneinvest_may_thu không có thống kê sale_offers»

- eval: E6
  run_id: db-thu-nguon-E6-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tsdt_mot
  verified_at: 2026-12-04T21:34:28Z
  output: |
    tests 50 · pass 50, 19 giây

### Lệnh suite (hồi quy)

| Suite | Kết quả | Giây | Tải 1/5/15 phút lúc xong |
|---|---|---|---|
| agent | 432 ca, 431 pass, 0 fail (1 bỏ qua) — mã 0 | 313 | 15.48 13.93 12.28 |
| app | mã 0 | 14 | 8.69 10.71 11.22 |
| app_ui | 1400 ca, 1386 pass, 0 fail — mã 0 | 513 | 12.26 11.65 11.34 |
| pipeline_a | 495 ca, 474 pass, 0 fail — mã 0 | 400 | 8.67 11.71 11.65 |
| pipeline_b | 919 ca, 917 pass, 0 fail — mã 0 | 127 | 9.66 10.66 11.21 |
| pipeline_that | 37/37 — mã 0 | 2511 | 6.06 7.04 7.23 |
| ui_lint_rules | 165/165 — mã 0 | 0 | 7.23 10.68 11.31 |
| portal_static | mã 0 | 1 | 7.05 10.58 11.27 |

Tải lúc agent xong vượt ngưỡng hạng 2 (15.48/13.93) nhưng suite xanh, không phải đỏ hạ tầng.

### Vì sao E5 đỏ — thước hỏng, không phải mã sai

Đầu dò E5 đếm `pg_stats` của `sale_offers` trên DB nguồn và bản chép. `sale_offers` là VIEW (`relkind = v`) trên cả
`oneinvest` lẫn `oneinvest_may_thu`; view không bao giờ có dòng `pg_stats`. Bảng nền `sale_offer_records` có thống kê
(42 dòng `pg_stats` ở bản máy thu, 40 ở `oneinvest`). Vì vậy E5 không thể xanh trên máy nào, với mã nào: phải sửa thước
(đếm trên bảng nền) ở vòng 2.

Lượt ANALYZE `oneinvest_may_thu` 2026-12-04T22:51:05Z–22:51:10Z (mã 0, 5 giây) là bước chuẩn bị bàn đo theo lệnh GS:
`pg_stats` của `sale_offers` trước 0, sau 0; không đổi kết quả E5. Phát hiện trước đó «bản chép thiếu thống kê» được RÚT:
nguyên nhân là đối tượng đo là view, không phải bản chép thiếu ANALYZE.

## Known limits

- AC không có chốt máy trọn (soát context sạch): AC-1 vế dấu `-d oneinvest`; AC-2 vế dấu, COMMENT; AC-3 ca nguồn chưa
  khai; AC-5 khi mẫu dưới 24 giờ không dựng lại.
- Baseline A/B không đo (làn tay, không chạy cây diffBase).

## Ngoài hợp đồng

Soát context sạch tại 00bd88fc9 (hai lỗ mức vừa của lượt a0ab9d138 đã sửa trong 00bd88fc9). Còn sáu mục thấp:

- `db/db-thu.sh:28` — kiểm nguồn chặn cả `--chay-trong`.
- `db/db-thu.sh:25` — chú thích cuối dòng/tab thoát 2; dòng thụt bị bỏ qua.
- `db/db-thu.sh:237-238` — VACUUM và dropdb chung một nhánh lỗi, có thể sót bản.
- `that.sh:19` — đọc tệp vai khác `db-thu.sh`.
- `that.sh:40` — `sed ,+1d` (đã thử: chạy được trên macOS).
- `db-thu.test.mjs:612-620` — ca chỉ bắt createdb/dropdb.

## Analyst

Baseline khong do: làn tay theo phán GS (không Workflow); không dựng cây diffBase. E5 là eval duy nhất đỏ, nguyên nhân
nằm ở thước (đếm view), nên vòng 2 cần sửa đầu dò `probes`/lệnh `dn_that` cho E5 đếm trên bảng nền, không sửa mã db-thu.

## Variance

Không có eval ngẫu nhiên.

## Iterations

- r1 (00bd88fc9): REJECT [E5] — thước E5 đếm `pg_stats` của view.
