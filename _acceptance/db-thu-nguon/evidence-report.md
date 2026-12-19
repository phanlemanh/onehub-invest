---
schema_version: 2
feature_slug: db-thu-nguon
verdict: PASS
failed_evals: []
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay theo phán của GS)
enforcement_mode: strict
bypass_used: false
verified_commit: 8e44ef1ff95c88a509f286d797c36b6fc6406b26
human_signoff: Mạnh 2026-12-05
---

# Evidence — db-thu-nguon, vòng 2 (S4-r2)

Chấm tại `8e44ef1ff95c88a509f286d797c36b6fc6406b26` trên M5, 2026-12-04 23:21Z – 2026-12-05 00:48Z, s4-args round 2
`--no-carry` (vòng 1 làm tay, không có run-log nên không carry được). Vòng 2 chỉ đổi thước E5 (`probes/that.sh`), expected
của E5 và một dòng sổ quyết định; `db/db-thu.sh` không đổi. Mọi eval và 8 suite xanh.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | xem evals.yaml | test (dn_mot) | PASS |
| E2 | xem evals.yaml | test (dn_mot) | PASS |
| E3 | xem evals.yaml | test (dn_mot) | PASS |
| E4 | xem evals.yaml | test (dn_mot) | PASS |
| E5 | AC-5 | script (dn_that) | PASS |
| E6 | xem evals.yaml | test (tsdt_mot) | PASS |

## Evidence

- eval: E5
  run_id: db-thu-nguon-E5-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dn_that
  verified_at: 2026-12-04T23:27:11Z
  output: |
    nguồn oneinvest_may_thu (chep_luc 2026-12-04T12:35:00Z); 336 giây
    chép một DB từ oneinvest_may_thu: 64 s
    đối chứng âm: bảng chưa ANALYZE đếm 0, sau ANALYZE đếm > 0
    db-thu: oneinvest_suite_mau_moi_13237 dựng xong (localhost:5433)
    E5 đạt

- eval: E1
  run_id: db-thu-nguon-E1-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T23:34:27Z
  output: |
    tests 39 · pass 39 · fail 0 (một lệnh dn_mot phủ E1–E4), 13 giây

- eval: E2
  run_id: db-thu-nguon-E2-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T23:34:27Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E3
  run_id: db-thu-nguon-E3-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T23:34:27Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E4
  run_id: db-thu-nguon-E4-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn_mot
  verified_at: 2026-12-04T23:34:27Z
  output: |
    cùng lượt dn_mot với E1: tests 39 · pass 39

- eval: E6
  run_id: db-thu-nguon-E6-20261204-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tsdt_mot
  verified_at: 2026-12-04T23:34:48Z
  output: |
    tests 50 · pass 50 · fail 0, 20 giây

### Lệnh suite (hồi quy)

| Suite | Kết quả | Giây | Tải 1/5/15 phút lúc xong |
|---|---|---|---|
| agent | 432 ca, 431 pass, 0 fail — xanh | 341 | 15.88 11.94 11.35 |
| app | tsc + lint 0 lỗi (5 cảnh báo) — xanh | 13 | 9.63 11.11 11.14 |
| pipeline_a | 495 ca, 474 pass, 0 fail — xanh | 330 | 14.00 12.64 11.74 |
| pipeline_b | 919 ca, 917 pass, 0 fail — xanh | 127 | 17.29 12.98 11.91 |
| ui_lint_rules | 165/165 — xanh | 1 | 9.01 11.43 11.46 |
| portal_static | ĐẠT — xanh | 0 | 8.47 10.75 11.20 |
| app_ui | 1400 ca, 1386 pass, 0 fail — xanh | 476 | 10.72 10.13 10.41 |
| pipeline_that | 37/37 — xanh | 2241 | 6.12 4.95 4.59 |

Mỗi suite chỉ bắt đầu khi tải 1 phút < 9 và 5 phút < 12 (app_ui: < 12 / < 14, không trùng `--test-concurrency=8` khác).
Tải lúc xong vài suite vượt bậc (cao nhất 25.65 lúc E5 xong) nhưng mọi lệnh xanh, không có đỏ hạ tầng.

## Known limits

- AC không có chốt máy trọn (soát context sạch vòng 1): AC-1 vế dấu `-d oneinvest`; AC-2 vế dấu, COMMENT; AC-3 ca nguồn chưa
  khai; AC-5 khi mẫu dưới 24 giờ không dựng lại.
- E5 chỉ chạy được trên máy có `oneinvest_may_thu` (M5); máy khác thoát 2 «E5 thiếu nguồn».
- Baseline A/B không đo (làn tay).

## Ngoài hợp đồng

Sáu mục thấp từ soát vòng 1 (00bd88fc9), `db/db-thu.sh` không đổi nên còn nguyên:

- `db/db-thu.sh:28` — kiểm nguồn chặn cả `--chay-trong`.
- `db/db-thu.sh:25` — chú thích cuối dòng/tab thoát 2; dòng thụt bị bỏ qua.
- `db/db-thu.sh:237-238` — VACUUM và dropdb chung một nhánh lỗi, có thể sót bản.
- `that.sh:19` — đọc tệp vai khác `db-thu.sh`.
- `that.sh:40` — `sed ,+1d` (đã thử: chạy được trên macOS).
- `db-thu.test.mjs:612-620` — ca chỉ bắt createdb/dropdb.

Một mục thấp mới (đọc diff probe vòng 2): `probes/that.sh` gọi `kiem_bang` bên trong `thong_ke`; khi `thong_ke` chạy trong
`$(…)`, `exit 4` của nó chỉ thoát subshell. Không sai kết quả vì mọi chỗ đếm đều gọi `kiem_bang` trực tiếp trước (và đường
`--chay` có kiểm số riêng thoát 4), nhưng lời gọi bên trong là thừa.

### Treo

- Chữ AC-5 trong `contract.md` (dòng 40 trở đi) còn gọi tên `sale_offers`, trong khi thước E5 nay đếm trên `sale_offer_records`
  (`sale_offers` là view). Theo phán GS: ghi Treo, không coi là lỗi của vòng; sửa chữ AC-5 cần người duyệt hợp đồng.

## Analyst

Baseline khong do: làn tay theo phán GS (không Workflow); không dựng cây diffBase. Đối chứng âm mới của E5 (bảng 1000 dòng tắt
autovacuum: chưa ANALYZE đếm 0, sau ANALYZE đếm > 0) chứng thước phân biệt được có/không thống kê — đúng lỗ vòng 1.

## Variance

Không có eval ngẫu nhiên.

## Iterations

- r1 (00bd88fc9): REJECT [E5] — thước E5 đếm `pg_stats` của view `sale_offers`, không thể xanh trên máy nào. Báo cáo ở nhánh
  `cham/db-thu-nguon-r1` (eeea3449424ea87770c11de2dfb1732307c59d2a).
- r2 (8e44ef1ff): PASS — thước đếm trên `sale_offer_records`, kiểm relkind, có đối chứng âm; mọi eval và 8 suite xanh.
