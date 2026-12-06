---
schema_version: 2
feature_slug: ci-main-do-sau-pb16-pb18
verdict: REJECT
failed_evals: [E7]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8c4908635e41b378b6ffa439ede4b9a03ecfe61e
human_signoff:
---

# Evidence Report: ci-main-do-sau-pb16-pb18

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-1 | test | PASS |
| E4 | AC-2 | script | PASS |
| E5 | AC-2 | test | PASS |
| E6 | AC-2 | test | PASS |
| E7 | AC-2 | script | FAIL |
| E8 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: cimd-E1-r1-20261206T095705Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_ci_github
  verified_at: 2026-12-06T09:57:05Z
  output: |
    Chạy trên Mac mini (chỉ gh + git, không DB) trong bản sạch detach ở sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e; chờ tới khi lượt ci-test của sha này xong.
    xanh: lượt 47633653443 @ 8c4908635e41b378b6ffa439ede4b9a03ecfe61e (cây mã trùng HEAD 8c4908635e41b378b6ffa439ede4b9a03ecfe61e) · kết luận success
      app: success · pipeline: success · agent: success · data-api: success · scripts: success
    đỏ: lượt 47625724408 @ 7180644e28da2d524bb8b61abb79c94da76e5e4f · kết luận failure
      app: failure (kỳ vọng failure) · pipeline, agent, data-api: success (kỳ vọng success) · scripts: failure (kỳ vọng failure)
    ci-github: đủ hai chiều

- eval: E2
  run_id: cimd-E2E4-r1-20261206T093339Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_hai_chieu
  verified_at: 2026-12-06T09:33:40Z
  output: |
    Chạy trên Mac mini (không DB, DATABASE_URL và CI bỏ trống) trong bản sạch detach ở sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e.
    {"o":"pb16-khong-db","dung":true,"skipped":7,"fail":0,"ly_do":7}
    {"o":"pb16-db-la","dung":true,"tu_choi":true}
    {"o":"pb16-ban-cu","dung":true,"tu_choi":true}
    hai-chieu: đủ 6 ô

