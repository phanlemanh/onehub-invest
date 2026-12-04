---
schema_version: 2
feature_slug: gop-nguoi-dang-va-nguoi-mang-so-s06
verdict: REJECT
failed_evals: []
reason: "suite pipeline_a đỏ — chia-nua CN-1: tệp test mới pipeline/scripts/gop-nguoi-s06.test.mjs chưa xếp vào nửa nào của pipeline/test-nua.json; E8 chưa chạy (chờ U2 dưới khoá s4 trên Mac mini)"
verified_by: M5.PB23 (phiên chấm trên máy M5, bộ chạy tuần tự hạng 2) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc hợp đồng, evals, diff)
enforcement_mode: strict
bypass_used: false
verified_commit: 54e7c7639c6eb0692671262105d0c1128de4da4e
human_signoff:
---

# Evidence — gop-nguoi-dang-va-nguoi-mang-so-s06, vòng 1 (S4-r1)

Chấm tại `54e7c7639c6eb0692671262105d0c1128de4da4e` trên M5, 2026-12-04 22:19Z–23:29Z, bộ chạy tuần tự theo hạng 2
(tải 1 phút < 9, tải 5 phút < 12, đĩa máy ảo ≥ 30 GB, một suite app_ui mỗi lúc).

**REJECT.** Tám eval máy chạy trên M5 đều xanh; 7/8 suite xanh; suite `pipeline_a` đỏ một ca:

```
✖ CN-1 hợp hai nửa bằng đúng tập tệp npm test chạy, không sót, không trùng
  AssertionError: tệp npm test chạy mà chưa xếp vào nửa nào (thêm vào test-nua.json): scripts/gop-nguoi-s06.test.mjs
```

Hệ quả ngoài việc đỏ: tệp test của chính NG0 không nằm trong nửa nào nên CI pipeline_a/pipeline_b không chạy nó;
chỉ các eval E1–E7, E9 (qua `probes/doc.sh`) chạy tệp này. Sửa: thêm `scripts/gop-nguoi-s06.test.mjs` vào một nửa
trong `pipeline/test-nua.json`.

E8 (đo trên DB máy thu, AC-8) chưa chạy ở vòng này: GS phán chạy trên Mac mini dưới khoá s4, sau HT10, do U2.
Vòng 2 chấm lại trên sha mới cùng bằng chứng E8.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | NOT-RUN (chờ Mac mini, s4) |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-ng0-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:19:26Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-1
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 9 giây

- eval: E2
  run_id: m5-ng0-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:19:33Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-2
    DB riêng của lượt qua db-thu.sh --chay; tests 7 · pass 7 · fail 0, 7 giây

- eval: E3
  run_id: m5-ng0-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:19:41Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-3
    DB riêng của lượt qua db-thu.sh --chay; tests 3 · pass 3 · fail 0, 8 giây

- eval: E4
  run_id: m5-ng0-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:19:48Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-4
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 7 giây

- eval: E5
  run_id: m5-ng0-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:19:55Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-5
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 6 giây

- eval: E6
  run_id: m5-ng0-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:20:02Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-6
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 7 giây

- eval: E7
  run_id: m5-ng0-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:20:08Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-7
    DB riêng của lượt qua db-thu.sh --chay; tests 3 · pass 3 · fail 0, 7 giây

- eval: E9
  run_id: m5-ng0-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script
  verified_at: 2026-12-04T22:20:15Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-9
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 7 giây

- eval: E8
  run_id: chua-chay-r1
  exit_code: n-a
  baseline: n-a
  verifier: config:executors.script
  verified_at: n-a
  output: |
    Không chạy ở vòng 1 trên M5. GS phán: E8 chạy trên Mac mini dưới khoá s4 sau HT10, do U2; PB23 chấm trên bằng chứng thô U2 đẩy.

## Suites

Mỗi suite bọc bằng `node scripts/suite-neu-doi.mjs <khoá> -- '<lệnh>'`. Log thô giữ trên M5 (không commit vì log suite có thể mang số dạng SĐT của fixture).

| Suite | Thoát | Đạt · đỏ · bỏ qua | Giây |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | 332 |
| app | 0 | tsc + lint 0 lỗi | 19 |
| pipeline_a | **1** | 473 · **1** · 21 | 321 |
| pipeline_b | 0 | 960 · 0 · 2 | 126 |
| ui_lint_rules | 0 | bỏ qua (không đổi vùng) | 0 |
| portal_static | 0 | bỏ qua (không đổi vùng) | 0 |
| pipeline_that | 0 | 37 · 0 · 0 | 2546 |
| app_ui | 0 | 1417 · 0 · 14 | 695 |

Dọn sau lượt: không còn DB `oneinvest_suite_ng0*` trên cụm :5433.

## Soát mã

Lượt soát ngữ cảnh mới ở vòng trước gộp main: 0 mục REJECT. Ba mục Vừa U2 đã sửa ở `2db4b26cd` (soát lại: đúng hướng).
Bốn mục thấp ghi ở `review-findings.md`.

## Known limits

- E8 chưa chạy ở vòng này (xem trên).

## Ngoài hợp đồng

- Xem `review-findings.md` mục «Ngoài hợp đồng».
