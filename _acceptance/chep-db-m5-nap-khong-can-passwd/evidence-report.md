---
schema_version: 2
feature_slug: chep-db-m5-nap-khong-can-passwd
verdict: BLOCKED
failed_evals: []
reason: "evals.yaml E1–E5 trỏ config:executors.script.ht58_* — ba khoá nằm dưới executors.test, nên làn máy (repin-lane, cổng ghi bằng chứng) không giải được lệnh của hồ sơ; mã đã chấm bằng đúng lệnh ở khoá thật và xanh — sửa 5 dòng cmd trong evals.yaml rồi ghim lại, không cần sửa mã"
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và đối chứng trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, diff)
enforcement_mode: strict
bypass_used: false
verified_commit: e71c905379ef4026a9369ea0a134effe33fcbc5c
human_signoff:
---

# Evidence Report: chep-db-m5-nap-khong-can-passwd

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | lệnh ở khoá thật xanh; cmd khai không giải được |
| E2 | AC-2 | script | lệnh ở khoá thật xanh; cmd khai không giải được |
| E3 | AC-3 | script | lệnh ở khoá thật xanh; cmd khai không giải được |
| E4 | AC-4 | script | lệnh ở khoá thật xanh; cmd khai không giải được |
| E5 | AC-5 | script | không chạy theo hồ sơ (`status: not-run`) |

**Vì sao BLOCKED, không PASS.** `evals.yaml` khai `cmd: config:executors.script.ht58_test` (E1–E3),
`config:executors.script.ht58_ranh_gioi` (E4), `config:executors.script.ht58_soat_m5` (E5); `_acceptance/config.yaml` đặt ba khoá ấy
dưới `executors.test` (dòng 123-125), mục `executors.script` không có chúng. Cổng ghi bằng chứng từ chối báo cáo PASS trỏ khoá khai
(«config key not found»), và `repin-lane.mjs` dừng ở chính bước giải lệnh (`eval E1 trỏ … không giải được trong config.yaml`), nên hồ
sơ không qua được làn máy dù mã đúng. Người chấm không sửa hồ sơ của tác giả. Việc kế cho tác giả: đổi 5 dòng `cmd` thành
`config:executors.test.ht58_*` (chỉ `_acceptance/`, mã không đổi), rồi ghim lại bằng làn máy trên cùng sha mã 5e68d6dfa.

Vòng 1, chạy trên M5 ở worktree tách riêng (cây sạch trước và sau), tuần tự, ngưỡng tải bậc 2. Giờ, mã thoát, tải của mọi lệnh:
`evidence/s4-m5-r1/thoi-gian-ma-thoat.md`. Người chấm không phải tác giả (tác giả P4, Mac mini) và không sửa mã.

Đối chứng độc lập của người chấm (không dùng test của tác giả): tệp nạp trước `evidence/s4-m5-r1/gia-lap-thieu-passwd.mjs.txt` làm
`os.userInfo` ném ENOENT như uid không có dòng passwd trong container ci-test-local.

| Đối chứng | Nơi | Kết quả |
|---|---|---|
| `dc_main_test` — `chep-db-sang-m5.test.mjs` dưới giả lập | `main` f181dc3ed | mã 1: tệp sập «uv_os_get_passwd returned ENOENT» (chiều đỏ) |
| `dc_nhanh_test` — cùng lệnh | nhánh e71c90537 | mã 0: 11 · 0 · 0 |
| `dc_main_nap` — nạp `chep-db-sang-m5.mjs` dưới giả lập | `main` | mã 1: ném ENOENT |
| `dc_nhanh_nap` — cùng lệnh | nhánh | mã 0: «nap: khong nem» |
| `dc_nhanh_doc` — `$HOME` tạm có `hai-may.env`, giả lập, gọi `docCauHinh()` | nhánh | ném «không đọc được thư mục nhà theo passwd (ENOENT) — không rơi về $HOME» |
| `dc_nhanh_doc_duong` — có passwd, gọi `docCauHinh()` | nhánh | không ném |

AC-5 (`soat-m5 soat <sha>`, ô `scripts` xanh) chưa đo: khoá soát M5 chỉ gọi được từ phiên trên Mac mini, hợp đồng ghi chạy ngoài lượt
chấm. Ô `scripts` của lượt soát M5 cần được chạy và ghi `soat-m5 ket-qua` trước khi tin AC-5.

## Evidence

- eval: E1
  run_id: m5-ht58-ht58-r1
  exit_code: 0
  baseline: dc_main_nap (main f181dc3ed, giả lập thiếu passwd) → mã 1, ném ENOENT
  verifier: config:executors.test.ht58_test
  verified_at: 2026-12-04T22:51:26Z
  output: |
    ✔ HT58-AC-1: os.userInfo ném ENOENT → nạp chep-db-sang-m5.mjs và -kiem.mjs không ném
    ✔ HT58-AC-1-do: bản sao có lại hằng NHA tính lúc nạp → nạp ném ENOENT (thước bắt được lỗi cũ)
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r1/ht58.txt)

