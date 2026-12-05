---
schema_version: 2
feature_slug: nang-nextjs-16-4-2
verdict: REJECT
failed_evals: [E3]
reason: "E3 đỏ hai lần trên cùng sha (05:48Z, 06:10Z), đúng năm chỗ: khách br không nhận br ở cả ba API; JSON của /api/v1/asset-stats?market=vn-hanoi khác bản identity cả khi không nén. Mọi eval khác và bảy suite xanh; pipeline_that không chạy trọn — dừng theo lệnh GS vì M5 vượt trần hai bộ pipeline_that."
verified_by: phiên chấm M5 (M5.CG12), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS (không Workflow), rào bậc 2 (tải 1′ < 9, 5′ < 12), một bộ app_ui mỗi lúc
enforcement_mode: strict
bypass_used: false
verified_commit: 7a5f43e000b3a61161486011f75567b506067d25
human_signoff:
---

# Evidence Report: nang-nextjs-16-4-2

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |

Suite (feature_loop.suite_keys): app, ui_lint_rules, portal_static, agent, pipeline_a, pipeline_b xanh; app_ui chạy qua E6;
pipeline_that KHÔNG chạy trọn (xem Variance).

## Per-eval

- eval: E1
  run_id: m5-nang-nextjs-16-4-2-E1-r1
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/build-lien-tiep.sh
  verified_at: 2026-12-05T06:10:04Z
  output: |
    ok   đối chứng: 16.4.2 dưới biến agent đỏ ở lần đầu (rc=1)
    lan=10 ban=16.4.6 rc=0 canh_bao=0
    lan=khong-bien-agent ban=16.4.6 rc=0 canh_bao=0
    ok   10/10 lần build đạt dưới biến agent và lượt không biến agent đạt, bản 16.4.6
    __EXIT=0 · 72.9s

- eval: E2
  run_id: m5-nang-nextjs-16-4-2-E2-r1
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-va-audit.sh
  verified_at: 2026-12-05T05:48:03Z
  output: |
    ok   lock.next=16.4.6 · lock.eslint-config-next=16.4.6 · cai.next=16.4.6 · cai.eslint-config-next=16.4.6
    ok   đối chứng: lock 16.4.2 bị npm audit báo next
    ok   npm audit không còn cảnh báo next
    ok   đối chứng: lock 16.4.2 --omit=dev bị báo next
    ok   npm audit --omit=dev không còn dòng next
    __EXIT=0 · 38.5s

- eval: E3
  run_id: m5-nang-nextjs-16-4-2-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh nen
  verified_at: 2026-12-05T05:48:31Z
  output: |
    ok   /api/v1/markets gzip: phản hồi thật sự nén bằng gzip
    ok   /api/v1/markets gzip: giải nén một lần bằng đúng bản không nén (2959 byte)
    FAIL /api/v1/markets br: phản hồi thật sự nén bằng br (được «không nén»; không nén thì phép đo vô hiệu)
    ok   /api/v1/listings?limit=50 gzip: giải nén một lần bằng đúng bản không nén (69694 byte)
    FAIL /api/v1/listings?limit=50 br: phản hồi thật sự nén bằng br (được «không nén»; không nén thì phép đo vô hiệu)
    ok   /api/v1/asset-stats?market=vn-hanoi gzip: phản hồi thật sự nén bằng gzip
    FAIL /api/v1/asset-stats?market=vn-hanoi gzip: giải nén một lần bằng đúng bản không nén (29036 byte)
    FAIL /api/v1/asset-stats?market=vn-hanoi br: phản hồi thật sự nén bằng br (được «không nén»; không nén thì phép đo vô hiệu)
    FAIL /api/v1/asset-stats?market=vn-hanoi br: giải nén một lần bằng đúng bản không nén (29036 byte)
    ok   /api/zalo-media chưa đăng nhập vẫn 404 (được 404)
    FAIL 5 chỗ
    __EXIT=1 · 26.7s
  note: chạy lần hai lúc 2026-12-05T06:10:36Z trên cùng sha, ra đúng năm FAIL ấy (xác định, không chập chờn). Ở asset-stats, phản hồi cho khách br KHÔNG nén mà JSON vẫn khác bản identity, nên chỗ lệch nằm ở nội dung API (khác nhau giữa hai lần gọi giống hệt), không ở bước nén.

- eval: E4
  run_id: m5-nang-nextjs-16-4-2-E4-r1
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh proxy
  verified_at: 2026-12-05T05:50:38Z
  output: |
    ok   /phuong-phap → 301 /methodology (được 301 /methodology)
    ok   /so-sanh giữ query (được /compare?areas=a%2Cb)
    ok   đăng nhập tài khoản thử: 303 kèm phiên (được 303)
    ok   /ops/review có phiên → 200, không về /login (được 200 )
    ok   /api/v1/ops/audit có phiên → 200 (được 200)
    ok   proxy: đạt
    __EXIT=0 · 7.3s

- eval: E5
  run_id: m5-nang-nextjs-16-4-2-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-nextjs-16-4-2/probes/ban-dung.sh ban-do
  verified_at: 2026-12-05T05:50:52Z
  output: |
    ok   worker 200, kiểu JS (200 application/javascript; charset=UTF-8)
    ok   worker phục vụ đúng từng byte tệp public/
    ok   /vn/hanoi: bản đồ vẽ canvas (rộng 1222)
    ok   /vn/hanoi: trình duyệt tải worker (1 lượt)
    ok   /vn/hanoi: console không có lỗi worker
    ok   ban-do: đạt
    __EXIT=0 · 14.2s

- eval: E6
  run_id: m5-nang-nextjs-16-4-2-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app_ui
  verified_at: 2026-12-05T06:07:52Z
  output: |
    ℹ tests 1431
    ℹ pass 1417
    ℹ fail 0
    ℹ skipped 14
    __EXIT=0 · 538.4s

- eval: E7
  run_id: m5-nang-nextjs-16-4-2-E7-r1
  exit_code: 0
  baseline: đối chứng trong lệnh
  verifier: _acceptance/nang-nextjs-16-4-2/probes/data-api-local.sh
  verified_at: 2026-12-05T05:48:04Z
  output: |
    ok   đối chứng: cấu hình data-api thiếu DATABASE_URL
    ok   data-api-local: /health 200 trên cổng 49214
    __EXIT=0 · 1.2s

## Suites

| Suite | Bắt đầu (UTC) | Kết quả |
|---|---|---|
| app | 03:32:02Z | exit 0 · 21.2s |
| ui_lint_rules | 03:32:23Z | 165/165 · exit 0 |
| portal_static | 03:32:24Z | ĐẠT · exit 0 |
| agent | 05:39:21Z (lượt hai, worktree ~/dev/wt-ht14) | 432, pass 431, skip 1 · exit 0 · 291.5s |
| pipeline_a | 03:44:36Z | 495, pass 474, skip 21 · exit 0 · 288.3s |
| pipeline_b | 05:44:13Z | 962, pass 960, skip 2 · exit 0 · 141.4s |
| pipeline_that | 05:46:34Z, 06:10:52Z | không chạy trọn — dừng theo GS cả hai lần |
| app_ui | qua E6 | xanh |

## Ngoài hợp đồng

Không soát mã ở vòng này: verdict đã REJECT ở E3 trước khi tới bước soát, và GS cho dừng lượt để nhường M5. Soát mã chạy ở vòng sau.

## Analyst

none — eval nào cũng mang đối chứng 16.4.2 ngay trong lệnh (E1, E2, E4, E7); E3 đỏ ở chiều xanh nên chưa xét đối chứng.

## Variance

- agent: lượt đầu (03:32Z, worktree ~/dev/wt-cham-ht14) đỏ 1 ca `PS-AC-2 đối chứng đỏ` (agent/tests/judge-nguong.test.ts:326, ca của hồ sơ khác). Ca so `sau.length != goc.length` sau khi xoá một dòng và chèn đường dẫn tuyệt đối vào import; ở đường dẫn ấy hai độ dài bằng nhau nên ca đỏ oan. Dời worktree sang ~/dev/wt-ht14 (cùng sha), chạy lại 05:39Z xanh 431/432. Không do HT14.
- pipeline_that: lượt 05:46:34Z dừng sau khoảng 1 phút theo lệnh GS (M5 có ba pipeline_that); lượt 06:10:52Z (rào đếm 0 bộ khác lúc mở) dừng lúc 07:03Z theo lệnh GS (M5 có bốn pipeline_that, tải 16,5). Chưa có kết quả; chạy khi GS cho.
- E3 chạy hai lần, cùng kết quả.

## Iterations

Round 1 (7a5f43e000b3a61161486011f75567b506067d25, M5 05/12 03:32–06:10Z): REJECT ở E3. Nhật ký M5: ~/.local/share/onehub/cham/ht14-r1/ (01–14, 04-duong-wt-cham-ht14, 07-dung-theo-GS-0546, 07-dung-theo-GS-0703, 10-lan2.log).