- eval: E3
  run_id: cimd-E3-r1-20261206T094322Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-06T09:43:32Z
  output: |
    Chạy trên M5 tại sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e, cụm dùng một lần dựng từ migration (có 141); bộ chạy chờ đúng rào tới khi không còn ci-test-local khác; cây sau: 0 tệp đổi.
    ✔ PB16-AC-1 … ✔ PB16-AC-7 (bảy ca, không ca nào «# »)
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    bay-ca: 7/7 đúng tên, skipped 0

- eval: E4
  run_id: cimd-E2E4-r1-20261206T093339Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_hai_chieu
  verified_at: 2026-12-06T09:33:40Z
  output: |
    Cùng lượt với E2 (Mac mini, không DB, sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e).
    {"o":"pb5-hien-tai","dung":true,"so_tep":55,"ngoai_biet":0,"ten_tep":0}
    {"o":"pb5-ban-cu","dung":true,"ngoai_biet":8,"ma":["S03"],"chu_thich":3,"chuoi":5}
    {"o":"pb5-mot-cho","dung":true,"ngoai_biet":1,"ma":["S03"],"loai":["chu-thich"]}
    hai-chieu: đủ 6 ô — không dòng nào chứa tên nguồn thật

- eval: E5
  run_id: cimd-E5-r1-20261206T093346Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_ten_nguon
  verified_at: 2026-12-06T09:33:46Z
  output: |
    Chạy trên Mac mini (không DB, DATABASE_URL trống) trong bản sạch ở sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e.
    ✔ PB5-AC-1 cây thật: ngoài định danh lược đồ đã biết 0 cụm, tên tệp 0
    ✔ PB5-AC-2 (hai ca) · ✔ bản sao chưa phá: 0 vi phạm · tám ca phá đỏ đúng loại, mã, tệp
    ✔ PB5-AC-3 ca phá trên bản sao · PB5-AC-4: sáu ca con «# thiếu DATABASE_URL (ngoài CI)»
    ℹ tests 18 · pass 12 · fail 0 · skipped 6

- eval: E6
  run_id: cimd-E6-r1-20261206T094937Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-06T09:49:50Z
  output: |
    Chạy trên M5 tại sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e (lượt đặt lại, chờ đúng rào); cây sau: 0 tệp đổi.
    ✔ PB18-AC-3 hạn mức tin có liên hệ · ✔ PB18-AC-4 phoneBasis và dạng liên hệ
    ✔ PB18-AC-5 trường cấm và tin ẩn · ✔ PB18-AC-6 lỗi đếm thì không lộ · ✔ PB18-AC-7 hợp đồng
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    Đầu ra có 0 dòng «PB18 lộ trường cấm» (đối chứng dương đọc lại được canh trong DB).

- eval: E7
  run_id: cimd-E7-r1-20261206T102221Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb18_pha
  verified_at: 2026-12-06T10:22:29Z
  output: |
    Chạy trên M5 tại sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e; cây sau: 0 tệp đổi.
    {"o":"goc","rc":1,"dat":false}
    Error [ERR_MODULE_NOT_FOUND]: Cannot find module '<tmp>/pb18-pha-…/scripts/lib/tier-a-source-names.mjs' imported from <tmp>/pb18-pha-…/data-api/test
    ✖ test/lien-he-nguoi-ban.test.ts
    ℹ pass 0 · fail 1
    pha: ô goc sai
    Trái expected («pha: đủ 8 ô; cây nguồn không đổi»; ô goc xanh): probe dừng ở ô đầu, ô doc-sao và s02-lot không được chạy.

- eval: E8
  run_id: cimd-E8-r1-20261206T093350Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_tsc_vercel
  verified_at: 2026-12-06T09:34:23Z
  output: |
    Chạy trên Mac mini (không DB) trong bản sạch ở sha 8c4908635e41b378b6ffa439ede4b9a03ecfe61e; bản chép git archive chỉ có app/node_modules.
    hien-tai: rc 0 · lỗi 0 · trỏ data-api 0 · TS2307 data-api/src 0
    ban-cu: lỗi 5 · trỏ data-api 5 · TS2307 data-api/src 3
      ../data-api/src/db/client.ts(1,22): error TS2307: Cannot find module 'pg' …
      ../data-api/src/middleware/auth.ts(1,34): error TS2307: Cannot find module 'hono/factory' …
    tsc-khong-data-api: đủ 2 ô

## Known limits

- ci-test-local lệch runner ở awk (GS phán 2026-12-06, ghi trong contract): container node:24 của bản soi gương có mawk không hiểu `{n}` trong `TS_RE` nên 43 ca job scripts đỏ chỉ ở bản soi gương; AC-1 vì thế chứng bằng lượt GitHub Actions (E1).

## Ngoài hợp đồng

- Test PB18 nay phụ thuộc `scripts/lib/tier-a-source-names.mjs`, `pipeline/lib/mask-source-names.mjs` và `db/migrations` của kho mẹ; bản `data-api/` tách ra kho công khai sẽ không nạp được tệp test này. Chi tiết trong review-findings.md.
- Kiểu `DaKhoa`/`DaAuth` khai tay trong test PB16: data-api đổi chữ ký thì tsc của app không bắt, chỉ E3 lúc chạy bắt. Chi tiết trong review-findings.md.

## Analyst

Baseline khong do: lượt chấm này không chạy làn baseline riêng; mọi field baseline ghi n-a. Chiều đỏ trên bản main 7180644e được đo ngay trong probe: ô pb16-ban-cu, pb5-ban-cu, pb5-mot-cho (E2/E4), ô ban-cu (E8) và lượt 47625724408 (E1) — các ô này đỏ đúng kỳ vọng.

Bỏ hai lượt M5 không đúng rào: lượt E3-20261206T093329Z và E6-20261206T093437Z vào chạy khi rào «không có ci-test-local khác» của bộ chạy bị gỡ tạm; E6 vào chạy lúc 09:35:39Z trong khi một lượt ci-test-local của phiên khác (bắt đầu 09:33:43Z) còn chạy. Cả hai được đặt lại, kết quả dùng trong báo cáo là lượt cimd-E3-r1-20261206T094322Z và cimd-E6-r1-20261206T094937Z, đều chờ đúng rào. Lượt E2/E4 đầu ở 3946e924 trên M5 bị huỷ trước khi chạy (đổi đích sang 8c490863).

none — không eval nào được đo xanh trên cả hai cây.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E7 failed — test PB18 đã sửa nạp `scripts/lib/tier-a-source-names.mjs` theo gốc cây, nhưng probe pha.mjs chỉ chép bảy vùng (không có scripts/lib, pipeline/lib, db/migrations) sang thư mục tạm, nên ô goc đỏ ERR_MODULE_NOT_FOUND và chiều đỏ của PB18 không còn đo được. E1–E6, E8 qua. Returned to implementation.
