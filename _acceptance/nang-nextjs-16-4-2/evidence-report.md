---
schema_version: 2
feature_slug: nang-nextjs-16-4-2
verdict: PASS
failed_evals: []
reason: "Bảy eval và tám suite xanh trên cùng sha. E3 (lý do REJECT vòng 1) xanh theo bản sửa AC-3 Mạnh duyệt 05/12. E6 đỏ lượt đầu do bàn đo (db-thu.sh trên nhánh chép DB chung oneinvest của M5, dữ liệu kiểm chất lượng dừng 28/11); sửa bàn đo bằng db-thu.sh của main, chạy lại riêng E6 xanh 1417/1431."
verified_by: phiên chấm M5 (M5.CG12), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS (không Workflow), rào bậc 2 (tải 1′ < 9, 5′ < 12, số làn < 3), một bộ app_ui mỗi lúc
enforcement_mode: strict
bypass_used: false
verified_commit: 8ae30e6bac56dfb8350cc80b548ab75ee1b79980
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: nang-nextjs-16-4-2

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |

Suite (feature_loop.suite_keys): app, ui_lint_rules, portal_static, agent, pipeline_a, pipeline_b, pipeline_that xanh;
app_ui chạy qua E6 (xanh sau sửa bàn đo, xem E6).

## Per-eval

- eval: E1
  run_id: m5-nang-nextjs-16-4-2-E1-r2
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/build-lien-tiep.sh
  verified_at: 2026-12-05T16:32:57Z
  output: |
    lan=10 ban=16.4.6 rc=0 canh_bao=0
    lan=khong-bien-agent ban=16.4.6 rc=0 canh_bao=0
    ok   10/10 lần build đạt dưới biến agent và lượt không biến agent đạt, bản 16.4.6
    __EXIT=0 · 64.9s

- eval: E2
  run_id: m5-nang-nextjs-16-4-2-E2-r2
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-va-audit.sh
  verified_at: 2026-12-05T16:19:52Z
  output: |
    ok   lock.next=16.4.6
    ok   cai.next=16.4.6
    ok   đối chứng: lock 16.4.2 bị npm audit báo next
    ok   npm audit không còn cảnh báo next
    ok   đối chứng: lock 16.4.2 --omit=dev bị báo next
    ok   npm audit --omit=dev không còn dòng next
    __EXIT=0 · 5.0s

- eval: E3
  run_id: m5-nang-nextjs-16-4-2-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh nen
  verified_at: 2026-12-05T16:19:58Z
  output: |
    ok   /api/v1/asset-stats?market=vn-hanoi gzip: phản hồi thật sự nén bằng gzip (được «gzip»; không nén thì phép đo vô hiệu)
    ok   /api/v1/asset-stats?market=vn-hanoi gzip: giải nén một lần bằng đúng nội dung bản không nén, bỏ generatedAt và thứ tự dòng (29036 byte)
    ok   /api/v1/asset-stats?market=vn-hanoi br: khách chỉ nhận br nhận bản không nén (được «undefined»)
    ok   /api/v1/asset-stats?market=vn-hanoi br: giải nén một lần bằng đúng nội dung bản không nén, bỏ generatedAt và thứ tự dòng (29036 byte)
    ok   /api/zalo-media chưa đăng nhập vẫn 404 (được 404)
    ok   nen: đạt
    __EXIT=0 · 5.2s
  note: AC-3 đo theo bản sửa 4d37fe205 (Mạnh duyệt 05/12) — br nhận bản không nén, gzip và trình duyệt nhận gzip.

- eval: E4
  run_id: m5-nang-nextjs-16-4-2-E4-r2
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh proxy
  verified_at: 2026-12-05T16:20:03Z
  output: |
    ok   /api/v1/ops/audit không phiên trả đúng 401 (được 401)
    ok   /phuong-phap → 301 /methodology (được 301 /methodology)
    ok   /so-sanh giữ query (được /compare?areas=a%2Cb)
    ok   đăng nhập tài khoản thử: 303 kèm phiên (được 303)
    ok   /ops/review có phiên → 200, không về /login (được 200 )
    ok   proxy: đạt
    __EXIT=0 · 4.9s

- eval: E5
  run_id: m5-nang-nextjs-16-4-2-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh ban-do
  verified_at: 2026-12-05T16:20:16Z
  output: |
    ok   worker 200, kiểu JS (200 application/javascript; charset=UTF-8)
    ok   worker phục vụ đúng từng byte tệp public/
    ok   /vn/hanoi: bản đồ vẽ canvas (rộng 1222)
    ok   /vn/hanoi: console không có lỗi worker
    ok   ban-do: đạt
    __EXIT=0 · 12.8s

- eval: E6
  run_id: m5-nang-nextjs-16-4-2-E6-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app_ui
  verified_at: 2026-12-06T07:31:00Z
  output: |
    # ON12-AC-5 DB local: 1157 dòng, 24 loại kiểm trong 7 ngày — soi trọn từng dòng
    ✔ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (2695.866459ms)
    ℹ tests 1431
    ℹ pass 1417
    ℹ fail 0
    ℹ skipped 14
    __EXIT=0 · 610.1s
  note: "Sửa bàn đo trong vòng 2 (GS duyệt 05/12): db/db-thu.sh của main (sha b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c), vì bản trên nhánh (trước #663) chép DB chung oneinvest của M5, có dòng dq_check_results mới nhất 2026-11-28 08:56:21Z nên cửa sổ 7 ngày rỗng từ 05/12 08:56Z. Bản main đọc DB_THU_NGUON=oneinvest_may_thu từ hai-may.env; nguồn: chep_luc 2026-12-04T12:35:00.393Z, max(checked_at) 2026-12-04 11:47:37Z. Lượt chạy 2026-12-06T07:20:50Z–07:31:00Z, tệp được trả về bản 4d37fe205 sau khi chạy (git status 0 dòng). Lượt đầu m5-nang-nextjs-16-4-2-E6-r2 (2026-12-05T16:30:52Z) đỏ đúng ca này: 0 dòng, 0 loại."

- eval: E7
  run_id: m5-nang-nextjs-16-4-2-E7-r2
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/data-api-local.sh
  verified_at: 2026-12-05T16:19:53Z
  output: |
    ok   đối chứng: cấu hình data-api thiếu DATABASE_URL
    ok   data-api-local: /health 200 trên cổng 58935
    __EXIT=0 · 1.2s

## Suites

| Suite | Bắt đầu (UTC) | Kết quả |
|---|---|---|
| app | 10:52:21Z | exit 0 · 27.3s |
| ui_lint_rules | 10:52:49Z | 165/165 · exit 0 |
| portal_static | 10:52:49Z | ĐẠT · exit 0 |
| agent | 10:52:50Z | 432, pass 431, skip 1 · exit 0 · 292.2s |
| pipeline_a | 10:57:42Z | 495, pass 474, skip 21 · exit 0 · 295.1s |
| pipeline_b | 11:02:37Z | 962, pass 960, skip 2 · exit 0 · 525.4s |
| pipeline_that | 17:11:53Z | 37/37 · exit 0 · 2536.6s |
| app_ui | qua E6 | 1431, pass 1417, skip 14 · exit 0 (lượt chạy lại sau sửa bàn đo) |

Mọi bước chạy ở 4d37fe205a7b5da2b1e32f79ad94875e25ebafa0 (ket-qua.json của cả 14 bước và lượt chạy lại E6 ghi cùng sha).

## Ngoài hợp đồng

Vòng 2 không chạy soát mã đối kháng: thay đổi so vòng 1 là một commit sửa probe và hợp đồng AC-3 theo lời Mạnh 05/12. Ghi cho P3 một điều thấy khi chấm (không thuộc hợp đồng HT14):

- db/db-thu.sh trên nhánh (trước #663) dựng lại mẫu chung oneinvest_suite_mau từ DB chung oneinvest khi thấy dấu mẫu do bản mới ghi («oneinvest_may_thu:…») không khớp — lượt E6 lúc 2026-12-05T16:20Z đã xoá và thay mẫu chung trong lúc các làn khác trên M5 đang dùng nó. Nhánh nào chưa có #663 mà chạy npm test trên M5 đều làm vậy; gộp main (có #663) vào nhánh trước khi chấm trên M5 là hết.

## Analyst

none — E1, E2, E4, E7 mang đối chứng 16.4.2 ngay trong lệnh; E3 nay xanh ở cả chiều gzip lẫn br.

## Variance

- pipeline_that: một lượt khởi sớm do mẫu chờ sai (cùng ngày) bị giết trước khi chạy xong, nhật ký dời sang ht14-r2/07-dung-cho-sai-mau; lượt tính là 17:11:53Z → 17:54:10Z, xanh.
- E6: lượt đầu đỏ do bàn đo (db-thu.sh trên nhánh chép DB chung oneinvest dừng ở 28/11); sửa bàn đo rồi chạy lại riêng E6 xanh (xem E6). Lượt chạy lại chờ từ 2026-12-05T23:25Z tới 2026-12-06T07:20Z vì mẫu chờ app_ui khớp nhầm chuỗi lệnh vòng theo dõi của phiên khác; đã đổi sang mẫu neo đầu dòng.

## Iterations

Round 1 (7a5f43e000b3a61161486011f75567b506067d25, M5 05/12 03:32–06:10Z): REJECT ở E3 — khách br không nhận br, JSON asset-stats khác bản identity. Nhật ký M5: ~/.local/share/onehub/cham/ht14-r1/.

Round 2 (4d37fe205a7b5da2b1e32f79ad94875e25ebafa0, M5 05/12 10:52Z – 06/12 07:31Z): PASS sau sửa bàn đo E6 (tally BLOCKED 05/12 17:54Z được thay bằng tally PASS 06/12 07:31Z). Nhật ký M5: ~/.local/share/onehub/cham/ht14-r2/ (01–14, 13b, 07-dung-cho-sai-mau), ht14-r2-e6.log.

### Re-pin lần 1 — 2026-12-08, do ghim lại sau lấy main (d2b960f34), lời P3 08/12
run_id: repin-20261208T025243Z-54784
sha: d2b960f34246a9dc2fd3e3a2be2e254b3bc14be2 · suites: 8 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-08, do hoá cũ do main #693 đổi lệnh test app (app/package.json); lời GS 08/12
run_id: repin-20261208T061402Z-89235
sha: 8ae30e6bac56dfb8350cc80b548ab75ee1b79980 · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng
