---
schema_version: 2
feature_slug: chep-db-m5-nap-khong-can-passwd
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và đối chứng trên M5) + soát mã ngữ cảnh mới vòng 1 (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, diff); mã vòng 2 không đổi
enforcement_mode: strict
bypass_used: false
verified_commit: 3c5d3050b203964c02c748ddbff02e7965e128a8
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: chep-db-m5-nap-khong-can-passwd

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |

Vòng 2, chạy trên M5 ở worktree tách riêng (cây sạch trước và sau), tuần tự, ngưỡng tải bậc 2. Năm lệnh chạy đúng chuỗi kit giải từ
`config:executors.script.ht58_*` của `_acceptance/config.yaml` tại dbde24683 (bộ giải `resolveConfigKey` của kit 2.37.0 giải đủ ba khoá).
Giờ, mã thoát, tải: `evidence/s4-m5-r2/thoi-gian-ma-thoat.md`. Người chấm không phải tác giả (tác giả P4, Mac mini) và không sửa mã.

Đổi từ vòng 1 (BLOCKED @e71c90537) chỉ nằm trong `_acceptance/`, `PRODUCT-MAP.md`, `LO-TRINH.html`: ba khoá `ht58_*` dời sang
`executors.script`; E5 thôi khai not-run và đo job `scripts` của CI trên bản clone sạch, container node chạy bằng uid không có dòng
passwd. Mã (`scripts/chep-db-sang-m5.mjs`, `scripts/chep-db-sang-m5-nap.test.mjs`) giống hệt e71c90537.

Đối chứng E5 của người chấm: cùng lệnh `node scripts/ci-test-local.mjs --job scripts` trên `main` f181dc3ed.

| Nơi | Job `scripts` | Kết quả |
|---|---|---|
| nhánh dbde24683 | mã 0, 342 s | 842 ca · 815 qua · 0 đỏ · 27 bỏ qua; tập 18 ca bỏ qua khớp `scripts/ci-bo-qua.json`; sáu ca HT58 và chín ca CDM của `chep-db-sang-m5.test.mjs` qua |
| `main` f181dc3ed | mã 1, đỏ ở bước «test», 270 s | 826 ca · 798 qua · 1 đỏ: đúng tệp `scripts/chep-db-sang-m5.test.mjs`, «uv_os_get_passwd returned ENOENT» tại `chep-db-sang-m5.mjs:29` |

Đối chứng vòng 1 (giả lập thiếu passwd bằng tệp nạp trước, mã giống hệt vòng này): `main` sập ENOENT khi nạp và khi chạy
`chep-db-sang-m5.test.mjs`; nhánh qua 11/11, nạp không ném, `docCauHinh()` ném lỗi có tên — `evidence/s4-m5-r1/dc_*.txt`.

## Evidence

- eval: E1
  run_id: m5-ht58-ht58-r2
  exit_code: 0
  baseline: red — main f181dc3ed nạp mô-đun ném ENOENT (đối chứng dc_main_nap vòng 1; dc_main_soat_m5 vòng 2 trong container)
  verifier: config:executors.script.ht58_test
  verified_at: 2026-12-04T23:22:24Z
  output: |
    # sha dbde24683ed324713f571134eca9c33d999002da · bắt đầu 2026-12-04T23:22:24Z · tải 4.88/5.52
    ✔ HT58-AC-1: os.userInfo ném ENOENT → nạp chep-db-sang-m5.mjs và -kiem.mjs không ném
    ✔ HT58-AC-1-do: bản sao có lại hằng NHA tính lúc nạp → nạp ném ENOENT (thước bắt được lỗi cũ)
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/ht58.txt)

- eval: E2
  run_id: m5-ht58-ht58-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht58_test
  verified_at: 2026-12-04T23:22:24Z
  output: |
    ✔ HT58-AC-2: thiếu passwd, $HOME có cấu hình → docCauHinh() ném lỗi có tên, không đọc ở $HOME
    ✔ HT58-AC-2-duong: passwd trả nhà A, $HOME là B → docCauHinh() đọc ở A, mở ~ theo A
    ✔ HT58-AC-2-thieu-tep: thiếu passwd, tệp đã chỉ định không có → {} mà không đụng passwd
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/ht58.txt; đối chứng vòng 1: evidence/s4-m5-r1/dc_nhanh_doc.txt)

- eval: E3
  run_id: m5-ht58-ht58-r2
  exit_code: 0
  baseline: red — main f181dc3ed: chep-db-sang-m5.test.mjs sập ENOENT dưới giả lập (dc_main_test vòng 1)
  verifier: config:executors.script.ht58_test
  verified_at: 2026-12-04T23:22:24Z
  output: |
    ✔ HT58-AC-3: cả tiến trình test thiếu passwd → scripts/chep-db-sang-m5.test.mjs 11/11 qua
    ℹ tests 17 · pass 17 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/ht58.txt)

- eval: E4
  run_id: m5-ht58-ht58_ranh_gioi-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht58_ranh_gioi
  verified_at: 2026-12-04T23:22:25Z
  output: |
    # sha dbde24683ed324713f571134eca9c33d999002da · bắt đầu 2026-12-04T23:22:25Z · tải 4.88/5.52
    ranh giới đúng
    (log: evidence/s4-m5-r2/ht58_ranh_gioi.txt; merge-base với origin/main = f181dc3ed)

- eval: E5
  run_id: m5-ht58-ht58_soat_m5-r2
  exit_code: 0
  baseline: red — main f181dc3ed cùng job đỏ đúng tệp scripts/chep-db-sang-m5.test.mjs (dc_main_soat_m5, mã 1)
  verifier: config:executors.script.ht58_soat_m5
  verified_at: 2026-12-04T23:22:25Z
  output: |
    bản sạch: clone dbde24683ed324713f571134eca9c33d999002da → .acceptance-runs/ci-test-module/local/sach
         scripts: node 24 · service kartoza/postgis:17-3.5 5433:5432 · 4 bước (cài phụ thuộc · kiểm cú pháp .mjs · dựng DB trống từ migration · test)
    ok   job scripts: 342s · test 815/842 · bỏ qua 18
    ok   job scripts: tập ca bỏ qua khớp scripts/ci-bo-qua.json (18 ca)
    ci-test-local sach: PASS
    (log: evidence/s4-m5-r2/ht58_soat_m5.txt; nhật ký job: evidence/s4-m5-r2/ci-local-scripts-nhanh.txt; đối chứng: dc_main_soat_m5.txt, ci-local-scripts-main.txt)

## Suites

Mã vòng 2 giống hệt vòng 1 (e71c90537 → dbde24683 không đổi tệp nào ngoài `_acceptance/` và hai tệp bản đồ thuộc
`risk_tiers.t1_skip_globs`), nên tám suite của vòng 1 trên M5 giữ nguyên giá trị; vòng này không chạy lại. E5 tự chạy trọn job
`scripts` của CI (842 ca).

| Suite | Thoát | Đạt · đỏ · bỏ qua | Log (vòng 1, e71c90537) |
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

## Ngoài hợp đồng

Ba mục low, người quyết ở Cổng Bằng chứng: lệnh thoát mã 1 thay vì 2 khi thiếu passwd; chú thích `docCauHinh` nói rộng hơn mã; test
để lại thư mục tạm. Chi tiết, căn cứ, đề xuất: `review-findings.md`.

## Analyst

none — every feature eval is red on baseline (discriminates) ở E1, E3, E5; E2 và E4 không có chiều đỏ riêng trên main (vế «không đọc
`$HOME`» đúng sẵn trên main; E4 là chốt ranh giới tệp). Sáu mục trong hợp đồng mức low (chữ AC-5 và Notes chưa theo E5 mới; phép đo
của tác giả hẹp hơn chữ AC-1…AC-4): `review-findings.md`.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: BLOCKED @e71c90537 — evals.yaml trỏ khoá config không có (`executors.script.ht58_*`); lệnh ở khoá thật xanh. Trả tác giả.
Round 2: PASS @dbde24683 — khoá dời sang `executors.script`; E1–E5 mã 0; E5 job `scripts` trong container uid không có passwd 815 · 0 đỏ, đối chứng main đỏ đúng `chep-db-sang-m5.test.mjs`.

### Re-pin lần 1 — 2026-12-05, do hoá cũ do gộp main (suite-neu-doi.mjs)
run_id: repin-20261205T025033Z-10749
sha: 534a0b417ff74b0ecc70b4b000109caee6767f37 · suites: 8 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-05, do hoá cũ do HT10 vào main (cloud-sync.sh, do-nhip-cloud-sync*, cloud-sync-nhip.test.mjs rơi vào paths scripts/**)
run_id: repin-20261205T051536Z-37025
sha: 3c5d3050b203964c02c748ddbff02e7965e128a8 · suites: 8 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng
