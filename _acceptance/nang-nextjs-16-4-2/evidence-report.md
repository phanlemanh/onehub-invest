---
schema_version: 2
feature_slug: nang-nextjs-16-4-2
verdict: BLOCKED
failed_evals: [E6]
reason: "E6 đỏ đúng một ca ON12-AC-5 (hồ sơ khác): ca đòi ≥ 2 loại kiểm chất lượng trong 7 ngày trên DB local; DB của M5 có dòng dq_check_results mới nhất lúc 2026-11-28 08:56Z, nên từ 2026-12-05 08:56Z cửa sổ 7 ngày rỗng (vòng 1 lúc 06:07Z thấy 45 dòng, 12 loại; vòng 2 lúc 16:20Z thấy 0). Không do HT14. E3 — lý do REJECT vòng 1 — nay xanh; mọi eval khác và tám suite (kể cả pipeline_that) xanh."
verified_by: phiên chấm M5 (M5.CG12), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS (không Workflow), rào bậc 2 (tải 1′ < 9, 5′ < 12, số làn < 3), một bộ app_ui mỗi lúc
enforcement_mode: strict
bypass_used: false
verified_commit: 4d37fe205a7b5da2b1e32f79ad94875e25ebafa0
human_signoff:
---

# Evidence Report: nang-nextjs-16-4-2

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | BLOCKED |
| E7 | AC-7 | script | PASS |

Suite (feature_loop.suite_keys): app, ui_lint_rules, portal_static, agent, pipeline_a, pipeline_b, pipeline_that xanh;
app_ui chạy qua E6 (một ca đỏ do dữ liệu DB M5, xem E6).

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
  run_id: m5-nang-nextjs-16-4-2-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.app_ui
  verified_at: 2026-12-05T16:30:52Z
  output: |
    # ON12-AC-5 DB local: 0 dòng, 0 loại kiểm trong 7 ngày — soi trọn từng dòng
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (185.948542ms)
      AssertionError [ERR_ASSERTION]: DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa
    ℹ tests 1431
    ℹ pass 1416
    ℹ fail 1
    ℹ skipped 14
    __EXIT=1 · 635.8s
  note: "Đỏ do tiền đề dữ liệu, không do HT14. Đọc DB M5 lúc 2026-12-05T17:54:50Z (chỉ đọc): dq_check_results 6151 dòng, mới nhất 2026-11-28 08:56:21Z — bản chép DB trên M5 đã cũ hơn 7 ngày. Vòng 1 (06:07Z, cùng DB) ca này thấy 45 dòng, 12 loại và xanh. 1416 ca khác xanh. Gỡ: chép DB máy thu mới sang M5 rồi chạy lại riêng E6."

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
| app_ui | qua E6 | 1 ca đỏ do dữ liệu (ON12-AC-5) |

Mọi bước chạy ở 4d37fe205a7b5da2b1e32f79ad94875e25ebafa0 (ket-qua.json của cả 14 bước ghi cùng sha).

## Ngoài hợp đồng

Không soát mã ở vòng này: vòng 2 chỉ đo lại bản sửa AC-3 (4d37fe205, một commit sửa probe và hợp đồng theo lời Mạnh 05/12), verdict BLOCKED vì tiền đề dữ liệu; soát mã chạy ở vòng có verdict ký được.

## Analyst

none — E1, E2, E4, E7 mang đối chứng 16.4.2 ngay trong lệnh; E3 nay xanh ở cả chiều gzip lẫn br.

## Variance

- pipeline_that: một lượt khởi sớm do mẫu chờ sai (cùng ngày) bị giết trước khi chạy xong, nhật ký dời sang ht14-r2/07-dung-cho-sai-mau; lượt tính là 17:11:53Z → 17:54:10Z, xanh.
- E6: đỏ do bản chép DB M5 quá 7 ngày (xem E6); vòng 1 cùng ca xanh.

## Iterations

Round 1 (7a5f43e000b3a61161486011f75567b506067d25, M5 05/12 03:32–06:10Z): REJECT ở E3 — khách br không nhận br, JSON asset-stats khác bản identity. Nhật ký M5: ~/.local/share/onehub/cham/ht14-r1/.

Round 2 (4d37fe205a7b5da2b1e32f79ad94875e25ebafa0, M5 05/12 10:52–17:54Z): BLOCKED ở E6 do dữ liệu DB M5. Nhật ký M5: ~/.local/share/onehub/cham/ht14-r2/ (01–14, 07-dung-cho-sai-mau).
