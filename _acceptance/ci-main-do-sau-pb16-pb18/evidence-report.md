---
schema_version: 2
feature_slug: ci-main-do-sau-pb16-pb18
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent (vòng 2); M5.MSA chấm bù E1 sau gộp main (vòng 3, GS 06/12)
enforcement_mode: strict
bypass_used: false
verified_commit: 4e1dff9c4ae80ed2b5d6a22349261a8b21fa14ed
human_signoff: Mạnh 2026-12-06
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
| E7 | AC-2 | script | PASS |
| E8 | AC-3 | script | PASS |

## Vòng 3 (chấm bù sau gộp main)

Mã chấm `4e1dff9c4ae80ed2b5d6a22349261a8b21fa14ed`: commit gộp `origin/main` @`da5e9f40e` (#711, GT0) vào nhánh sau chữ ký Cổng
Bằng chứng (`8e232526c`), cộng vẽ lại bản đồ. GS soát phía main `fe226785d...origin/main` (75 tệp): chỉ trúng `paths` của E1
(`scripts/zalo-import-job.test.mjs`); E2–E8 không có tệp nào trong `paths` đổi. Theo phán GS 06/12 («chọn (b)»):

- E1 chạy lại ở 4e1dff9c sau khi lượt ci-test 47653625932 của chính đầu ấy xong xanh (run-log `cimd-E1-r3-20261206T133325Z`).
- E2–E8 mang sang kết quả vòng 2 ở d066f631.
- Tám suite (`suite-neu-doi` chọn chạy cả tám trên diff d066f631..4e1dff9c, 88 tệp) mang sang, ba lý do có nguồn:
  1. Mọi mã trong diff d066f631..4e1dff9c là của #711 (GT0); phần đó đã ghim xanh tám suite trong hồ sơ `ma-album-s03`
     (`repin-20261206T093923Z-83221`, `suites_exit` tám số 0, verified `a17d93dbb`).
  2. Cây gộp 4e1dff9c được chính lượt ci-test 47653625932 trên GitHub chạy (app, pipeline, agent, data-api, scripts đều success),
     và E1 đọc đúng lượt ấy.
  3. Thay đổi của #719 không đổi từ lượt chấm vòng 2 PASS ở d066f631 (tám suite xanh); các commit sau đó chỉ chạm `_acceptance/`
     và tệp sinh (bản đồ, trang lộ trình).

Chữ ký người không đổi.

## Evidence

- eval: E1
  run_id: cimd-E1-r3-20261206T133325Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_ci_github
  verified_at: 2026-12-06T13:33:31Z
  output: |
    Vòng 3 (chấm bù) trên Mac mini ở 4e1dff9c4ae80ed2b5d6a22349261a8b21fa14ed, cây sạch, DATABASE_URL và CI trống:
    xanh: lượt 47653625932 @ 4e1dff9c4ae80ed2b5d6a22349261a8b21fa14ed (cây mã trùng HEAD) · kết luận success
      app: success · pipeline: success · agent: success · data-api: success · scripts: success
    đỏ: lượt 47625724408 @ 7180644e28da2d524bb8b61abb79c94da76e5e4f · kết luận failure (app, scripts failure như kỳ vọng)
    ci-github: đủ hai chiều
    Vòng 2 (cimd-E1-r2-20261206T104517Z, d066f631):
    Chạy trên Mac mini (chỉ gh + git, không DB, DATABASE_URL và CI trống) trong bản sạch detach ở sha d066f631398bbac1e7eb3c50276d5c6363b65d34.
    Bốn lần thoát 2 (10:29:05, 10:33:07, 10:37:09, 10:41:11 UTC) khi lượt 47638484881 còn chạy; chờ rồi chạy lại, không tính là đạt.
    xanh: lượt 47638484881 @ d066f631398bbac1e7eb3c50276d5c6363b65d34 (cây mã trùng HEAD d066f631398bbac1e7eb3c50276d5c6363b65d34) · kết luận success
      app: success
      pipeline: success
      agent: success
      data-api: success
      scripts: success
    đỏ: lượt 47625724408 @ 7180644e28da2d524bb8b61abb79c94da76e5e4f · kết luận failure
      app: failure (kỳ vọng failure)
      pipeline: success (kỳ vọng success)
      agent: success (kỳ vọng success)
      data-api: success (kỳ vọng success)
      scripts: failure (kỳ vọng failure)
    ci-github: đủ hai chiều

- eval: E2
  run_id: cimd-E2E4-r2-20261206T102752Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_hai_chieu
  verified_at: 2026-12-06T10:27:53Z
  output: |
    Chạy trên Mac mini (không DB, DATABASE_URL và CI trống) trong bản sạch detach ở sha d066f631398bbac1e7eb3c50276d5c6363b65d34.
    {"o":"pb16-khong-db","dung":true,"rc":0,"skipped":7,"fail":0,"ly_do":7}
    {"o":"pb16-db-la","dung":true,"rc":1,"tu_choi":true}
    {"o":"pb16-ban-cu","dung":true,"rc":1,"tu_choi":true}
    hai-chieu: đủ 6 ô

- eval: E3
  run_id: cimd-E3-r2-20261206T102843Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-06T10:38:53Z
  output: |
    Chạy trên M5 qua bộ chạy cham-cimd tại sha d066f631398bbac1e7eb3c50276d5c6363b65d34; bộ chạy chờ rào (một ci-test-local khác đang chạy) từ 10:28:44 tới 10:38:46Z; cây sau: 0 tệp đổi.
    db-thu: cụm dùng một lần one-invest-db-thu-60357 — dựng cụm + migration 6 s
    ✔ PB16-AC-1 tạo khách nội bộ đầu tiên, ô đếm, mặc định, đầu vào sai
    ✔ PB16-AC-2 khoá hiện một lần, audit bảy hành động
    ✔ PB16-AC-3 vai × hành động 5 × 8
    ✔ PB16-AC-4 thu hồi, xoay, khoá của khách khác
    ✔ PB16-AC-5 sửa thoả thuận và đầu vào sai
    ✔ PB16-AC-6 lượt dùng hôm nay, tắt và bật khách
    ✔ PB16-AC-7 kho chưa dựng
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    bay-ca: 7/7 đúng tên, skipped 0

- eval: E4
  run_id: cimd-E2E4-r2-20261206T102752Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_hai_chieu
  verified_at: 2026-12-06T10:27:53Z
  output: |
    Cùng lượt với E2 (Mac mini, không DB, sha d066f631398bbac1e7eb3c50276d5c6363b65d34).
    {"o":"pb5-hien-tai","dung":true,"so_tep":55,"ngoai_biet":0,"ten_tep":0}
    {"o":"pb5-ban-cu","dung":true,"ngoai_biet":8,"ma":["S03"],"chu_thich":3,"chuoi":5}
    {"o":"pb5-mot-cho","dung":true,"ngoai_biet":1,"ma":["S03"],"loai":["chu-thich"]}
    hai-chieu: đủ 6 ô
    Đầu ra không dòng nào chứa tên nguồn thật.

- eval: E5
  run_id: cimd-E5-r2-20261206T102757Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_ten_nguon
  verified_at: 2026-12-06T10:27:57Z
  output: |
    Chạy trên Mac mini (không DB, DATABASE_URL và CI trống) trong bản sạch ở sha d066f631398bbac1e7eb3c50276d5c6363b65d34.
    ✔ PB5-AC-1 cây thật: ngoài định danh lược đồ đã biết 0 cụm, tên tệp 0; thước thấy các định danh biết
    ✔ PB5-AC-2 danh sách tên rỗng thì thước dừng, không chạy mù
    ✔ PB5-AC-2 CLI: migration không có tên nguồn → thoát khác 0, «không rút được tên nào»; đủ migration → thoát 0
    ✔ bản sao chưa phá: 0 vi phạm (đối chứng của các ca dưới)
    ✔ tám ca phá (chú thích SQL, chuỗi SQL, chú thích TS, chuỗi TS, định danh mới, README, Dockerfile, tên tệp) đỏ đúng loại, mã, tệp
    ✔ PB5-AC-3 ca phá trên bản sao: mỗi kiểu rò đỏ đúng loại, mã, tệp
    ﹣ PB5-AC-4: sáu ca con «# thiếu DATABASE_URL (ngoài CI)»
    ℹ tests 18 · pass 12 · fail 0 · skipped 6

- eval: E6
  run_id: cimd-E6-r2-20261206T104101Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-06T10:41:13Z
  output: |
    Chạy trên M5 qua bộ chạy cham-cimd tại sha d066f631398bbac1e7eb3c50276d5c6363b65d34 (vào chạy ngay, không chờ rào); cây sau: 0 tệp đổi.
    db-thu: cụm dùng một lần one-invest-db-thu-61453 — dựng cụm + migration 8 s
    ✔ PB18-AC-1 khoá L3 nhận listAgent ở hai đường
    ✔ PB18-AC-2 thiếu L3 hay chế độ mở không nhận
    ✔ PB18-AC-3 hạn mức tin có liên hệ
    ✔ PB18-AC-4 phoneBasis và dạng liên hệ
    ✔ PB18-AC-5 trường cấm và tin ẩn
    ✔ PB18-AC-6 lỗi đếm thì không lộ
    ✔ PB18-AC-7 hợp đồng
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    Đầu ra có 0 dòng «PB18 lộ trường cấm» (kể cả «đối chứng»: canh đọc lại được trong DB với tên cột cấm thứ ba rút lúc chạy từ db/migrations).

- eval: E7
  run_id: cimd-E7-r2-20261206T104316Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb18_pha
  verified_at: 2026-12-06T10:44:35Z
  output: |
    Chạy trên M5 qua bộ chạy cham-cimd tại sha d066f631398bbac1e7eb3c50276d5c6363b65d34 (78 s); cây sau: 0 tệp đổi.
    {"o":"goc","rc":0,"dat":true}
    {"o":"bo-l3","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"bo-tran","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"doc-sao","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"s02-lot","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"sai-can-cu","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"khong-khoa-khach","rc":1,"ca_do":true,"thieu":[],"dat":true}
    {"o":"bo-tran-chi-tiet","rc":1,"ca_do":true,"thieu":[],"dat":true}
    pha: đủ 8 ô; cây nguồn không đổi
    (doc-sao và s02-lot: ca PB18-AC-5 «✖», thông điệp mong «PB18 lộ trường cấm» có mặt — thieu [].)

- eval: E8
  run_id: cimd-E8-r2-20261206T102800Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cimd_tsc_vercel
  verified_at: 2026-12-06T10:28:34Z
  output: |
    Chạy trên Mac mini (không DB) trong bản sạch ở sha d066f631398bbac1e7eb3c50276d5c6363b65d34; bản chép git archive chỉ có app/node_modules.
    hien-tai: rc 0 · lỗi 0 · trỏ data-api 0 · TS2307 data-api/src 0
    ban-cu: rc 2 · lỗi 5 · trỏ data-api 5 · TS2307 data-api/src 3
      ../data-api/src/db/client.ts(1,22): error TS2307: Cannot find module 'pg' or its corresponding type declarations.
      ../data-api/src/middleware/auth.ts(1,34): error TS2307: Cannot find module 'hono/factory' or its corresponding type declarations.
      ../data-api/src/middleware/auth.ts(2,27): error TS2307: Cannot find module 'pg' or its corresponding type declarations.
      ../data-api/src/middleware/auth.ts(143,76): error TS7006: Parameter 'c' implicitly has an 'any' type.
      ../data-api/src/middleware/auth.ts(143,79): error TS7006: Parameter 'next' implicitly has an 'any' type.
    tsc-khong-data-api: đủ 2 ô

## Known limits

- ci-test-local lệch runner ở awk (GS phán 2026-12-06, ghi trong contract Notes): container node:24 của bản soi gương có mawk 1.3.4 bản 20200120, không hiểu khoảng `{n}` trong `TS_RE` của job nạp S03, S05 (từ #696), nên 43 ca job scripts đỏ chỉ ở bản soi gương; runner GitHub và máy thu không vướng. AC-1 vì thế chứng bằng lượt GitHub Actions (E1).

## Ngoài hợp đồng

- Bản data-api tách sang kho công khai vẫn không chạy trọn được test PB18: nay chỉ ca AC-5 (bộ đọc tầng A, db/migrations) và AC-7 (pipeline/mappings.yaml, có từ trước) cần tệp của kho mẹ; mức tệp đã hết lỗi. Chi tiết trong review-findings.md.
- Mục «kiểu data-api khai tay trong test PB16» của vòng 1 được bỏ: đây là đánh đổi đã ghi trong sổ (d-20261206T093207Z-9) kèm giá nếu sai, và E3 gọi hàm thật nên lệch hành vi vẫn đỏ ở đó.

## Analyst

Baseline khong do: lượt chấm này không chạy làn baseline riêng; mọi field baseline ghi n-a. Chiều đỏ trên bản main 7180644e đo ngay trong probe: ô pb16-ban-cu, pb5-ban-cu, pb5-mot-cho (E2/E4), ô ban-cu (E8), lượt 47625724408 (E1), và bảy ô phá của PB18 (E7) — đều đỏ đúng kỳ vọng.

none — không eval nào được đo xanh trên cả hai cây.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E7 failed — test PB18 đã sửa nạp `scripts/lib/tier-a-source-names.mjs` theo gốc cây, nhưng probe pha.mjs chỉ chép bảy vùng (không có scripts/lib, pipeline/lib, db/migrations) sang thư mục tạm, nên ô goc đỏ ERR_MODULE_NOT_FOUND và chiều đỏ của PB18 không còn đo được. E1–E6, E8 qua. Returned to implementation.

Round 2: sha d066f631 — pha.mjs chép thêm `scripts/lib/tier-a-source-names.mjs`, `pipeline/lib/mask-source-names.mjs`, `db/migrations`; test PB18 nạp bộ đọc tầng A trong ca AC-5. Chạy lại cả tám eval từ đầu: E7 đủ 8 ô (goc xanh, doc-sao và s02-lot đỏ «PB18 lộ trường cấm»), E1–E6, E8 vẫn qua. PASS.

Round 3 (chấm bù sau gộp main, sau chữ ký): sha 4e1dff9c — E1 chạy lại trên lượt ci-test 47653625932, xanh; E2–E8 và tám suite mang sang theo phán GS (mục «Vòng 3»). PASS.