- eval: E2
  run_id: m5-ht58-ht58-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht58_test
  verified_at: 2026-12-04T22:51:26Z
  output: |
    ✔ HT58-AC-2: thiếu passwd, $HOME có cấu hình → docCauHinh() ném lỗi có tên, không đọc ở $HOME
    ✔ HT58-AC-2-duong: passwd trả nhà A, $HOME là B → docCauHinh() đọc ở A, mở ~ theo A
    ✔ HT58-AC-2-thieu-tep: thiếu passwd, tệp đã chỉ định không có → {} mà không đụng passwd
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r1/ht58.txt; đối chứng: dc_nhanh_doc.txt)

- eval: E3
  run_id: m5-ht58-ht58-r1
  exit_code: 0
  baseline: dc_main_test (main f181dc3ed, giả lập thiếu passwd) → mã 1, tệp sập ENOENT
  verifier: config:executors.test.ht58_test
  verified_at: 2026-12-04T22:51:26Z
  output: |
    ✔ HT58-AC-3: cả tiến trình test thiếu passwd → scripts/chep-db-sang-m5.test.mjs 11/11 qua
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r1/ht58.txt; đối chứng: dc_nhanh_test.txt 11 · 0 · 0)

- eval: E4
  run_id: m5-ht58-ht58_ranh_gioi-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht58_ranh_gioi
  verified_at: 2026-12-04T22:51:26Z
  output: |
    merge-base f181dc3edcef277d2a9070bf309d444d7d0396f0
    _acceptance/… (5 tệp), scripts/chep-db-sang-m5-nap.test.mjs, scripts/chep-db-sang-m5.mjs
    ranh giới đúng
    chep-db-sang-m5.test.mjs không đổi
    (log: evidence/s4-m5-r1/ht58_ranh_gioi.txt)

## Suites

| Suite | Thoát | Đạt · đỏ · bỏ qua | Log |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | `evidence/s4-m5-r1/agent.txt` |
| app | 0 | tsc + lint 0 lỗi | `evidence/s4-m5-r1/app.txt` |
| app_ui | 0 | 1417 · 0 · 14 | `evidence/s4-m5-r1/app_ui.txt` |
| pipeline_a | 0 | 474 · 0 · 21 | `evidence/s4-m5-r1/pipeline_a.txt` |
| pipeline_b | 0 | 960 · 0 · 2 | `evidence/s4-m5-r1/pipeline_b.txt` |
| pipeline_that | 0 | bỏ qua theo vùng (nhánh chỉ đổi `scripts/`) | `evidence/s4-m5-r1/pipeline_that.txt` |
| ui_lint_rules | 0 | bỏ qua theo vùng | `evidence/s4-m5-r1/ui_lint_rules.txt` |
| portal_static | 0 | bỏ qua theo vùng | `evidence/s4-m5-r1/portal_static.txt` |

## Known limits

- AC-5 chưa có bằng chứng máy (E5 khai không chạy; lệnh khai cho E5 là `echo`). Ô `scripts` của lượt soát M5 trên sha này phải xanh
  trước khi coi lỗi container đã hết trên đường thật.
- Năm mục mức thấp trong hợp đồng (phép đo của tác giả hẹp hơn chữ AC-1…AC-4): xem `review-findings.md`. Chiều đỏ trên `main` mà test
  tác giả không đo thẳng đã được người chấm đo bằng đối chứng (bảng trên).

## Ngoài hợp đồng

Ba mục low, người quyết ở Cổng Bằng chứng: lệnh thoát mã 1 thay vì 2 khi thiếu passwd; chú thích `docCauHinh` nói rộng hơn mã; test
để lại thư mục tạm. Chi tiết, căn cứ, đề xuất: `review-findings.md`.

## Analyst

Đường nền: lượt soát M5 `58379d0d6-20261205T041802` trên main `f181dc3ed` (hợp đồng, Notes) đỏ ô `scripts` ở chính tệp này; đối chứng
`dc_main_test` của lượt chấm tái hiện đúng lỗi đó trên M5.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: BLOCKED @e71c90537 — evals.yaml trỏ khoá config không có (`executors.script.ht58_*`). Lệnh ở khoá thật `executors.test.ht58_*`: E1–E4 mã 0 (17 ca), đối chứng main đỏ đúng kỳ vọng, năm suite chạy mã 0, ba suite bỏ qua theo vùng; E5 chưa đo. Trả tác giả sửa cmd trong evals.yaml.
